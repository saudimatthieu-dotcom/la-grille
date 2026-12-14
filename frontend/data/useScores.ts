import { useEffect, useState } from "react";

import type { Token } from "./api";
import { loadWaitingScores, saveScore } from "./admin";
import type { SportEvent } from "../types";

// What the admin enters for one match: the score, or "cancelled" for a match never played
export type ScoreChoice = { homeScore: number; awayScore: number } | { cancelled: true };

// The team matches waiting for a score: loaded when the screen opens, removed once saved
export function useScores(token: Token) {
  const [matches, setMatches] = useState<SportEvent[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    loadWaitingScores(token)
      .then((data) => {
        if (data.result) {
          setMatches(data.events);
        }
      })
      .catch(() => {});
  }, [token]);

  const save = (eventId: string, choice: ScoreChoice) => {
    setError("");

    saveScore(eventId, { token, ...choice })
      .then((data) => {
        if (data.result) {
          setMatches((current) => current.filter((match) => match._id !== eventId));
        } else {
          setError(data.error);
        }
      })
      .catch(() => setError("Impossible de contacter le serveur"));
  };

  return { matches, error, save };
}
