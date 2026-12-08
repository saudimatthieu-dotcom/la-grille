import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { colors } from "../config/theme";

type Props = {
  value: number;
  max: number;
  size?: number;
};

// A ring that fills up like a progress bar, with "7 / 10" in the middle
export default function ProgressRing({ value, max, size = 92 }: Props) {
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? Math.min(value / max, 1) : 0;

  return (
    <View style={{ width: size, height: size }}>
      {/* rotate -90: the ring starts at the top, like a clock */}
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.border} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.accent}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - ratio)}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {value} / {max}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Padding: "10 / 12" shrinks to fit inside the ring instead of running over it
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  value: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900",
  },
});
