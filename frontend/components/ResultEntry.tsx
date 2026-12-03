import { useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

import { colors, tileShadow } from "../config/theme";
import type { SportEvent } from "../types";
import { formatDay } from "../utils/format";

type Props = {
  race: SportEvent;
  onSave: (podium: string[]) => void;
};

// One race on the admin page: tap it open, then tap the 1st, 2nd and 3rd
export default function ResultEntry({ race, onSave }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [picks, setPicks] = useState<string[]>([]);
  // A rider who finished on the podium but isn't in the list
  const [other, setOther] = useState("");

  const listed = (race.participants ?? []).map((participant) => participant.name);
  const names = [...listed, ...picks.filter((pick) => !listed.includes(pick))];

  // Tap a name: add it to the next free place, or remove it
  const togglePick = (name: string) => {
    if (picks.includes(name)) {
      setPicks(picks.filter((pick) => pick !== name));
    } else if (picks.length < 3) {
      setPicks([...picks, name]);
    }
  };

  const addOther = () => {
    const name = other.trim();

    if (name !== "" && !picks.includes(name) && picks.length < 3) {
      setPicks([...picks, name]);
      setOther("");
    }
  };

  const rows = names.map((name) => {
    const position = picks.indexOf(name);

    return (
      <TouchableOpacity key={name} style={styles.row} onPress={() => togglePick(name)}>
        <Text style={[styles.name, position !== -1 && styles.picked]}>{name}</Text>
        {position !== -1 && <Text style={styles.picked}>{position + 1}</Text>}
      </TouchableOpacity>
    );
  });

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={() => setIsOpen(!isOpen)}>
        <Text style={styles.title}>{race.competition}</Text>
        <Text style={styles.date}>{formatDay(race.startsAt)}</Text>
      </TouchableOpacity>

      {isOpen && (
        <View>
          {rows}
          <TextInput
            style={styles.input}
            value={other}
            onChangeText={setOther}
            onSubmitEditing={addOther}
            placeholder="Autre nom, puis Entrée"
            placeholderTextColor={colors.muted}
          />
          <TouchableOpacity
            style={[styles.button, picks.length < 3 && styles.disabled]}
            onPress={() => onSave(picks)}
            disabled={picks.length < 3}
          >
            <Text style={styles.buttonText}>ENREGISTRER LE PODIUM</Text>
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
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  name: {
    color: colors.text,
    fontSize: 15,
  },
  picked: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: "900",
  },
  input: {
    color: colors.text,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginVertical: 8,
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
});
