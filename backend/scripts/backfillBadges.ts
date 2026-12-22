import "dotenv/config";
import mongoose from "mongoose";

import "../models/connection";
import AdReward from "../models/adRewards";
import Event from "../models/events";
import Grid from "../models/grids";
import League from "../models/leagues";
import Prediction from "../models/predictions";
import Tactic from "../models/tactics";
import User from "../models/users";
import type { Award, EarnedBadge } from "../modules/badgeHistory";
import { cinephileAwards, leadersEveryWeek, mergeBadges, scoringAwards, tallyAwards } from "../modules/badgeHistory";
import { PERFECT_SPORT_BADGES, seasonBadges, seasonWeekBadges, weekBadges } from "../modules/badges";
import { buildDebrief } from "../modules/debrief";
import { getWeekStart } from "../modules/getWeek";
import { getWeekPoints, tacticsOf } from "../modules/leaguePoints";
import { buildRanking } from "../modules/ranking";
import { pointsInLeague } from "../modules/scoring";
import { findSeasonWeeks } from "../modules/seasonWeeks";
import { leagueEvents } from "../modules/selections";

// Gives the badges of the past: everything that happened before the update (client's decision, 2026-12-12).
// Worked out again from the whole history, then merged with the badges won since (the bigger count wins):
// running it twice changes nothing. Run it once, away from the hourly cron (e.g. at hh:30)
//   npx tsx scripts/backfillBadges.ts        → shows what would change, writes nothing
//   npx tsx scripts/backfillBadges.ts --yes  → writes it

type EventDoc = InstanceType<typeof Event>;

const confirmed = process.argv[2] === "--yes";
const DAY_MS = 24 * 60 * 60 * 1000;

// Each scored prediction: is it perfect, and what did its bonus add (Bolide, Footeux…, Opti')
async function scoringHistory() {
  const predictions = await Prediction.find({ points: { $ne: null } }).populate<{ event: EventDoc }>("event", "sport competition");
  const tactics = await Tactic.find({ prediction: { $in: predictions.map((prediction) => prediction._id) } });

  const rows = predictions
    .filter((prediction) => prediction.event)
    .map((prediction) => {
      const sport = prediction.event.sport ?? "";
      const points = prediction.points ?? 0;
      const { bonus, sabotage } = tacticsOf(tactics, prediction._id);

      return {
        user: String(prediction.user),
        event: String(prediction.event._id),
        sport,
        competition: prediction.event.competition ?? "",
        points,
        bonusGain: pointsInLeague(points, sport, bonus, Boolean(sabotage)) - pointsInLeague(points, sport, {}, Boolean(sabotage)),
        at: prediction.scoredAt ?? new Date(),
      };
    });

  return scoringAwards(rows);
}

// Traître for each sabotage that hit, Iron man for each one a Bouclier blocked
async function sabotageAwards() {
  const sabotages = await Tactic.find({ kind: "sabotage", resolved: true });

  return sabotages.map(
    (tactic): Award =>
      tactic.shieldTriggered
        ? { user: String(tactic.target), id: "iron-man", at: tactic.createdAt }
        : { user: String(tactic.actor), id: "traitre", at: tactic.createdAt }
  );
}

// Every private league, week by week (the weekly recap's badges), then season by season (the end of season's badges)
async function leagueAwards() {
  const awards: Award[] = [];
  const grids = await Grid.find().populate<{ events: EventDoc[] }>("events");
  const leagues = await League.find({ isPublic: { $ne: true } });
  // The Maillot jaune of the seasons still running: who already wasn't first one week
  const notLeaders: { league: unknown; users: string[] }[] = [];

  for (const league of leagues) {
    const memberIds = league.members.map((member) => String(member.user));
    const playedGrids = (await Prediction.distinct("grid", { league: league._id })).map(String);

    // This league's weeks, in order: what each member scored (bonuses and sabotages included)
    const weeks = [];
    for (const grid of grids.filter((grid) => playedGrids.includes(String(grid._id)))) {
      const start = getWeekStart(grid.season ?? 0, grid.week ?? 0);
      const points = await getWeekPoints(league, grid.season ?? 0, grid.week ?? 0);
      weeks.push({ grid, start, points, scored: grid.status === "scored" });
    }
    weeks.sort((a, b) => a.start.getTime() - b.start.getTime());

    // The weekly recap's badges: Connaisseur, Air-ball, Grand Chelem
    for (const week of weeks.filter((week) => week.scored)) {
      const events = (await leagueEvents(league, week.grid)).filter((event) => event.status !== "cancelled");
      if (events.length === 0) {
        continue;
      }

      const predictions = (await Prediction.find({ grid: week.grid._id, league: league._id })).map((prediction) => ({
        user: String(prediction.user),
        event: String(prediction.event),
        points: prediction.points ?? null,
      }));
      const at = new Date(week.start.getTime() + 7 * DAY_MS);

      const { perfect } = buildDebrief({
        memberIds,
        seasonPoints: {},
        weekPoints: week.points,
        events: events.map((event) => ({ id: String(event._id), sport: event.sport ?? "" })),
        predictions,
      });
      const { airBall, grandSlam } = weekBadges({
        memberIds,
        eventIds: events.map((event) => String(event._id)),
        tennisIds: events.filter((event) => event.sport === "tennis").map((event) => String(event._id)),
        predictions,
        seasonPoints: {},
      });

      perfect.forEach((row) => awards.push({ user: row.user, id: "connaisseur", at }));
      airBall.forEach((user) => awards.push({ user, id: "air-ball", at }));
      grandSlam.forEach((user) => awards.push({ user, id: "grand-chelem", at }));
    }

    // The finished seasons: Champion (+ its grid type's badge), Finisher, On oublie ça ?, Maillot jaune,
    // Maillot vert, À l'heure
    let from = 0;
    const seasons = [...league.pastSeasons].sort((a, b) => (a.number ?? 0) - (b.number ?? 0));

    for (const season of seasons) {
      const end = season.endsAt ?? new Date();
      const startsAt = season.startsAt?.getTime() ?? 0;
      const inSeason = weeks.filter((week) => week.start.getTime() >= from && week.start < end);
      // The players who were there when it ended
      const players = league.members
        .filter((member) => !member.joinedAt || member.joinedAt < end)
        .map((member) => String(member.user));

      const { leaders, totals } = leadersEveryWeek(
        players,
        inSeason.map((week) => ({ points: week.points, counted: week.scored && week.start.getTime() >= startsAt }))
      );
      const ranking = buildRanking(
        players.map((id) => ({ userId: id, username: "" })),
        totals
      );
      const badges = seasonBadges(ranking, league.gridType ?? "", leaders);

      // The champions announced in the chat at the time (the podium kept): they win, even if a match was scored since
      const champions = season.podium.filter((row) => row.rank === 1).map((row) => String(row.user));
      if (champions.sort().join() !== [...badges.champions].sort().join()) {
        console.log(`⚠️  ${league.name} saison ${season.number} : champion recalculé ≠ podium, on garde le podium`);
      }

      champions.forEach((user) => {
        awards.push({ user, id: "champion", at: end });
        if (badges.gridTypeBadge) {
          awards.push({ user, id: badges.gridTypeBadge, at: end });
        }
        if (leaders.includes(user)) {
          awards.push({ user, id: "maillot-jaune", at: end });
        }
      });
      badges.finishers.forEach((user) => awards.push({ user, id: "finisher", at: end }));
      badges.lastPlaces.forEach((user) => awards.push({ user, id: "on-oublie-ca", at: end }));

      const weekly = seasonWeekBadges(players, await findSeasonWeeks(league, new Date(startsAt), end));
      weekly.greenJerseys.forEach((user) => awards.push({ user, id: "maillot-vert", at: end }));
      weekly.onTime.forEach((user) => awards.push({ user, id: "a-l-heure", at: end }));

      from = end.getTime();
    }

    // The season running now: who already lost the lead one week can't get its Maillot jaune
    if (league.seasonStatus === "running") {
      const startsAt = league.seasonStartsAt?.getTime() ?? 0;
      const { leaders } = leadersEveryWeek(
        memberIds,
        weeks
          .filter((week) => week.start.getTime() >= from)
          .map((week) => ({ points: week.points, counted: week.scored && week.start.getTime() >= startsAt }))
      );
      notLeaders.push({ league: league._id, users: memberIds.filter((id) => !leaders.includes(id)) });
    }

    // El Professor: each league created
    if (league.owner) {
      awards.push({ user: String(league.owner), id: "el-professor", at: league.createdAt });
    }
  }

  return { awards, notLeaders };
}

async function adAwards() {
  const ads = await AdReward.find({}, "user createdAt");
  const datesByUser: Record<string, Date[]> = {};
  ads.forEach((ad) => {
    (datesByUser[String(ad.user)] ??= []).push(ad.createdAt);
  });
  return cinephileAwards(datesByUser);
}

async function main() {
  const scoring = await scoringHistory();
  const sabotages = await sabotageAwards();
  const leagues = await leagueAwards();
  const ads = await adAwards();

  const byUser = tallyAwards([...scoring.awards, ...sabotages, ...leagues.awards, ...ads]);
  const userIds = new Set([...byUser.keys(), ...Object.keys(scoring.perfectCounts), ...Object.keys(scoring.bonusPoints)]);
  let changed = 0;

  for (const userId of userIds) {
    const user = await User.findById(userId);
    // A deleted account
    if (!user) {
      continue;
    }

    const existing: EarnedBadge[] = user.badges.map((badge) => ({
      id: badge.id ?? "",
      count: badge.count ?? 1,
      firstAt: badge.firstAt ?? new Date(),
    }));
    const badges = mergeBadges(existing, [...(byUser.get(userId)?.values() ?? [])]);
    const bonusPoints = Math.max(user.bonusPoints ?? 0, scoring.bonusPoints[userId] ?? 0);
    const counts = scoring.perfectCounts[userId] ?? {};
    const perfectCounts = Object.fromEntries(
      Object.keys(PERFECT_SPORT_BADGES).map((counter) => [
        counter,
        Math.max(user.get(`perfectCounts.${counter}`) ?? 0, counts[counter] ?? 0),
      ])
    );

    const changes = badges
      .map((badge) => ({ badge, before: existing.find((old) => old.id === badge.id)?.count ?? 0 }))
      .filter(({ badge, before }) => badge.count !== before)
      .map(({ badge, before }) => `${badge.id} ×${badge.count} (avant ×${before})`);

    // The counters are written even without a new badge: the next perfect predictions add to them
    if (changes.length > 0) {
      changed += 1;
      console.log(`${user.username} : ${changes.join(", ")}`);
    }

    if (confirmed) {
      await User.updateOne({ _id: user._id }, { $set: { badges, bonusPoints, perfectCounts } });
    }
  }

  // The Maillot jaune of the running seasons
  for (const { league, users } of leagues.notLeaders) {
    if (confirmed && users.length > 0) {
      await League.updateOne(
        { _id: league },
        { $set: { "members.$[member].leaderEveryWeek": false } },
        { arrayFilters: [{ "member.user": { $in: users.map((id) => new mongoose.Types.ObjectId(id)) } }] }
      );
    }
  }

  console.log(
    confirmed
      ? `✅ Badges écrits pour ${changed} joueur(s).`
      : `${changed} joueur(s) gagneraient des badges. Rien n'est écrit : relance avec --yes pour les donner.`
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
