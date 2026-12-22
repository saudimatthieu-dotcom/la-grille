import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { CompositeScreenProps } from "@react-navigation/native";
import { useIsFocused } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSelector } from "react-redux";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import type { RootState, RootStackParamList, TabParamList } from "../App";
import { colors, tileShadow, titleFont } from "../config/theme";
import ResultLeagueRow from "../components/ResultLeagueRow";
import LastGridCarousel from "../components/LastGridCarousel";
import StatsPreview from "../components/StatsPreview";
import type { MyLeague } from "../components/HomeLeagueCard";
import AdBanner from "../components/AdBanner";
import Mascot from "../components/Mascot";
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
          // The public league first, as on the Grille tab
          const sorted = [...(data.leagues as MyLeague[])].sort((a, b) => Number(Boolean(b.isPublic)) - Number(Boolean(a.isPublic)));
          setLeagues(sorted);
        }
      })
      .catch(() => {});
  }, [isFocused, token]);

  // The league "Historique" opens: the public one, everybody plays it
  const publicLeague = leagues.find((league) => league.isPublic) ?? leagues[0];
  const totalPoints = leagues.reduce((sum, league) => sum + league.myPoints, 0);

  const rows = leagues.map((league) => (
    <ResultLeagueRow
      key={league._id}
      league={league}
      onPress={() => navigation.navigate("League", { leagueId: league._id, leagueName: league.name })}
    />
  ));

  // Mon bilan is this page; the two other buttons open the full stats and the public league's weeks
  const openHistory = () => {
    if (publicLeague) {
      navigation.navigate("League", { leagueId: publicLeague._id, leagueName: publicLeague.name, tab: "ranking" });
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>RÉSULTATS</Text>
        <Mascot pose="results" />
      </View>

      <View style={styles.tabs}>
        <View style={[styles.tab, styles.tabSelected]}>
          <Text style={styles.tabTextSelected}>Mon bilan</Text>
        </View>
        <TouchableOpacity style={styles.tab} onPress={() => navigation.navigate("Stats")}>
          <Text style={styles.tabText}>Mes stats</Text>
          <Text style={styles.tabBadge}>VIP</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tab} onPress={openHistory}>
          <Text style={styles.tabText}>Historique</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="trophy-outline" size={30} color={colors.accent} />
          <View style={styles.cardHeaderText}>
            <Text style={styles.cardTitle}>Mes classements</Text>
            <Text style={styles.cardHint}>Évolution par rapport à la semaine précédente</Text>
          </View>
        </View>

        {leagues.length === 0 ? <Text style={styles.empty}>Tu n&apos;as encore aucune ligue.</Text> : rows}
      </View>

      <LastGridCarousel
        token={token}
        leagues={leagues}
        onOpen={(league, gridId) =>
          navigation.navigate("Result", {
            gridId,
            // Without a leagueId, the results are the public league's
            leagueId: league.isPublic ? undefined : league._id,
            leagueName: league.name,
          })
        }
      />

      <StatsPreview
        token={token}
        totalPoints={totalPoints}
        onOpenStats={() => navigation.navigate("Stats")}
        onOpenVip={() => navigation.navigate("Vip")}
      />

      <AdBanner />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 64,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  title: {
    ...titleFont,
    fontSize: 42,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 24,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 20,
    paddingVertical: 10,
  },
  tabSelected: {
    backgroundColor: colors.accent,
  },
  tabText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  tabTextSelected: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: "900",
  },
  tabBadge: {
    color: colors.accent,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: 8,
    fontSize: 10,
    fontWeight: "900",
    paddingHorizontal: 5,
  },
  card: {
    backgroundColor: colors.card,
    ...tileShadow,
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
  // Takes the width left by the icon: a long text wraps instead of running out of the card
  cardHeaderText: {
    flex: 1,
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
});
