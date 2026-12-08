import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import { colors, tileShadow } from "../config/theme";
import type { LastGrid } from "../data/useLastGrid";
import ProgressRing from "./ProgressRing";

type Props = {
  lastGrid: LastGrid;
  leagueName: string;
  onOpen: () => void;
};

// "Ma dernière grille corrigée": my score ring, the points it gave and a button to open it
export default function LastGridCard({ lastGrid, leagueName, onOpen }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="flag-checkered" size={28} color={colors.accent} />
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
          Ma dernière grille corrigée
        </Text>
      </View>
      <Text style={styles.where} numberOfLines={1}>
        {leagueName} · Semaine {lastGrid.week}
      </Text>

      <View style={styles.body}>
        <View style={styles.ring}>
          <ProgressRing value={lastGrid.correct} max={lastGrid.total} />
          <Text style={styles.muted}>bons pronostics</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.points}>
          {/* Always one line: a big score shrinks instead of breaking into "+12" / "pts" */}
          <Text style={styles.pointsValue} numberOfLines={1} adjustsFontSizeToFit>
            +{lastGrid.points} pts
          </Text>
          <Text style={styles.muted}>obtenus</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.button} onPress={onOpen} activeOpacity={0.8}>
        <Text style={styles.buttonText}>Voir ma grille</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.accent} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  where: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 40,
    marginBottom: 10,
  },
  body: {
    flexDirection: "row",
    alignItems: "center",
  },
  ring: {
    alignItems: "center",
    gap: 6,
  },
  divider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: colors.border,
    marginHorizontal: 12,
  },
  points: {
    flex: 1,
    alignItems: "center",
  },
  pointsValue: {
    color: colors.accent,
    fontSize: 24,
    fontWeight: "900",
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    gap: 2,
    borderColor: colors.accent,
    borderWidth: 1.5,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  buttonText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "800",
  },
});
