import { useEffect, useState } from "react";

import type { Token } from "./api";
import { loadWaitingRaces, savePodium } from "./admin";
import type { SportEvent } from "../types";

// The races waiting for a podium: loaded when the screen opens, removed once saved
export function useResults(token: Token) {
  const [races, setRaces] = useState<SportEvent[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    loadWaitingRaces(token)
      .then((data) => {
        if (data.result) {
          setRaces(data.events);
        }
      })
      .catch(() => {});
  }, [token]);

  const save = (eventId: string, podium: string[]) => {
    setError("");

    savePodium(eventId, { token, podium })
      .then((data) => {
        if (data.result) {
          setRaces((current) => current.filter((race) => race._id !== eventId));
        } else {
          setError(data.error);
        }
      })
      .catch(() => setError("Impossible de contacter le serveur"));
  };

  return { races, error, save };
}
