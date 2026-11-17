import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useSelector } from "react-redux";

import type { RootState } from "../App";
import { colors } from "../config/theme";
import WeekGrid from "../components/WeekGrid";
import AdBanner from "../components/AdBanner";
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
      <Text style={styles.title}>LA GRILLE</Text>
      <Text style={styles.subtitle}>Toutes les rencontres de la semaine</Text>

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
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 4,
    marginBottom: 20,
  },
});
