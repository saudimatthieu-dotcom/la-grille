// TheSportsDB — football, basket, rugby (https://www.thesportsdb.com/documentation)
import type { Competition } from "../config/competitions";
import { parseTennisMatch } from "../modules/parseTennisMatch";
import { tennisLockAt } from "../modules/tennisLockAt";
import { parseTennisWinner } from "../modules/parseTennisWinner";
import { parseCyclingPodium, type ResultRow } from "../modules/parseCyclingPodium";

const BASE_URL = "https://www.thesportsdb.com/api/v1/json";
const API_KEY = process.env.THESPORTSDB_KEY || "123";
const FINISHED_STATUSES = ["FT", "AOT", "AET", "PEN", "AP", "Match Finished"];
const CALL_GAP_MS = 2100;
const MAX_ROUNDS = 6;

type ApiEvent = {
  idEvent: string;
  // The match's title — for tennis, the only place the players' names are
  strEvent: string;
  strHomeTeam: string;
  strAwayTeam: string;
  strHomeTeamBadge: string | null;
  strAwayTeamBadge: string | null;
  strTimestamp: string | null;
  strStatus: string | null;
  intHomeScore: string | null;
  intAwayScore: string | null;
  intRound: string | null;
  strSeason: string | null;
  strResult?: string | null;
};

type ApiResponse = {
  events: ApiEvent[] | null;
};

function toDate(timestamp: string) {
  return new Date(timestamp.endsWith("Z") ? timestamp : `${timestamp}Z`);
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const DEFAULT_RETRY_SECONDS = 120;
const MAX_RETRIES = 3;

async function callJson<T>(path: string, patient: boolean): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    await wait(CALL_GAP_MS);
    const response = await fetch(`${BASE_URL}/${API_KEY}/${path}`);

    if (response.status === 429 && patient && attempt < MAX_RETRIES) {
      const seconds = Number(response.headers.get("retry-after")) || DEFAULT_RETRY_SECONDS;
      await wait((seconds + 1) * 1000);
      continue;
    }

    if (!response.ok) {
      throw new Error(`TheSportsDB answered ${response.status}`);
    }

    return (await response.json()) as T;
  }
}

// The same call, for the endpoints that answer a list of events
export function callApi(path: string, patient = false) {
  return callJson<ApiResponse>(path, patient).then((data) => data.events ?? []);
}

// An API match in the shape of our Event model
function toEvent(competition: Competition, event: ApiEvent) {
  const startsAt = toDate(event.strTimestamp as string);

  return {
    sport: competition.sport,
    provider: "thesportsdb",
    externalId: event.idEvent,
    competition: competition.competition,
    homeTeam: { name: event.strHomeTeam, logo: event.strHomeTeamBadge ?? undefined },
    awayTeam: { name: event.strAwayTeam, logo: event.strAwayTeamBadge ?? undefined },
    startsAt,
    lockAt: startsAt,
    ouLine: competition.ouLine,
  };
}

function toTennisEvent(event: ApiEvent) {
  const match = parseTennisMatch(event.strEvent);

  if (!match) {
    return null;
  }

  const startsAt = toDate(event.strTimestamp as string);

  return {
    sport: "tennis" as const,
    provider: "thesportsdb",
    externalId: event.idEvent,
    competition: match.tournament,
    homeTeam: { name: match.home },
    awayTeam: { name: match.away },
    startsAt,
    lockAt: tennisLockAt(startsAt),
  };
}

function toCyclingEvent(competition: Competition, event: ApiEvent) {
  if (!competition.riders) {
    return null;
  }

  const startsAt = toDate(event.strTimestamp as string);

  return {
    sport: "cyclisme" as const,
    provider: "thesportsdb",
    externalId: event.idEvent,
    competition: event.strEvent,
    participants: competition.riders.map((name) => ({name})),
    startsAt,
    lockAt: startsAt,
  };
}

// Each sport has its own shape: tennis and cycling don't have two teams
function toModelEvent(competition: Competition, event: ApiEvent) {
  if (competition.sport === "tennis") {
    return toTennisEvent(event);
  }

  if (competition.sport === "cyclisme") {
    return toCyclingEvent(competition, event);
  }

  return toEvent(competition, event);
}

// The rounds from "round" on, until one is empty or starts after "until" (football, rugby, Betclic Élite)
function fetchRounds(competition: Competition, season: string, round: number, until: Date, roundsLeft: number): Promise<ApiEvent[]> {
  if (roundsLeft === 0) {
    return Promise.resolve([]);
  }

  return callApi(`eventsround.php?id=${competition.leagueId}&r=${round}&s=${season}`, true).then((events) => {
    const starts = events.filter((event) => event.strTimestamp).map((event) => toDate(event.strTimestamp as string));
    const isPastWindow = starts.length > 0 && starts.every((date) => date > until);

    // Season over, or this round is already after the month: stop here
    if (events.length === 0 || isPastWindow) {
      return events;
    }

    return fetchRounds(competition, season, round + 1, until, roundsLeft - 1).then((nextEvents) => [
      ...events,
      ...nextEvents,
    ]);
  });
}

// "2026-10-10" for every day from "from" to "until", or only the Saturdays and Sundays
function matchDays(from: Date, until: Date, weekendsOnly: boolean) {
  const days: string[] = [];
  const day = new Date(from);

  while (day <= until) {
    const isWeekend = day.getDay() === 0 || day.getDay() === 6;

    if (!weekendsOnly || isWeekend) {
      days.push(day.toISOString().slice(0, 10));
    }
    day.setDate(day.getDate() + 1);
  }

  return days;
}

// The matches of one league from now to "until", in the shape of our Event model
export function fetchEventsUntil(competition: Competition, until: Date) {
  const now = new Date();

  let request: Promise<ApiEvent[]>;

  if (competition.schedule === "weekends" || competition.schedule === "days") {
    // One call per day, one after the other
    request = matchDays(now, until, competition.schedule === "weekends").reduce(
      (previous, day) =>
        previous.then((collected) =>
          callApi(`eventsday.php?d=${day}&l=${competition.leagueId}`, true).then((events) => [...collected, ...events])
        ),
      Promise.resolve([] as ApiEvent[])
    );
  } else {
    // The next match tells which round and season we're in: the month starts from that round
    request = callApi(`eventsnextleague.php?id=${competition.leagueId}`, true).then((nextEvents) => {
      const next = nextEvents[0];
      const round = Number(next?.intRound);

      // No next match (off-season) or no round number: just the next match
      if (!next || !next.strSeason || !Number.isInteger(round) || round <= 0) {
        return nextEvents;
      }

      return fetchRounds(competition, next.strSeason, round, until, MAX_ROUNDS);
    });
  }

  return request.then((events) =>
    events
      .filter((event) => event.strTimestamp)
      .map((event) => toModelEvent(competition, event))
      // An unreadable tennis match, or a race with no riders, is skipped.
      .filter((event) => event !== null)
      // A round can hold a match already played, or one after the month
      .filter((event) => event.startsAt >= now && event.startsAt <= until)
  );
}

// Final score of one event, or null if it isn't finished yet
export function fetchEventResult(externalId: string) {
  // callApi, not patient: the pause between calls is kept, and a 429 fails this call (the next hourly call retries)
  return callApi(`lookupevent.php?id=${externalId}`)
    .then((events) => {
      const event = events[0];

      if (!event || !event.strStatus || event.intHomeScore === null || event.intAwayScore === null) {
        return null;
      }

      // A score with a status we don't know: maybe a new "finished" code (like "AP" was), seen in the Render logs
      if (!FINISHED_STATUSES.includes(event.strStatus)) {
        console.log(`Event ${externalId}: status "${event.strStatus}" has a score but isn't a finished status`);
        return null;
      }

      return { homeScore: Number(event.intHomeScore), awayScore: Number(event.intAwayScore) };
    });
}

// Winner of a tennis match, or null if there is no result yet. TheSportsDB leaves the status empty
// for tennis: the "A beat B" text is what says the match is over
export function fetchTennisResult(externalId: string, players: string[]) {
  return callApi(`lookupevent.php?id=${externalId}`).then((events) => {
    const winner = parseTennisWinner(events[0]?.strResult ?? "", players);

    return winner ? { winner } : null;
  });
}

// Podium of a cycling race, or null while TheSportsDB doesn't have the 3 places
export function fetchCyclingResult(externalId: string, riders: string[]) {
  return callJson<{ results: ResultRow[] | null }>(`eventresults.php?id=${externalId}`, false).then((data) => {
    const podium = parseCyclingPodium(data.results ?? [], riders);

    return podium ? { podium } : null;
  });
}
