import { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import { colors, tileShadow } from "../config/theme";
import { SPORT_ICONS, SPORT_LABELS } from "../config/sports";
import type { Token } from "../data/api";
import { loadMyStats } from "../data/users";

type Props = {
  token: Token;
  // My points in all my leagues
  totalPoints: number;
  onOpenStats: () => void;
  onOpenVip: () => void;
};

type Stats = {
  total: number;
  correct: number;
  perfect: number;
  bySport: { sport: string; total: number; correct: number }[];
};

type Tile = { icon: keyof typeof Ionicons.glyphMap; value: string; label: string };

// 3 / 4 → "75%" — "—" when there's nothing to count (or I'm not VIP)
function percent(value: number, total: number) {
  return total > 0 ? `${Math.round((value / total) * 100)}%` : "—";
}

// "Mes statistiques" on the Résultats tab: 6 tiles — real numbers for a VIP, locked for the others
export default function StatsPreview({ token, totalPoints, onOpenStats, onOpenVip }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [isVip, setIsVip] = useState(false);

  useEffect(() => {
    loadMyStats(token)
      .then((data) => {
        if (data.result) {
          setStats(data.stats);
          setIsVip(true);
        }
      })
      .catch(() => {});
  }, [token]);

  // My 3 most played sports (football / basket / tennis on the mockup)
  const sportTiles: Tile[] = (stats?.bySport ?? []).slice(0, 3).map((row) => ({
    icon: SPORT_ICONS[row.sport as keyof typeof SPORT_ICONS] ?? "trophy-outline",
    value: percent(row.correct, row.total),
    label: `de bons pronostics (${SPORT_LABELS[row.sport] ?? row.sport})`,
  }));
  // Not VIP, or not enough sports yet: empty tiles keep the grid in shape
  while (sportTiles.length < 3) {
    sportTiles.push({ icon: "football-outline", value: "—", label: "de bons pronostics" });
  }

  const tiles: Tile[] = [
    ...sportTiles,
    { icon: "star-outline", value: isVip ? totalPoints.toLocaleString("fr-FR") : "—", label: "points gagnés" },
    { icon: "locate-outline", value: percent(stats?.correct ?? 0, stats?.total ?? 0), label: "sur les vainqueurs" },
    { icon: "podium-outline", value: percent(stats?.perfect ?? 0, stats?.total ?? 0), label: "sur les scores exacts" },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="crown-outline" size={30} color={colors.accent} />
        <View>
          <View style={styles.titleRow}>
            <Text style={styles.title}>Mes statistiques</Text>
            <Text style={styles.vipBadge}>VIP</Text>
          </View>
          <Text style={styles.hint}>Vos performances en détail</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {tiles.map((tile, index) => (
          <View key={index} style={styles.tile}>
            <View style={styles.tileTop}>
              <Ionicons name={tile.icon} size={20} color={colors.accent} />
              <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
                {tile.value}
              </Text>
            </View>
            <Text style={styles.tileLabel} numberOfLines={2}>
              {tile.label}
            </Text>
          </View>
        ))}
      </View>

      <TouchableOpacity style={styles.cta} onPress={isVip ? onOpenStats : onOpenVip} activeOpacity={0.8}>
        <Ionicons name={isVip ? "stats-chart-outline" : "lock-closed-outline"} size={18} color={colors.accent} />
        <Text style={styles.ctaText}>
          {isVip ? "Voir toutes mes stats" : "Accédez à toutes vos stats avec le Pass VIP"}
        </Text>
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
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  vipBadge: {
    color: colors.bg,
    backgroundColor: colors.accent,
    fontSize: 12,
    fontWeight: "900",
    borderRadius: 8,
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  hint: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderRadius: 12,
    overflow: "hidden",
    gap: 1,
    backgroundColor: colors.border,
  },
  tile: {
    width: "33%",
    flexGrow: 1,
    alignItems: "center",
    backgroundColor: colors.bg,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  tileTop: {
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  tileValue: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  tileLabel: {
    color: colors.muted,
    fontSize: 11,
    textAlign: "center",
    marginTop: 4,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: 20,
    backgroundColor: "rgba(86, 204, 86, 0.08)",
    paddingVertical: 10,
    marginTop: 12,
  },
  ctaText: {
    flexShrink: 1,
    color: colors.accent,
    fontSize: 13,
    fontWeight: "800",
  },
});
