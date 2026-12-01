// Competitions imported by POST /admin/sync-events
// ⚠️ Free API keys = development only. Licensing must be checked before the store release.

export type Competition = {
  leagueId: string;
  sport: "football" | "basket" | "rugby" | "handball" | "americanfootball" | "hockey" | "baseball" | "tennis" | "cyclisme";
  competition: string;
  riders?: string[];
  ouLine?: number;
  schedule?: "rounds" | "weekends" | "days";
};

export const THESPORTSDB_COMPETITIONS: Competition[] = [
  // Football
  { leagueId: "4334", sport: "football", competition: "Ligue 1" },
  { leagueId: "4328", sport: "football", competition: "Premier League" },
  { leagueId: "4335", sport: "football", competition: "Liga" },
  { leagueId: "4332", sport: "football", competition: "Serie A" },
  { leagueId: "4401", sport: "football", competition: "Ligue 2" },
  { leagueId: "4484", sport: "football", competition: "Coupe de France" },
  { leagueId: "4480", sport: "football", competition: "Ligue des champions" },
  { leagueId: "4481", sport: "football", competition: "Ligue Europa" },
  { leagueId: "5071", sport: "football", competition: "Ligue Europa Conférence" },
  { leagueId: "4490", sport: "football", competition: "Ligue des nations" },
  { leagueId: "4346", sport: "football", competition: "MLS" },
  { leagueId: "4849", sport: "football", competition: "Women's Super League" },
  // more
  { leagueId: "4387", sport: "basket", competition: "NBA", ouLine: 227.5, schedule: "weekends" },
  { leagueId: "4423", sport: "basket", competition: "Betclic Élite", ouLine: 165.5 },
  { leagueId: "4430", sport: "rugby", competition: "Top 14", ouLine: 42.5 },
  { leagueId: "4414", sport: "rugby", competition: "Premiership", ouLine: 50.5 },
  { leagueId: "4714", sport: "rugby", competition: "Tournoi des Six Nations", ouLine: 46.5 },
  { leagueId: "4536", sport: "handball", competition: "Starligue", ouLine: 58.5 },
  // American sports 
  { leagueId: "4391", sport: "americanfootball", competition: "NFL", ouLine: 45.5 },
  { leagueId: "4380", sport: "hockey", competition: "NHL", ouLine: 5.5, schedule: "weekends" },
  { leagueId: "4424", sport: "baseball", competition: "MLB", ouLine: 8.5, schedule: "weekends" },
  // Tennis
  { leagueId: "4464", sport: "tennis", competition: "ATP" },
  { leagueId: "4517", sport: "tennis", competition: "WTA" },
  // Cycling: TheSportsDB gives no start list, so the riders players pick from are listed here.
  // Spelled like in TheSportsDB's results (checked December 2026) — to update each season
  {
    leagueId: "4465",
    sport: "cyclisme",
    competition: "UCI World Tour",
    schedule: "days",
    riders: [
      // Stage races
      "Tadej Pogačar",
      "Jonas Vingegaard",
      "Remco Evenepoel",
      "Primož Roglič",
      "João Almeida",
      "Juan Ayuso",
      "Isaac del Toro",
      "Antonio Tiberi",
      "Felix Gall",
      "Jay Vine",
      "Luke Plapp",
      "Lennert Van Eetvelt",
      "Tobias Halland Johannessen",
      // Classics and puncheurs
      "Mathieu van der Poel",
      "Wout van Aert",
      "Tom Pidcock",
      "Mads Pedersen",
      "Christophe Laporte",
      "Jhonatan Narváez",
      "Tim van Dijke",
      "Florian Vermeersch",
      "Joshua Tarling",
      // Sprinters
      "Jasper Philipsen",
      "Jonathan Milan",
      "Tim Merlier",
      "Biniam Girmay",
      "Arnaud De Lie",
      "Sam Welsford",
      "Ethan Vernon",
      "Tobias Lund Andresen",
      "Matthew Brennan",
      "Laurence Pithie",
    ],
  },
  {
    leagueId: "5312",
    sport: "cyclisme",
    competition: "UCI World Tour femmes",
    schedule: "days",
    riders: [
      "Lotte Kopecky",
      "Demi Vollering",
      "Pauline Ferrand-Prévot",
      "Katarzyna Niewiadoma",
      "Elisa Longo Borghini",
      "Anna van der Breggen",
      "Marlen Reusser",
      "Kimberley Le Court",
      "Évita Muzic",
      "Cédrine Kerbaol",
      "Puck Pieterse",
      "Marianne Vos",
      "Mischa Bredewold",
      "Élise Chabbey",
      "Karlijn Swinkels",
      "Noemi Rüegg",
      // Sprinters
      "Lorena Wiebes",
      "Charlotte Kool",
      "Elisa Balsamo",
      "Ally Wollaston",
      "Femke Gerritse",
      "Sarah Van Dam",
    ],
  },
];
