import { formatDeletionDay, leagueDeletesAt } from "./deleteLeague";

describe("leagueDeletesAt", () => {
  it("is 7 days after the season closed", () => {
    const deletesAt = leagueDeletesAt({ seasonStatus: "finished", seasonFinishedAt: new Date(2026, 11, 14, 10) });

    expect(deletesAt).toEqual(new Date(2026, 11, 21, 10));
  });

  it("waits for its date: a league closed before the rule has none yet", () => {
    expect(leagueDeletesAt({ seasonStatus: "finished", seasonFinishedAt: null })).toBeNull();
  });

  it("never deletes a running league nor the public one", () => {
    expect(leagueDeletesAt({ seasonStatus: "running", seasonFinishedAt: new Date(2026, 11, 7) })).toBeNull();
    expect(leagueDeletesAt({ isPublic: true, seasonStatus: "finished", seasonFinishedAt: new Date(2026, 11, 7) })).toBeNull();
  });
});

describe("formatDeletionDay", () => {
  it("gives the day in French", () => {
    expect(formatDeletionDay(new Date(2026, 11, 21))).toBe("lundi 21 décembre");
  });
});
