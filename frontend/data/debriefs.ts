import { load, type Token } from "./api";

// The Debrief tab of a private league (backend routes/debriefs.ts): its last week, worked out on Monday
export function loadDebrief(leagueId: string, token: Token) {
  return load(`/debriefs/${leagueId}/${token}`);
}
