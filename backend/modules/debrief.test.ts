import { buildDebrief } from "./debrief";

// A league of 4: before the week, Alex 30, Julie 20, Thomas 10, Ludo 0
const memberIds = ["alex", "julie", "thomas", "ludo"];
const weekPoints = { alex: 5, julie: 8, thomas: 25, ludo: 12 };
const seasonPoints = { alex: 35, julie: 28, thomas: 35, ludo: 12 };

const events = [
  { id: "m1", sport: "football" },
  { id: "m2", sport: "football" },
  { id: "m3", sport: "basket" },
];

const predictions = [
  // Thomas: a point on every match
  { user: "thomas", event: "m1", points: 3 },
  { user: "thomas", event: "m2", points: 1 },
  { user: "thomas", event: "m3", points: 2 },
  // Julie: 1 of 2 in football, alone in basket with 1 prediction
  { user: "julie", event: "m1", points: 0 },
  { user: "julie", event: "m2", points: 2 },
  { user: "julie", event: "m3", points: 1 },
  // Ludo: one match not scored yet
  { user: "ludo", event: "m1", points: 4 },
  { user: "ludo", event: "m2", points: null },
];

const debrief = buildDebrief({ memberIds, seasonPoints, weekPoints, events, predictions });

describe("buildDebrief", () => {
  it("crowns the best score of the week", () => {
    expect(debrief.champions).toEqual([{ user: "thomas", points: 25, total: 35 }]);
  });

  it("finds the biggest comeback in the season ranking", () => {
    // Thomas: 3rd → 1st (tied with Alex)
    expect(debrief.comeback).toEqual({ user: "thomas", places: 2 });
  });

  it("gives the best rate per sport, with 2 predictions at least", () => {
    expect(debrief.bestBySport).toEqual([{ sport: "football", user: "thomas", correct: 2, total: 2, percent: 100 }]);
  });

  it("lists the perfect weeks: a point on every match", () => {
    expect(debrief.perfect).toEqual([{ user: "thomas" }]);
    expect(debrief.matchCount).toBe(3);
  });

  it("finds the surprise in the bottom half of the ranking", () => {
    // Thomas and Ludo were in the bottom half: Thomas scored more
    expect(debrief.surprise).toEqual({ user: "thomas", points: 25, rank: 1 });
  });

  it("has no champion, comeback nor surprise when nobody scored", () => {
    const empty = buildDebrief({ memberIds, seasonPoints: {}, weekPoints: {}, events, predictions: [] });
    expect(empty.champions).toEqual([]);
    expect(empty.comeback).toBeNull();
    expect(empty.surprise).toBeNull();
    expect(empty.perfect).toEqual([]);
  });

  it("has no surprise in a league of 3", () => {
    const small = buildDebrief({ memberIds: ["alex", "julie", "thomas"], seasonPoints, weekPoints, events, predictions });
    expect(small.surprise).toBeNull();
  });
});
