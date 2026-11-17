import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { GRID_TYPES } from "../config/gridTypes";
import { colors } from "../config/theme";
import type { MyLeague } from "./HomeLeagueCard";

type Props = {
  leagues: MyLeague[];
  selectedId: string;
  onSelect: (league: MyLeague) => void;
};

// The row of buttons at the top of the Grille tab: one per league, to move from one grid to the next.
// Each shows how many matches I predicted; a ticked one is finished
export default function GridSwitcher({ leagues, selectedId, onSelect }: Props) {
  const chips = leagues.map((league) => {
    const gridType = GRID_TYPES.find((type) => type.value === league.gridType);
    const total = league.total ?? 0;
    const isDone = total > 0 && league.filled >= total;
    const isSelected = league._id === selectedId;

    return (
      <TouchableOpacity
        key={league._id}
        style={[styles.chip, isSelected && styles.chipSelected]}
        onPress={() => onSelect(league)}
        activeOpacity={0.8}
      >
        <View style={styles.chipTitleRow}>
          <Ionicons
            name={isDone ? "checkmark-circle" : (gridType?.icon ?? "trophy-outline")}
            size={16}
            color={isSelected ? colors.bg : colors.accent}
          />
          <Text style={[styles.chipName, isSelected && styles.chipTextSelected]} numberOfLines={1}>
            {league.name}
          </Text>
        </View>
        <Text style={[styles.chipCount, isSelected && styles.chipTextSelected]}>
          {league.filled} / {league.total ?? "–"}
        </Text>
      </TouchableOpacity>
    );
  });

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.scroll}>
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    marginBottom: 16,
    flexGrow: 0,
  },
  row: {
    gap: 8,
  },
  chip: {
    minWidth: 110,
    maxWidth: 170,
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  chipSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  chipName: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  chipCount: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
  },
  chipTextSelected: {
    color: colors.bg,
  },
});
