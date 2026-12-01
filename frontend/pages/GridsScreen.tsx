import { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";

import type { RootState } from "../App";
import { colors } from "../config/theme";
import WeekGrid from "../components/WeekGrid";
import AdBanner from "../components/AdBanner";
import Mascot from "../components/Mascot";
import GridSwitcher from "../components/GridSwitcher";
import type { MyLeague } from "../components/HomeLeagueCard";
import { loadMyLeagues } from "../data/leagues";

// The Grille tab: one grid per league, the buttons at the top move from one to the next
export default function GridsScreen() {
  const token = useSelector((state: RootState) => state.user.value.token);
  const isFocused = useIsFocused();

  const [leagues, setLeagues] = useState<MyLeague[]>([]);
  const [selectedId, setSelectedId] = useState("");

  // Reloaded each time I come back here: the counters follow my new predictions
  useEffect(() => {
    if (!isFocused) {
      return;
    }

    loadMyLeagues(token)
      .then((data) => {
        if (data.result) {
          // The public league first, then the others
          const sorted = [...(data.leagues as MyLeague[])].sort((a, b) => Number(Boolean(b.isPublic)) - Number(Boolean(a.isPublic)));
          setLeagues(sorted);
        }
      })
      .catch(() => {});
  }, [isFocused, token]);

  // Nothing chosen yet (or the chosen league is gone): the first one
  const selected = leagues.find((league) => league._id === selectedId) ?? leagues[0];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            MES GRILLES
          </Text>
          <TouchableOpacity
            onPress={() =>
              Alert.alert(
                "Mes grilles",
                "Chaque bouton en haut correspond à une de tes ligues : touche-le (ou les flèches) pour passer d'une grille à l'autre. Le compteur indique combien de matchs tu as pronostiqués."
              )
            }
          >
            <Ionicons name="information-circle-outline" size={26} color={colors.accent} />
          </TouchableOpacity>
        </View>
        <Mascot pose="grids" />
      </View>

      {leagues.length > 1 && <GridSwitcher leagues={leagues} selectedId={selected?._id ?? ""} onSelect={(league) => setSelectedId(league._id)} />}

      {/* No leagueId for the public league: that's how its grid has always been opened. The key reloads the grid when I switch */}
      <WeekGrid
        key={selected?._id ?? "public"}
        leagueId={selected && !selected.isPublic ? selected._id : undefined}
        leagueName={selected?.name}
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
    marginBottom: 20,
  },
  // The title and its info button stay together, the mascot goes to the right
  titleRow: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 30,
    fontWeight: "900",
  },
});
