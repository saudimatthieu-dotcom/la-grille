import { rankOf } from "./debrief";
import { formatPoints } from "./formatPoints";

// The chat's automatic cards on Monday, posted under the recap (client's chat mockup, validated 2026-12-12):
// a new leader, the best climb, the worst fall of the week in the season ranking

// One place lost is a bad week, not a "sale semaine": the card needs at least this many
export const FALL_MIN_PLACES = 2;

export type WeeklyEventKind = "leader" | "rise" | "fall";

export type WeeklyEvent = {
  kind: WeeklyEventKind;
  user: string;
  // The card's two lines — and text, the same in one line for the push and the older versions of the app
  title: string;
  detail: string;
  text: string;
};

type EventsInput = {
  memberIds: string[];
  // Season totals once the week is scored, and what each member scored that week
  seasonPoints: Record<string, number>;
  weekPoints: Record<string, number>;
  usernames: Record<string, string>;
};

// "3e" — first place has its own words ("en tête"): "1er/1re" would guess the player's gender
function placeLabel(rank: number) {
  return rank === 1 ? "en tête" : `${rank}e`;
}

// The only member with the most points (0 points or a tie: nobody)
function soleLeader(points: Record<string, number>, memberIds: string[]) {
  const best = Math.max(0, ...memberIds.map((id) => points[id] ?? 0));
  const leaders = memberIds.filter((id) => (points[id] ?? 0) === best);
  return best > 0 && leaders.length === 1 ? leaders[0] : null;
}

export function buildWeeklyEvents({ memberIds, seasonPoints, weekPoints, usernames }: EventsInput): WeeklyEvent[] {
  const weekOf = (id: string) => weekPoints[id] ?? 0;
  const nameOf = (id: string) => usernames[id] ?? "?";

  // The ranking before this week: the season totals minus the week's points
  const before: Record<string, number> = {};
  memberIds.forEach((id) => {
    before[id] = (seasonPoints[id] ?? 0) - weekOf(id);
  });

  const events: WeeklyEvent[] = [];

  // A new leader, alone at the top — "désormais premier/première" would guess the gender: "passe en tête"
  const leader = soleLeader(seasonPoints, memberIds);
  if (leader && soleLeader(before, memberIds) !== leader) {
    const title = `${nameOf(leader)} passe en tête !`;
    const detail = `+${formatPoints(weekOf(leader))} cette semaine`;
    events.push({ kind: "leader", user: leader, title, detail, text: `👑 ${title} ${detail}` });
  }

  // Everyone was tied before (the season's first week): every gap is new, nobody "climbed" or "fell"
  const wasTied = memberIds.every((id) => before[id] === before[memberIds[0]]);
  if (wasTied) {
    return events;
  }

  // Places gained (+) or lost (-) this week
  const moves = memberIds.map((id) => ({
    id,
    places: rankOf(before, memberIds, id) - rankOf(seasonPoints, memberIds, id),
    rank: rankOf(seasonPoints, memberIds, id),
  }));

  // The best climb — the new leader already has their card. A tie goes to the better week
  const rise = moves
    .filter((move) => move.places > 0 && move.id !== leader)
    .sort((a, b) => b.places - a.places || weekOf(b.id) - weekOf(a.id))[0];
  if (rise) {
    const title = "Belle progression !";
    const detail = `${nameOf(rise.id)} gagne ${rise.places} place${rise.places > 1 ? "s" : ""} et se retrouve ${placeLabel(rise.rank)}`;
    events.push({ kind: "rise", user: rise.id, title, detail, text: `📈 ${title} ${detail}` });
  }

  // The worst fall, 2 places or more — a tie goes to the worse week
  const fall = moves
    .filter((move) => move.places <= -FALL_MIN_PLACES)
    .sort((a, b) => a.places - b.places || weekOf(a.id) - weekOf(b.id))[0];
  if (fall) {
    const title = `Sale semaine pour ${nameOf(fall.id)}…`;
    const detail = `${fall.places} places au classement`;
    events.push({ kind: "fall", user: fall.id, title, detail, text: `📉 ${title} ${detail}` });
  }

  return events;
}
