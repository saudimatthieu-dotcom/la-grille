import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { RootStackParamList } from "../App";
import type { LeagueTab } from "../types";
import LeagueChat from "../components/LeagueChat";
import LeagueDebrief from "../components/LeagueDebrief";
import LastGridButton from "../components/LastGridButton";
import LeagueHeader from "../components/LeagueHeader";
import LeagueRanking from "../components/LeagueRanking";
import WeekGrid from "../components/WeekGrid";

type Props = NativeStackScreenProps<RootStackParamList, "League">;

// One league: its header stays on top, the Grille / Classement / Chat tabs switch the content below it
export default function LeagueScreen({ route }: Props) {
  const { leagueId, leagueName } = route.params;

  const [tab, setTab] = useState<LeagueTab>(route.params.tab ?? "grid");

  // The tabs' content scrolls down to above the phone's navigation bar
  const insets = useSafeAreaInsets();
  const content = [styles.content, { paddingBottom: 20 + insets.bottom }];

  // Coming back here with another tab asked (e.g. "VOIR LE CLASSEMENT" on the results screen)
  useEffect(() => {
    if (route.params.tab) {
      setTab(route.params.tab);
    }
  }, [route.params.tab]);

  return (
    // The whole screen moves up with the keyboard, so the chat's input stays visible
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={styles.header}>
        <LeagueHeader leagueId={leagueId} leagueName={leagueName} active={tab} onTabChange={setTab} />
      </View>

      {tab === "grid" && (
        <ScrollView contentContainerStyle={content}>
          <LastGridButton leagueId={leagueId} leagueName={leagueName} />
          <WeekGrid leagueId={leagueId} leagueName={leagueName} />
        </ScrollView>
      )}

      {tab === "ranking" && (
        <ScrollView contentContainerStyle={content}>
          <LeagueRanking leagueId={leagueId} leagueName={leagueName} />
        </ScrollView>
      )}

      {/* No ScrollView around the chat: it has its own, with the input fixed at the bottom */}
      {tab === "chat" && <LeagueChat leagueId={leagueId} onOpenGrid={() => setTab("grid")} />}

      {tab === "debrief" && (
        <ScrollView contentContainerStyle={content}>
          <LeagueDebrief leagueId={leagueId} leagueName={leagueName} />
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 64,
  },
  content: {
    paddingHorizontal: 20,
  },
});
