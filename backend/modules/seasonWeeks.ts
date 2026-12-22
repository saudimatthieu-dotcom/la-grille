import Event from "../models/events";
import Grid from "../models/grids";
import League from "../models/leagues";
import Prediction from "../models/predictions";
import type { SeasonWeek } from "./badges";
import { weekBadges } from "./badges";
import { getWeekStart } from "./getWeek";
import { getWeekPoints } from "./leaguePoints";
import { leagueEvents } from "./selections";

// Every week a private league played between two dates, read again from its predictions when the season closes:
// nothing to keep up to date during the season (modules/badges.ts seasonWeekBadges)
export async function findSeasonWeeks(league: InstanceType<typeof League>, start: Date, end: Date) {
  const memberIds = league.members.map((member) => String(member.user));
  const grids = await Grid.find().populate<{ events: InstanceType<typeof Event>[] }>("events", "sport competition status");
  const weeks: SeasonWeek[] = [];

  for (const grid of grids) {
    const weekStart = getWeekStart(grid.season ?? 0, grid.week ?? 0);

    if (weekStart < start || weekStart >= end) {
      continue;
    }

    // A week without a match for this league isn't one of its weeks
    const events = (await leagueEvents(league, grid)).filter((event) => event.status !== "cancelled");

    if (events.length === 0) {
      continue;
    }

    const predictions = await Prediction.find({ grid: grid._id, league: league._id });
    const { onTime } = weekBadges({
      memberIds,
      eventIds: events.map((event) => String(event._id)),
      tennisIds: [],
      predictions: predictions.map((prediction) => ({
        user: String(prediction.user),
        event: String(prediction.event),
        points: prediction.points ?? null,
      })),
      seasonPoints: {},
    });

    weeks.push({ points: await getWeekPoints(league, grid.season ?? 0, grid.week ?? 0), onTime });
  }

  return weeks;
}
