import express from "express";
import mongoose from "mongoose";

import Debrief from "../models/debriefs";
import User from "../models/users";
import { findPlayerLeague } from "../modules/publicLeague";

// The Debrief tab of a private league: its last week, worked out on Monday (modules/debrief.ts) — mounted on /debriefs
const router = express.Router();

type UserRef = { user?: mongoose.Types.ObjectId | null };

// GET /debriefs/:leagueId/:token — the league's latest Debrief (null: no week scored yet)
router.get("/:leagueId/:token", (req, res) => {
  if (!mongoose.isValidObjectId(req.params.leagueId)) {
    res.json({ result: false, error: "Invalid league id" });
    return;
  }

  User.findOne({ token: req.params.token }).then((me) => {
    if (!me) {
      res.json({ result: false, error: "User not found" });
      return;
    }

    findPlayerLeague(req.params.leagueId, me._id).then((league) => {
      if (!league) {
        res.json({ result: false, error: "Not a member of this league" });
        return;
      }

      if (league.isPublic) {
        res.json({ result: false, error: "No Debrief in the public league" });
        return;
      }

      Debrief.findOne({ league: league._id })
        .sort({ season: -1, week: -1 })
        .then((debrief) => {
          if (!debrief) {
            res.json({ result: true, debrief: null });
            return;
          }

          // Names and avatars read now: a player who changed them shows up as they are today
          const rows: UserRef[] = [
            ...debrief.champions,
            ...debrief.bestBySport,
            ...debrief.perfect,
            ...(debrief.comeback ? [debrief.comeback] : []),
            ...(debrief.surprise ? [debrief.surprise] : []),
          ];

          User.find({ _id: { $in: rows.map((row) => row.user) } }, "username avatar").then((users) => {
            // A deleted account keeps its place, without its name
            const playerOf = (row: UserRef) => {
              const user = users.find((item) => row.user && item._id.equals(row.user));
              return { username: user?.username ?? "Ancien joueur", avatar: user?.avatar ?? null };
            };

            res.json({
              result: true,
              debrief: {
                season: debrief.season,
                week: debrief.week,
                gridId: debrief.grid,
                matchCount: debrief.matchCount,
                // total: null on the Debriefs saved before it was kept
                champions: debrief.champions.map((row) => ({ ...playerOf(row), points: row.points, total: row.total ?? null })),
                comeback: debrief.comeback ? { ...playerOf(debrief.comeback), places: debrief.comeback.places } : null,
                bestBySport: debrief.bestBySport.map((row) => ({
                  ...playerOf(row),
                  sport: row.sport,
                  percent: row.percent,
                  correct: row.correct,
                  total: row.total,
                })),
                perfect: debrief.perfect.map((row) => playerOf(row)),
                surprise: debrief.surprise
                  ? { ...playerOf(debrief.surprise), points: debrief.surprise.points, rank: debrief.surprise.rank }
                  : null,
              },
            });
          });
        });
    });
  });
});

export default router;
