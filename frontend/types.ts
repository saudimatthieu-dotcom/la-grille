import { SPORT_ICONS } from "./config/sports";

export type SportEvent = {
  _id: string;
  sport: keyof typeof SPORT_ICONS;
  competition: string;
  homeTeam?: { name: string; logo?: string };
  awayTeam?: { name: string; logo?: string };
  participants?: { name: string }[];
  startsAt: string;
  lockAt: string;
  ouLine?: number;
  status: "scheduled" | "live" | "finished" | "cancelled";
  result?: {
    homeScore?: number;
    awayScore?: number;
    podium?: string[];
    winner?: string;
    finalist?: string;
  };
};

// What the player entered — the shape depends on the sport
export type PredictionPayload = {
  homeScore?: number;
  awayScore?: number;
  winner?: string;
  overUnder?: "over" | "under";
  podium?: string[];
  finalist?: string;
};

export type BonusKind = "doubleur" | "assurance" | "bouclier";

// The bonus put on one prediction in one league (one at most: bonuses don't stack)
export type Bonus = {
  doubleur?: boolean;
  assurance?: boolean;
  bouclier?: boolean;
};

export type Prediction = {
  _id: string;
  event: string;
  payload: PredictionPayload;
  // Raw points, without any bonus — the bonuses count per league
  points: number | null;
  // The bonus I put on it in its league (null: none)
  bonus: BonusKind | null;
};

// The 3 tabs of a league screen
export type LeagueTab = "grid" | "ranking" | "chat" | "debrief";

// A player as the Debrief shows them
export type DebriefPlayer = { username: string; avatar: string | null };

// A private league's last week, as GET /debriefs sends it (worked out on Monday)
export type DebriefData = {
  season: number;
  week: number;
  gridId: string;
  matchCount: number;
  champions: (DebriefPlayer & { points: number; total: number | null })[];
  comeback: (DebriefPlayer & { places: number }) | null;
  bestBySport: (DebriefPlayer & { sport: string; percent: number; correct: number; total: number })[];
  perfect: DebriefPlayer[];
  surprise: (DebriefPlayer & { points: number; rank: number }) | null;
};

// One line of the league chat — user is null for system logs (sabotage, bouclier)
// The emoji reactions under a chat message, counted per emoji (GET /messages/league)
export type ReactionSummary = { emoji: string; count: number; mine: boolean };

export type ChatMessage = {
  _id: string;
  type: "chat" | "system";
  text: string;
  user: { _id: string; username: string; avatar?: string | null } | null;
  // System messages: what they announce (e.g. "warmup": a new league waiting for its first grid) —
  // the Monday cards ("leader", "rise", "fall") also send their two lines
  meta?: { kind?: string; title?: string; detail?: string } | null;
  // Players' messages only (none on the game's logs)
  reactions?: ReactionSummary[];
  createdAt: string;
};

// My profile as GET /users/me sends it — the VIP and admin status are read from the server, not kept in Redux
export type Me = {
  username: string;
  email: string;
  avatar: string | null;
  isAdmin: boolean;
  isVip: boolean;
  vipUntil: string | null;
  notifications: NotificationSettings;
  badges?: EarnedBadge[];
};

// A badge I won: which one, how many times ("Champion ×3"), since when
export type EarnedBadge = { id: string; count: number; firstAt: string };

// The 5 push notifications, each switchable in Profil
export type NotificationKind = "newGrid" | "closingSoon" | "firstPoints" | "weekend" | "results";
export type NotificationSettings = Record<NotificationKind, boolean>;

// One match of the picks screen (GET /picks)
export type PickEvent = SportEvent & { isLocked: boolean };

// One line of a past season's podium (ties share a rank)
export type PodiumRow = { user: string; username: string; points: number; rank: number };

// A private league's season, as GET /leagues/:id/season sends it
export type SeasonInfo = {
  number: number;
  weeks: number;
  weekIndex: number;
  endsAt: string | null;
  // When the season's first grid comes out (a Tuesday 00:00)
  firstGridAt: string | null;
  // waiting: the players warm up until the first grid — running: predictions open —
  // ending: last matches being scored — finished: waiting for the creator
  state: "waiting" | "running" | "ending" | "finished";
  isOwner: boolean;
  canChooseLength: boolean;
  lastPodium: PodiumRow[];
  // A finished season: the day the league is deleted if the creator doesn't start the next one
  deletesAt: string | null;
};

// The palmarès: a private league's past seasons, the public league's monthly winners
export type PastSeason = { number: number; weeks: number; endsAt: string; podium: PodiumRow[] };
export type MonthlyWinners = { month: string; winners: { user: string; username: string; points: number }[] };
