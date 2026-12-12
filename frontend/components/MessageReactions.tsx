import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { colors } from "../config/theme";
import type { ReactionSummary } from "../types";

type Props = {
  reactions: ReactionSummary[];
  // My bubble: the counters line up on the right, under it
  isMe: boolean;
  // Tapping a counter adds this emoji, or removes it if it's mine
  onToggle: (emoji: string) => void;
};

// The counters under a message: "👍 3  🔥 1" — mine outlined in green
export default function MessageReactions({ reactions, isMe, onToggle }: Props) {
  if (reactions.length === 0) {
    return null;
  }

  const chips = reactions.map((reaction) => (
    <TouchableOpacity
      key={reaction.emoji}
      style={[styles.chip, reaction.mine && styles.chipMine]}
      onPress={() => onToggle(reaction.emoji)}
    >
      <Text style={styles.emoji}>{reaction.emoji}</Text>
      <Text style={styles.count}>{reaction.count}</Text>
    </TouchableOpacity>
  ));

  return <View style={[styles.row, isMe ? styles.rowMe : styles.rowOther]}>{chips}</View>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 4,
  },
  // Under the bubble, past the other player's avatar (30 + 8)
  rowOther: {
    marginLeft: 38,
  },
  rowMe: {
    justifyContent: "flex-end",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  chipMine: {
    borderColor: colors.accent,
  },
  emoji: {
    fontSize: 15,
  },
  count: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
});
