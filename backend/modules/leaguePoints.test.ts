import mongoose from "mongoose";

import Tactic from "../models/tactics";
import { predictionInLeague } from "./leaguePoints";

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
