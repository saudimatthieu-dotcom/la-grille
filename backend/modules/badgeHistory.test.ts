import { cinephileAwards, leadersEveryWeek, mergeBadges, scoringAwards, tallyAwards } from "./badgeHistory";
import { maxPoints } from "./scoring";

const day = (n: number) => new Date(2026, 9, n);

describe("tallyAwards", () => {
  it("counts each badge per player and keeps the first date", () => {
    const byUser = tallyAwards([
      { user: "a", id: "champion", at: day(10) },
      { user: "a", id: "champion", at: day(3) },
      { user: "b", id: "finisher", at: day(5) },
    ]);

    expect(byUser.get("a")?.get("champion")).toEqual({ id: "champion", count: 2, firstAt: day(3) });
    expect(byUser.get("b")?.get("finisher")).toEqual({ id: "finisher", count: 1, firstAt: day(5) });
  });
});

describe("mergeBadges", () => {
  it("keeps the bigger count and the first date, and adds the new badges", () => {
    const merged = mergeBadges(
      [{ id: "champion", count: 1, firstAt: day(20) }],
      [
        { id: "champion", count: 3, firstAt: day(2) },
        { id: "bolide", count: 1, firstAt: day(4) },
      ]
    );

    expect(merged).toEqual([
      { id: "champion", count: 3, firstAt: day(2) },
      { id: "bolide", count: 1, firstAt: day(4) },
    ]);
  });

  it("changes nothing when run twice", () => {
    const computed = [{ id: "traitre", count: 2, firstAt: day(1) }];
    const once = mergeBadges([], computed);

    expect(mergeBadges(once, computed)).toEqual(once);
  });
});

describe("scoringAwards", () => {
  const perfect = (sport: string) => maxPoints(sport);

  it("gives Bolide for each perfect F1 podium, once per match even in several leagues", () => {
    const { awards } = scoringAwards([
      { user: "a", event: "e1", sport: "f1", competition: "", points: perfect("f1"), bonusGain: 0, at: day(1) },
      { user: "a", event: "e1", sport: "f1", competition: "", points: perfect("f1"), bonusGain: 0, at: day(1) },
      { user: "a", event: "e2", sport: "f1", competition: "", points: perfect("f1"), bonusGain: 0, at: day(8) },
      { user: "b", event: "e2", sport: "f1", competition: "", points: 1, bonusGain: 0, at: day(8) },
    ]);

    expect(awards).toEqual([
      { user: "a", id: "bolide", at: day(1) },
      { user: "a", id: "bolide", at: day(8) },
    ]);
  });

  it("gives Footeux on the 15th perfect football prediction", () => {
    const rows = Array.from({ length: 16 }, (_, index) => ({
      user: "a",
      event: `e${index}`,
      sport: "football",
      competition: "Ligue 1",
      points: perfect("football"),
      bonusGain: 0,
      at: day(index + 1),
    }));

    const { awards, perfectCounts } = scoringAwards(rows);

    expect(awards).toEqual([{ user: "a", id: "footeux", at: day(15) }]);
    expect(perfectCounts).toEqual({ a: { football: 16 } });
  });

  it("gives Opti' once 30 points came from bonuses", () => {
    const { awards, bonusPoints } = scoringAwards([
      { user: "a", event: "e1", sport: "football", competition: "", points: 0, bonusGain: 20, at: day(1) },
      { user: "a", event: "e2", sport: "football", competition: "", points: 0, bonusGain: 15, at: day(2) },
      { user: "a", event: "e3", sport: "football", competition: "", points: 0, bonusGain: 5, at: day(3) },
    ]);

    expect(awards).toEqual([{ user: "a", id: "opti", at: day(2) }]);
    expect(bonusPoints).toEqual({ a: 40 });
  });
});

describe("cinephileAwards", () => {
  it("gives Le cinéphile on the 15th ad", () => {
    const dates = Array.from({ length: 15 }, (_, index) => day(15 - index));

    expect(cinephileAwards({ a: dates, b: dates.slice(0, 14) })).toEqual([{ user: "a", id: "le-cinephile", at: day(15) }]);
  });
});

describe("leadersEveryWeek", () => {
  it("keeps only who was first at the end of every week", () => {
    const { leaders, totals } = leadersEveryWeek(
      ["a", "b"],
      [
        { points: { a: 5, b: 5 }, counted: true },
        { points: { a: 3, b: 4 }, counted: true },
        { points: { a: 0, b: 1 }, counted: true },
      ]
    );

    // Tied the 1st week, then b ahead: b led every week, a didn't
    expect(leaders).toEqual(["b"]);
    expect(totals).toEqual({ a: 8, b: 10 });
  });

  it("nobody leads with 0 points, and the weeks before the season only add points", () => {
    expect(leadersEveryWeek(["a", "b"], [{ points: {}, counted: true }]).leaders).toEqual([]);

    const { leaders } = leadersEveryWeek(
      ["a", "b"],
      [
        { points: { a: 0, b: 9 }, counted: false },
        { points: { a: 5, b: 0 }, counted: true },
      ]
    );
    expect(leaders).toEqual(["b"]);
  });
});
