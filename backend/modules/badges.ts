import mongoose from "mongoose";

import User from "../models/users";
import { maxPoints } from "./scoring";

// The 28 badges of the profile (client's design doc, 2026-12-12, then 8 more and new rules, 2026-12-22).
// Won live from the update on — the past is given once by scripts/backfillBadges.ts. Same ids as the app's images (frontend/config/badges.ts)
export const BADGE_IDS = [
  "finisher",
  "champion",
  "opti",
  "maillot-jaune",
  "footeux",
  "traitre",
  "a-l-heure",
  "iron-man",
  "air-ball",
  "connaisseur",
  "bolide",
  "hipster",
  "a-l-ancienne",
  "on-oublie-ca",
  "studieux",
  "le-boucher",
  "l-americain",
  "el-professor",
  "maillot-vert",
  "le-cinephile",
  "el-prono-de-oro",
  "og",
  "iceman",
  "barjot",
  "tony-d-amato",
  "la-grande-boucle",
  "grand-chelem",
  "marinette",
] as const;

export type BadgeId = (typeof BADGE_IDS)[number];

// Badges won once a total is reached: 15 perfect predictions in a sport, 30 points thanks to bonuses, 15 ads
export const PERFECT_FOR_SPORT_BADGE = 15;
export const OPTI_BONUS_POINTS = 30;
export const CINEPHILE_ADS = 15;

// El Prono de Oro: this many points in the general ranking (it never goes back to 0)
export const PRONO_DE_ORO_POINTS = 1000;

// The counter → badge of the "15 perfect predictions" badges: a sport, or women's football (see perfectCounters)
export const PERFECT_SPORT_BADGES: Record<string, BadgeId> = {
  football: "footeux",
  rugby: "le-boucher",
  basket: "l-americain",
  hockey: "iceman",
  handball: "barjot",
  americanfootball: "tony-d-amato",
  womensFootball: "marinette",
};

// The sport → badge of a perfect podium, won each time
export const PERFECT_PODIUM_BADGES: Record<string, BadgeId> = {
  f1: "bolide",
  cyclisme: "la-grande-boucle",
};

// Same names as in config/competitions.ts — a women's football competition added there must be added here
export const WOMENS_FOOTBALL_COMPETITIONS = ["Women's Super League"];

// The counters a perfect prediction adds to: a women's football match counts for Footeux and for Marinette
export function perfectCounters(sport: string, competition: string) {
  const counters = PERFECT_SPORT_BADGES[sport] ? [sport] : [];

  if (sport === "football" && WOMENS_FOOTBALL_COMPETITIONS.includes(competition)) {
    counters.push("womensFootball");
  }

  return counters;
}

// A league won in this grid type → its badge (sur-mesure: none)
export const GRID_TYPE_BADGES: Record<string, BadgeId> = {
  exotique: "hipster",
  classique: "a-l-ancienne",
  officielle: "studieux",
};

// Air-ball: at least this many predictions at 0 points in one league's week
export const AIR_BALL_ZEROS = 7;

// Grand Chelem: every tennis match of one league's week right — from this many matches, one lucky winner isn't enough
export const GRAND_CHELEM_MIN_MATCHES = 3;

type UserId = mongoose.Types.ObjectId | string | null | undefined;

function uniqueIds(userIds: UserId[]) {
  return [...new Set(userIds.filter(Boolean).map(String))];
}

// Gives a badge again: ×1 the first time, then the counter goes up ("Champion ×3")
export async function awardBadge(userIds: UserId[], id: BadgeId) {
  const ids = uniqueIds(userIds);

  if (ids.length === 0) {
    return;
  }

  // One player at a time: added if they don't have it, otherwise +1. In this order, two leagues closing
  // at the same moment both count
  for (const userId of ids) {
    const added = await User.updateOne(
      { _id: userId, "badges.id": { $ne: id } },
      { $push: { badges: { id, count: 1, firstAt: new Date() } } }
    );

    if (added.modifiedCount === 0) {
      await User.updateOne({ _id: userId, "badges.id": id }, { $inc: { "badges.$.count": 1 } });
    }
  }
}

// Gives a badge only to those who don't have it yet (the badges won by reaching a total)
export async function awardBadgeOnce(userIds: UserId[], id: BadgeId) {
  const ids = uniqueIds(userIds);

  if (ids.length === 0) {
    return;
  }

  await User.updateMany(
    { _id: { $in: ids }, "badges.id": { $ne: id } },
    { $push: { badges: { id, count: 1, firstAt: new Date() } } }
  );
}

type WeekInput = {
  memberIds: string[];
  // The league's matches of the week that were played (cancelled ones left out)
  eventIds: string[];
  // Which of them are tennis matches (Grand Chelem)
  tennisIds: string[];
  predictions: { user: string; event: string; points: number | null }[];
  // Season totals once the week is scored
  seasonPoints: Record<string, number>;
};

// The badges of one private league's week, worked out with the recap: À l'heure (the whole grid filled),
// Air-ball (7 predictions at 0), Grand Chelem (every tennis match right) —
// and who isn't first any more (they lose the Maillot jaune of this season)
export function weekBadges({ memberIds, eventIds, tennisIds, predictions, seasonPoints }: WeekInput) {
  const predictedBy = (id: string) => predictions.filter((prediction) => prediction.user === id && eventIds.includes(prediction.event));

  const onTime = eventIds.length === 0 ? [] : memberIds.filter((id) => predictedBy(id).length >= eventIds.length);
  const airBall = memberIds.filter((id) => predictedBy(id).filter((prediction) => prediction.points === 0).length >= AIR_BALL_ZEROS);
  const grandSlam =
    tennisIds.length < GRAND_CHELEM_MIN_MATCHES
      ? []
      : memberIds.filter((id) =>
          tennisIds.every((event) =>
            predictedBy(id).some((prediction) => prediction.event === event && prediction.points === maxPoints("tennis"))
          )
        );

  const best = Math.max(0, ...memberIds.map((id) => seasonPoints[id] ?? 0));
  const notFirst = memberIds.filter((id) => best === 0 || (seasonPoints[id] ?? 0) < best);

  return { onTime, airBall, grandSlam, notFirst };
}

type SeasonRow = { userId: string; points: number; rank: number; isLastPlace: boolean };

// The badges of a season's end: Champion (+ its grid type's badge), Finisher (everyone still there),
// On oublie ça ? (last place), Maillot jaune (first at the end of every week)
export function seasonBadges(ranking: SeasonRow[], gridType: string, leaderEveryWeek: string[]) {
  const champions = ranking.filter((row) => row.rank === 1 && row.points > 0).map((row) => row.userId);

  return {
    champions,
    gridTypeBadge: GRID_TYPE_BADGES[gridType] ?? null,
    finishers: ranking.map((row) => row.userId),
    lastPlaces: ranking.filter((row) => row.isLastPlace).map((row) => row.userId),
    yellowJerseys: champions.filter((id) => leaderEveryWeek.includes(id)),
  };
}

// One week of a season: what each member scored, and who filled the whole grid
export type SeasonWeek = { points: Record<string, number>; onTime: string[] };

// The badges that look at a whole season, week by week: À l'heure (every grid filled) and
// Maillot vert (the most weeks won — ties all get it, for one week as for the season)
export function seasonWeekBadges(memberIds: string[], weeks: SeasonWeek[]) {
  const onTime = weeks.length === 0 ? [] : memberIds.filter((id) => weeks.every((week) => week.onTime.includes(id)));

  const weeksWon = (id: string) =>
    weeks.filter((week) => {
      const best = Math.max(0, ...memberIds.map((member) => week.points[member] ?? 0));
      return best > 0 && (week.points[id] ?? 0) === best;
    }).length;
  const most = Math.max(0, ...memberIds.map(weeksWon));
  const greenJerseys = most === 0 ? [] : memberIds.filter((id) => weeksWon(id) === most);

  return { onTime, greenJerseys };
}

// The badges that only depend on the account, checked at each scoring run: El Prono de Oro (1000 points in the
// general ranking) and OG (signed up at least a year ago)
export async function awardMilestoneBadges(now = new Date()) {
  const oneYearAgo = new Date(now);
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  const golden = await User.find({ points: { $gte: PRONO_DE_ORO_POINTS }, "badges.id": { $ne: "el-prono-de-oro" } }, "_id");
  const veterans = await User.find({ createdAt: { $lte: oneYearAgo }, "badges.id": { $ne: "og" } }, "_id");

  await awardBadgeOnce(
    golden.map((user) => user._id),
    "el-prono-de-oro"
  );
  await awardBadgeOnce(
    veterans.map((user) => user._id),
    "og"
  );
}

type ScoredPrediction = { user: string; event: string; sport: string; competition: string; points: number; bonusGain: number };
type ResolvedSabotage = { actor?: unknown; target?: unknown; shieldTriggered?: boolean | null };

// The badges of a scoring run (/admin/score): Bolide and La Grande Boucle (perfect podium), the 15-perfect badges,
// Opti' (30 points thanks to bonuses), and the sabotages: Traître for the saboteur, Iron man for a target saved by its Bouclier
export async function awardScoringBadges(scored: ScoredPrediction[], sabotages: ResolvedSabotage[]) {
  // One match predicted in several leagues counts once
  const perfect = [
    ...new Map(
      scored.filter((row) => row.points > 0 && row.points === maxPoints(row.sport)).map((row) => [`${row.user}|${row.event}`, row])
    ).values(),
  ];

  for (const [sport, badge] of Object.entries(PERFECT_PODIUM_BADGES)) {
    await awardBadge(
      perfect.filter((row) => row.sport === sport).map((row) => row.user),
      badge
    );
  }

  for (const [counter, badge] of Object.entries(PERFECT_SPORT_BADGES)) {
    const users = perfect.filter((row) => perfectCounters(row.sport, row.competition).includes(counter)).map((row) => row.user);

    for (const user of new Set(users)) {
      const count = users.filter((id) => id === user).length;
      await User.updateOne({ _id: user }, { $inc: { [`perfectCounts.${counter}`]: count } });
    }

    const reached = await User.find(
      { _id: { $in: [...new Set(users)] }, [`perfectCounts.${counter}`]: { $gte: PERFECT_FOR_SPORT_BADGE } },
      "_id"
    );
    await awardBadgeOnce(
      reached.map((user) => user._id),
      badge
    );
  }

  // Points won thanks to bonuses, added up per player
  const gains: Record<string, number> = {};
  scored
    .filter((row) => row.bonusGain > 0)
    .forEach((row) => {
      gains[row.user] = (gains[row.user] ?? 0) + row.bonusGain;
    });

  for (const [user, gain] of Object.entries(gains)) {
    await User.updateOne({ _id: user }, { $inc: { bonusPoints: gain } });
  }

  const optis = await User.find({ _id: { $in: Object.keys(gains) }, bonusPoints: { $gte: OPTI_BONUS_POINTS } }, "_id");
  await awardBadgeOnce(
    optis.map((user) => user._id),
    "opti"
  );

  await awardBadge(
    sabotages.filter((tactic) => !tactic.shieldTriggered).map((tactic) => tactic.actor as UserId),
    "traitre"
  );
  await awardBadge(
    sabotages.filter((tactic) => tactic.shieldTriggered).map((tactic) => tactic.target as UserId),
    "iron-man"
  );
}
