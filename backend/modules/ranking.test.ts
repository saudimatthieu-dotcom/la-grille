import { buildRanking, rankChange } from "./ranking";

describe("rankChange", () => {
  it("is positive when I climbed thanks to this week's points", () => {
    // Before this week: a 5, b 8 (I was 2nd). Now: a 11, b 9 (1st)
    expect(rankChange("a", { a: 11, b: 9 }, { a: 6, b: 1 })).toBe(1);
  });

  it("is negative when I lost a place", () => {
    expect(rankChange("b", { a: 11, b: 9 }, { a: 6, b: 1 })).toBe(-1);
  });

  it("is 0 when nothing moved, or when nobody has played yet", () => {
    expect(rankChange("a", { a: 12, b: 4 }, { a: 2, b: 1 })).toBe(0);
    expect(rankChange("a", { a: 0, b: 0 }, {})).toBe(0);
  });
});

const members = [
  { userId: "a", username: "Alice" },
  { userId: "b", username: "Bob" },
  { userId: "c", username: "Chloé" },
];

describe("buildRanking", () => {
  it("sorts from most to fewest points", () => {
    const ranking = buildRanking(members, { a: 2, b: 7, c: 4 });
    expect(ranking.map((row) => row.username)).toEqual(["Bob", "Chloé", "Alice"]);
    expect(ranking.map((row) => row.rank)).toEqual([1, 2, 3]);
  });

  it("gives the crown to the leader and the lanterne rouge to the last", () => {
    const ranking = buildRanking(members, { a: 2, b: 7, c: 4 });
    expect(ranking[0].isLeader).toBe(true);
    expect(ranking[2].isLastPlace).toBe(true);
    expect(ranking[1].isLeader || ranking[1].isLastPlace).toBe(false);
  });

  it("gives the same rank to tied players", () => {
    const ranking = buildRanking(members, { a: 5, b: 5, c: 1 });
    expect(ranking.map((row) => row.rank)).toEqual([1, 1, 3]);
  });

  it("gives no crown and no lanterne rouge when everyone is tied", () => {
    const ranking = buildRanking(members, {});
    expect(ranking.every((row) => row.points === 0 && row.rank === 1)).toBe(true);
    expect(ranking.some((row) => row.isLeader || row.isLastPlace)).toBe(false);
  });

  it("can have two lanternes rouges when they are tied last", () => {
    const ranking = buildRanking(members, { a: 1, b: 9, c: 1 });
    expect(ranking.filter((row) => row.isLastPlace)).toHaveLength(2);
  });
});
