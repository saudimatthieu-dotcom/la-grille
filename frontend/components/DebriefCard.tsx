import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, tileShadow } from "../config/theme";
import type { DebriefPlayer } from "../types";
import Avatar from "./Avatar";

// The frame shared by the Debrief's cards (DebriefCards.tsx)

type CardProps = {
  icon: React.ReactNode;
  title: string;
  wide?: boolean;
  // The icon above the title, for a narrow card: beside it, the title breaks on four lines
  stacked?: boolean;
  // A drawing behind the card's content
  background?: React.ReactNode;
  children: React.ReactNode;
};

// One card: its icon and title on top, then what it tells, centered
export function Card({ icon, title, wide = false, stacked = false, background, children }: CardProps) {
  return (
    <View style={[styles.card, wide && styles.wideCard]}>
      {background && <View style={styles.background}>{background}</View>}
      <View style={[styles.cardHeader, stacked && styles.stackedHeader]}>
        {icon}
        <Text style={[styles.cardTitle, stacked && styles.stackedTitle]}>{title}</Text>
      </View>
      <View style={wide ? undefined : styles.cardBody}>{children}</View>
    </View>
  );
}

// The avatar in a glowing green ring, like the mockup's laurels
export function Glow({ player, size }: { player: DebriefPlayer; size: number }) {
  return (
    <View style={styles.ring}>
      <Avatar avatar={player.avatar} username={player.username} size={size} />
    </View>
  );
}

export function accentIcon(name: keyof typeof Ionicons.glyphMap) {
  return <Ionicons name={name} size={22} color={colors.accent} />;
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
  background: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 18,
    overflow: "hidden",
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
});
