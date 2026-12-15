import { fetchHandballResult } from "./apisports";

// A fake answer of the API: the list of games, or an error
function answer(body: object, status = 200) {
  return { status, ok: status >= 200 && status < 300, json: () => Promise.resolve(body) } as unknown as Response;
}

function game(home: string, away: string, status: string, homeScore: number | null, awayScore: number | null, league = 34) {
  return {
    league: { id: league },
    status: { short: status },
    teams: { home: { name: home }, away: { name: away } },
    scores: { home: homeScore, away: awayScore },
  };
}

describe("fetchHandballResult", () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.APISPORTS_KEY;

  beforeEach(() => {
    process.env.APISPORTS_KEY = "test";
    jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    global.fetch = originalFetch;
    process.env.APISPORTS_KEY = originalKey;
  });

  // Each test has its own day: the answers are kept by date
  function playedOn(day: string) {
    jest.useFakeTimers({ now: new Date(`${day}T22:00:00Z`) });
    return new Date(`${day}T19:00:00Z`);
  }

  it("gives the score of a finished match, with one call for the whole evening", async () => {
    const startsAt = playedOn("2027-02-05");
    global.fetch = jest
      .fn()
      .mockResolvedValue(answer({ errors: [], response: [game("Nantes", "PSG", "FT", 32, 26), game("Nimes", "Toulouse", "FT", 29, 29)] }));

    expect(await fetchHandballResult("HBC Nantes", "Paris Saint-Germain Handball", startsAt)).toEqual({ homeScore: 32, awayScore: 26 });
    expect(await fetchHandballResult("USAM Nîmes Gard", "Fenix Toulouse Handball", startsAt)).toEqual({ homeScore: 29, awayScore: 29 });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("gives null for a match still being played", async () => {
    const startsAt = playedOn("2027-02-06");
    global.fetch = jest.fn().mockResolvedValue(answer({ errors: [], response: [game("Nantes", "PSG", "2H", 20, 19)] }));

    expect(await fetchHandballResult("HBC Nantes", "PSG Handball", startsAt)).toBeNull();
  });

  it("ignores another league and a reversed match", async () => {
    const startsAt = playedOn("2027-02-07");
    global.fetch = jest
      .fn()
      .mockResolvedValue(answer({ errors: [], response: [game("Nantes", "PSG", "FT", 30, 20, 29), game("PSG", "Nantes", "FT", 30, 20)] }));

    expect(await fetchHandballResult("HBC Nantes", "PSG Handball", startsAt)).toBeNull();
  });

  it("doesn't call for a match older than yesterday: the free plan refuses it", async () => {
    jest.useFakeTimers({ now: new Date("2027-02-10T12:00:00Z") });
    global.fetch = jest.fn();

    expect(await fetchHandballResult("HBC Nantes", "PSG Handball", new Date("2027-02-08T19:00:00Z"))).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("doesn't call without a key", async () => {
    delete process.env.APISPORTS_KEY;
    const startsAt = playedOn("2027-02-11");
    global.fetch = jest.fn();

    expect(await fetchHandballResult("HBC Nantes", "PSG Handball", startsAt)).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("fails on a refused call, and tries again the next time", async () => {
    const startsAt = playedOn("2027-02-12");
    global.fetch = jest.fn().mockResolvedValue(answer({ errors: { requests: "limit reached" }, response: [] }));

    await expect(fetchHandballResult("HBC Nantes", "PSG Handball", startsAt)).rejects.toThrow("limit reached");
    await expect(fetchHandballResult("HBC Nantes", "PSG Handball", startsAt)).rejects.toThrow("limit reached");
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
