import mongoose from "mongoose";

import AdReward from "../models/adRewards";
import Debrief from "../models/debriefs";
import League from "../models/leagues";
import Message from "../models/messages";
import Prediction from "../models/predictions";
import Report from "../models/reports";
import Selection from "../models/selections";
import Tactic from "../models/tactics";

// Deleting a private league (its creator, or nobody restarted it) and leaving one (the other members) —
// client's decision 2026-12-12. The badges stay: they are kept on each player

// A finished league with no new season is deleted this many days after its season closed
export const ABANDONED_LEAGUE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

type LeagueSeason = {
  isPublic?: boolean | null;
  seasonStatus?: string | null;
  seasonFinishedAt?: Date | null;
};

// When a finished league goes, if its creator doesn't start a new season — null: it stays (running, public,
// or closed before this rule: deleteAbandonedLeagues gives it its date first)
export function leagueDeletesAt(league: LeagueSeason) {
  if (league.isPublic || league.seasonStatus !== "finished" || !league.seasonFinishedAt) {
    return null;
  }

  return new Date(league.seasonFinishedAt.getTime() + ABANDONED_LEAGUE_DAYS * DAY_MS);
}

// "lundi 21 décembre": in the season's last message and on the banner
export function formatDeletionDay(date: Date) {
  return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

// The league and everything that belongs to it: chat (and its reports), predictions, bonuses and sabotages,
// Debriefs, sur-mesure picks, the doubleurs earned with ads there
export async function deleteLeagueData(leagueId: mongoose.Types.ObjectId) {
  await Report.deleteMany({ league: leagueId });
  await Message.deleteMany({ league: leagueId });
  await Tactic.deleteMany({ league: leagueId });
  await Prediction.deleteMany({ league: leagueId });
  await Debrief.deleteMany({ league: leagueId });
  await Selection.deleteMany({ league: leagueId });
  await AdReward.deleteMany({ league: leagueId });
  await League.deleteOne({ _id: leagueId });
}

// A member leaves: out of the members, their predictions and tactics in this league go too.
// Their chat messages stay, like on WhatsApp
export async function leaveLeagueData(leagueId: mongoose.Types.ObjectId, userId: mongoose.Types.ObjectId) {
  await League.updateOne({ _id: leagueId }, { $pull: { members: { user: userId } } });
  await Tactic.deleteMany({ league: leagueId, $or: [{ actor: userId }, { target: userId }] });
  await Prediction.deleteMany({ league: leagueId, user: userId });
  await AdReward.deleteMany({ league: leagueId, user: userId });
}

// Called by /admin/score every hour: the finished leagues nobody restarted within 7 days — gives back how many went
export async function deleteAbandonedLeagues(now = new Date()) {
  const finished = await League.find({ isPublic: { $ne: true }, seasonStatus: "finished" });

  // The leagues closed before this rule: their 7 days start now, and their chat says so — nobody loses a league unwarned
  for (const league of finished.filter((league) => !league.seasonFinishedAt)) {
    league.seasonFinishedAt = now;
    await league.save();
    await new Message({
      league: league._id,
      type: "system",
      text: `⏳ Sans nouvelle saison, la ligue sera supprimée le ${formatDeletionDay(leagueDeletesAt(league) as Date)}. Le créateur peut la relancer d'ici là.`,
      meta: { kind: "season" },
    }).save();
  }

  const abandoned = finished.filter((league) => {
    const deletesAt = leagueDeletesAt(league);
    return deletesAt !== null && deletesAt <= now;
  });

  for (const league of abandoned) {
    await deleteLeagueData(league._id);
  }

  return abandoned.length;
}
