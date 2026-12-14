// What an admin can send for a team match the APIs never closed: a score, or "cancelled"
export type ScoreInput = { kind: "score"; homeScore: number; awayScore: number } | { kind: "cancelled" };

// A score is a whole number, 0 or more
function isScore(value: unknown) {
  return Number.isInteger(value) && (value as number) >= 0;
}

// Reads the body of PUT /admin/scores/:eventId — null when it is neither a valid score nor a cancel
export function checkScore(body: { homeScore?: unknown; awayScore?: unknown; cancelled?: unknown }): ScoreInput | null {
  if (body.cancelled === true) {
    return { kind: "cancelled" };
  }

  if (!isScore(body.homeScore) || !isScore(body.awayScore)) {
    return null;
  }

  return { kind: "score", homeScore: body.homeScore as number, awayScore: body.awayScore as number };
}
