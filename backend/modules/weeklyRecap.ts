import Event from "../models/events";
import Grid from "../models/grids";
import League from "../models/leagues";
import Message from "../models/messages";
import Prediction from "../models/predictions";
import User from "../models/users";
import { getWeekStart } from "./getWeek";
import { findWeekPicks, leagueEvents } from "./selections";
import { getWeekPoints } from "./leaguePoints";
import { buildRanking } from "./ranking";
import { formatChallengeWinner } from "./weeklyChallenge";

type EventDoc = InstanceType<typeof Event>;

// Beyond that, the message would be too long for the chat
const RECAP_MAX_PLAYERS = 10;

// "📊 Semaine 41 : Thomas 12 pts, Paul 8 pts, Léa 3 pts" — ranking = already sorted, best first
export function formatRecap(week: number, ranking: { username: string; points: number }[]) {
  const lines = ranking.slice(0, RECAP_MAX_PLAYERS).map((row) => `${row.username} ${row.points} pts`);
  const more = ranking.length > RECAP_MAX_PLAYERS ? ", …" : "";

  return `📊 Semaine ${week} : ${lines.join(", ")}${more}`;
}

// A match is over when it's finished — or cancelled: it will never be played
function isOver(event: { status?: string | null }) {
  return event.status === "finished" || event.status === "cancelled";
}

// A week can be summed up once it has ended (Monday) and every match the admins picked is over.
// The other matches of the grid are never played: one without a result (a race with no podium, a match
// nobody picked and the API never closes) doesn't block the week
export function isWeekDone(weekEnd: Date, events: { _id: unknown; status?: string | null }[], picked: string[], now: Date) {
  return weekEnd <= now && events.filter((event) => picked.includes(String(event._id))).every(isOver);
}

// Posts the week's recap in the chat of every private league that played it — once per week:
// when the week is over (Monday) and all its picked matches are finished, then the grid is marked "scored".
// Gives back the grids closed this time
export function postWeeklyRecaps() {
  return Grid.find({ status: { $ne: "scored" } })
    .populate<{ events: EventDoc[] }>("events")
    .then((grids) => {
      const now = new Date();

      // Matches are added to a grid during its week: before the week ends, a later match could still join it
      const checks = grids.map((grid) =>
        findWeekPicks(grid.season, grid.week).then((picked) => {
          const weekEnd = getWeekStart(grid.season ?? 0, grid.week ?? 0);
          weekEnd.setDate(weekEnd.getDate() + 7);
          return isWeekDone(weekEnd, grid.events, picked, now) ? grid : null;
        })
      );

      return Promise.all(checks);
    })
    .then((checked) => {
      const finishedGrids = checked.filter((grid) => grid !== null);

      const recaps = finishedGrids.map((grid) =>
        // The leagues where someone predicted this week — the public league has no chat
        Prediction.distinct("league", { grid: grid._id }).then((leagueIds) =>
          League.find({ _id: { $in: leagueIds }, isPublic: { $ne: true } }).then((leagues) => {
            const messages = leagues.map((league) =>
              Promise.all([
                leagueEvents(league, grid),
                getWeekPoints(league, grid.season ?? 0, grid.week ?? 0),
                User.find({ _id: { $in: league.members.map((member) => member.user) } }),
              ]).then(([events, weekPoints, users]) => {
                // A league that had no match this week (none of its type, none picked) has nothing to sum up
                if (events.length === 0) {
                  return null;
                }

                const members = users.map((user) => ({ userId: String(user._id), username: user.username }));
                const ranking = buildRanking(members, weekPoints);
                const recap = {
                  league: league._id,
                  type: "system",
                  text: formatRecap(grid.week ?? 0, ranking),
                  meta: { kind: "recap", season: grid.season, week: grid.week },
                };

                // Then the défi de ligue's winner (the best score of the week), a millisecond later to stay below the recap
                const winnerText = formatChallengeWinner(grid.week ?? 0, ranking);
                if (!winnerText) {
                  return [recap];
                }

                const winners = ranking.filter((row) => row.rank === 1).map((row) => row.userId);
                const now = new Date();
                return [
                  { ...recap, createdAt: now },
                  {
                    league: league._id,
                    type: "system",
                    text: winnerText,
                    // winners: for the Maillot vert badge, later
                    meta: { kind: "challengeWinner", season: grid.season, week: grid.week, winners },
                    createdAt: new Date(now.getTime() + 1),
                  },
                ];
              })
            );

            return Promise.all(messages)
              .then((leagueMessages) => Message.insertMany(leagueMessages.flatMap((list) => list ?? [])))
              .then(() => Grid.updateOne({ _id: grid._id }, { status: "scored" }));
          })
        )
      );

      // The weeks closed in this run: /admin/score then sends their "results" notification
      return Promise.all(recaps).then(() => finishedGrids);
    });
}
