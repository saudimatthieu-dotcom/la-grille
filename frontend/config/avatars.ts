import type { ImageSourcePropType } from "react-native";

// Preset avatars a player can pick in their profile: the mascot's outfits. The id is what the server saves
// (same list as backend/config/avatars.ts). Players who picked one of the old emoji avatars keep it until they
// choose a mascot: Avatar shows the emoji then
export const AVATAR_IMAGES: Record<string, ImageSourcePropType> = {
  jedi: require("../assets/avatars/jedi.png"),
  "bubble-tea": require("../assets/avatars/bubble-tea.png"),
  roller: require("../assets/avatars/roller.png"),
  kawaii: require("../assets/avatars/kawaii.png"),
  samurai: require("../assets/avatars/samurai.png"),
  beret: require("../assets/avatars/beret.png"),
  phone: require("../assets/avatars/phone.png"),
  glam: require("../assets/avatars/glam.png"),
  ribbon: require("../assets/avatars/ribbon.png"),
  "long-hair": require("../assets/avatars/long-hair.png"),
  beanie: require("../assets/avatars/beanie.png"),
  wheelchair: require("../assets/avatars/wheelchair.png"),
  suit: require("../assets/avatars/suit.png"),
  tattoo: require("../assets/avatars/tattoo.png"),
  headphones: require("../assets/avatars/headphones.png"),
  tennis: require("../assets/avatars/tennis.png"),
  france: require("../assets/avatars/france.png"),
  wizard: require("../assets/avatars/wizard.png"),
};

export const AVATARS = Object.keys(AVATAR_IMAGES);
