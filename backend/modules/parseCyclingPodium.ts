// One line of TheSportsDB's eventresults.php
export type ResultRow = {
  strPlayer: string | null;
  intPosition: string | null;
};

// "Tadej Pogačar " and "tadej pogacar" are the same rider
function simplify(name: string) {
  return name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

// The podium of a race, spelled like in "riders" so the points match — or null while one of the 3 places is missing
export function parseCyclingPodium(rows: ResultRow[], riders: string[]) {
  const podium: string[] = [];

  for (const position of ["1", "2", "3"]) {
    const name = rows.find((row) => row.intPosition === position)?.strPlayer;

    if (!name) {
      return null;
    }

    const rider = riders.find((item) => simplify(item) === simplify(name));
    podium.push(rider ?? name.trim());
  }

  return podium;
}
