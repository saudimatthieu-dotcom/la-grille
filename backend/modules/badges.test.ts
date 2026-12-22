import { THESPORTSDB_COMPETITIONS } from "../config/competitions";
import { BADGE_IDS, perfectCounters, seasonBadges, seasonWeekBadges, weekBadges, WOMENS_FOOTBALL_COMPETITIONS } from "./badges";

describe("BADGE_IDS", () => {
  it("has the 28 badges of the design docs", () => {
    expect(BADGE_IDS).toHaveLength(28);
  });
});

describe("weekBadges", () => {
  const memberIds = ["alex", "julie", "ludo"];
  const eventIds = ["m1", "m2", "m3", "m4", "m5", "m6", "m7"];
  const zeros = eventIds.map((event) => ({ user: "ludo", event, points: 0 }));

  const result = weekBadges({
    memberIds,
    eventIds,
    tennisIds: ["m1", "m2", "m3"],
    predictions: [
      ...eventIds.map((event) => ({ user: "alex", event, points: 2 })),
      { user: "julie", event: "m1", points: 2 },
      ...zeros,
    ],
    seasonPoints: { alex: 10, julie: 3, ludo: 0 },
  });

  it("gives À l'heure to the players who filled the whole grid", () => {
    expect(result.onTime).toEqual(["alex", "ludo"]);
  });

  it("gives Air-ball from 7 predictions at 0", () => {
    expect(result.airBall).toEqual(["ludo"]);

    const six = weekBadges({ memberIds, eventIds, tennisIds: [], predictions: zeros.slice(0, 6), seasonPoints: {} });
    expect(six.airBall).toEqual([]);
  });

  it("gives Grand Chelem for every tennis match right, from 3 matches", () => {
    expect(result.grandSlam).toEqual(["alex"]);

    const two = weekBadges({
      memberIds,
      eventIds,
      tennisIds: ["m1", "m2"],
      predictions: eventIds.map((event) => ({ user: "alex", event, points: 2 })),
      seasonPoints: {},
    });
    expect(two.grandSlam).toEqual([]);
  });

  it("lists who isn't first (no Maillot jaune this season)", () => {
    expect(result.notFirst).toEqual(["julie", "ludo"]);
  });

  it("puts nobody first while nobody scored", () => {
    expect(weekBadges({ memberIds, eventIds, tennisIds: [], predictions: [], seasonPoints: {} }).notFirst).toEqual(memberIds);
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

describe("seasonWeekBadges", () => {
  const memberIds = ["alex", "julie"];

  it("gives Maillot vert to who won the most weeks, not the most points", () => {
    const { greenJerseys } = seasonWeekBadges(memberIds, [
      { points: { alex: 3, julie: 2 }, onTime: [] },
      { points: { alex: 3, julie: 2 }, onTime: [] },
      { points: { alex: 0, julie: 20 }, onTime: [] },
    ]);
    expect(greenJerseys).toEqual(["alex"]);
  });

  it("gives À l'heure only when every week's grid was filled", () => {
    const { onTime } = seasonWeekBadges(memberIds, [
      { points: {}, onTime: ["alex", "julie"] },
      { points: {}, onTime: ["julie"] },
    ]);
    expect(onTime).toEqual(["julie"]);
  });

  it("gives nothing without a week played, or without a point", () => {
    expect(seasonWeekBadges(memberIds, [])).toEqual({ onTime: [], greenJerseys: [] });
    expect(seasonWeekBadges(memberIds, [{ points: {}, onTime: [] }]).greenJerseys).toEqual([]);
  });
});

describe("perfectCounters", () => {
  it("counts a women's football match for Footeux and Marinette", () => {
    expect(perfectCounters("football", "Women's Super League")).toEqual(["football", "womensFootball"]);
    expect(perfectCounters("football", "Ligue 1")).toEqual(["football"]);
  });

  it("knows hockey, handball and NFL, and leaves out the sports without a counter", () => {
    expect(["hockey", "handball", "americanfootball"].flatMap((sport) => perfectCounters(sport, ""))).toHaveLength(3);
    expect(perfectCounters("tennis", "ATP")).toEqual([]);
  });

  it("only uses competitions that are really imported", () => {
    const imported = THESPORTSDB_COMPETITIONS.filter((item) => item.sport === "football").map((item) => item.competition);
    expect(WOMENS_FOOTBALL_COMPETITIONS.every((name) => imported.includes(name))).toBe(true);
  });
});
