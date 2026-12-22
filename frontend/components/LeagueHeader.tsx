import { useEffect, useState } from "react";
import { Alert, Share, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";

import type { RootState, RootStackParamList } from "../App";
import { colors, tileShadow } from "../config/theme";
import type { LeagueTab } from "../types";
import { ordinal } from "../utils/format";
import { deleteLeague, leaveLeague, loadRanking } from "../data/leagues";

type Props = {
  leagueId: string;
  leagueName: string;
  active: LeagueTab;
  onTabChange: (tab: LeagueTab) => void;
};

// Each tab's icon, like the client's mockup
const TABS: { name: LeagueTab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { name: "grid", label: "Grille", icon: "grid-outline" },
  { name: "ranking", label: "Classement", icon: "stats-chart" },
  { name: "chat", label: "Chat", icon: "chatbubble-ellipses" },
  { name: "debrief", label: "Debrief", icon: "mic" },
];

// The top of a league: name, my rank, points this week, and the Grille / Classement / Chat / Debrief tabs
export default function LeagueHeader({ leagueId, leagueName, active, onTabChange }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const token = useSelector((state: RootState) => state.user.value.token);
  const username = useSelector((state: RootState) => state.user.value.username);

  const [stats, setStats] = useState<{ rank: number; total: number; weekPoints: number } | null>(null);
  // Under the name: "8 membres • 1 420 pts" — the league's points, every member's season added up
  const [league, setLeague] = useState<{ members: number; points: number } | null>(null);
  const [isPublic, setIsPublic] = useState(false);
  // The code friends type to join (null for the public league)
  const [code, setCode] = useState<string | null>(null);
  // The ⋯ menu: the creator deletes the league, the others leave it
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    loadRanking(leagueId, token, "season")
      .then((data) => {
        if (!data.result) {
          return;
        }
        setIsPublic(data.isPublic);
        setCode(data.code ?? null);
        setIsOwner(Boolean(data.isOwner));
        setLeague({
          members: data.ranking.length,
          points: data.ranking.reduce((sum: number, row: { points: number }) => sum + row.points, 0),
        });
        const me = data.ranking.find((row: { username: string }) => row.username === username);
        if (me) {
          setStats({ rank: me.rank, total: data.ranking.length, weekPoints: me.weekPoints });
        }
      })
      .catch(() => {});
  }, [leagueId, token, username]);

  // The phone's share menu (WhatsApp, SMS…) with the invitation ready to send
  const shareCode = () => {
    Share.share({
      message: `Rejoins ma ligue « ${leagueName} » sur La Grille ! Dans l'appli : + → Rejoins une ligue avec un code → ${code}`,
    }).catch(() => {});
  };

  // Deleted or left: back to the screen before, which reloads my leagues
  const runLeagueAction = (action: typeof deleteLeague, failure: string) => {
    action(leagueId, token)
      .then((data) => {
        if (data.result) {
          navigation.goBack();
        } else {
          Alert.alert(failure);
        }
      })
      .catch(() => Alert.alert("Impossible de contacter le serveur"));
  };

  // Always asked twice: deleting can't be undone
  const confirmLeagueAction = () => {
    if (isOwner) {
      Alert.alert(
        `Supprimer « ${leagueName} » ?`,
        "Les pronos, le chat et le classement seront perdus pour tout le monde. Les badges restent.",
        [
          { text: "Annuler", style: "cancel" },
          { text: "Supprimer", style: "destructive", onPress: () => runLeagueAction(deleteLeague, "Impossible de supprimer la ligue") },
        ]
      );
    } else {
      Alert.alert(`Quitter « ${leagueName} » ?`, "Tes pronos dans cette ligue seront perdus. Tes badges restent.", [
        { text: "Annuler", style: "cancel" },
        { text: "Quitter", style: "destructive", onPress: () => runLeagueAction(leaveLeague, "Impossible de quitter la ligue") },
      ]);
    }
  };

  const openMenu = () => {
    Alert.alert(leagueName, undefined, [
      { text: isOwner ? "Supprimer la ligue" : "Quitter la ligue", style: "destructive", onPress: confirmLeagueAction },
      { text: "Annuler", style: "cancel" },
    ]);
  };

  // The public league has neither chat nor Debrief
  const tabs = TABS.filter((tab) => !(isPublic && (tab.name === "chat" || tab.name === "debrief"))).map((tab) => {
    const isActive = tab.name === active;

    return (
      <TouchableOpacity
        key={tab.name}
        style={[styles.tab, isActive && styles.tabActive]}
        // Like Semaine / Saison: the same screen shows another tab — the back arrow still leaves the league
        onPress={() => onTabChange(tab.name)}
      >
        <Ionicons name={tab.icon} size={15} color={isActive ? colors.bg : colors.muted} />
        {/* 4 tabs on a small phone: "Classement" shrinks instead of breaking */}
        <Text style={[styles.tabText, isActive && styles.tabTextActive]} numberOfLines={1} adjustsFontSizeToFit>
          {tab.label}
        </Text>
      </TouchableOpacity>
    );
  });

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.trophy}>
          <Ionicons name="trophy" size={24} color={colors.accent} />
        </View>
        <View style={styles.titleBody}>
          <Text style={styles.title} numberOfLines={1}>
            {leagueName.toUpperCase()}
          </Text>
          {league && (
            <Text style={styles.rank} numberOfLines={1}>
              {league.members} membre{league.members > 1 ? "s" : ""} • {league.points.toLocaleString("fr-FR")} pts
              {stats ? ` • ${ordinal(stats.rank)}` : ""}
            </Text>
          )}
          {/* Under the name, so the name and the members keep the whole width */}
          {stats && stats.weekPoints > 0 && (
            <View style={styles.weekBadge}>
              <Text style={styles.weekText} numberOfLines={1}>
                +{stats.weekPoints} cette semaine
              </Text>
            </View>
          )}
        </View>
        {/* Private leagues only (code loaded): nobody leaves the public league */}
        {code && (
          <TouchableOpacity onPress={openMenu} hitSlop={10} accessibilityLabel="Options de la ligue">
            <Ionicons name="ellipsis-horizontal" size={24} color={colors.text} />
          </TouchableOpacity>
        )}
      </View>

      {code && (
        <View style={styles.codeRow}>
          <View style={styles.codeBody}>
            <Text style={styles.codeLabel}>Code de la ligue</Text>
            {/* selectable: a long press copies it */}
            <Text style={styles.code} selectable>
              {code}
            </Text>
          </View>
          <TouchableOpacity style={styles.shareButton} onPress={shareCode} activeOpacity={0.8}>
            <Ionicons name="share-social-outline" size={18} color={colors.bg} />
            <Text style={styles.shareText}>Partager</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.tabs}>{tabs}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  trophy: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderColor: colors.accent,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  titleBody: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900",
  },
  rank: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: "700",
  },
  weekBadge: {
    alignSelf: "flex-start",
    marginTop: 4,
    borderColor: colors.accent,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  weekText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "800",
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  codeBody: {
    flex: 1,
  },
  codeLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  code: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 3,
    fontVariant: ["tabular-nums"],
  },
  shareButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.accent,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  shareText: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: "800",
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.card,
    ...tileShadow,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 10,
    alignItems: "center",
  },
  tabActive: {
    backgroundColor: colors.accent,
  },
  // flexShrink: next to its icon, the label can shrink (adjustsFontSizeToFit)
  tabText: {
    flexShrink: 1,
    color: colors.muted,
    fontSize: 14,
    fontWeight: "800",
  },
  tabTextActive: {
    color: colors.bg,
  },
});
