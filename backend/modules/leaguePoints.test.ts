import mongoose from "mongoose";

import Tactic from "../models/tactics";
import League from "../models/leagues";
import { hasPlayedLastWeek, predictionInLeague, rankingPoints } from "./leaguePoints";
import { buildRanking } from "./ranking";

const predictionId = new mongoose.Types.ObjectId();

const tactic = (kind: string) => new Tactic({ kind, prediction: predictionId });

describe("predictionInLeague", () => {
  it("keeps the raw points without any tactic", () => {
    expect(predictionInLeague([], predictionId, 2, "football")).toEqual({ bonus: null, points: 2 });
  });

  it("applies the Doubleur", () => {
    expect(predictionInLeague([tactic("doubleur")], predictionId, 2, "football")).toEqual({ bonus: "doubleur", points: 4 });
  });

  it("gives 0 for a sabotaged prediction", () => {
    expect(predictionInLeague([tactic("sabotage")], predictionId, 2, "football")).toEqual({ bonus: null, points: 0 });
  });

  it("leaves the points empty while the match isn't scored", () => {
    expect(predictionInLeague([tactic("doubleur")], predictionId, null, "football")).toEqual({ bonus: "doubleur", points: null });
  });
});

describe("rankingPoints", () => {
  const flo = new mongoose.Types.ObjectId();
  const lea = new mongoose.Types.ObjectId();
  const league = (isPublic: boolean) =>
    new League({ name: "Test", code: "TEST01", isPublic, members: [{ user: flo, points: 10 }, { user: lea, points: 12 }] });

  it("leaves this week's points out of a private league until Monday", () => {
    // Léa has overtaken Flo this week: she stays the lanterne rouge until Monday
    const points = rankingPoints(league(false), { [String(lea)]: 5 });
    expect(points).toEqual({ [String(flo)]: 10, [String(lea)]: 7 });

    const members = [flo, lea].map((id) => ({ userId: String(id), username: "" }));
    expect(buildRanking(members, points).find((row) => row.isLastPlace)?.userId).toBe(String(lea));
  });

  it("counts them on Monday, when the new week has no points", () => {
    expect(rankingPoints(league(false), {})).toEqual({ [String(flo)]: 10, [String(lea)]: 12 });
  });

  it("keeps the public league live", () => {
    expect(rankingPoints(league(true), { [String(lea)]: 5 })).toEqual({ [String(flo)]: 10, [String(lea)]: 12 });
  });

  it("never goes below 0", () => {
    expect(rankingPoints(league(false), { [String(flo)]: 11 })[String(flo)]).toBe(0);
  });
});

describe("hasPlayedLastWeek", () => {
  // A Tuesday
  const now = new Date(2026, 11, 22, 12);
  const startedOn = (day: number, seasonStatus = "running") =>
    new League({ name: "Test", code: "TEST01", seasonStatus, seasonStartsAt: new Date(2026, 11, day) });

  it("is false in a season's first week, true from the second", () => {
    expect(hasPlayedLastWeek(startedOn(21), now)).toBe(false);
    expect(hasPlayedLastWeek(startedOn(14), now)).toBe(true);
  });

  it("is false once the season is finished", () => {
    expect(hasPlayedLastWeek(startedOn(7, "finished"), now)).toBe(false);
  });
});
