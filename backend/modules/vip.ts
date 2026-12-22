// The VIP pass (client's list): sur-mesure grid (choose your matches), Stats screen, as many leagues as they want
// with no player limit, the season length of their leagues (4 to 30 weeks, see seasons.ts), and no ad banners.
// VIP never gives points or bonuses (decided 2026-11-06, legal reasons): paying must not raise the chance
// of winning a prize. VIPs may still watch the optional rewarded ad for the extra doubleur, like everyone.

// A league whose owner isn't VIP stops at this many players
export const FREE_LEAGUE_MAX_MEMBERS = 6;

// A player who isn't VIP creates this many leagues — they can join as many as they want
export const FREE_MAX_CREATED_LEAGUES = 2;

// Is the pass still active today?
export function isVip(user: { vipUntil?: Date | null }, now = new Date()) {
  return Boolean(user.vipUntil && user.vipUntil > now);
}

// Can this player create one more league? created: the private leagues they own today (a deleted one frees its place)
export function canCreateLeague(user: { vipUntil?: Date | null }, created: number, now = new Date()) {
  return isVip(user, now) || created < FREE_MAX_CREATED_LEAGUES;
}

// The new end date when an admin gives some months: added to what's left, or from today when it has run out
export function extendVip(vipUntil: Date | null | undefined, months: number, now = new Date()) {
  const start = vipUntil && vipUntil > now ? new Date(vipUntil) : new Date(now);
  start.setMonth(start.getMonth() + months);
  return start;
}
