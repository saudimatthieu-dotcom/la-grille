import { isEmoji, summarizeReactions, toggleReaction } from "./reactions";

describe("isEmoji", () => {
  it("accepts any emoji of the keyboard, with skin tones and flags", () => {
    ["👍", "❤️", "🔥", "😂", "👍🏽", "🇫🇷", "👨‍👩‍👧", "1️⃣", "🏴󠁧󠁢󠁳󠁣󠁴󠁿"].forEach((emoji) => expect(isEmoji(emoji)).toBe(true));
  });

  it("refuses text, digits and empty values", () => {
    ["ok", "1", "#", "", " ", "👍 bravo", "<b>", null, 3].forEach((value) => expect(isEmoji(value)).toBe(false));
  });
});

describe("toggleReaction", () => {
  const reactions = [
    { user: "julie", emoji: "👍" },
    { user: "paul", emoji: "🔥" },
  ];

  it("adds my reaction", () => {
    expect(toggleReaction(reactions, "lea", "😂")).toEqual({
      reactions: [...reactions, { user: "lea", emoji: "😂" }],
      added: true,
    });
  });

  it("replaces my reaction with another emoji (one per player)", () => {
    expect(toggleReaction(reactions, "julie", "😂").reactions).toEqual([
      { user: "paul", emoji: "🔥" },
      { user: "julie", emoji: "😂" },
    ]);
  });

  it("removes my reaction when I pick the same emoji again", () => {
    expect(toggleReaction(reactions, "julie", "👍")).toEqual({ reactions: [{ user: "paul", emoji: "🔥" }], added: false });
  });
});

describe("summarizeReactions", () => {
  it("counts each emoji, in order, and says which one is mine", () => {
    const reactions = [
      { user: "julie", emoji: "👍" },
      { user: "paul", emoji: "🔥" },
      { user: "lea", emoji: "👍" },
    ];

    expect(summarizeReactions(reactions, "lea")).toEqual([
      { emoji: "👍", count: 2, mine: true },
      { emoji: "🔥", count: 1, mine: false },
    ]);
  });
});
