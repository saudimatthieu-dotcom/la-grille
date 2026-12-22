import express from "express";
import mongoose from "mongoose";
import uid2 from "uid2";

import Event from "../models/events";
import Grid from "../models/grids";
import League from "../models/leagues";
import Message from "../models/messages";
import Prediction from "../models/predictions";
import User from "../models/users";
import { checkBody } from "../modules/checkBody";
import { findBannedWord } from "../modules/moderation";
import { PRIVATE_CATEGORIES } from "../config/bannedWords";
import { firstGridMonday, getSeason, getWeek, isGridOpen, previousWeek } from "../modules/getWeek";
import { leagueEvents } from "../modules/selections";
import { awardBadge } from "../modules/badges";
import { canCreateLeague, FREE_LEAGUE_MAX_MEMBERS, FREE_MAX_CREATED_LEAGUES, isVip } from "../modules/vip";
import { canPredict, MAX_SEASON_WEEKS, MIN_SEASON_WEEKS, seasonLength, warmUpText } from "../modules/seasons";
import { getWeekPoints, hasPlayedLastWeek, rankingPoints } from "../modules/leaguePoints";
import { rankChange } from "../modules/ranking";
import { deleteLeagueData, leaveLeagueData } from "../modules/deleteLeague";

const router = express.Router();

// POST /leagues — create
router.post("/", (req, res) => {
  if (!checkBody(req.body, ["token", "name", "gridType"])) {
    res.json({ result: false, error: "Missing or empty fields" });
    return;
  }

  const gridTypes = ["officielle", "classique", "exotique", "surmesure"];

  if (!gridTypes.includes(req.body.gridType)) {
    res.json({ result: false, error: "Invalid grid type" });
    return;
  }

  // A private league's name: only its members see it, so the friends' chambrage rules apply
  if (findBannedWord(String(req.body.name), PRIVATE_CATEGORIES)) {
    res.json({ result: false, error: "League name contains forbidden words" });
    return;
  }

  User.findOne({ token: req.body.token }).then((user) => {
    if (!user) {
      res.json({ result: false, error: "User not found" });
      return;
    }

    // Sur-mesure: the owner picks the matches every week — a VIP feature
    if (req.body.gridType === "surmesure" && !isVip(user)) {
      res.json({ result: false, error: "The sur-mesure grid is for VIP members" });
      return;
    }

    // 6 weeks — a VIP creator chooses 4 to 30
    const seasonWeeks = seasonLength(req.body.seasonWeeks, isVip(user));

    if (seasonWeeks === null) {
      res.json({ result: false, error: `A season lasts ${MIN_SEASON_WEEKS} to ${MAX_SEASON_WEEKS} weeks` });
      return;
    }

    League.countDocuments({ owner: user._id, isPublic: { $ne: true } }).then((created) => {
      // In French: the screen shows it as it is
      if (!canCreateLeague(user, created)) {
        res.json({
          result: false,
          error: `Sans le Pass VIP, tu peux créer ${FREE_MAX_CREATED_LEAGUES} ligues maximum. Tu peux toujours en rejoindre d'autres.`,
        });
        return;
      }

      const newLeague = new League({
        name: req.body.name,
        code: uid2(6).toUpperCase(),
        gridType: req.body.gridType,
        owner: user._id,
        members: [{ user: user._id }],
        // The first season starts with the next grid: this week's if created on a Monday, otherwise next week's
        seasonWeeks,
        seasonStartsAt: firstGridMonday(new Date()),
      });

      newLeague.save().then((newDoc) => {
        // El professor: a créé une ligue
        awardBadge([user._id], "el-professor").catch((error) => console.log("Badge failed:", error));

        // The chat opens on the warm-up message, until the first grid
        const text = warmUpText(newDoc.seasonStartsAt as Date);
        new Message({ league: newDoc._id, type: "system", text, meta: { kind: "warmup" } })
          .save()
          .then(() => res.json({ result: true, league: newDoc }));
      });
    });
  });
});

// POST /leagues/join — join
router.post("/join", (req, res) => {
  if (!checkBody(req.body, ["token", "code"])) {
    res.json({ result: false, error: "Missing or empty fields" });
    return;
  }

  User.findOne({ token: req.body.token }).then((user) => {
    if (!user) {
      res.json({ result: false, error: "User not found" });
      return;
    }

    League.findOne({ code: req.body.code.toUpperCase() }).then((league) => {
      if (!league) {
        res.json({ result: false, error: "Invalid code" });
        return;
      }

      const isMember = league.members.some((member) => member.user?.equals(user._id));

      if (isMember) {
        res.json({ result: false, error: "Already a member of this league" });
        return;
      }

      // Full: a private league whose owner isn't VIP stops at FREE_LEAGUE_MAX_MEMBERS players
      User.findById(league.owner).then((owner) => {
        const isFull =
          !league.isPublic && league.members.length >= FREE_LEAGUE_MAX_MEMBERS && !(owner && isVip(owner));

        if (isFull) {
          res.json({ result: false, error: "This league is full" });
          return;
        }

        league.members.push({ user: user._id });

        league.save().then((updatedLeague) => {
          res.json({ result: true, league: updatedLeague });
        });
      });
    });
  });
});

// GET /leagues/user/:token — my leagues
router.get("/user/:token", (req, res) => {
  User.findOne({ token: req.params.token }).then((user) => {
    if (!user) {
      res.json({ result: false, error: "User not found" });
      return;
    }

    League.find({ "members.user": user._id }).then((leagues) => {
      const now = new Date();
      const lastWeek = previousWeek(now);
      // Monday, or a league that hasn't started or whose season is over: nothing to complete, so no "0 / 8" either
      const canFillGrid = (league: (typeof leagues)[number]) => isGridOpen(now) && canPredict(league, now);

      // This week's grid (read only: it is created when a player opens it), with each event's sport and
      // competition: a league only counts the matches of its grid type
      Grid.findOne({ season: getSeason(now), week: getWeek(now) })
        .populate<{ events: InstanceType<typeof Event>[] }>("events", "sport competition")
        .then((grid) => {
        Promise.all([
          // How many matches I predicted in each league: every league has its own predictions
          Promise.all(
            leagues.map((league) =>
              grid
                ? Prediction.countDocuments({ user: user._id, grid: grid._id, league: league._id })
                : Promise.resolve(0)
            )
          ),
          Promise.all(leagues.map((league) => getWeekPoints(league))),
          // Last week's points: what moved the ranking of a private league on Monday
          Promise.all(leagues.map((league) => (league.isPublic ? null : getWeekPoints(league, lastWeek.season, lastWeek.week)))),
          // The matches each league plays this week: picked by hand, or the ones of its type
          Promise.all(
            leagues.map((league) => (grid && canFillGrid(league) ? leagueEvents(league, grid) : Promise.resolve(null)))
          ),
        ]).then(([filledByLeague, weekPointsByLeague, lastWeekPointsByLeague, eventsByLeague]) => {
          // Adds my rank, my points and my progress to each league (home screen + Mes Ligues)
          const myLeagues = leagues.map((league, index) => {
            // The same points as the Classement tab
            const pointsByUser = rankingPoints(league, weekPointsByLeague[index]);
            const myPoints = pointsByUser[String(user._id)] ?? 0;
            const myRank = Object.values(pointsByUser).filter((points) => points > myPoints).length + 1;
            // +1 = one place gained since last week (the Résultats tab's green / red arrow): thanks to this week's points
            // in the public league, to last week's in a private one
            const lastWeekPoints = hasPlayedLastWeek(league, now) ? lastWeekPointsByLeague[index] : null;
            const newPoints = league.isPublic ? weekPointsByLeague[index] : (lastWeekPoints ?? {});
            const myRankChange = rankChange(String(user._id), pointsByUser, newPoints);

            return {
              ...league.toObject(),
              myPoints,
              myRank,
              myRankChange,
              myWeekPoints: weekPointsByLeague[index][String(user._id)] ?? 0,
              filled: filledByLeague[index],
              total: eventsByLeague[index]?.length ?? null,
              // false: Monday, or the league waits for its first grid or its next season — nothing to complete
              gridOpen: canFillGrid(league),
            };
          });

          res.json({ result: true, leagues: myLeagues });
        });
      });
    });
  });
});

// DELETE /leagues/:leagueId/:token — the creator deletes their league, even mid-season (the badges stay)
router.delete("/:leagueId/:token", (req, res) => {
  if (!mongoose.isValidObjectId(req.params.leagueId)) {
    res.json({ result: false, error: "Invalid league id" });
    return;
  }

  User.findOne({ token: req.params.token }).then((user) => {
    if (!user) {
      res.json({ result: false, error: "User not found" });
      return;
    }

    League.findById(req.params.leagueId).then((league) => {
      if (!league || league.isPublic) {
        res.json({ result: false, error: "League not found" });
        return;
      }

      if (!league.owner?.equals(user._id)) {
        res.json({ result: false, error: "Only the league's creator can delete it" });
        return;
      }

      deleteLeagueData(league._id).then(() => res.json({ result: true }));
    });
  });
});

// POST /leagues/:leagueId/leave — a member leaves a private league (the creator deletes it instead)
router.post("/:leagueId/leave", (req, res) => {
  if (!checkBody(req.body, ["token"]) || !mongoose.isValidObjectId(req.params.leagueId)) {
    res.json({ result: false, error: "Missing or empty fields" });
    return;
  }

  User.findOne({ token: req.body.token }).then((user) => {
    if (!user) {
      res.json({ result: false, error: "User not found" });
      return;
    }

    League.findById(req.params.leagueId).then((league) => {
      const isMember = league?.members.some((member) => member.user?.equals(user._id));

      if (!league || league.isPublic || !isMember) {
        res.json({ result: false, error: "League not found" });
        return;
      }

      // Otherwise nobody could start the next seasons
      if (league.owner?.equals(user._id)) {
        res.json({ result: false, error: "The creator can't leave the league, only delete it" });
        return;
      }

      leaveLeagueData(league._id, user._id)
        .then(() =>
          new Message({
            league: league._id,
            type: "system",
            text: `👋 ${user.username} a quitté la ligue.`,
            meta: { kind: "leave" },
          }).save()
        )
        .then(() => res.json({ result: true }));
    });
  });
});

export default router;
