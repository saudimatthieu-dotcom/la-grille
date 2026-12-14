import { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

import { colors, tileShadow } from "../config/theme";
import type { ScoreChoice } from "../data/useScores";
import type { SportEvent } from "../types";
import { eventTitle, formatDay } from "../utils/format";

type Props = {
  match: SportEvent;
  onSave: (choice: ScoreChoice) => void;
};

// A score is a whole number, 0 or more: digits only
function readScore(text: string) {
  return /^\d+$/.test(text.trim()) ? Number(text.trim()) : null;
}

// One match on the admin page: tap it open, type the two scores — or mark it cancelled
export default function ScoreEntry({ match, onSave }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [home, setHome] = useState("");
  const [away, setAway] = useState("");

  const homeScore = readScore(home);
  const awayScore = readScore(away);
  const isValid = homeScore !== null && awayScore !== null;
  const title = eventTitle(match);

  // A saved score can't be changed from the app: ask first
  const confirmScore = () => {
    if (homeScore === null || awayScore === null) {
      return;
    }

    Alert.alert("Enregistrer ce score ?", `${title} : ${homeScore} – ${awayScore}. Il ne pourra plus être modifié.`, [
      { text: "Annuler", style: "cancel" },
      { text: "Enregistrer", onPress: () => onSave({ homeScore, awayScore }) },
    ]);
  };

  const confirmCancel = () => {
    Alert.alert("Match annulé ?", `${title} ne rapportera aucun point.`, [
      { text: "Retour", style: "cancel" },
      { text: "Match annulé", style: "destructive", onPress: () => onSave({ cancelled: true }) },
    ]);
  };

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={() => setIsOpen(!isOpen)}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.date}>
          {match.competition} · {formatDay(match.startsAt)}
        </Text>
      </TouchableOpacity>

      {isOpen && (
        <View>
          <View style={styles.scores}>
            <Text style={styles.team} numberOfLines={1}>
              {match.homeTeam?.name}
            </Text>
            <TextInput
              style={styles.input}
              value={home}
              onChangeText={setHome}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="0"
              placeholderTextColor={colors.muted}
            />
            <Text style={styles.dash}>–</Text>
            <TextInput
              style={styles.input}
              value={away}
              onChangeText={setAway}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="0"
              placeholderTextColor={colors.muted}
            />
            <Text style={[styles.team, styles.awayTeam]} numberOfLines={1}>
              {match.awayTeam?.name}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.button, !isValid && styles.disabled]}
            onPress={confirmScore}
            disabled={!isValid}
          >
            <Text style={styles.buttonText}>ENREGISTRER LE SCORE</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={confirmCancel}>
            <Text style={styles.cancelText}>MATCH ANNULÉ</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
  },
  date: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
  },
  scores: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 12,
  },
  team: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  awayTeam: {
    textAlign: "right",
  },
  input: {
    width: 52,
    color: colors.text,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  dash: {
    color: colors.muted,
    fontSize: 18,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  disabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: colors.bg,
    fontSize: 13,
    fontWeight: "900",
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: "900",
  },
});
