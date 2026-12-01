import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";

type Props = {
  children: ReactNode;
};

// The stadium behind every screen (set once in App.tsx). Each screen gets its own copy, so it stays opaque
// during the slide from one screen to the next. The dark layer keeps the text readable over the crowd
export default function ScreenBackground({ children }: Props) {
  return (
    <View style={styles.background}>
      <Image source={require("../assets/backgrounds/stadium-portrait.png")} style={styles.image} resizeMode="cover" />
      <View style={[StyleSheet.absoluteFill, styles.shade]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: "#0B0F14",
  },
  // An explicit size: with only top/left/right/bottom, Android drew the picture at full size from its corner
  image: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  shade: {
    // colors.bg at 50 %
    backgroundColor: "rgba(11, 15, 20, 0.5)",
  },
});
