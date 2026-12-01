import { formatRecap, isWeekDone } from "./weeklyRecap";

describe("isWeekDone", () => {
  const weekEnd = new Date("2027-01-11T00:00:00Z");
  const after = new Date("2027-01-11T10:00:00Z");
  const picked = { _id: "a", status: "finished" };
  const unpicked = { _id: "b", status: "scheduled" };

  it("closes the week when every picked match is over", () => {
    expect(isWeekDone(weekEnd, [picked, { _id: "c", status: "cancelled" }], ["a", "c"], after)).toBe(true);
  });

  it("is not blocked by a match nobody picked that never got a result", () => {
    expect(isWeekDone(weekEnd, [picked, unpicked], ["a"], after)).toBe(true);
  });

  it("waits for a picked match without a result", () => {
    expect(isWeekDone(weekEnd, [picked, unpicked], ["a", "b"], after)).toBe(false);
  });

  it("waits for the end of the week", () => {
    expect(isWeekDone(weekEnd, [picked], ["a"], new Date("2027-01-10T23:00:00Z"))).toBe(false);
  });
});

describe("formatRecap", () => {
  it("lists the players of the week, best first", () => {
    const ranking = [
      { username: "Thomas", points: 12 },
      { username: "Paul", points: 8 },
      { username: "Léa", points: 0 },
    ];
    expect(formatRecap(41, ranking)).toBe("📊 Semaine 41 : Thomas 12 pts, Paul 8 pts, Léa 0 pts");
  });

  it("stops after 10 players", () => {
    const ranking = Array.from({ length: 12 }, (_, index) => ({ username: `J${index + 1}`, points: 12 - index }));
    const text = formatRecap(41, ranking);

    expect(text).toContain("J10 3 pts");
    expect(text).not.toContain("J11");
    expect(text.endsWith(", …")).toBe(true);
  });
});
