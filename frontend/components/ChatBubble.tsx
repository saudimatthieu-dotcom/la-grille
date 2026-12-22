import { useState } from "react";
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSelector } from "react-redux";
import { Ionicons } from "@expo/vector-icons";

import type { RootState } from "../App";
import { colors, tileShadow } from "../config/theme";
import { splitTacticText } from "../config/bonuses";
import type { ChatMessage } from "../types";
import Avatar from "./Avatar";
import Mascot from "./Mascot";
import MessageReactions from "./MessageReactions";
import ReactionPicker from "./ReactionPicker";
import TacticIcon from "./TacticIcon";
import { reportMessage } from "../data/messages";
import { formatChatTime } from "../utils/format";

// The reasons a player can give (same keys as backend models/reports.ts)
const REPORT_REASONS = [
  { value: "harcelement", label: "Harcèlement" },
  { value: "haine", label: "Haine ou discrimination" },
  { value: "spam", label: "Spam" },
  { value: "autre", label: "Autre" },
];

type Props = {
  message: ChatMessage;
  isMe: boolean;
  // The défi de ligue's "Participer" button
  onOpenGrid?: () => void;
  // An emoji on this message (a player's message only)
  onReact?: (emoji: string) => void;
};

// "⭐ Nouveau défi de ligue ! Qui fera…" → "Qui fera…": the card shows its own star and title
function challengeQuestion(text: string) {
  return text.replace(/^⭐\s*Nouveau défi de ligue !\s*/, "");
}

// The Monday cards about the season ranking (backend modules/weeklyEvents.ts): their icon and colour
// and the mascot on the right, like the client's mockup (ours: the green one)
const RANKING_CARDS = {
  leader: { icon: "trophy", color: colors.gold, mascot: "cup" },
  rise: { icon: "trending-up", color: colors.accent, mascot: "results" },
  fall: { icon: "trending-down", color: colors.danger, mascot: "sad" },
} as const;

// One line of the chat: a system log (centred), or a bubble — with a flag to report what the others write
export default function ChatBubble({ message, isMe, onOpenGrid, onReact }: Props) {
  const token = useSelector((state: RootState) => state.user.value.token);

  // Choosing a reason is open, then the report is sent, then the flag says thanks
  const [isChoosing, setIsChoosing] = useState(false);
  const [isReported, setIsReported] = useState(false);
  const [error, setError] = useState("");
  // The emoji bar, opened by a long press on the bubble
  const [isPicking, setIsPicking] = useState(false);

  // System logs (sabotage, bouclier) are centred, like an announcement
  if (message.type === "system") {
    // A bonus or a sabotage: its neon icon in place of the emoji the text starts with
    const { kind, text: systemText } = splitTacticText(message.text);
    const cardTime = <Text style={styles.cardTime}>{formatChatTime(message.createdAt)}</Text>;

    // The défi de ligue, posted on Tuesday with the grid: a card with its "Participer" button
    if (message.meta?.kind === "challenge") {
      return (
        <View style={[styles.eventCard, styles.challengeCard]}>
          <Ionicons name="star-outline" size={30} color={colors.accent} />
          <View style={styles.eventBody}>
            {cardTime}
            <Text style={styles.eventTitle}>Nouveau défi de ligue !</Text>
            <Text style={styles.eventText}>{challengeQuestion(message.text)}</Text>
          </View>
          {onOpenGrid && (
            <TouchableOpacity style={styles.joinButton} onPress={onOpenGrid}>
              <Text style={styles.joinText}>Participer</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.bg} />
            </TouchableOpacity>
          )}
        </View>
      );
    }

    // Monday: the défi's winner, with the recap
    if (message.meta?.kind === "challengeWinner") {
      return (
        <View style={[styles.eventCard, styles.winnerCard]}>
          <Ionicons name="trophy" size={30} color={colors.gold} />
          <View style={styles.eventBody}>
            {cardTime}
            <Text style={[styles.eventText, styles.winnerText]}>{message.text.replace(/^🏆\s*/, "")}</Text>
          </View>
        </View>
      );
    }

    // Monday, under the recap: a new leader, a belle progression, a sale semaine
    const rankingCard = RANKING_CARDS[message.meta?.kind as keyof typeof RANKING_CARDS];
    if (rankingCard && message.meta?.title) {
      return (
        <View style={[styles.eventCard, { borderColor: rankingCard.color }]}>
          <Ionicons name={rankingCard.icon} size={30} color={rankingCard.color} />
          <View style={styles.eventBody}>
            {cardTime}
            <Text style={[styles.eventTitle, { color: rankingCard.color }]}>{message.meta.title}</Text>
            <Text style={styles.eventText}>{message.meta.detail}</Text>
          </View>
          <Mascot pose={rankingCard.mascot} size={64} />
        </View>
      );
    }

    // A new league: the mascot warms up above the text, until the first grid
    if (message.meta?.kind === "warmup") {
      return (
        <View style={styles.warmupRow}>
          <View style={styles.warmup}>
            <Mascot pose="warmup" size={150} />
          </View>
          <Text style={styles.system}>{systemText}</Text>
        </View>
      );
    }

    // A bonus or a sabotage: a highlighted bubble with its icon
    if (kind) {
      return (
        <View style={styles.tacticBubble}>
          <TacticIcon kind={kind} size={44} />
          <View style={styles.eventBody}>
            {cardTime}
            <Text style={styles.tacticText}>{systemText}</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.systemRow}>
        <Text style={styles.system}>{systemText}</Text>
      </View>
    );
  }

  const handleReport = (reason: string) => {
    setError("");

    reportMessage(message._id, { token, reason })
      .then((data) => {
        if (data.result) {
          setIsChoosing(false);
          setIsReported(true);
        } else {
          setError(data.error);
        }
      })
      .catch(() => setError("Impossible de contacter le serveur"));
  };

  const openPicker = () => {
    if (onReact) {
      setIsPicking(!isPicking);
    }
  };

  // A small smiley next to the bubble: the visible way to react
  const reactButton = onReact && (
    <TouchableOpacity onPress={openPicker} hitSlop={10} accessibilityLabel="Réagir avec un émoji">
      <Ionicons name="happy-outline" size={18} color={isPicking ? colors.accent : colors.muted} />
    </TouchableOpacity>
  );

  const time = formatChatTime(message.createdAt);

  const reasonButtons = REPORT_REASONS.map((reason) => (
    <TouchableOpacity key={reason.value} style={styles.reason} onPress={() => handleReport(reason.value)}>
      <Text style={styles.reasonText}>{reason.label}</Text>
    </TouchableOpacity>
  ));

  return (
    <View>
      <View style={[styles.messageRow, isMe && styles.messageRowMe]}>
        {/* The others' avatar, bigger and ringed in green (client's mockup) */}
        {!isMe && (
          <View style={styles.avatarRing}>
            <Avatar avatar={message.user?.avatar} username={message.user?.username} size={38} />
          </View>
        )}
        {/* My message: the emoji button on its left */}
        {isMe && reactButton}
        {/* A tap or a long press (like WhatsApp) opens the emojis — Julien didn't find the long press alone */}
        <Pressable
          style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}
          onPress={openPicker}
          onLongPress={openPicker}
          delayLongPress={300}
        >
          {/* The others' messages: name on the left, time on the right — mine: the time under the text */}
          {!isMe && (
            <View style={styles.bubbleTop}>
              <Text style={styles.author} numberOfLines={1}>
                {message.user?.username}
              </Text>
              <Text style={styles.time}>{time}</Text>
            </View>
          )}
          <Text style={[styles.text, isMe && styles.textMe]}>{message.text}</Text>
          {isMe && <Text style={[styles.time, styles.timeMe]}>{time}</Text>}
        </Pressable>
        {!isMe && reactButton}
        {/* Nobody reports their own message */}
        {!isMe && (
          <TouchableOpacity
            onPress={() => setIsChoosing(!isChoosing)}
            disabled={isReported}
            hitSlop={10}
            accessibilityLabel="Signaler ce message"
          >
            <Ionicons
              name={isReported ? "flag" : "flag-outline"}
              size={16}
              color={isReported ? colors.danger : colors.muted}
            />
          </TouchableOpacity>
        )}
      </View>

      {onReact && (
        <MessageReactions reactions={message.reactions ?? []} isMe={isMe} onToggle={(emoji) => onReact(emoji)} />
      )}

      {isPicking && onReact && (
        <ReactionPicker
          onPick={(emoji) => {
            setIsPicking(false);
            onReact(emoji);
          }}
          onClose={() => setIsPicking(false)}
        />
      )}

      {isChoosing && (
        <View style={styles.reasons}>
          <Text style={styles.reasonsTitle}>Pourquoi signaler ce message ?</Text>
          <View style={styles.reasonsRow}>{reasonButtons}</View>
          {error !== "" && <Text style={styles.error}>{error}</Text>}
        </View>
      )}

      {isReported && <Text style={styles.thanks}>Merci, le message a été signalé.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  messageRowMe: {
    justifyContent: "flex-end",
  },
  // The défi de ligue's cards: wide, outlined, like an announcement
  eventCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    ...tileShadow,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 12,
    marginVertical: 8,
  },
  challengeCard: {
    borderColor: colors.accent,
  },
  winnerCard: {
    borderColor: colors.gold,
  },
  eventBody: {
    flex: 1,
  },
  eventTitle: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: "900",
  },
  eventText: {
    color: colors.text,
    fontSize: 14,
  },
  winnerText: {
    flex: 1,
    color: colors.gold,
    fontWeight: "800",
  },
  joinButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  joinText: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: "900",
  },
  // The GIF has a light background: rounded corners make it a little card
  warmupRow: {
    alignItems: "center",
    gap: 6,
    marginVertical: 8,
  },
  warmup: {
    borderRadius: 16,
    overflow: "hidden",
  },
  systemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginVertical: 6,
  },
  system: {
    flexShrink: 1,
    color: colors.gold,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  tacticBubble: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 10,
    maxWidth: "88%",
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.gold,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginVertical: 6,
  },
  tacticText: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  bubble: {
    maxWidth: "78%",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleMe: {
    alignSelf: "flex-end",
    backgroundColor: colors.accent,
  },
  bubbleOther: {
    alignSelf: "flex-start",
    backgroundColor: colors.card,
    ...tileShadow,
  },
  avatarRing: {
    alignSelf: "flex-start",
    borderColor: colors.accent,
    borderWidth: 2,
    borderRadius: 22,
    padding: 1,
  },
  bubbleTop: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
    marginBottom: 2,
  },
  author: {
    flexShrink: 1,
    color: colors.accent,
    fontSize: 12,
    fontWeight: "800",
  },
  cardTime: {
    color: colors.muted,
    fontSize: 11,
    marginBottom: 2,
  },
  text: {
    color: colors.text,
    fontSize: 15,
  },
  textMe: {
    color: colors.bg,
  },
  time: {
    marginLeft: "auto",
    color: colors.muted,
    fontSize: 11,
  },
  timeMe: {
    marginTop: 2,
    alignSelf: "flex-end",
    color: colors.bg,
  },
  reasons: {
    marginTop: 6,
    marginLeft: 38,
    padding: 10,
    borderRadius: 12,
    borderColor: colors.border,
    borderWidth: 1,
    backgroundColor: colors.card,
    ...tileShadow,
    gap: 8,
  },
  reasonsTitle: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800",
  },
  reasonsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  reason: {
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  reasonText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: "700",
  },
  thanks: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 38,
  },
  error: {
    color: colors.danger,
    fontSize: 12,
  },
});
