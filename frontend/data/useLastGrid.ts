import { useEffect, useState } from "react";

import type { Token } from "./api";
import { loadRanking } from "./leagues";
import { loadResults } from "./predictions";

export type LastGrid = {
  gridId: string;
  season: number;
  week: number;
  // Finished matches I got right (at least 1 point) / finished matches of that grid
  correct: number;
  total: number;
  points: number;
};

// My last corrected grid in one league (the week before this one) and how it went — null while there is none.
// enabled false: not needed (yet), no request
export function useLastGrid(token: Token, leagueId?: string, enabled = true) {
  const [lastGrid, setLastGrid] = useState<LastGrid | null>(null);

  useEffect(() => {
    if (!leagueId || !enabled) {
      return;
    }

    // This week's ranking says which week came before; that week's ranking holds its grid; its results hold my score
    loadRanking(leagueId, token, "week")
      .then((data) => (data.result && data.previous ? loadRanking(leagueId, token, "week", data.previous) : null))
      .then((week) => {
        if (!week?.result || !week.gridId) {
          return;
        }

        return loadResults(week.gridId, token, leagueId).then((data) => {
          if (!data.result) {
            return;
          }

          const results: { points: number | null }[] = data.results;

          setLastGrid({
            gridId: week.gridId,
            season: week.season,
            week: week.week,
            correct: results.filter((row) => (row.points ?? 0) > 0).length,
            total: results.length,
            points: data.weekPoints,
          });
        });
      })
      .catch(() => {});
  }, [token, leagueId, enabled]);

  return lastGrid;
}
