import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";

import type { RootState, RootStackParamList } from "../App";
import { colors } from "../config/theme";
import ReportRow from "../components/ReportRow";
import ResultEntry from "../components/ResultEntry";
import ScoreEntry from "../components/ScoreEntry";
import VipPlayerRow, { type Player } from "../components/VipPlayerRow";
import { findPlayers, saveVip } from "../data/admin";
import { useImport } from "../data/useImport";
import { useReports } from "../data/useReports";
import { useResults } from "../data/useResults";
import { useScores } from "../data/useScores";

type Props = NativeStackScreenProps<RootStackParamList, "Admin">;

// One player of the search, as GET /admin/users sends it
// For the admin accounts: pick the grids' matches, and hand out the VIP pass (until in-app payment exists)
export default function AdminScreen({ navigation }: Props) {
  const token = useSelector((state: RootState) => state.user.value.token);

  const [search, setSearch] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [error, setError] = useState("");
  // The month's import runs in the background on the server: this follows it
  const { status: importStatus, error: importError, start: startImport } = useImport(token);
  // The chat messages reported by the players
  const { reports, error: reportsError, handle: handleReport } = useReports(token);
  // The races waiting for a podium
  const { races, error: resultsError, save: saveResult } = useResults(token);
  // The team matches waiting for a score (handball, a status the API never closes…)
  const { matches, error: scoresError, save: saveScore } = useScores(token);

  // What the import says: how far it is, or how it ended — and which competitions failed
  let importMessage = importError;
  if (importStatus?.running) {
    importMessage = `${importStatus.done} / ${importStatus.total} : ${importStatus.current ?? "…"}`;
  } else if (importStatus?.finishedAt) {
    importMessage = `${importStatus.imported} matchs importés ✓`;
    if (importStatus.failed.length > 0) {
      importMessage += `\nÉchec : ${importStatus.failed.join(", ")}. Relance l'import dans quelques minutes.`;
    }
  }

  // Searches as the admin types — from 2 letters, on the username or the email
  const handleSearch = (text: string) => {
    setSearch(text);
    setError("");

    if (text.trim().length < 2) {
      setPlayers([]);
      return;
    }

    findPlayers(token, text)
      .then((data) => {
        if (data.result) {
          setPlayers(data.users);
        } else {
          setError(data.error);
        }
      })
      .catch(() => setError("Impossible de contacter le serveur"));
  };

  // months: added to what's left of the pass — 0 takes it away
  const giveVip = (userId: string, months: number) => {
    setError("");

    saveVip({ token, userId, months })
      .then((data) => {
        if (data.result) {
          setPlayers(players.map((player) => (player._id === userId ? data.user : player)));
        } else {
          setError(data.error);
        }
      })
      .catch(() => setError("Impossible de contacter le serveur"));
  };

  const reportRows = reports.map((report) => (
    <ReportRow
      key={report._id}
      report={report}
      onHide={() => handleReport(report._id, "hide")}
      onDismiss={() => handleReport(report._id, "dismiss")}
    />
  ));

  const raceRows = races.map((race) => (
    <ResultEntry key={race._id} race={race} onSave={(podium) => saveResult(race._id, podium)} />
  ));

  const matchRows = matches.map((match) => (
    <ScoreEntry key={match._id} match={match} onSave={(choice) => saveScore(match._id, choice)} />
  ));

  const playerRows = players.map((player) => (
    <VipPlayerRow key={player._id} player={player} onGive={(months) => giveVip(player._id, months)} />
  ));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>ADMINISTRATION</Text>
      </View>

      <Text style={styles.section}>Matchs</Text>
      <TouchableOpacity
        style={[styles.importButton, importStatus?.running && styles.buttonDisabled]}
        onPress={startImport}
        disabled={importStatus?.running}
      >
        <Ionicons name="cloud-download-outline" size={20} color={colors.accent} />
        <Text style={styles.importText}>{importStatus?.running ? "IMPORT EN COURS…" : "IMPORTER LES MATCHS DU MOIS"}</Text>
      </TouchableOpacity>
      {importMessage !== "" && <Text style={styles.importMessage}>{importMessage}</Text>}
      <Text style={styles.hint}>
        Foot, rugby, basket et F1 des 31 prochains jours (les week-ends pour la NBA). L&apos;import tourne en arrière-plan
        et peut durer 15 minutes ou plus : tu peux quitter l&apos;écran. À relancer quand tu veux : les matchs déjà importés
        sont mis à jour, pas dupliqués.
      </Text>

      <Text style={styles.section}>Grilles</Text>
      <TouchableOpacity style={styles.button} onPress={() => navigation.navigate("Picks", {})}>
        <Ionicons name="grid-outline" size={20} color={colors.bg} />
        <Text style={styles.buttonText}>CHOISIR LES MATCHS DES GRILLES</Text>
      </TouchableOpacity>
      <Text style={styles.hint}>
        Officielle, Classique, Exotique : coche les matchs de chaque semaine. Rien n&apos;est automatique : sans choix,
        la grille de la semaine reste vide.
      </Text>

      <Text style={styles.section}>Résultats à saisir</Text>
      {races.length === 0 && <Text style={styles.muted}>Aucune course en attente.</Text>}
      {resultsError !== "" && <Text style={styles.error}>{resultsError}</Text>}
      {raceRows}

      <Text style={styles.section}>Scores à saisir</Text>
      {matches.length === 0 && <Text style={styles.muted}>Aucun match en attente.</Text>}
      {scoresError !== "" && <Text style={styles.error}>{scoresError}</Text>}
      {matchRows}
      {matches.length > 0 && (
        <Text style={styles.hint}>
          Matchs joués depuis plus de 2 h sans résultat de l&apos;API. Vérifie le score sur une source officielle :
          une fois enregistré, il ne peut plus être modifié.
        </Text>
      )}

      <Text style={styles.section}>Signalements</Text>
      {reports.length === 0 && <Text style={styles.muted}>Aucun message signalé.</Text>}
      {reportsError !== "" && <Text style={styles.error}>{reportsError}</Text>}
      {reportRows}

      <Text style={styles.section}>Pass VIP</Text>
      <TextInput
        style={styles.input}
        value={search}
        onChangeText={handleSearch}
        autoCapitalize="none"
        placeholder="Pseudo ou email du joueur"
        placeholderTextColor={colors.muted}
      />

      {error !== "" && <Text style={styles.error}>{error}</Text>}
      {search.trim().length >= 2 && players.length === 0 && error === "" && (
        <Text style={styles.muted}>Aucun joueur trouvé.</Text>
      )}

      {playerRows}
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
    fontSize: 24,
    fontWeight: "900",
  },
  section: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase",
    marginTop: 16,
    marginBottom: 10,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 14,
  },
  buttonText: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: "900",
  },
  importButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderColor: colors.accent,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
  },
  importText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "900",
  },
  importMessage: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  hint: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 8,
  },
  input: {
    backgroundColor: colors.card,
    color: colors.text,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 12,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    marginBottom: 10,
  },
  muted: {
    color: colors.muted,
    fontSize: 13,
  },
});
