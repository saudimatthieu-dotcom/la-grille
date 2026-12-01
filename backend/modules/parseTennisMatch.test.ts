import { parseTennisMatch } from "./parseTennisMatch";

describe("parseTennisMatch", () => {
  it("gives the tournament and the two players", () => {
    expect(parseTennisMatch("Brisbane International Tiafoe vs Vukic")).toEqual({
      tournament: "Brisbane International",
      home: "Tiafoe",
      away: "Vukic",
    });
  });

  it("keeps a player name of two words", () => {
    expect(parseTennisMatch("Brisbane International Davidovich Fokina vs Nakashima")).toEqual({
      tournament: "Brisbane International",
      home: "Davidovich Fokina",
      away: "Nakashima",
    });
  });

  it("gives null for an unknown tournament", () => {
    expect(parseTennisMatch("Unknown Open Tiafoe vs Vukic")).toBeNull();
  });

  it("gives null without \" vs \"", () => {
    expect(parseTennisMatch("Brisbane International Tiafoe")).toBeNull();
  });
});
