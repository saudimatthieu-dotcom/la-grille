// A match is over 2 hours after it starts: from there, a missing result is looked up
export const MATCH_LENGTH_MS = 2 * 60 * 60 * 1000;

// A picked match still without a result 12 hours after it starts: the API won't give it, it must be fixed by hand in the database
export const STUCK_AFTER_MS = 12 * 60 * 60 * 1000;
