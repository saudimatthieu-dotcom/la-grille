// TheSportsDB gives a tennis result as text: "Alcaraz  beat Zverev  2-0\r\nAlcaraz : 6 7 …".
// The winner, as one of the match's two player names — or null when it can't be told for sure
export function parseTennisWinner(text: string, players: string[]) {
  const firstLine = text.split("\n")[0];
  const sides = firstLine.split(" beat ");

  if (sides.length !== 2) {
    return null;
  }

  const name = sides[0].trim();

  return players.includes(name) ? name : null;
}
