const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// When predictions close for a tennis match. "00:00:00" means TheSportsDB doesn't know the time:
// we close one day early, so nobody predicts a match already played
export function tennisLockAt(startsAt: Date) {
  const isTimeUnknown = startsAt.getUTCHours() === 0 && startsAt.getUTCMinutes() === 0;

  if (isTimeUnknown) {
    return new Date(startsAt.getTime() - ONE_DAY_MS);
  }

  return startsAt;
}
