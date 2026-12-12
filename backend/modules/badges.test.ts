import { BADGE_IDS, seasonBadges, weekBadges } from "./badges";

describe("BADGE_IDS", () => {
  it("has the 20 badges of the design doc", () => {
    expect(BADGE_IDS).toHaveLength(20);
  });
});

describe("weekBadges", () => {
  const memberIds = ["alex", "julie", "ludo"];
  const eventIds = ["m1", "m2", "m3", "m4", "m5"];
  const zeros = eventIds.map((event) => ({ user: "ludo", event, points: 0 }));

  const result = weekBadges({
    memberIds,
    eventIds,
    predictions: [
      ...eventIds.map((event) => ({ user: "alex", event, points: 2 })),
      { user: "julie", event: "m1", points: 3 },
      ...zeros,
    ],
    seasonPoints: { alex: 10, julie: 3, ludo: 0 },
  });

  it("gives À l'heure to the players who filled the whole grid", () => {
    expect(result.onTime).toEqual(["alex", "ludo"]);
  });

  it("gives Air-ball from 5 predictions at 0", () => {
    expect(result.airBall).toEqual(["ludo"]);
  });

  it("lists who isn't first (no Maillot jaune this season)", () => {
    expect(result.notFirst).toEqual(["julie", "ludo"]);
  });

  it("puts nobody first while nobody scored", () => {
    expect(weekBadges({ memberIds, eventIds, predictions: [], seasonPoints: {} }).notFirst).toEqual(memberIds);
  });
});

describe("seasonBadges", () => {
  const ranking = [
    { userId: "alex", points: 40, rank: 1, isLastPlace: false },
    { userId: "julie", points: 30, rank: 2, isLastPlace: false },
    { userId: "ludo", points: 5, rank: 3, isLastPlace: true },
  ];

  it("crowns the champion, with the badge of the league's grid type", () => {
    const badges = seasonBadges(ranking, "exotique", []);
    expect(badges.champions).toEqual(["alex"]);
    expect(badges.gridTypeBadge).toBe("hipster");
    expect(badges.finishers).toEqual(["alex", "julie", "ludo"]);
    expect(badges.lastPlaces).toEqual(["ludo"]);
  });

  it("gives the Maillot jaune only to a champion who led every week", () => {
    expect(seasonBadges(ranking, "officielle", ["alex"]).yellowJerseys).toEqual(["alex"]);
    expect(seasonBadges(ranking, "officielle", ["julie"]).yellowJerseys).toEqual([]);
  });

  it("has no grid type badge for a sur-mesure league, and no champion at 0 points", () => {
    const empty = [{ userId: "alex", points: 0, rank: 1, isLastPlace: false }];
    expect(seasonBadges(empty, "surmesure", ["alex"])).toMatchObject({ champions: [], gridTypeBadge: null, yellowJerseys: [] });
  });
});
