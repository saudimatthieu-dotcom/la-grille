import type { BadgeId } from "./badges";
import {
  CINEPHILE_ADS,
  OPTI_BONUS_POINTS,
  PERFECT_FOR_SPORT_BADGE,
  PERFECT_PODIUM_BADGES,
  PERFECT_SPORT_BADGES,
  perfectCounters,
} from "./badges";
import { maxPoints } from "./scoring";

// Badges worked out from the whole history (scripts/backfillBadges.ts) — the client wants the past to count
// too (2026-12-12). Pure functions: the script reads the database, these decide

// One badge won once, by one player, on that date
export type Award = { user: string; id: BadgeId; at: Date };

export type EarnedBadge = { id: string; count: number; firstAt: Date };

// The awards → each player's badges: how many times, and the first date
export function tallyAwards(awards: Award[]) {
  const byUser = new Map<string, Map<string, EarnedBadge>>();

  awards.forEach(({ user, id, at }) => {
    const badges = byUser.get(user) ?? new Map<string, EarnedBadge>();
    const badge = badges.get(id);

    if (badge) {
      badge.count += 1;
      badge.firstAt = at < badge.firstAt ? at : badge.firstAt;
    } else {
      badges.set(id, { id, count: 1, firstAt: at });
    }

    byUser.set(user, badges);
  });

  return byUser;
}

// The badges a player already has (won since the update) + those found in the history: the bigger count, the first date.
// The history includes the weeks since the update, so nothing is counted twice — and running it again changes nothing
export function mergeBadges(existing: EarnedBadge[], computed: EarnedBadge[]) {
  const merged = new Map(existing.map((badge) => [badge.id, { ...badge }]));

  computed.forEach((badge) => {
    const current = merged.get(badge.id);

    if (!current) {
      merged.set(badge.id, { ...badge });
      return;
    }

    current.count = Math.max(current.count, badge.count);
    if (badge.firstAt < current.firstAt) {
      current.firstAt = badge.firstAt;
    }
  });

  return [...merged.values()];
}

export type ScoredRow = { user: string; event: string; sport: string; competition: string; points: number; bonusGain: number; at: Date };

// What every scored prediction gave: Bolide / La Grande Boucle (perfect podium, each time), Footeux, Iceman, Marinette…
// (15 perfect predictions), Opti' (30 points thanks to bonuses) — plus the totals kept on the user
export function scoringAwards(rows: ScoredRow[]) {
  const sorted = [...rows].sort((a, b) => a.at.getTime() - b.at.getTime());
  const awards: Award[] = [];
  const perfectCounts: Record<string, Record<string, number>> = {};
  const bonusPoints: Record<string, number> = {};

  // A match predicted in several leagues counts once for the perfect predictions
  const seen = new Set<string>();

  sorted.forEach((row) => {
    if (row.bonusGain > 0) {
      const before = bonusPoints[row.user] ?? 0;
      bonusPoints[row.user] = before + row.bonusGain;
      if (before < OPTI_BONUS_POINTS && bonusPoints[row.user] >= OPTI_BONUS_POINTS) {
        awards.push({ user: row.user, id: "opti", at: row.at });
      }
    }

    const key = `${row.user}|${row.event}`;
    if (row.points <= 0 || row.points !== maxPoints(row.sport) || seen.has(key)) {
      return;
    }
    seen.add(key);

    const podiumBadge = PERFECT_PODIUM_BADGES[row.sport];
    if (podiumBadge) {
      awards.push({ user: row.user, id: podiumBadge, at: row.at });
    }

    perfectCounters(row.sport, row.competition).forEach((counter) => {
      const counts = (perfectCounts[row.user] ??= {});
      counts[counter] = (counts[counter] ?? 0) + 1;
      if (counts[counter] === PERFECT_FOR_SPORT_BADGE) {
        awards.push({ user: row.user, id: PERFECT_SPORT_BADGES[counter], at: row.at });
      }
    });
  });

  return { awards, perfectCounts, bonusPoints };
}

// Le cinéphile: the 15th rewarded ad watched — dates of each player's ads
export function cinephileAwards(adDates: Record<string, Date[]>) {
  return Object.entries(adDates).flatMap(([user, dates]) => {
    const sorted = [...dates].sort((a, b) => a.getTime() - b.getTime());
    return sorted.length >= CINEPHILE_ADS ? [{ user, id: "le-cinephile" as const, at: sorted[CINEPHILE_ADS - 1] }] : [];
  });
}

// Who was first (alone or tied, with points) at the end of every week of a season — the Maillot jaune.
// weeks: what each member scored, week by week in order; counted: which of these weeks were in the season
// (the points before still count: a league's first season kept the points from before seasons existed)
export function leadersEveryWeek(memberIds: string[], weeks: { points: Record<string, number>; counted: boolean }[]) {
  const totals: Record<string, number> = {};
  let leaders = new Set(memberIds);

  weeks.forEach((week) => {
    Object.entries(week.points).forEach(([id, points]) => {
      totals[id] = (totals[id] ?? 0) + points;
    });

    if (!week.counted) {
      return;
    }

    // Same rule as the weekly recap (badges.ts weekBadges): nobody leads with 0 points
    const best = Math.max(0, ...memberIds.map((id) => totals[id] ?? 0));
    leaders = new Set([...leaders].filter((id) => best > 0 && (totals[id] ?? 0) === best));
  });

  return { leaders: [...leaders], totals };
}
