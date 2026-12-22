// The Thursday of the date's week, at midnight UTC — ISO 8601: a week belongs to the year of its Thursday
function weekThursday(date: Date) {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNumber = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber);
  return target;
}

// ISO week number (1 to 53) — weeks start on Monday
export function getWeek(date: Date) {
  const target = weekThursday(date);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  return Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

// The season the week belongs to — always use it with getWeek, never date.getFullYear():
// Fri 1 Jan 2027 is in week 53 of 2026, so getFullYear() would give "season 2027, week 53"
export function getSeason(date: Date) {
  return weekThursday(date).getUTCFullYear();
}

// Monday 00:00 of a week, the other way round — 4 January is always in week 1 of its season
export function getWeekStart(season: number, week: number) {
  const january4 = new Date(season, 0, 4);
  const firstMonday = january4.getDate() - ((january4.getDay() + 6) % 7);
  return new Date(season, 0, firstMonday + (week - 1) * 7);
}

// Monday 00:00 of the date's week (local time)
export function getMonday(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
}

// The week before the date's one: its season and its number
export function previousWeek(date: Date) {
  const monday = getMonday(date);
  const lastMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7);
  return { season: getSeason(lastMonday), week: getWeek(lastMonday) };
}

// The client's calendar (2026-12-11): Monday is results day, players only see the week's grid from Tuesday 00:00
// (the admins can prepare it before). The matches themselves are picked from Wednesday to Sunday
export function gridOpensAt(weekStart: Date) {
  return new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 1);
}

// Can players see the grid of the date's week yet? false on Monday
export function isGridOpen(date: Date) {
  return date >= gridOpensAt(getMonday(date));
}

// A new league (or season) starts with the first grid published after it: created on a Monday,
// it plays the next day's grid — from Tuesday on, it waits for next week's
export function firstGridMonday(date: Date) {
  const monday = getMonday(date);

  if (!isGridOpen(date)) {
    return monday;
  }

  return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
}
