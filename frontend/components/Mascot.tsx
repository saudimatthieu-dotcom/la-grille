import { Image } from "react-native";

// One pose per tab, and the plain one for the welcome screen
const POSES = {
  default: require("../assets/mascots/default.png"),
  cup: require("../assets/mascots/cup.png"),
  results: require("../assets/mascots/results.png"),
  grids: require("../assets/mascots/grids.png"),
  profile: require("../assets/mascots/profile.png"),
};

type Props = {
  pose: keyof typeof POSES;
  size?: number;
};

// The mascot of a screen: "contain" keeps each drawing's proportions in the square
export default function Mascot({ pose, size = 100 }: Props) {
  return <Image source={POSES[pose]} style={{ width: size, height: size }} resizeMode="contain" />;
}
