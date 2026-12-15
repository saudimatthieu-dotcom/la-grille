import { sameClub } from "./handballClubs";

describe("sameClub", () => {
  it("recognizes a club under its two names, with or without accents", () => {
    expect(sameClub("PAUC Handball", "Aix")).toBe(true);
    expect(sameClub("Saint-Raphaël Var Handball", "St. Raphael")).toBe(true);
    expect(sameClub("Paris Saint-Germain Handball", "PSG")).toBe(true);
    expect(sameClub("USAM Nîmes Gard", "Nimes")).toBe(true);
  });

  it("tells two clubs apart", () => {
    expect(sameClub("HBC Nantes", "Nimes")).toBe(false);
  });

  it("gives false for an unknown club, even with the same name twice", () => {
    expect(sameClub("Unknown HB", "Unknown HB")).toBe(false);
  });

  // API-Sports' own list (/teams, season 2024) against TheSportsDB's names (week 50 of 2026)
  it("matches the real names of both sources", () => {
    const pairs = [
      ["PAUC Handball", "Aix"],
      ["Saint-Raphaël Var Handball", "St. Raphael"],
      ["Cesson Rennes MHB", "Cesson Rennes-Metropole"],
      ["Chambéry Savoie Handball", "Chambery Savoie"],
      ["C Chartres Métropole Handball", "Chartres"],
      ["Dunkerque Handball Grand Littoral", "Dunkerque"],
      ["Limoges Handball", "Limoges"],
      ["HBC Nantes", "Nantes"],
      ["USAM Nîmes Gard", "Nimes"],
      ["Paris Saint-Germain Handball", "PSG"],
      ["Fenix Toulouse Handball", "Toulouse"],
      ["Tremblay-en-France Handball", "Tremblay"],
    ];

    pairs.forEach(([theSportsDb, apiSports]) => expect(sameClub(theSportsDb, apiSports)).toBe(true));
  });

  it("knows the other clubs of API-Sports' list", () => {
    ["Creteil", "Istres", "Ivry", "Montpellier"].forEach((name) => expect(sameClub(name, name)).toBe(true));
  });
});
