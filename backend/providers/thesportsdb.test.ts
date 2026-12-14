import { callApi, fetchEventResult, fetchEventsUntil } from "./thesportsdb";

// A fake answer of the API: status, headers and the JSON body
function answer(status: number, body: object = {}, headers: Record<string, string> = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (name: string) => headers[name] ?? null },
    json: () => Promise.resolve(body),
  } as unknown as Response;
}

describe("callApi", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    global.fetch = originalFetch;
  });

  it("gives the events of a normal answer", async () => {
    global.fetch = jest.fn().mockResolvedValue(answer(200, { events: [{ idEvent: "1" }] }));

    const result = callApi("eventsround.php?id=1");
    await jest.advanceTimersByTimeAsync(5000);

    expect(await result).toEqual([{ idEvent: "1" }]);
  });

  it("gives an empty list when the API has no events", async () => {
    global.fetch = jest.fn().mockResolvedValue(answer(200, { events: null }));

    const result = callApi("eventsround.php?id=1");
    await jest.advanceTimersByTimeAsync(5000);

    expect(await result).toEqual([]);
  });

  it("fails at once on a 429 when it is not patient (the hourly results)", async () => {
    global.fetch = jest.fn().mockResolvedValue(answer(429, {}, { "retry-after": "120" }));

    const result = callApi("lookupevent.php?id=1");
    const failure = expect(result).rejects.toThrow("answered 429");
    await jest.advanceTimersByTimeAsync(5000);

    await failure;
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it("waits what the API asks, then tries again, when it is patient (the month import)", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(answer(429, {}, { "retry-after": "120" }))
      .mockResolvedValueOnce(answer(200, { events: [{ idEvent: "2" }] }));

    const result = callApi("eventsround.php?id=1", true);

    // Not before the 2 minutes are over
    await jest.advanceTimersByTimeAsync(60 * 1000);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(70 * 1000);
    expect(await result).toEqual([{ idEvent: "2" }]);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it("waits 2 minutes when the API gives no retry-after", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(answer(429))
      .mockResolvedValueOnce(answer(200, { events: [] }));

    const result = callApi("eventsround.php?id=1", true);
    await jest.advanceTimersByTimeAsync(130 * 1000);

    expect(await result).toEqual([]);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it("gives up after 3 retries", async () => {
    global.fetch = jest.fn().mockResolvedValue(answer(429, {}, { "retry-after": "10" }));

    const result = callApi("eventsround.php?id=1", true);
    const failure = expect(result).rejects.toThrow("answered 429");
    await jest.advanceTimersByTimeAsync(10 * 60 * 1000);

    await failure;
    // The first call and 3 retries
    expect(global.fetch).toHaveBeenCalledTimes(4);
  });

  it("does not retry another error (a dead key)", async () => {
    global.fetch = jest.fn().mockResolvedValue(answer(403));

    const result = callApi("eventsround.php?id=1", true);
    const failure = expect(result).rejects.toThrow("answered 403");
    await jest.advanceTimersByTimeAsync(5000);

    await failure;
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});

describe("fetchEventsUntil — tennis", () => {
  const originalFetch = global.fetch;
  const atp = { leagueId: "4464", sport: "tennis" as const, competition: "ATP" };

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2027-01-01T12:00:00Z") });
  });

  afterEach(() => {
    jest.useRealTimers();
    global.fetch = originalFetch;
  });

  it("builds a match from its title and closes it one day early", async () => {
    // No round number: the next match is the only call
    const events = [{ idEvent: "1", strEvent: "Brisbane International Tiafoe vs Vukic", strTimestamp: "2027-01-05T00:00:00" }];
    global.fetch = jest.fn().mockResolvedValue(answer(200, { events }));

    const result = fetchEventsUntil(atp, new Date("2027-02-01T00:00:00Z"));
    await jest.advanceTimersByTimeAsync(5000);

    expect(await result).toEqual([
      {
        sport: "tennis",
        provider: "thesportsdb",
        externalId: "1",
        competition: "Brisbane International",
        homeTeam: { name: "Tiafoe" },
        awayTeam: { name: "Vukic" },
        startsAt: new Date("2027-01-05T00:00:00Z"),
        lockAt: new Date("2027-01-04T00:00:00Z"),
      },
    ]);
  });

  it("skips a match from an unknown tournament", async () => {
    const events = [{ idEvent: "2", strEvent: "Unknown Open Tiafoe vs Vukic", strTimestamp: "2027-01-05T00:00:00" }];
    global.fetch = jest.fn().mockResolvedValue(answer(200, { events }));

    const result = fetchEventsUntil(atp, new Date("2027-02-01T00:00:00Z"));
    await jest.advanceTimersByTimeAsync(5000);

    expect(await result).toEqual([]);
  });
});

describe("fetchEventsUntil — cycling", () => {
  const originalFetch = global.fetch;
  const tour = {
    leagueId: "4465",
    sport: "cyclisme" as const,
    competition: "UCI World Tour",
    riders: ["Mathieu van der Poel"],
    schedule: "days" as const,
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2027-01-01T12:00:00Z") });
  });

  afterEach(() => {
    jest.useRealTimers();
    global.fetch = originalFetch;
  });

  it("asks day by day and keeps every stage", async () => {
    const stage = (id: string, date: string) =>
      answer(200, { events: [{ idEvent: id, strEvent: `Stage ${id}`, strTimestamp: `${date}T00:00:00` }] });

    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(answer(200, { events: null }))
      .mockResolvedValueOnce(stage("1", "2027-01-02"))
      .mockResolvedValueOnce(stage("2", "2027-01-03"));

    const result = fetchEventsUntil(tour, new Date("2027-01-03T12:00:00Z"));
    await jest.advanceTimersByTimeAsync(10000);

    expect((await result).map((event) => event.externalId)).toEqual(["1", "2"]);
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });
});

describe("fetchEventResult", () => {
  const originalFetch = global.fetch;
  const match = (strStatus: string | null, intHomeScore: string | null, intAwayScore: string | null) =>
    answer(200, { events: [{ idEvent: "1", strStatus, intHomeScore, intAwayScore }] });

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    global.fetch = originalFetch;
  });

  it("gives the score of a finished match", async () => {
    global.fetch = jest.fn().mockResolvedValue(match("FT", "2", "1"));

    const result = fetchEventResult("1");
    await jest.advanceTimersByTimeAsync(5000);

    expect(await result).toEqual({ homeScore: 2, awayScore: 1 });
  });

  it("accepts AP, the NHL status after a shootout", async () => {
    global.fetch = jest.fn().mockResolvedValue(match("AP", "4", "3"));

    const result = fetchEventResult("1");
    await jest.advanceTimersByTimeAsync(5000);

    expect(await result).toEqual({ homeScore: 4, awayScore: 3 });
  });

  it("gives null for a match not started", async () => {
    global.fetch = jest.fn().mockResolvedValue(match("NS", null, null));

    const result = fetchEventResult("1");
    await jest.advanceTimersByTimeAsync(5000);

    expect(await result).toBeNull();
  });

  it("logs an unknown status that comes with a score", async () => {
    const log = jest.spyOn(console, "log").mockImplementation(() => {});
    global.fetch = jest.fn().mockResolvedValue(match("XYZ", "1", "0"));

    const result = fetchEventResult("1");
    await jest.advanceTimersByTimeAsync(5000);

    expect(await result).toBeNull();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('"XYZ"'));
  });
});
