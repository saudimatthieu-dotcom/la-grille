// API-Sports — handball results (https://api-sports.io), for the Starligue that TheSportsDB doesn't close.
// Needs APISPORTS_KEY. The free plan gives 100 calls a day and only answers from yesterday to tomorrow

import { sameClub } from "../modules/handballClubs";

const BASE_URL = "https://v1.handball.api-sports.io";
const STARLIGUE_ID = 34;
const FINISHED_STATUSES = ["FT", "AET", "AP", "PEN"];
const DAY_MS = 24 * 60 * 60 * 1000;
// One answer per date is kept a few minutes: 7 matches of the same evening cost one call, not 7
const CACHE_MS = 10 * 60 * 1000;

type ApiGame = {
  league: { id: number };
  status: { short: string };
  teams: { home: { name: string }; away: { name: string } };
  scores: { home: number | null; away: number | null };
};

type ApiResponse = {
  // An empty array when all is well, an object ({ plan: "…" }) when the call is refused
  errors?: unknown[] | Record<string, string>;
  response?: ApiGame[];
};

const cache = new Map<string, { at: number; games: Promise<ApiGame[]> }>();

function loadGames(date: string, key: string) {
  return fetch(`${BASE_URL}/games?date=${date}`, { headers: { "x-apisports-key": key } })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`API-Sports answered ${response.status} for ${date}`);
      }

      return response.json() as Promise<ApiResponse>;
    })
    .then((data) => {
      if (data.errors && Object.keys(data.errors).length > 0) {
        throw new Error(`API-Sports refused ${date}: ${JSON.stringify(data.errors)}`);
      }

      if (!Array.isArray(data.response)) {
        throw new Error(`API-Sports gave no game list for ${date}`);
      }

      return data.response.filter((game) => game.league.id === STARLIGUE_ID);
    });
}

function gamesOf(date: string, key: string) {
  const cached = cache.get(date);

  if (cached && Date.now() - cached.at < CACHE_MS) {
    return cached.games;
  }

  const games = loadGames(date, key);
  cache.set(date, { at: Date.now(), games });
  // A failed call isn't kept: the next one tries again
  games.catch(() => cache.delete(date));

  return games;
}

// Final score of one Starligue match, or null: no key, a date the free plan refuses, match not found or not finished
export function fetchHandballResult(homeName: string, awayName: string, startsAt: Date) {
  const key = process.env.APISPORTS_KEY;
  // Days in UTC, like the API
  const date = startsAt.toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - DAY_MS).toISOString().slice(0, 10);

  if (!key || date < yesterday) {
    return Promise.resolve(null);
  }

  return gamesOf(date, key).then((games) => {
    const game = games.find(
      (item) => sameClub(homeName, item.teams.home.name) && sameClub(awayName, item.teams.away.name)
    );

    if (!game) {
      // Seen in the Render logs: a club name to add in handballClubs.ts
      console.log(`API-Sports: no match for ${homeName} - ${awayName} on ${date}`);
      return null;
    }

    if (!FINISHED_STATUSES.includes(game.status.short) || game.scores.home === null || game.scores.away === null) {
      return null;
    }

    return { homeScore: game.scores.home, awayScore: game.scores.away };
  });
}
