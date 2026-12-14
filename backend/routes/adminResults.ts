import express from "express";
import mongoose from "mongoose";

import Event from "../models/events";
import { findAdminUser } from "../modules/adminAuth";
import { checkScore } from "../modules/checkScore";
import { MATCH_LENGTH_MS } from "../modules/matchTimes";
import { parseCyclingPodium } from "../modules/parseCyclingPodium";

// The podiums the sports APIs don't give: an admin enters them by hand — mounted on /admin (app.ts)
const router = express.Router();

const PODIUM_SPORTS = ["f1" as const, "cyclisme" as const];

// A race already started and still without a result
function waitingRaces() {
  return { sport: { $in: PODIUM_SPORTS }, status: "scheduled" as const, startsAt: { $lt: new Date() } };
}

// GET /admin/results/:token — the races waiting for a podium, newest first
router.get("/results/:token", (req, res) => {
  findAdminUser(req.params.token).then((admin) => {
    if (!admin) {
      res.json({ result: false, error: "Forbidden" });
      return;
    }

    Event.find(waitingRaces())
      .sort({ startsAt: -1 })
      .limit(20)
      .then((events) => {
        res.json({ result: true, events });
      });
  });
});

// PUT /admin/results/:eventId — saves the podium: { token, podium: [1st, 2nd, 3rd] }.
// The points are given at the next call of /admin/score
router.put("/results/:eventId", (req, res) => {
  findAdminUser(req.body.token).then((admin) => {
    if (!admin) {
      res.json({ result: false, error: "Forbidden" });
      return;
    }

    const names: string[] = Array.isArray(req.body.podium) ? req.body.podium.map(String) : [];

    if (names.length !== 3 || !mongoose.isValidObjectId(req.params.eventId)) {
      res.json({ result: false, error: "Missing or empty fields" });
      return;
    }

    // Only a waiting race: a result already scored is never changed
    Event.findOne({ _id: req.params.eventId, ...waitingRaces() }).then((event) => {
      if (!event) {
        res.json({ result: false, error: "Race not found or already has a result" });
        return;
      }

      const rows = names.map((name, index) => ({ strPlayer: name.trim(), intPosition: String(index + 1) }));
      // Same spelling rule as the API results: the list's spelling wins, so the points match
      const podium = parseCyclingPodium(rows, event.participants.map((participant) => participant.name ?? ""));

      if (!podium || new Set(podium).size !== 3) {
        res.json({ result: false, error: "The podium needs 3 different riders" });
        return;
      }

      event.status = "finished";
      event.result = { podium };
      event.save().then(() => {
        res.json({ result: true, podium });
      });
    });
  });
});

// The scores the sports APIs don't give (handball, a status they never close…): an admin enters them by hand

// The sports whose result is a score: not the podium races, not tennis (its result is a winner)
const NOT_SCORE_SPORTS = [...PODIUM_SPORTS, "tennis" as const];

// A team match already played and still without a result
function waitingMatches() {
  return {
    sport: { $nin: NOT_SCORE_SPORTS },
    status: "scheduled" as const,
    startsAt: { $lt: new Date(Date.now() - MATCH_LENGTH_MS) },
  };
}

// GET /admin/scores/:token — the team matches waiting for a score, oldest first
router.get("/scores/:token", (req, res) => {
  findAdminUser(req.params.token).then((admin) => {
    if (!admin) {
      res.json({ result: false, error: "Forbidden" });
      return;
    }

    Event.find(waitingMatches())
      .sort({ startsAt: 1 })
      .limit(50)
      .then((events) => {
        res.json({ result: true, events });
      });
  });
});

// PUT /admin/scores/:eventId — saves the score: { token, homeScore, awayScore }, or { token, cancelled: true }.
// The points are given at the next call of /admin/score
router.put("/scores/:eventId", (req, res) => {
  findAdminUser(req.body.token).then((admin) => {
    if (!admin) {
      res.json({ result: false, error: "Forbidden" });
      return;
    }

    const input = checkScore(req.body);

    if (!input || !mongoose.isValidObjectId(req.params.eventId)) {
      res.json({ result: false, error: "Missing or empty fields" });
      return;
    }

    // Only a waiting match: a result already scored is never changed
    Event.findOne({ _id: req.params.eventId, ...waitingMatches() }).then((event) => {
      if (!event) {
        res.json({ result: false, error: "Match not found or already has a result" });
        return;
      }

      if (input.kind === "cancelled") {
        event.status = "cancelled";
      } else {
        event.status = "finished";
        event.result = { homeScore: input.homeScore, awayScore: input.awayScore };
      }

      event.save().then(() => {
        res.json({ result: true });
      });
    });
  });
});

export default router;
