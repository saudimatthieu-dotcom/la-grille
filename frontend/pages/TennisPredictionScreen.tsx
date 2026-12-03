import { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";

import type { RootState, RootStackParamList } from "../App";
import { colors, tileShadow } from "../config/theme";
import Countdown from "../components/Countdown";
import BonusBar from "../components/BonusBar";
import type { BonusKind } from "../types";
import { savePrediction } from "../data/predictions";

type Props = NativeStackScreenProps<RootStackParamList, "TennisPrediction">;

// One tennis match: tap the player who will win
export default function TennisPredictionScreen({ navigation, route }: Props) {
  const { gridId, event, prediction, leagueId } = route.params;
  const token = useSelector((state: RootState) => state.user.value.token);

  const players = [event.homeTeam?.name ?? "", event.awayTeam?.name ?? ""];

  const [winner, setWinner] = useState(prediction?.payload.winner ?? "");
  // Chosen before validating: saved with the prediction
  const [bonus, setBonus] = useState<BonusKind | null>(prediction?.bonus ?? null);
  const [error, setError] = useState("");

  const handleSubmit = () => {
    setError("");

    if (!winner) {
      setError("Choisis le vainqueur");
      return;
    }

    savePrediction({ token, gridId, eventId: event._id, leagueId, payload: { winner }, bonus })
      .then((data) => {
        if (data.result) {
          navigation.goBack();
        } else {
          setError(data.error);
        }
      })
      .catch(() => setError("Impossible de contacter le serveur"));
  };

  const playerRows = players.map((name) => {
    const isPicked = winner === name;

    return (
      <TouchableOpacity key={name} style={[styles.player, isPicked && styles.playerPicked]} onPress={() => setWinner(name)}>
        <Text style={[styles.playerName, isPicked && styles.playerNamePicked]}>{name}</Text>
        {isPicked && <Ionicons name="checkmark-circle" size={22} color={colors.accent} />}
      </TouchableOpacity>
    );
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{event.competition.toUpperCase()}</Text>
      </View>

      <Countdown lockAt={event.lockAt} startsAt={event.startsAt} sport={event.sport} />

      <Text style={styles.hint}>Qui va gagner ?</Text>

      {playerRows}

      <BonusBar
        sport={event.sport}
        gridId={gridId}
        leagueId={leagueId}
        predictionId={prediction?._id}
        value={bonus}
        onChange={setBonus}
      />

      {error !== "" && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>VALIDER MON PRONO</Text>
      </TouchableOpacity>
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
    gap: 8,
    marginBottom: 20,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900",
  },
  hint: {
    color: colors.muted,
    fontSize: 13,
    marginBottom: 12,
  },
  player: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  playerPicked: {
    borderColor: colors.accent,
  },
  playerName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
  },
  playerNamePicked: {
    color: colors.accent,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    textAlign: "center",
    marginBottom: 12,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: {
    color: colors.bg,
    fontSize: 16,
    fontWeight: "800",
  },
});
