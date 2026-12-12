import { useEffect, useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";

import type { RootState } from "../App";
import { colors } from "../config/theme";
import type { EarnedBadge } from "../types";
import { loadPlayerBadges } from "../data/users";
import Avatar from "./Avatar";
import BadgeGrid from "./BadgeGrid";

type Props = {
  // null: closed
  userId: string | null;
  onClose: () => void;
};

type Player = { username: string; avatar: string | null; badges: EarnedBadge[] };

// Another player's badges, over the ranking (everyone can see them — client 2026-12-12)
export default function PlayerBadges({ userId, onClose }: Props) {
  const token = useSelector((state: RootState) => state.user.value.token);

  const [player, setPlayer] = useState<Player | null>(null);
  const [error, setError] = useState("");

  // A new player = a new component (key in LeagueRanking): no old badges shown while loading
  useEffect(() => {
    if (!userId) {
      return;
    }

    loadPlayerBadges(userId, token)
      .then((data) => {
        if (data.result) {
          setPlayer({ ...data.player, badges: data.player.badges ?? [] });
        } else {
          setError(data.error);
        }
      })
      .catch(() => setError("Impossible de contacter le serveur"));
  }, [userId, token]);

  return (
    <Modal visible={userId !== null} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            {player && <Avatar avatar={player.avatar} username={player.username} size={44} />}
            <Text style={styles.title} numberOfLines={1}>
              {player ? `Les badges de ${player.username}` : "Badges"}
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Fermer">
              <Ionicons name="close" size={26} color={colors.muted} />
            </TouchableOpacity>
          </View>

          {error !== "" && <Text style={styles.error}>{error}</Text>}

          <ScrollView>{player && <BadgeGrid earned={player.badges} />}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  sheet: {
    maxHeight: "85%",
    backgroundColor: colors.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  title: {
    flex: 1,
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    marginBottom: 12,
  },
});
