import Event from "../models/events";
import { STUCK_AFTER_MS } from "./matchTimes";

// The grid matches still without a result 12 h after they started: the API won't give them,
// they must be fixed by hand in the database — until then the Debrief of their week waits
export async function findStuckMatches(pickedIds: unknown[]) {
  const events = await Event.find({
    _id: { $in: pickedIds },
    status: "scheduled",
    startsAt: { $lt: new Date(Date.now() - STUCK_AFTER_MS) },
  }).sort({ startsAt: 1 });

  const stuck = events.map((event) => ({
    eventId: String(event._id),
    sport: event.sport,
    externalId: event.externalId,
    match: event.homeTeam?.name ? `${event.homeTeam.name} - ${event.awayTeam?.name}` : event.competition,
    startsAt: event.startsAt,
  }));

  if (stuck.length > 0) {
    console.log(`sync-results: ${stuck.length} grid match(es) without a result after 12 h:`, JSON.stringify(stuck));
  }

  return stuck;
}
