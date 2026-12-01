import { parseTennisWinner } from "./parseTennisWinner";

describe("parseTennisWinner", () => {
  const players = ["Zverev", "Alcaraz"];

  it("gives the player who beat the other", () => {
    expect(parseTennisWinner("Alcaraz  beat Zverev  2-0\r\nAlcaraz : 6 7   \r\nZverev : 2 6", players)).toBe("Alcaraz");
  });

  it("gives null for a name that isn't in the match", () => {
    expect(parseTennisWinner("Sinner beat Zverev 2-0", players)).toBeNull();
  });

  it("gives null without a winner line", () => {
    expect(parseTennisWinner("", players)).toBeNull();
  });
});
