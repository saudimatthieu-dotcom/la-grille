import { formatPoints } from "./formatPoints";

describe("formatPoints", () => {
  it("keeps the singular for 0 and 1", () => {
    expect(formatPoints(0)).toBe("0 pt");
    expect(formatPoints(1)).toBe("1 pt");
  });

  it("takes the plural from 2", () => {
    expect(formatPoints(2)).toBe("2 pts");
  });
});
