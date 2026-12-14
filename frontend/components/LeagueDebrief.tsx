import { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";

import type { RootState, RootStackParamList } from "../App";
import { colors, titleFont } from "../config/theme";
import type { DebriefData } from "../types";
import { formatWeek } from "../utils/format";
import { loadDebrief } from "../data/debriefs";
import { BestBySportCard, ChampionCard, ComebackCard, PerfectCard, SurpriseCard } from "./DebriefCards";
import Mascot from "./Mascot";

type Props = {
  leagueId: string;
  leagueName: string;
};

// The Debrief tab (client's mockup): last week in a private league — champion, comeback, best per sport,
// perfect week and the surprise, as a grid of cards. Worked out on Monday with the results, so it shows the week before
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

  return (
    <View>
      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.title}>Le Debrief</Text>
          <View style={styles.banner}>
            <Text style={styles.bannerText}>de la semaine !</Text>
          </View>
          <Text style={styles.tagline}>Retour sur une semaine pleine de rebondissements !</Text>
        </View>
        <Mascot pose="commentator" size={130} />
      </View>

      <View style={styles.weekChip}>
        <Ionicons name="calendar-outline" size={16} color={colors.accent} />
        <Text style={styles.weekText}>
          Semaine {debrief.week} · {formatWeek(debrief.season, debrief.week)}
        </Text>
      </View>

      <View style={styles.row}>
        <ChampionCard champions={debrief.champions} />
        <ComebackCard comeback={debrief.comeback} />
      </View>

      {/* The mockup's second row: the sports take more room than the perfect week */}
      <View style={styles.row}>
        <View style={styles.sportsColumn}>
          <BestBySportCard rows={debrief.bestBySport} />
        </View>
        <View style={styles.perfectColumn}>
          <PerfectCard perfect={debrief.perfect} matchCount={debrief.matchCount} />
        </View>
      </View>

      {debrief.surprise && <SurpriseCard surprise={debrief.surprise} />}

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
  hero: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  heroText: {
    flexShrink: 1,
  },
  title: {
    ...titleFont,
    fontSize: 40,
  },
  // The green brush stroke of the mockup, slightly tilted
  banner: {
    alignSelf: "flex-start",
    backgroundColor: colors.accent,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 2,
    marginTop: 2,
    marginBottom: 10,
    transform: [{ rotate: "-3deg" }],
  },
  bannerText: {
    color: colors.bg,
    fontSize: 18,
    fontWeight: "900",
  },
  tagline: {
    color: colors.muted,
    fontSize: 14,
  },
  weekChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: colors.card,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 16,
  },
  weekText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  sportsColumn: {
    flex: 3,
  },
  perfectColumn: {
    flex: 2,
  },
  resultsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderColor: colors.accent,
    borderWidth: 1.5,
    borderRadius: 30,
    paddingVertical: 14,
    marginTop: 12,
    marginBottom: 16,
    marginHorizontal: 24,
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
