export const colors = {
  bg: "#0B0F14",
  // See-through, so the stadium shows behind the tiles
  card: "rgba(18, 24, 33, 0.72)",
  border: "#1F2A36",
  accent: "#56CC56",
  text: "#F2F5F7",
  muted: "#8A97A6",
  danger: "#FF4D4D",
  gold: "#FFC43D",
};

// The drop shadow under every tile. boxShadow only draws outside the box,
// so it doesn't darken a see-through tile (Android's "elevation" would)
export const tileShadow = {
  boxShadow: "0px 5px 14px rgba(0, 0, 0, 0.5)",
};

// The comic slanted font of the screen titles (loaded in App.tsx).
// It has a single weight: asking Android for "900" would fall back to the default font
export const titleFont = {
  fontFamily: "MatchaStyle",
  fontWeight: "normal",
  color: colors.accent,
} as const;
