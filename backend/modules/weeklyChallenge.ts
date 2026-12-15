import Message from "../models/messages";
import { findPlayingLeagues } from "./gamePush";
import { isGridOpen } from "./getWeek";
import { weekFromNow } from "./selections";
import { formatPoints } from "./formatPoints";

// The "défi de ligue" (client's chat mockup, option A chosen 2026-12-12): every week, in every private league's chat,
// "who will make the best score this week?" — the winner is announced on Monday with the recap (weeklyRecap.ts).
// Nothing to win but the glory: no points, no bonus (the legal rule)
export const CHALLENGE_TEXT = "⭐ Nouveau défi de ligue ! Qui fera le meilleur score cette semaine ?";

// "🏆 Défi de la semaine 50 : Julie l'emporte avec 42 pts !" — ranking = already ranked, best first.
// null: nobody scored, so nobody wins
export function formatChallengeWinner(week: number, ranking: { username: string; points: number; rank: number }[]) {
  const winners = ranking.filter((row) => row.rank === 1 && row.points > 0);

  if (winners.length === 0) {
    return null;
  }

  const names = winners.map((row) => row.username);
  const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
  const verb = names.length === 1 ? "l'emporte" : "l'emportent";

  return `🏆 Défi de la semaine ${week} : ${who} ${verb} avec ${formatPoints(winners[0].points)} !`;
}

// Posts the week's challenge in the chat of every private league that plays this week — once per league and week.
// From Tuesday 00:00 (the grid comes out), as soon as the league's matches are picked. Called every hour by /admin/notify.
// Gives back how many were posted
export async function postWeeklyChallenges(now = new Date()) {
  if (!isGridOpen(now)) {
    return 0;
  }

  const { season, week, start, end } = weekFromNow(0);

  const [playing, alreadyPosted] = await Promise.all([
    findPlayingLeagues(season, week, start, end),
    Message.distinct("league", { "meta.kind": "challenge", "meta.season": season, "meta.week": week }),
  ]);

  const posted = alreadyPosted.map(String);

  // The public league has no chat
  const messages = playing
    .filter(({ league }) => !league.isPublic && !posted.includes(String(league._id)))
    .map(({ league }) => ({
      league: league._id,
      type: "system",
      text: CHALLENGE_TEXT,
      meta: { kind: "challenge", season, week },
    }));

  await Message.insertMany(messages);
  return messages.length;
}
