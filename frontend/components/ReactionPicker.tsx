import { useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, tileShadow } from "../config/theme";

// The quick ones, like WhatsApp — the + opens the phone's keyboard for any other emoji (client 2026-12-11)
const QUICK_EMOJIS = ["👍", "❤️", "😂", "🔥", "😮", "😢"];

type Props = {
  onPick: (emoji: string) => void;
  onClose: () => void;
};

// Opened by a long press on a message: 6 emojis in one tap, or any emoji of the keyboard
export default function ReactionPicker({ onPick, onClose }: Props) {
  const [isTyping, setIsTyping] = useState(false);

  const quickButtons = QUICK_EMOJIS.map((emoji) => (
    <TouchableOpacity key={emoji} onPress={() => onPick(emoji)} hitSlop={4}>
      <Text style={styles.emoji}>{emoji}</Text>
    </TouchableOpacity>
  ));

  return (
    <View style={styles.bar}>
      {isTyping ? (
        // The keyboard opens: the player switches to its emoji tab and picks one, it's sent at once
        <TextInput
          style={styles.input}
          placeholder="Choisis un émoji"
          placeholderTextColor={colors.muted}
          autoFocus
          onChangeText={(text) => {
            if (text.trim() !== "") {
              onPick(text.trim());
            }
          }}
        />
      ) : (
        <>
          {quickButtons}
          <TouchableOpacity onPress={() => setIsTyping(true)} hitSlop={4} accessibilityLabel="Autre émoji">
            <Ionicons name="add-circle-outline" size={28} color={colors.muted} />
          </TouchableOpacity>
        </>
      )}

      <TouchableOpacity onPress={onClose} hitSlop={8} accessibilityLabel="Fermer">
        <Ionicons name="close" size={20} color={colors.muted} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: 10,
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 6,
  },
  emoji: {
    fontSize: 26,
  },
  input: {
    minWidth: 160,
    color: colors.text,
    fontSize: 16,
    paddingVertical: 4,
  },
});
