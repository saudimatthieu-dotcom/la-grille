import { fetchRacePodium, fetchRacesUntil } from "./jolpica";

// A fake answer of the API: status and the JSON body
function answer(status: number, body: object | null = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: () => Promise.resolve(body),
  } as unknown as Response;
}

function races(list: object[]) {
  return answer(200, { MRData: { RaceTable: { Races: list } } });
}

const podiumRace = {
  season: "2026",
  round: "1",
  raceName: "Australian Grand Prix",
  date: "2026-03-08",
  Results: [
    { position: "1", Driver: { familyName: "Russell" } },
    { position: "2", Driver: { familyName: "Antonelli" } },
    { position: "3", Driver: { familyName: "Leclerc" } },
  ],
};

describe("jolpica", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    global.fetch = originalFetch;
  });

  it("gives the podium of a race", async () => {
    global.fetch = jest.fn().mockResolvedValue(races([podiumRace]));

    expect(await fetchRacePodium("2026-1")).toEqual({ podium: ["Russell", "Antonelli", "Leclerc"] });
  });

  it("gives null for a race not run yet", async () => {
    global.fetch = jest.fn().mockResolvedValue(races([]));

    expect(await fetchRacePodium("2026-1")).toBeNull();
  });

  it("tries once more after an error page", async () => {
    global.fetch = jest.fn().mockResolvedValueOnce(answer(503)).mockResolvedValueOnce(races([podiumRace]));

    const result = fetchRacePodium("2026-1");
    await jest.advanceTimersByTimeAsync(10000);

    expect(await result).toEqual({ podium: ["Russell", "Antonelli", "Leclerc"] });
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it("fails after two unreadable answers", async () => {
    global.fetch = jest.fn().mockResolvedValue(answer(200, { error: "Too many requests" }));

    const result = fetchRacePodium("2026-1");
    const failure = expect(result).rejects.toThrow("no race list");
    await jest.advanceTimersByTimeAsync(10000);

    await failure;
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it("gives no race between two seasons, without an error", async () => {
    global.fetch = jest.fn().mockResolvedValue(races([]));

    expect(await fetchRacesUntil(new Date("2027-01-01T00:00:00Z"))).toEqual([]);
  });
});
