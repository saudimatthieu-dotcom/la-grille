import { tennisLockAt } from "./tennisLockAt";

describe("tennisLockAt", () => {
  it("closes one day early when the time is unknown", () => {
    expect(tennisLockAt(new Date("2027-01-05T00:00:00Z"))).toEqual(new Date("2027-01-04T00:00:00Z"));
  });

  it("closes at the start of the match when the time is known", () => {
    expect(tennisLockAt(new Date("2027-01-05T14:30:00Z"))).toEqual(new Date("2027-01-05T14:30:00Z"));
  });
});
