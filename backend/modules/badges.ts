import mongoose from "mongoose";

import User from "../models/users";
import { maxPoints } from "./scoring";

// The 20 badges of the profile (client's design doc, rules validated 2026-12-12). Won live from the update on —
// the past is given once by scripts/backfillBadges.ts. Same ids as the app's images (frontend/config/badges.ts)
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
] as const;

export type BadgeId = (typeof BADGE_IDS)[number];

// Badges won once a total is reached: 15 perfect predictions in a sport, 30 points thanks to bonuses, 15 ads
export const PERFECT_FOR_SPORT_BADGE = 15;
export const OPTI_BONUS_POINTS = 30;
export const CINEPHILE_ADS = 15;

// The sport → badge of the "15 perfect predictions" badges
export const PERFECT_SPORT_BADGES: Record<string, BadgeId> = {
  football: "footeux",
  rugby: "le-boucher",
  basket: "l-americain",
};

// A league won in this grid type → its badge (sur-mesure: none)
export const GRID_TYPE_BADGES: Record<string, BadgeId> = {
  exotique: "hipster",
  classique: "a-l-ancienne",
  officielle: "studieux",
};

// Air-ball: at least this many predictions at 0 points in one league's week
export const AIR_BALL_ZEROS = 5;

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

  // Those who have it: +1 — then the others get it (their filter no longer matches the first ones)
  await User.updateMany({ _id: { $in: ids }, "badges.id": id }, { $inc: { "badges.$.count": 1 } });
  await User.updateMany(
    { _id: { $in: ids }, "badges.id": { $ne: id } },
    { $push: { badges: { id, count: 1, firstAt: new Date() } } }
  );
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
  predictions: { user: string; event: string; points: number | null }[];
  // Season totals once the week is scored
  seasonPoints: Record<string, number>;
};

// The badges of one private league's week, worked out with the recap: À l'heure (the whole grid filled),
// Air-ball (5 predictions at 0) — and who isn't first any more (they lose the Maillot jaune of this season)
export function weekBadges({ memberIds, eventIds, predictions, seasonPoints }: WeekInput) {
  const predictedBy = (id: string) => predictions.filter((prediction) => prediction.user === id && eventIds.includes(prediction.event));

  const onTime = eventIds.length === 0 ? [] : memberIds.filter((id) => predictedBy(id).length >= eventIds.length);
  const airBall = memberIds.filter((id) => predictedBy(id).filter((prediction) => prediction.points === 0).length >= AIR_BALL_ZEROS);

  const best = Math.max(0, ...memberIds.map((id) => seasonPoints[id] ?? 0));
  const notFirst = memberIds.filter((id) => best === 0 || (seasonPoints[id] ?? 0) < best);

  return { onTime, airBall, notFirst };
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

type ScoredPrediction = { user: string; event: string; sport: string; points: number; bonusGain: number };
type ResolvedSabotage = { actor?: unknown; target?: unknown; shieldTriggered?: boolean | null };

// The badges of a scoring run (/admin/score): Bolide (perfect F1 podium), the 15-perfect badges per sport,
// Opti' (30 points thanks to bonuses), and the sabotages: Traître for the saboteur, Iron man for a target saved by its Bouclier
export async function awardScoringBadges(scored: ScoredPrediction[], sabotages: ResolvedSabotage[]) {
  // One match predicted in several leagues counts once
  const perfect = [
    ...new Map(
      scored.filter((row) => row.points > 0 && row.points === maxPoints(row.sport)).map((row) => [`${row.user}|${row.event}`, row])
    ).values(),
  ];

  await awardBadge(
    perfect.filter((row) => row.sport === "f1").map((row) => row.user),
    "bolide"
  );

  for (const [sport, badge] of Object.entries(PERFECT_SPORT_BADGES)) {
    const users = perfect.filter((row) => row.sport === sport).map((row) => row.user);

    for (const user of new Set(users)) {
      const count = users.filter((id) => id === user).length;
      await User.updateOne({ _id: user }, { $inc: { [`perfectCounts.${sport}`]: count } });
    }

    const reached = await User.find(
      { _id: { $in: [...new Set(users)] }, [`perfectCounts.${sport}`]: { $gte: PERFECT_FOR_SPORT_BADGE } },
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
