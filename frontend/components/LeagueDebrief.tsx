import { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";

import type { RootState, RootStackParamList } from "../App";
import { SPORT_ICONS, SPORT_LABELS } from "../config/sports";
import { colors, tileShadow, titleFont } from "../config/theme";
import type { DebriefData, DebriefPlayer } from "../types";
import { formatWeek, ordinal } from "../utils/format";
import { loadDebrief } from "../data/debriefs";
import Avatar from "./Avatar";
import Mascot from "./Mascot";

type Props = {
  leagueId: string;
  leagueName: string;
};

// "Julie", "Julie et Paul", "Julie, Paul et Léa"
function names(players: DebriefPlayer[]) {
  const list = players.map((player) => player.username);
  return list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} et ${list[list.length - 1]}`;
}

// One tile of the Debrief: its icon, its title, then what it tells
function Tile({ icon, title, children }: { icon: keyof typeof Ionicons.glyphMap; title: string; children: React.ReactNode }) {
  return (
    <View style={styles.tile}>
      <View style={styles.tileHeader}>
        <Ionicons name={icon} size={22} color={colors.accent} />
        <Text style={styles.tileTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

// The Debrief tab (client's mockup): last week in a private league — champion, comeback, best per sport,
// perfect week and the surprise. Worked out on Monday with the results, so it shows the week before
export default function LeagueDebrief({ leagueId, leagueName }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const token = useSelector((state: RootState) => state.user.value.token);
  const isFocused = useIsFocused();

  // undefined: loading — null: no week scored yet in this league
  const [debrief, setDebrief] = useState<DebriefData | null | undefined>(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    loadDebrief(leagueId, token)
      .then((data) => {
        if (data.result) {
          setDebrief(data.debrief);
        } else {
          setError(data.error);
        }
      })
      .catch(() => setError("Impossible de contacter le serveur"));
  }, [isFocused, leagueId, token]);

  if (error !== "") {
    return <Text style={styles.error}>{error}</Text>;
  }

  if (debrief === undefined) {
    return null;
  }

  // A new league: nothing to tell yet
  if (debrief === null) {
    return (
      <View style={styles.empty}>
        <Mascot pose="results" size={140} />
        <Text style={styles.emptyText}>Le premier Debrief arrive le lundi, avec les résultats de la semaine.</Text>
      </View>
    );
  }

  const champion = debrief.champions[0];

  const sportRows = debrief.bestBySport.map((row) => (
    <View key={row.sport} style={styles.sportRow}>
      <Ionicons name={SPORT_ICONS[row.sport as keyof typeof SPORT_ICONS] ?? "trophy-outline"} size={20} color={colors.muted} />
      <Text style={styles.sportName} numberOfLines={1}>
        {SPORT_LABELS[row.sport] ?? row.sport}
      </Text>
      <Text style={styles.sportWinner} numberOfLines={1}>
        {row.username}
      </Text>
      <Text style={styles.sportPercent}>{row.percent} %</Text>
    </View>
  ));

  return (
    <View>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Le Debrief</Text>f
          <Text style={styles.subtitle}>de la semaine</Text>
          <View style={styles.weekChip}>
            <Ionicons name="calendar-outline" size={16} color={colors.accent} />
            <Text style={styles.weekText}>
              Semaine {debrief.week} · {formatWeek(debrief.season, debrief.week)}
            </Text>
          </View>
        </View>
        <Mascot pose="commentator" size={120} />
      </View>

      <Tile icon="ribbon-outline" title="Le champion de la semaine">
        {champion ? (
          <View style={styles.player}>
            <Avatar avatar={champion.avatar} username={champion.username} size={56} />
            <View style={styles.playerText}>
              <Text style={styles.playerName}>{names(debrief.champions)}</Text>
              <Text style={styles.highlight}>{champion.points} pts</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.muted}>Personne n&apos;a marqué de points cette semaine.</Text>
        )}
      </Tile>

      <Tile icon="trending-up" title="La plus belle remontée">
        {debrief.comeback ? (
          <View style={styles.player}>
            <Avatar avatar={debrief.comeback.avatar} username={debrief.comeback.username} size={56} />
            <View style={styles.playerText}>
              <Text style={styles.playerName}>{debrief.comeback.username}</Text>
              <Text style={styles.highlight}>
                +{debrief.comeback.places} place{debrief.comeback.places > 1 ? "s" : ""}
              </Text>
              <Text style={styles.muted}>Bravo pour ce retour !</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.muted}>Pas de remontée cette semaine : le classement n&apos;a pas bougé.</Text>
        )}
      </Tile>

      <Tile icon="star-outline" title="Le meilleur par sport">
        {sportRows.length > 0 ? sportRows : <Text style={styles.muted}>Pas assez de pronos par sport cette semaine.</Text>}
      </Tile>

      <Tile icon="shield-checkmark-outline" title="Le sans-faute de la semaine">
        {debrief.perfect.length > 0 ? (
          <View style={styles.playerText}>
            <Text style={styles.playerName}>{names(debrief.perfect)}</Text>
            <Text style={styles.highlight}>
              {debrief.matchCount} / {debrief.matchCount}
            </Text>
            <Text style={styles.muted}>Une performance parfaite !</Text>
          </View>
        ) : (
          <View style={styles.player}>
            <Mascot pose="results" size={56} />
            <Text style={[styles.muted, styles.playerText]}>Personne cette semaine… À toi de jouer la prochaine fois !</Text>
          </View>
        )}
      </Tile>

      {debrief.surprise && (
        <Tile icon="sparkles-outline" title="La surprise de la semaine">
          <View style={styles.player}>
            <Avatar avatar={debrief.surprise.avatar} username={debrief.surprise.username} size={56} />
            <View style={styles.playerText}>
              <Text style={styles.playerName}>{debrief.surprise.username}</Text>
              <Text style={styles.muted}>
                {ordinal(debrief.surprise.rank)} de la ligue avec <Text style={styles.highlight}>+{debrief.surprise.points} pts</Text>
              </Text>
              <Text style={styles.surpriseNote}>On ne l&apos;avait pas vu venir !</Text>
            </View>
          </View>
        </Tile>
      )}

      <TouchableOpacity
        style={styles.resultsButton}
        onPress={() => navigation.navigate("Result", { gridId: debrief.gridId, leagueId, leagueName })}
      >
        <Ionicons name="trophy-outline" size={18} color={colors.accent} />
        <Text style={styles.resultsText}>Voir mes résultats</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.accent} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerText: {
    flexShrink: 1,
  },
  title: {
    ...titleFont,
    fontSize: 38,
  },
  subtitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 10,
  },
  weekChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  weekText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  tile: {
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    gap: 10,
  },
  tileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tileTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  player: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  playerText: {
    flex: 1,
  },
  playerName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  highlight: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: "900",
  },
  muted: {
    color: colors.muted,
    fontSize: 14,
  },
  surpriseNote: {
    color: colors.accent,
    fontSize: 14,
    fontStyle: "italic",
    marginTop: 2,
  },
  sportRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sportName: {
    width: 90,
    color: colors.muted,
    fontSize: 14,
  },
  sportWinner: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
  },
  sportPercent: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: "900",
  },
  resultsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderColor: colors.accent,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 4,
    marginBottom: 16,
  },
  resultsText: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: "900",
  },
  empty: {
    alignItems: "center",
    gap: 12,
    marginTop: 24,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 15,
    textAlign: "center",
  },
  error: {
    color: colors.danger,
    fontSize: 14,
  },
});
