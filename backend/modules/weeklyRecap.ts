import Debrief from "../models/debriefs";
import Event from "../models/events";
import Grid from "../models/grids";
import League from "../models/leagues";
import Message from "../models/messages";
import Prediction from "../models/predictions";
import User from "../models/users";
import { getWeekStart } from "./getWeek";
import { findWeekPicks, leagueEvents } from "./selections";
import mongoose from "mongoose";

import { awardBadge, weekBadges } from "./badges";
import { buildDebrief } from "./debrief";
import { getSeasonPoints, getWeekPoints } from "./leaguePoints";
import { buildRanking } from "./ranking";
import { formatChallengeWinner } from "./weeklyChallenge";
import { buildWeeklyEvents } from "./weeklyEvents";
import { formatPoints } from "./formatPoints";

type EventDoc = InstanceType<typeof Event>;
type LeagueDoc = InstanceType<typeof League>;
type PredictionDoc = InstanceType<typeof Prediction>;
type GridRef = { _id: unknown; season?: number | null; week?: number | null };

// Works out and keeps the league's Debrief of that week (modules/debrief.ts) — once per league and week:
// running it again replaces it
function saveDebrief(league: LeagueDoc, grid: GridRef, events: EventDoc[], weekPoints: Record<string, number>, predictions: PredictionDoc[]) {
  const debrief = buildDebrief({
    memberIds: league.members.map((member) => String(member.user)),
    // Scored up to this week: the next week's matches only start on Wednesday
    seasonPoints: getSeasonPoints(league),
    weekPoints,
    events: events
      .filter((event) => event.status !== "cancelled")
      .map((event) => ({ id: String(event._id), sport: event.sport ?? "" })),
    predictions: predictions.map((prediction) => ({
      user: String(prediction.user),
      event: String(prediction.event),
      points: prediction.points ?? null,
    })),
  });

  return Debrief.updateOne(
    { league: league._id, season: grid.season, week: grid.week },
    { $set: { ...debrief, grid: grid._id } },
    { upsert: true }
  ).then(() => debrief);
}

// The week's badges in one private league (modules/badges.ts): Maillot vert (best score of the week, the défi's winners),
// Connaisseur (a point on every match), À l'heure (the whole grid filled), Air-ball (5 predictions at 0) —
// and whoever isn't first any more can't get this season's Maillot jaune
async function awardWeekBadges(
  league: LeagueDoc,
  events: EventDoc[],
  predictions: PredictionDoc[],
  weekWinners: string[],
  perfect: string[]
) {
  const { onTime, airBall, notFirst } = weekBadges({
    memberIds: league.members.map((member) => String(member.user)),
    eventIds: events.filter((event) => event.status !== "cancelled").map((event) => String(event._id)),
    predictions: predictions.map((prediction) => ({
      user: String(prediction.user),
      event: String(prediction.event),
      points: prediction.points ?? null,
    })),
    seasonPoints: getSeasonPoints(league),
  });

  await awardBadge(weekWinners, "maillot-vert");
  await awardBadge(perfect, "connaisseur");
  await awardBadge(onTime, "a-l-heure");
  await awardBadge(airBall, "air-ball");

  if (league.seasonStatus === "running" && notFirst.length > 0) {
    await League.updateOne(
      { _id: league._id },
      { $set: { "members.$[member].leaderEveryWeek": false } },
      { arrayFilters: [{ "member.user": { $in: notFirst.map((id) => new mongoose.Types.ObjectId(id)) } }] }
    );
  }
}

// Beyond that, the message would be too long for the chat
const RECAP_MAX_PLAYERS = 10;

// "📊 Semaine 41 : Thomas 12 pts, Paul 8 pts, Léa 3 pts" — ranking = already sorted, best first
export function formatRecap(week: number, ranking: { username: string; points: number }[]) {
  const lines = ranking.slice(0, RECAP_MAX_PLAYERS).map((row) => `${row.username} ${formatPoints(row.points)}`);
  const more = ranking.length > RECAP_MAX_PLAYERS ? ", …" : "";

  return `📊 Semaine ${week} : ${lines.join(", ")}${more}`;
}

// A match is over when it's finished — or cancelled: it will never be played
function isOver(event: { status?: string | null }) {
  return event.status === "finished" || event.status === "cancelled";
}

// A week can be summed up once it has ended (Monday) and every match the admins picked is over.
// The other matches of the grid are never played: one without a result (a race with no podium, a match
// nobody picked and the API never closes) doesn't block the week
export function isWeekDone(weekEnd: Date, events: { _id: unknown; status?: string | null }[], picked: string[], now: Date) {
  return weekEnd <= now && events.filter((event) => picked.includes(String(event._id))).every(isOver);
}

// Posts the week's recap in the chat of every private league that played it — once per week:
// when the week is over (Monday) and all its picked matches are finished, then the grid is marked "scored".
// Gives back the grids closed this time
export function postWeeklyRecaps() {
  return Grid.find({ status: { $ne: "scored" } })
    .populate<{ events: EventDoc[] }>("events")
    .then((grids) => {
      const now = new Date();

      // Matches are added to a grid during its week: before the week ends, a later match could still join it
      const checks = grids.map((grid) =>
        findWeekPicks(grid.season, grid.week).then((picked) => {
          const weekEnd = getWeekStart(grid.season ?? 0, grid.week ?? 0);
          weekEnd.setDate(weekEnd.getDate() + 7);
          return isWeekDone(weekEnd, grid.events, picked, now) ? grid : null;
        })
      );

      return Promise.all(checks);
    })
    .then((checked) => {
      const finishedGrids = checked.filter((grid) => grid !== null);

      const recaps = finishedGrids.map((grid) =>
        // The private leagues where someone predicted this week — no recap nor Debrief in the public league
        Prediction.distinct("league", { grid: grid._id }).then((leagueIds) =>
          League.find({ _id: { $in: leagueIds }, isPublic: { $ne: true } }).then((leagues) => {
            const messages = leagues.map((league) =>
              Promise.all([
                leagueEvents(league, grid),
                getWeekPoints(league, grid.season ?? 0, grid.week ?? 0),
                User.find({ _id: { $in: league.members.map((member) => member.user) } }),
                Prediction.find({ grid: grid._id, league: league._id }),
              ]).then(async ([events, weekPoints, users, predictions]) => {
                // A league that had no match this week (none of its type, none picked) has nothing to sum up
                if (events.length === 0) {
                  return null;
                }

                // The Debrief tab's week — a failure there never blocks the recap
                const debrief = await saveDebrief(league, grid, events, weekPoints, predictions).catch((error) =>
                  console.log("Debrief failed:", error)
                );

                const members = users.map((user) => ({ userId: String(user._id), username: user.username }));
                const ranking = buildRanking(members, weekPoints);

                // The week's badges — never blocking the recap either
                const weekWinners = ranking.filter((row) => row.rank === 1 && row.points > 0).map((row) => row.userId);
                const perfect = debrief ? debrief.perfect.map((row) => row.user) : [];
                await awardWeekBadges(league, events, predictions, weekWinners, perfect).catch((error) =>
                  console.log("Badges failed:", error)
                );
                const recap = {
                  league: league._id,
                  type: "system",
                  text: formatRecap(grid.week ?? 0, ranking),
                  meta: { kind: "recap", season: grid.season, week: grid.week },
                };

                const posts: { league: unknown; type: string; text: string; meta: Record<string, unknown> }[] = [recap];

                // Then the défi de ligue's winner (the best score of the week)
                const winnerText = formatChallengeWinner(grid.week ?? 0, ranking);
                if (winnerText) {
                  const winners = ranking.filter((row) => row.rank === 1).map((row) => row.userId);
                  posts.push({
                    league: league._id,
                    type: "system",
                    text: winnerText,
                    meta: { kind: "challengeWinner", season: grid.season, week: grid.week, winners },
                  });
                }

                // Then the season ranking's cards: new leader, belle progression, sale semaine (modules/weeklyEvents.ts)
                const usernames: Record<string, string> = {};
                users.forEach((user) => {
                  usernames[String(user._id)] = user.username;
                });
                buildWeeklyEvents({
                  memberIds: members.map((member) => member.userId),
                  seasonPoints: getSeasonPoints(league),
                  weekPoints,
                  usernames,
                }).forEach((event) =>
                  posts.push({
                    league: league._id,
                    type: "system",
                    text: event.text,
                    meta: { kind: event.kind, season: grid.season, week: grid.week, user: event.user, title: event.title, detail: event.detail },
                  })
                );

                // One millisecond apart: the chat shows them in this order, under the recap
                const now = Date.now();
                return posts.map((post, index) => ({ ...post, createdAt: new Date(now + index) }));
              })
            );

            return Promise.all(messages)
              .then((leagueMessages) => Message.insertMany(leagueMessages.flatMap((list) => list ?? [])))
              .then(() => Grid.updateOne({ _id: grid._id }, { status: "scored" }));
          })
        )
      );

      // The weeks closed in this run: /admin/score then sends their "results" notification
      return Promise.all(recaps).then(() => finishedGrids);
    });
}
