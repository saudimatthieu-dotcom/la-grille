import { firstGridMonday, getSeason, getWeek, getWeekStart, gridOpensAt, isGridOpen, previousWeek } from "./getWeek";

describe("getWeek and getSeason", () => {
  it("gives the week and the season of an ordinary day", () => {
    // Monday 5 Oct 2026
    expect(getWeek(new Date(2026, 9, 5))).toBe(41);
    expect(getSeason(new Date(2026, 9, 5))).toBe(2026);
  });

  it("files 1-3 January 2027 under week 53 of the 2026 season", () => {
    expect(getWeek(new Date(2027, 0, 1))).toBe(53);
    expect(getSeason(new Date(2027, 0, 1))).toBe(2026);
    expect(getSeason(new Date(2027, 0, 3))).toBe(2026);
  });

  it("starts the 2027 season on Monday 4 January", () => {
    expect(getWeek(new Date(2027, 0, 4))).toBe(1);
    expect(getSeason(new Date(2027, 0, 4))).toBe(2027);
  });

  it("files the last days of December under week 1 of the next season", () => {
    // Monday 29 Dec 2025 is in week 1 of 2026
    expect(getWeek(new Date(2025, 11, 29))).toBe(1);
    expect(getSeason(new Date(2025, 11, 29))).toBe(2026);
  });
});

describe("getWeekStart", () => {
  it("gives the Monday of a week", () => {
    expect(getWeekStart(2026, 41)).toEqual(new Date(2026, 9, 5));
  });

  it("finds the Mondays that are in the year before", () => {
    expect(getWeekStart(2026, 1)).toEqual(new Date(2025, 11, 29));
    expect(getWeekStart(2026, 53)).toEqual(new Date(2026, 11, 28));
  });

  it("is the reverse of getSeason + getWeek", () => {
    const monday = getWeekStart(2027, 10);
    expect(getSeason(monday)).toBe(2027);
    expect(getWeek(monday)).toBe(10);
  });
});

// Week of Monday 14 December 2026
describe("the Tuesday grid", () => {
  it("opens on Tuesday 00:00", () => {
    expect(gridOpensAt(new Date(2026, 11, 14))).toEqual(new Date(2026, 11, 15));
  });

  it("is hidden all Monday, then open until Sunday night", () => {
    expect(isGridOpen(new Date(2026, 11, 14, 0, 0))).toBe(false);
    expect(isGridOpen(new Date(2026, 11, 14, 23, 59))).toBe(false);
    expect(isGridOpen(new Date(2026, 11, 15, 0, 0))).toBe(true);
    expect(isGridOpen(new Date(2026, 11, 20, 23, 59))).toBe(true);
  });
});

describe("firstGridMonday", () => {
  it("plays this week's grid when created on a Monday", () => {
    expect(firstGridMonday(new Date(2026, 11, 14, 18))).toEqual(new Date(2026, 11, 14));
  });

  it("waits for next week's grid from Tuesday on", () => {
    expect(firstGridMonday(new Date(2026, 11, 15, 0, 1))).toEqual(new Date(2026, 11, 21));
    expect(firstGridMonday(new Date(2026, 11, 20, 22))).toEqual(new Date(2026, 11, 21));
  });

  it("crosses the end of the year", () => {
    // Wednesday 30 December 2026 → Monday 4 January 2027
    expect(firstGridMonday(new Date(2026, 11, 30))).toEqual(new Date(2027, 0, 4));
  });
});

describe("previousWeek", () => {
  it("gives the week before, also across the new year", () => {
    expect(previousWeek(new Date(2026, 11, 22))).toEqual({ season: 2026, week: 51 });
    // Mon 4 Jan 2027 is week 1 of 2027: the week before is week 53 of 2026
    expect(previousWeek(new Date(2027, 0, 4))).toEqual({ season: 2026, week: 53 });
  });
});
