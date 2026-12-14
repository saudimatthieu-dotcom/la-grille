import { checkScore } from "./checkScore";

describe("checkScore", () => {
  it("gives the score of two whole numbers", () => {
    expect(checkScore({ homeScore: 26, awayScore: 37 })).toEqual({ kind: "score", homeScore: 26, awayScore: 37 });
  });

  it("accepts a 0-0", () => {
    expect(checkScore({ homeScore: 0, awayScore: 0 })).toEqual({ kind: "score", homeScore: 0, awayScore: 0 });
  });

  it("gives a cancel", () => {
    expect(checkScore({ cancelled: true })).toEqual({ kind: "cancelled" });
  });

  it("refuses a negative score", () => {
    expect(checkScore({ homeScore: -1, awayScore: 2 })).toBeNull();
  });

  it("refuses a decimal score", () => {
    expect(checkScore({ homeScore: 1.5, awayScore: 2 })).toBeNull();
  });

  it("refuses a score sent as text", () => {
    expect(checkScore({ homeScore: "3", awayScore: 2 })).toBeNull();
  });

  it("refuses a missing score", () => {
    expect(checkScore({ homeScore: 3 })).toBeNull();
  });

  it("refuses a cancel that isn't true", () => {
    expect(checkScore({ cancelled: "yes" })).toBeNull();
  });
});
