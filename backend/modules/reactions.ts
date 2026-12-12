// Emoji reactions on chat messages, like WhatsApp (client 2026-12-11: any emoji of the phone's keyboard).
// One reaction per player and message: picking another emoji replaces it, picking the same one removes it

type Reaction = { user?: unknown; emoji?: string | null };

// What the app shows under a message: each emoji, how many players picked it, and whether I'm one of them
export type ReactionSummary = { emoji: string; count: number; mine: boolean };

// Longest emoji kept: a family or a flag with skin tones is a few code points, never a sentence
const MAX_EMOJI_LENGTH = 16;

// Only emoji characters and the invisible pieces that join them (skin tones, zero-width joiner, variation selector,
// the tags of the Scotland-like flags) — a digit, # or * only as a keycap (1️⃣)
const EMOJI_ONLY =
  /^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0f\u{E0020}-\u{E007F}]|[0-9#*]\ufe0f?\u20e3)+$/u;

// One emoji, not text: "👍", "❤️", "🇫🇷" are fine — "ok", "1", "👍 bravo" aren't
export function isEmoji(value: unknown): value is string {
  return typeof value === "string" && value.length <= MAX_EMOJI_LENGTH && EMOJI_ONLY.test(value);
}

// The message's reactions once this player picked an emoji: added, replaced, or removed if it was already theirs
export function toggleReaction<T extends Reaction>(reactions: T[], userId: string, emoji: string) {
  const mine = reactions.find((reaction) => String(reaction.user) === userId);
  const others = reactions.filter((reaction) => String(reaction.user) !== userId);

  if (mine?.emoji === emoji) {
    return { reactions: others, added: false };
  }

  return { reactions: [...others, { user: userId, emoji }], added: true };
}

// Groups a message's reactions by emoji, in the order they first appeared
export function summarizeReactions(reactions: Reaction[], userId: string): ReactionSummary[] {
  const summary: ReactionSummary[] = [];

  reactions.forEach((reaction) => {
    if (!reaction.emoji) {
      return;
    }

    const isMine = String(reaction.user) === userId;
    const existing = summary.find((row) => row.emoji === reaction.emoji);

    if (existing) {
      existing.count += 1;
      existing.mine = existing.mine || isMine;
    } else {
      summary.push({ emoji: reaction.emoji, count: 1, mine: isMine });
    }
  });

  return summary;
}
