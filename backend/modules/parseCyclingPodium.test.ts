import { parseCyclingPodium } from "./parseCyclingPodium";

const row = (intPosition: string, strPlayer: string) => ({ intPosition, strPlayer });

describe("parseCyclingPodium", () => {
  it("gives the 3 first riders, spelled like in the list", () => {
    const rows = [row("2", "Tim van Dijke"), row("1", "Tadej Pogacar"), row("3", "Florian Vermeersch")];

    expect(parseCyclingPodium(rows, ["Tadej Pogačar"])).toEqual([
      "Tadej Pogačar",
      "Tim van Dijke",
      "Florian Vermeersch",
    ]);
  });

  it("gives null when only the winner is known", () => {
    expect(parseCyclingPodium([row("1", "Lotte Kopecky")], [])).toBeNull();
  });

  it("gives null when there is no result yet", () => {
    expect(parseCyclingPodium([], [])).toBeNull();
  });
});
