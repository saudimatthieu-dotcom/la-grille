// A league member, as shown in the ranking
export type RankedMember = {
  userId: string;
  username: string;
  avatar?: string | null;
};

// How many places I climbed (+) or lost (-) since last week: my rank before this week's points, minus my rank now.
// pointsByUser = the season totals, weekPoints = what each member scored this week
export function rankChange(
  userId: string,
  pointsByUser: Record<string, number>,
  weekPoints: Record<string, number>
) {
  const rankOf = (points: Record<string, number>) => {
    const mine = points[userId] ?? 0;
    return Object.values(points).filter((other) => other > mine).length + 1;
  };

  const before: Record<string, number> = {};
  Object.keys(pointsByUser).forEach((id) => {
    before[id] = (pointsByUser[id] ?? 0) - (weekPoints[id] ?? 0);
  });

  return rankOf(before) - rankOf(pointsByUser);
}

// Sorts the members by points and marks the leader and the last place (lanterne rouge)
export function buildRanking(members: RankedMember[], pointsByUser: Record<string, number>) {
  const rows = members
    .map((member) => ({ ...member, points: pointsByUser[member.userId] ?? 0 }))
    .sort((a, b) => b.points - a.points);

  const maxPoints = rows[0]?.points ?? 0;
  const minPoints = rows[rows.length - 1]?.points ?? 0;

  // Everyone tied (e.g. 0 pts at the start): no crown and no lanterne rouge
  const hasGap = maxPoints > minPoints;

  return rows.map((row) => ({
    ...row,
    rank: rows.filter((other) => other.points > row.points).length + 1,
    isLeader: hasGap && row.points === maxPoints,
    isLastPlace: hasGap && row.points === minPoints,
  }));
}
