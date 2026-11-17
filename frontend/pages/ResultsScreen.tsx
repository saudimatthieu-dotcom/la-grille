import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { CompositeScreenProps } from "@react-navigation/native";
import { useIsFocused } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSelector } from "react-redux";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import type { RootState, RootStackParamList, TabParamList } from "../App";
import { colors } from "../config/theme";
import LastGridButton from "../components/LastGridButton";
import ResultLeagueRow from "../components/ResultLeagueRow";
import type { MyLeague } from "../components/HomeLeagueCard";
import AdBanner from "../components/AdBanner";
import { loadMyLeagues } from "../data/leagues";

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, "Resultats">,
  NativeStackScreenProps<RootStackParamList>
>;

// The Résultats tab: my rank in each league and how it moved, my last corrected grid, and my stats (VIP)
export default function ResultsScreen({ navigation }: Props) {
  const token = useSelector((state: RootState) => state.user.value.token);
  const [leagues, setLeagues] = useState<MyLeague[]>([]);

  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused) {
      return;
    }

    loadMyLeagues(token)
      .then((data) => {
        if (data.result) {
          setLeagues(data.leagues);
        }
      })
      .catch(() => {});
  }, [isFocused, token]);

  const rows = leagues.map((league) => (
    <ResultLeagueRow
      key={league._id}
      league={league}
      onPress={() => navigation.navigate("League", { leagueId: league._id, leagueName: league.name })}
    />
  ));

  // The last corrected grid shown here is the one of the first league (the public one, which everybody plays)
  const lastGridLeague = leagues.find((league) => league.isPublic) ?? leagues[0];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>RÉSULTATS</Text>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="trophy-outline" size={28} color={colors.accent} />
          <View>
            <Text style={styles.cardTitle}>Mes classements</Text>
            <Text style={styles.cardHint}>Évolution par rapport à la semaine précédente</Text>
          </View>
        </View>

        {leagues.length === 0 ? <Text style={styles.empty}>Tu n&apos;as encore aucune ligue.</Text> : rows}

        <TouchableOpacity style={styles.addLeague} onPress={() => navigation.navigate("CreateLeague")}>
          <Ionicons name="add" size={18} color={colors.accent} />
          <Text style={styles.addLeagueText}>CRÉER OU REJOINDRE UNE LIGUE</Text>
        </TouchableOpacity>
      </View>

      {lastGridLeague && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="flag-checkered" size={28} color={colors.accent} />
            <Text style={styles.cardTitle}>Ma dernière grille corrigée</Text>
          </View>
          <LastGridButton leagueId={lastGridLeague._id} leagueName={lastGridLeague.name} />
        </View>
      )}

      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate("Stats")} activeOpacity={0.8}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="crown-outline" size={28} color={colors.accent} />
          <View style={styles.statsTitle}>
            <View style={styles.statsTitleRow}>
              <Text style={styles.cardTitle}>Mes statistiques</Text>
              <Text style={styles.vipBadge}>VIP</Text>
            </View>
            <Text style={styles.cardHint}>Vos performances en détail</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.muted} />
        </View>
      </TouchableOpacity>

      <AdBanner />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 20,
    paddingTop: 64,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900",
    marginBottom: 16,
  },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  cardHint: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
  },
  empty: {
    color: colors.muted,
    fontSize: 14,
    marginBottom: 8,
  },
  addLeague: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
  },
  addLeagueText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "800",
  },
  statsTitle: {
    flex: 1,
  },
  statsTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
});
