// The week's Debrief of a private league (client's mockup, rules validated 2026-12-12) — worked out on Monday
// with the recap (weeklyRecap.ts), then kept: the Debrief tab only reads it

export type DebriefInput = {
  memberIds: string[];
  // Season totals once the week is scored, and what each member scored that week (with bonuses and sabotages)
  seasonPoints: Record<string, number>;
  weekPoints: Record<string, number>;
  // The league's matches of the week that were played (cancelled ones left out)
  events: { id: string; sport: string }[];
  // The league's predictions on that grid: raw points, null = not scored
  predictions: { user: string; event: string; points: number | null }[];
};

export type Debrief = {
  // The best score of the week (ties share it) — also the défi de ligue's winners
  // total: their season points once this week is scored
  champions: { user: string; points: number; total: number }[];
  // The most places gained in the season ranking
  comeback: { user: string; places: number } | null;
  // For each sport played: the best rate of predictions with at least 1 point (2 predictions at least)
  bestBySport: { sport: string; user: string; correct: number; total: number; percent: number }[];
  // At least 1 point on every match of the week — none: the tab says "Personne cette semaine…"
  perfect: { user: string }[];
  matchCount: number;
  // The best score among the bottom half of the ranking before the week (leagues of 4 players or more)
  surprise: { user: string; points: number; rank: number } | null;
};

// Below that, half the league is one or two players: no surprise
const SURPRISE_MIN_MEMBERS = 4;
// One lucky prediction isn't 100 % in a sport
const BEST_BY_SPORT_MIN_PREDICTIONS = 2;

// 1 + how many members have more points (ties share a rank) — also used by the chat's Monday cards (weeklyEvents.ts)
export function rankOf(points: Record<string, number>, memberIds: string[], userId: string) {
  const mine = points[userId] ?? 0;
  return memberIds.filter((id) => (points[id] ?? 0) > mine).length + 1;
}

export function buildDebrief({ memberIds, seasonPoints, weekPoints, events, predictions }: DebriefInput): Debrief {
  const weekOf = (userId: string) => weekPoints[userId] ?? 0;

  // Champion: the best score of the week, if someone scored
  const best = Math.max(0, ...memberIds.map(weekOf));
  const champions =
    best > 0
      ? memberIds.filter((id) => weekOf(id) === best).map((id) => ({ user: id, points: best, total: seasonPoints[id] ?? 0 }))
      : [];

  // The ranking before this week: the season totals minus the week's points
  const before: Record<string, number> = {};
  memberIds.forEach((id) => {
    before[id] = (seasonPoints[id] ?? 0) - weekOf(id);
  });
  const rankBefore = (id: string) => rankOf(before, memberIds, id);
  const rankAfter = (id: string) => rankOf(seasonPoints, memberIds, id);

  // Comeback: the most places gained — a tie goes to the better week
  let comeback: Debrief["comeback"] = null;
  memberIds.forEach((id) => {
    const places = rankBefore(id) - rankAfter(id);
    if (places > 0 && (!comeback || places > comeback.places || (places === comeback.places && weekOf(id) > weekOf(comeback.user)))) {
      comeback = { user: id, places };
    }
  });

  // Best by sport: only the scored predictions count
  const sportOf = new Map(events.map((event) => [event.id, event.sport]));
  const scored = predictions.filter((prediction) => prediction.points !== null && sportOf.has(prediction.event));
  const sports = [...new Set(events.map((event) => event.sport))];

  const bestBySport = sports.flatMap((sport) => {
    const rows = memberIds
      .map((id) => {
        const mine = scored.filter((prediction) => prediction.user === id && sportOf.get(prediction.event) === sport);
        const correct = mine.filter((prediction) => (prediction.points ?? 0) > 0).length;
        return { sport, user: id, correct, total: mine.length, percent: mine.length ? Math.round((correct / mine.length) * 100) : 0 };
      })
      .filter((row) => row.total >= BEST_BY_SPORT_MIN_PREDICTIONS && row.correct > 0)
      // Best rate first, then the one who got more right
      .sort((a, b) => b.percent - a.percent || b.correct - a.correct);

    return rows.length > 0 ? [rows[0]] : [];
  });

  // Perfect week: a scored prediction with at least 1 point on every match
  const perfect =
    events.length === 0
      ? []
      : memberIds
          .filter((id) =>
            events.every((event) =>
              scored.some((prediction) => prediction.user === id && prediction.event === event.id && (prediction.points ?? 0) > 0)
            )
          )
          .map((id) => ({ user: id }));

  // Surprise: in the bottom half before the week, the best score of the week — a tie goes to the one who came from further
  let surprise: Debrief["surprise"] = null;
  if (memberIds.length >= SURPRISE_MIN_MEMBERS) {
    memberIds
      .filter((id) => rankBefore(id) > memberIds.length / 2 && weekOf(id) > 0)
      .forEach((id) => {
        if (!surprise || weekOf(id) > surprise.points || (weekOf(id) === surprise.points && rankBefore(id) > rankBefore(surprise.user))) {
          surprise = { user: id, points: weekOf(id), rank: rankAfter(id) };
        }
      });
  }

  return { champions, comeback, bestBySport, perfect, matchCount: events.length, surprise };
}
