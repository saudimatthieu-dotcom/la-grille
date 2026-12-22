import {
  firstLock,
  isClosingSoonTime,
  isFirstPointsTime,
  isFreshWeek,
  isNewGridTime,
  isWeekendTime,
  missingPlayers,
  weekKey,
} from "./gamePush";

describe("isFreshWeek", () => {
  // Week 44 of 2026 = Monday 26 October → Sunday 1 November
  it("is news during the 7 days after the week's end", () => {
    expect(isFreshWeek(2026, 44, new Date(2026, 10, 2, 10))).toBe(true);
    expect(isFreshWeek(2026, 44, new Date(2026, 10, 8, 23))).toBe(true);
  });

  it("isn't news any more after that (a backlog caught up late)", () => {
    expect(isFreshWeek(2026, 44, new Date(2026, 10, 9, 0))).toBe(false);
    expect(isFreshWeek(2026, 41, new Date(2026, 10, 4))).toBe(false);
  });
});

describe("weekKey", () => {
  it("joins the season and the week", () => {
    expect(weekKey(2026, 45)).toBe("2026-45");
  });
});

describe("isNewGridTime", () => {
  const monday = new Date(2026, 10, 2); // Monday 2 November 2026, 00:00

  it("waits for Tuesday 8:00 (the grid shows from Tuesday 00:00)", () => {
    expect(isNewGridTime(monday, new Date(2026, 10, 2, 12, 0))).toBe(false);
    expect(isNewGridTime(monday, new Date(2026, 10, 3, 7, 59))).toBe(false);
    expect(isNewGridTime(monday, new Date(2026, 10, 3, 8, 0))).toBe(true);
  });

  it("still sends later in the week (matches picked on Wednesday)", () => {
    expect(isNewGridTime(monday, new Date(2026, 10, 4, 15, 0))).toBe(true);
  });
});

describe("isFirstPointsTime", () => {
  it("is on Friday and Saturday, in the daytime", () => {
    expect(isFirstPointsTime(new Date(2026, 10, 6, 10))).toBe(true);
    expect(isFirstPointsTime(new Date(2026, 10, 7, 20, 59))).toBe(true);
  });

  it("waits for the morning, and is off the other days", () => {
    expect(isFirstPointsTime(new Date(2026, 10, 7, 0, 25))).toBe(false);
    expect(isFirstPointsTime(new Date(2026, 10, 6, 21))).toBe(false);
    expect(isFirstPointsTime(new Date(2026, 10, 5, 12))).toBe(false);
    expect(isFirstPointsTime(new Date(2026, 10, 8, 12))).toBe(false);
  });
});

describe("isWeekendTime", () => {
  it("is on Sunday only, in the daytime", () => {
    expect(isWeekendTime(new Date(2026, 10, 8, 10))).toBe(true);
    expect(isWeekendTime(new Date(2026, 10, 8, 9, 59))).toBe(false);
    expect(isWeekendTime(new Date(2026, 10, 7, 12))).toBe(false);
  });
});

describe("firstLock", () => {
  it("gives the earliest lock", () => {
    const events = [
      { _id: "a", lockAt: new Date(2026, 10, 7, 21) },
      { _id: "b", lockAt: new Date(2026, 10, 6, 18) },
      { _id: "c", lockAt: null },
    ];

    expect(firstLock(events)).toEqual(new Date(2026, 10, 6, 18));
  });

  it("gives null when no match can be predicted", () => {
    expect(firstLock([{ _id: "a" }])).toBeNull();
  });
});

describe("isClosingSoonTime", () => {
  const lock = new Date(2026, 10, 6, 18); // Friday 18:00

  it("is on during the 24 h before the lock", () => {
    expect(isClosingSoonTime(lock, new Date(2026, 10, 5, 17, 59))).toBe(false);
    expect(isClosingSoonTime(lock, new Date(2026, 10, 5, 18, 0))).toBe(true);
    expect(isClosingSoonTime(lock, new Date(2026, 10, 6, 17, 0))).toBe(true);
  });

  it("is off once the first match is locked, and without a lock", () => {
    expect(isClosingSoonTime(lock, new Date(2026, 10, 6, 18, 0))).toBe(false);
    expect(isClosingSoonTime(null, new Date())).toBe(false);
  });
});

describe("missingPlayers", () => {
  const predictions = [
    { user: "thomas", event: "m1" },
    { user: "thomas", event: "m2" },
    { user: "paul", event: "m1" },
  ];

  it("keeps the members with at least one open match left", () => {
    expect(missingPlayers(["thomas", "paul", "lea"], ["m1", "m2"], predictions)).toEqual(["paul", "lea"]);
  });

  it("keeps nobody when there is no open match", () => {
    expect(missingPlayers(["thomas", "paul"], [], predictions)).toEqual([]);
  });
});
