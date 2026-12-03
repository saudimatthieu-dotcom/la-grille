import { useEffect, useRef } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, type ScrollViewInstance } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { GRID_TYPES } from "../config/gridTypes";
import { colors, tileShadow } from "../config/theme";
import type { MyLeague } from "./HomeLeagueCard";

type Props = {
  leagues: MyLeague[];
  selectedId: string;
  onSelect: (league: MyLeague) => void;
};

// Width of one button + the gap: the arrows scroll by this much
const CHIP_WIDTH = 150;
const GAP = 6;

// The bar at the top of the Grille tab: one button per league (‹ › go to the previous / next one).
// Each shows how many matches I predicted; a ticked one is finished
export default function GridSwitcher({ leagues, selectedId, onSelect }: Props) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const index = Math.max(0, leagues.findIndex((league) => league._id === selectedId));

  // Keeps the chosen button in view (also when it was chosen with an arrow)
  useEffect(() => {
    scrollRef.current?.scrollTo({ x: Math.max(0, (index - 0.5) * (CHIP_WIDTH + GAP)), animated: true });
  }, [index]);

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
            size={18}
            color={isSelected ? colors.bg : colors.accent}
          />
          <Text style={[styles.chipName, isSelected && styles.chipTextSelected]} numberOfLines={1}>
            {league.name}
          </Text>
        </View>
        <Text style={[styles.chipCount, isSelected && styles.chipCountSelected]}>
          {league.filled} / {league.total ?? "–"}
        </Text>
      </TouchableOpacity>
    );
  });

  const goTo = (step: number) => {
    const next = leagues[index + step];
    if (next) {
      onSelect(next);
    }
  };

  return (
    <View style={styles.bar}>
      <TouchableOpacity onPress={() => goTo(-1)} disabled={index === 0} style={styles.arrow}>
        <Ionicons name="chevron-back" size={22} color={index === 0 ? colors.border : colors.muted} />
      </TouchableOpacity>

      <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {chips}
      </ScrollView>

      <TouchableOpacity onPress={() => goTo(1)} disabled={index === leagues.length - 1} style={styles.arrow}>
        <Ionicons
          name="chevron-forward"
          size={22}
          color={index === leagues.length - 1 ? colors.border : colors.muted}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 26,
    padding: 5,
    marginBottom: 16,
  },
  arrow: {
    paddingHorizontal: 4,
  },
  row: {
    gap: GAP,
  },
  chip: {
    width: CHIP_WIDTH,
    alignItems: "center",
    borderRadius: 22,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  chipSelected: {
    backgroundColor: colors.accent,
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
    fontSize: 15,
    fontWeight: "700",
    marginTop: 2,
  },
  chipTextSelected: {
    color: colors.bg,
  },
  chipCountSelected: {
    color: colors.bg,
  },
});
