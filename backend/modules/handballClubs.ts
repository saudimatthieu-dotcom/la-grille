// The two handball sources don't write the clubs the same way ("PAUC Handball" / "Aix"): a club is
// recognized by one of these words in its name
const CLUB_WORDS = [
  ["pauc", "aix"],
  ["saint raphael", "st raphael"],
  ["selestat"],
  ["limoges"],
  ["saran"],
  ["chartres"],
  ["dunkerque"],
  ["tremblay"],
  ["chambery"],
  ["cesson"],
  ["nantes"],
  ["paris", "psg"],
  ["nimes"],
  ["toulouse"],
  ["montpellier"],
  ["istres"],
  ["creteil"],
  ["ivry"],
  ["dijon"],
];

// "Saint-Raphaël Var Handball" → " saint raphael var handball "
function normalize(name: string) {
  const plain = name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return ` ${plain.replace(/[^a-z0-9]+/g, " ").trim()} `;
}

// The club behind a name, or null when we don't know it, or when the name matches two clubs
function clubOf(name: string) {
  const text = normalize(name);
  const clubs = CLUB_WORDS.filter((words) => words.some((word) => text.includes(` ${word} `)));

  return clubs.length === 1 ? clubs[0] : null;
}

// Two names of the same club — false in case of doubt: better no score than the score of another match
export function sameClub(first: string, second: string) {
  const club = clubOf(first);
  return club !== null && club === clubOf(second);
}
