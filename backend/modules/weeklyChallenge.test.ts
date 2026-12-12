import { formatChallengeWinner } from "./weeklyChallenge";

describe("formatChallengeWinner", () => {
  it("names the best score of the week", () => {
    const ranking = [
      { username: "Julie", points: 42, rank: 1 },
      { username: "Paul", points: 30, rank: 2 },
    ];
    expect(formatChallengeWinner(50, ranking)).toBe("🏆 Défi de la semaine 50 : Julie l'emporte avec 42 pts !");
  });

  it("shares the win between tied players", () => {
    const ranking = [
      { username: "Julie", points: 42, rank: 1 },
      { username: "Paul", points: 42, rank: 1 },
      { username: "Léa", points: 42, rank: 1 },
      { username: "Max", points: 10, rank: 4 },
    ];
    expect(formatChallengeWinner(50, ranking)).toBe("🏆 Défi de la semaine 50 : Julie, Paul et Léa l'emportent avec 42 pts !");
  });

  it("has no winner when nobody scored", () => {
    expect(formatChallengeWinner(50, [{ username: "Julie", points: 0, rank: 1 }])).toBeNull();
  });
});
