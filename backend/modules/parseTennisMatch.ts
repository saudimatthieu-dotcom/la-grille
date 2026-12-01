// TheSportsDB gives a tennis match as one text: "Brisbane International Tiafoe vs Vukic".
// Tournament and player names both vary in length, so the known tournaments are listed here
const TOURNAMENTS = ["Brisbane International", "Hong Kong Tennis Open", "ASB Classic"];

// The tournament and the two players, or null when they can't be told apart (the match is then skipped)
export function parseTennisMatch(title: string) {
  const sides = title.split(" vs ");

  if (sides.length !== 2) {
    return null;
  }

  const [left, right] = sides;
  // The space after the name: the tournament must end on a whole word
  const tournament = TOURNAMENTS.find((name) => left.startsWith(`${name} `));

  if (!tournament) {
    return null;
  }

  const home = left.slice(tournament.length).trim();
  const away = right.trim();

  if (!home || !away) {
    return null;
  }

  return { tournament, home, away };
}
