import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { BADGES } from "../config/badges";
import { colors } from "../config/theme";
import type { EarnedBadge } from "../types";

type Props = {
  earned: EarnedBadge[];
};

// The 20 badges: the ones won in colour (×2 when won again), the others greyed out — a tap says how to win it
export default function BadgeGrid({ earned }: Props) {
  const cells = BADGES.map((badge) => {
    const won = earned.find((item) => item.id === badge.id);

    return (
      <TouchableOpacity
        key={badge.id}
        style={styles.cell}
        onPress={() => Alert.alert(badge.name, won ? `${badge.description}\n\nGagné ${won.count} fois.` : badge.description)}
        accessibilityLabel={`${badge.name}${won ? "" : " (pas encore gagné)"}`}
      >
        <Image source={badge.image} style={[styles.image, !won && styles.locked]} resizeMode="contain" />
        {won && won.count > 1 && <Text style={styles.count}>×{won.count}</Text>}
      </TouchableOpacity>
    );
  });

  return (
    <View>
      <Text style={styles.summary}>
        {earned.length} / {BADGES.length} badges
      </Text>
      <View style={styles.grid}>{cells}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  // 4 per line
  cell: {
    width: "23%",
    aspectRatio: 0.85,
    alignItems: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  // Not won yet: a shadow of the badge, to show what is left to win
  locked: {
    opacity: 0.2,
  },
  count: {
    position: "absolute",
    top: 0,
    right: 0,
    backgroundColor: colors.accent,
    color: colors.bg,
    fontSize: 12,
    fontWeight: "900",
    borderRadius: 10,
    paddingHorizontal: 6,
    overflow: "hidden",
  },
});
