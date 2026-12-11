import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, tileShadow } from "../config/theme";
import { formatDay, formatKickoffTime } from "../utils/format";

type Props = {
  lockAt: string;
  // A match screen: the kick-off is shown next to the countdown
  startsAt?: string;
  // Only needed when the kick-off time can be unknown (tennis)
  sport?: string;
  // Another countdown than a lock (e.g. "Prochaine grille dans"), and what it says once the time is up
  label?: string;
  doneLabel?: string;
};

const ONE_HOUR = 60 * 60 * 1000;

// 7 → "07"
function pad(value: number) {
  return String(value).padStart(2, "0");
}

export default function Countdown({
  lockAt,
  startsAt,
  sport = "",
  label = "Verrouillage dans",
  doneLabel = "Grille verrouillée",
}: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(interval);
  }, []);

  const remaining = new Date(lockAt).getTime() - now;
  const isLocked = remaining <= 0;

  const totalSeconds = Math.floor(Math.max(remaining, 0) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const time = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  const countdown = days > 0 ? `${days}j ${time}` : time;
  // Shorter for the half-width tile: "1j 08h55"
  const shortCountdown = days > 0 ? `${days}j ${pad(hours)}h${pad(minutes)}` : time;

  // Green while there is time, yellow in the last hour, red once closed
  let timerColor = colors.accent;
  if (isLocked) {
    timerColor = colors.danger;
  } else if (remaining < ONE_HOUR) {
    timerColor = colors.gold;
  }
  const highlight = { borderColor: timerColor };

  // Match screen: two tiles side by side — when it kicks off, how long I have left
  if (startsAt) {
    return (
      <View style={styles.tiles}>
        <View style={styles.tile}>
          <View style={styles.tileHeader}>
            <Ionicons name="calendar-outline" size={16} color={colors.muted} />
            <Text style={styles.tileLabel}>Coup d&apos;envoi</Text>
          </View>
          <Text style={styles.kickoff} numberOfLines={1} adjustsFontSizeToFit>
            {formatKickoffTime(sport, startsAt)}
          </Text>
          <Text style={styles.tileSub}>{formatDay(startsAt)}</Text>
        </View>

        <View style={[styles.tile, styles.timerBox, highlight]}>
          <View style={styles.tileHeader}>
            <Ionicons name={isLocked ? "lock-closed" : "timer-outline"} size={18} color={timerColor} />
            <Text style={styles.timerLabel}>{isLocked ? "Pronostics" : "Verrouillage dans"}</Text>
          </View>
          {/* adjustsFontSizeToFit: shrinks the text instead of wrapping it on a small phone */}
          <Text style={[styles.tileTime, { color: timerColor }]} numberOfLines={1} adjustsFontSizeToFit>
            {isLocked ? "Fermés" : shortCountdown}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, styles.timerBox, highlight]}>
      <View style={styles.header}>
        <Ionicons name={isLocked ? "lock-closed" : "timer-outline"} size={20} color={timerColor} />
        <Text style={styles.timerLabel}>{isLocked ? doneLabel : label}</Text>
      </View>
      {!isLocked && (
        <Text style={[styles.time, { color: timerColor }]} numberOfLines={1} adjustsFontSizeToFit>
          {countdown}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    backgroundColor: colors.card,
    ...tileShadow,
    borderRadius: 14,
    padding: 12,
    marginBottom: 20,
  },
  // The countdown's own box: a thick coloured border and a darker fill, so it stands out from the other tiles
  timerBox: {
    backgroundColor: "rgba(11, 15, 20, 0.88)",
    borderWidth: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  timerLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  time: {
    fontSize: 36,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
    marginTop: 2,
  },
  tiles: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  tile: {
    flex: 1,
    backgroundColor: colors.card,
    ...tileShadow,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  tileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  tileLabel: {
    color: colors.muted,
    fontSize: 13,
  },
  kickoff: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  tileSub: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 2,
  },
  tileTime: {
    fontSize: 30,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
});
