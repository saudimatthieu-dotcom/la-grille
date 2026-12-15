// "0 pt", "1 pt", "12 pts": French only takes the plural from 2
export function formatPoints(points: number) {
  return `${points} pt${points > 1 ? "s" : ""}`;
}
