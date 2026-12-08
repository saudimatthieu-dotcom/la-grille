import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { GRID_TYPES } from "../config/gridTypes";
import { colors } from "../config/theme";
import { ordinal } from "../utils/format";
import type { MyLeague } from "./HomeLeagueCard";

type Props = {
  league: MyLeague;
  onPress: () => void;
};

// One line of "Mes classements": my rank in a league and how it moved since last week (yellow ▲ up, red ▼ down)
export default function ResultLeagueRow({ league, onPress }: Props) {
  const gridType = GRID_TYPES.find((type) => type.value === league.gridType);
  const change = league.myRankChange ?? 0;

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.icon}>
        {/* The public league: everyone plays it, hence the group icon */}
        <Ionicons
          name={league.isPublic ? "people-outline" : (gridType?.icon ?? "trophy-outline")}
          size={22}
          color={colors.accent}
        />
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {league.name}
        </Text>
        <Text style={styles.type}>Grille {gridType?.label.toLowerCase()}</Text>
      </View>

      <View style={styles.divider} />

      <Text style={styles.rank} numberOfLines={1} adjustsFontSizeToFit>
        {ordinal(league.myRank)} / {league.members.length}
      </Text>

      <View style={styles.change}>
        {change > 0 && <Ionicons name="caret-up" size={16} color={colors.accent} />}
        {change < 0 && <Ionicons name="caret-down" size={16} color={colors.danger} />}
        {change === 0 && <Text style={styles.same}>=</Text>}
        {change !== 0 && (
          <Text style={[styles.changeText, { color: change > 0 ? colors.accent : colors.danger }]}>
            {change > 0 ? `+${change}` : change}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.bg,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderColor: colors.accent,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
  },
  type: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
  },
  divider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: colors.border,
  },
  // Up to "100e / 120" on one line; beyond that the text shrinks
  rank: {
    minWidth: 58,
    maxWidth: 96,
    textAlign: "center",
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  change: {
    width: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 2,
  },
  changeText: {
    fontSize: 14,
    fontWeight: "800",
  },
  same: {
    color: colors.muted,
    fontSize: 16,
    fontWeight: "800",
  },
});
