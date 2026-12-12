import { buildWeeklyEvents } from "./weeklyEvents";

const usernames = { a: "Julie", b: "Alex", c: "José", d: "Thomas" };
const memberIds = ["a", "b", "c", "d"];

describe("buildWeeklyEvents", () => {
  it("announces a new leader and a fall", () => {
    // Before: c 30, d 20, b 15, a 10 — this week a +25, b +10: a passes everyone, d goes from 2nd to 4th
    const events = buildWeeklyEvents({
      memberIds,
      seasonPoints: { a: 35, b: 25, c: 30, d: 20 },
      weekPoints: { a: 25, b: 10, c: 0, d: 0 },
      usernames,
    });

    expect(events).toEqual([
      expect.objectContaining({ kind: "leader", user: "a", title: "Julie passe en tête !", detail: "+25 pts cette semaine" }),
      expect.objectContaining({ kind: "fall", user: "d", detail: "-2 places au classement" }),
    ]);
  });

  it("says when someone falls 2 places or more", () => {
    // Before: c 30, a 20, b 15, d 10 — after: a 40, b 35, d 31, c 30 → c from 1st to 4th
    const events = buildWeeklyEvents({
      memberIds,
      seasonPoints: { a: 40, b: 35, c: 30, d: 31 },
      weekPoints: { a: 20, b: 20, c: 0, d: 21 },
      usernames,
    });

    const fall = events.find((event) => event.kind === "fall");
    expect(fall).toEqual(
      expect.objectContaining({ user: "c", title: "Sale semaine pour José…", detail: "-3 places au classement" })
    );
    expect(fall?.text).toBe("📉 Sale semaine pour José… -3 places au classement");
  });

  it("gives the climb to the better week when two players gain as many places", () => {
    // Same week as above: b and d both gain 1 place, d scored 21 and b 20
    const events = buildWeeklyEvents({
      memberIds,
      seasonPoints: { a: 40, b: 35, c: 30, d: 31 },
      weekPoints: { a: 20, b: 20, c: 0, d: 21 },
      usernames,
    });

    expect(events.find((event) => event.kind === "rise")?.detail).toBe("Thomas gagne 1 place et se retrouve 3e");
  });

  it("stays quiet when the leader keeps the lead and nobody moves", () => {
    const events = buildWeeklyEvents({
      memberIds,
      seasonPoints: { a: 40, b: 30, c: 20, d: 10 },
      weekPoints: { a: 5, b: 5, c: 5, d: 5 },
      usernames,
    });

    expect(events).toEqual([]);
  });

  it("only announces the leader in the season's first week (everyone was at 0)", () => {
    const events = buildWeeklyEvents({
      memberIds,
      seasonPoints: { a: 12, b: 8, c: 0, d: 3 },
      weekPoints: { a: 12, b: 8, c: 0, d: 3 },
      usernames,
    });

    expect(events.map((event) => event.kind)).toEqual(["leader"]);
  });

  it("announces no leader when two players share the top", () => {
    const events = buildWeeklyEvents({
      memberIds: ["a", "b"],
      seasonPoints: { a: 10, b: 10 },
      weekPoints: { a: 10, b: 10 },
      usernames,
    });

    expect(events).toEqual([]);
  });

  it("says 'en tête' for a climb to a shared first place", () => {
    // Before: c 20, a 10, b 5, d 0 — after: c 20, b 20 (tied first), a 10, d 0
    const events = buildWeeklyEvents({
      memberIds,
      seasonPoints: { a: 10, b: 20, c: 20, d: 0 },
      weekPoints: { a: 0, b: 15, c: 0, d: 0 },
      usernames,
    });

    expect(events.find((event) => event.kind === "rise")?.detail).toBe("Alex gagne 2 places et se retrouve en tête");
  });
});
