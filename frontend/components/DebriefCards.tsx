import { StyleSheet, Text, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import { SPORT_ICONS, SPORT_LABELS } from "../config/sports";
import { colors, tileShadow } from "../config/theme";
import type { DebriefData, DebriefPlayer } from "../types";
import { ordinal } from "../utils/format";
import Avatar from "./Avatar";
import Mascot from "./Mascot";

// The five cards of the Debrief tab, laid out like the client's mockup (LeagueDebrief.tsx puts them in a grid)

// "Julie", "Julie et Paul", "Julie, Paul et Léa"
function names(players: DebriefPlayer[]) {
  const list = players.map((player) => player.username);
  return list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} et ${list[list.length - 1]}`;
}

// "1 pt", "12 pts"
function points(count: number) {
  return `${count} pt${count > 1 ? "s" : ""}`;
}

type CardProps = {
  icon: React.ReactNode;
  title: string;
  wide?: boolean;
  // The icon above the title, for a narrow card: beside it, the title breaks on four lines
  stacked?: boolean;
  children: React.ReactNode;
};

// One card: its icon and title on top, then what it tells, centered
function Card({ icon, title, wide = false, stacked = false, children }: CardProps) {
  return (
    <View style={[styles.card, wide && styles.wideCard]}>
      <View style={[styles.cardHeader, stacked && styles.stackedHeader]}>
        {icon}
        <Text style={[styles.cardTitle, stacked && styles.stackedTitle]}>{title}</Text>
      </View>
      <View style={wide ? undefined : styles.cardBody}>{children}</View>
    </View>
  );
}

// The avatar in a glowing green ring, like the mockup's laurels
function Glow({ player, size }: { player: DebriefPlayer; size: number }) {
  return (
    <View style={styles.ring}>
      <Avatar avatar={player.avatar} username={player.username} size={size} />
    </View>
  );
}

function accentIcon(name: keyof typeof Ionicons.glyphMap) {
  return <Ionicons name={name} size={22} color={colors.accent} />;
}

export function ChampionCard({ champions }: { champions: DebriefData["champions"] }) {
  const champion = champions[0];

  return (
    <Card icon={<MaterialCommunityIcons name="crown" size={26} color={colors.gold} />} title={"Le champion\nde la semaine"}>
      {champion ? (
        <>
          <Glow player={champion} size={64} />
          <Text style={styles.name} numberOfLines={2}>
            {names(champions)}
          </Text>
          <Text style={styles.highlight}>{points(champion.points)}</Text>
        </>
      ) : (
        <Text style={styles.muted}>Personne n&apos;a marqué de points cette semaine.</Text>
      )}
    </Card>
  );
}

export function ComebackCard({ comeback }: { comeback: DebriefData["comeback"] }) {
  return (
    <Card icon={accentIcon("trending-up")} title={"La plus belle\nremontée"}>
      {comeback ? (
        <>
          <Glow player={comeback} size={64} />
          <Text style={styles.name} numberOfLines={1}>
            {comeback.username}
          </Text>
          <Text style={styles.highlight}>
            +{comeback.places} place{comeback.places > 1 ? "s" : ""}
          </Text>
          <Text style={styles.note}>Bravo pour ce retour !</Text>
        </>
      ) : (
        <>
          <Ionicons name="pause-circle-outline" size={44} color={colors.muted} />
          <Text style={styles.muted}>Le classement n&apos;a pas bougé cette semaine.</Text>
        </>
      )}
    </Card>
  );
}

export function BestBySportCard({ rows }: { rows: DebriefData["bestBySport"] }) {
  const columns = rows.map((row, index) => (
    <View key={row.sport} style={[styles.sportColumn, index > 0 && styles.sportDivider]}>
      <Ionicons name={SPORT_ICONS[row.sport as keyof typeof SPORT_ICONS] ?? "trophy-outline"} size={24} color={colors.text} />
      <Text style={styles.sportName} numberOfLines={1} adjustsFontSizeToFit>
        {SPORT_LABELS[row.sport] ?? row.sport}
      </Text>
      <Text style={styles.sportWinner} numberOfLines={1} adjustsFontSizeToFit>
        {row.username}
      </Text>
      <Text style={styles.sportPercent}>({row.percent} %)</Text>
    </View>
  ));

  return (
    <Card icon={accentIcon("star-outline")} title={"Le meilleur\npar sport"}>
      {columns.length > 0 ? (
        <View style={styles.sportRow}>{columns}</View>
      ) : (
        <Text style={styles.muted}>Pas assez de pronos par sport cette semaine.</Text>
      )}
    </Card>
  );
}

export function PerfectCard({ perfect, matchCount }: { perfect: DebriefPlayer[]; matchCount: number }) {
  return (
    <Card icon={accentIcon("shield-checkmark-outline")} title={"Le sans-faute\nde la semaine"} stacked>
      {perfect.length > 0 ? (
        <>
          <Ionicons name="trophy" size={44} color={colors.accent} />
          <Text style={styles.name} numberOfLines={2}>
            {names(perfect)}
          </Text>
          <Text style={styles.highlight}>
            {matchCount} / {matchCount}
          </Text>
          <Text style={styles.note}>Une performance parfaite !</Text>
        </>
      ) : (
        <>
          <Mascot pose="sad" size={64} />
          <Text style={styles.muted}>Personne cette semaine… À toi de jouer !</Text>
        </>
      )}
    </Card>
  );
}

export function SurpriseCard({ surprise }: { surprise: NonNullable<DebriefData["surprise"]> }) {
  return (
    <Card icon={accentIcon("star-outline")} title="La surprise de la semaine" wide>
      <View style={styles.surprise}>
        <Glow player={surprise} size={72} />
        <View style={styles.surpriseText}>
          <Text style={styles.name} numberOfLines={1}>
            {surprise.username}
          </Text>
          <Text style={styles.surpriseLine}>{ordinal(surprise.rank)} de la ligue</Text>
          <Text style={styles.surpriseLine}>
            avec <Text style={styles.surprisePoints}>+{points(surprise.points)} !</Text>
          </Text>
        </View>
        <Text style={styles.surpriseNote}>On ne l&apos;avait pas vu venir !</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    gap: 10,
  },
  wideCard: {
    flex: 0,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: "900",
  },
  stackedHeader: {
    flexDirection: "column",
    gap: 4,
  },
  stackedTitle: {
    textAlign: "center",
  },
  cardBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  ring: {
    borderColor: colors.accent,
    borderWidth: 2,
    borderRadius: 999,
    padding: 3,
    marginBottom: 6,
    boxShadow: "0px 0px 16px rgba(86, 204, 86, 0.55)",
  },
  name: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  highlight: {
    color: colors.accent,
    fontSize: 20,
    fontWeight: "900",
    textAlign: "center",
  },
  note: {
    color: colors.muted,
    fontSize: 12,
    textAlign: "center",
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
    textAlign: "center",
  },
  sportRow: {
    flexDirection: "row",
  },
  sportColumn: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 2,
  },
  sportDivider: {
    borderLeftColor: colors.border,
    borderLeftWidth: 1,
  },
  sportName: {
    color: colors.muted,
    fontSize: 12,
  },
  sportWinner: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "900",
  },
  sportPercent: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "800",
  },
  surprise: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  surpriseText: {
    flex: 1,
  },
  surpriseLine: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: "700",
  },
  surprisePoints: {
    color: colors.accent,
    fontWeight: "900",
  },
  surpriseNote: {
    width: 90,
    color: colors.accent,
    fontSize: 14,
    fontStyle: "italic",
    fontWeight: "800",
    textAlign: "center",
    transform: [{ rotate: "-8deg" }],
  },
});
