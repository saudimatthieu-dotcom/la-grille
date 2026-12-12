import { Image } from "react-native";

// One pose per tab, the plain one for the welcome screen, and the warming-up GIF (client's, 2026-12-12)
// for a new league waiting for its first grid
const POSES = {
  warmup: require("../assets/mascots/warmup.gif"),
  // The commentator at his desk ("LIVE"), on top of the Debrief (client's, 2026-12-12)
  commentator: require("../assets/mascots/commentator.png"),
  // A bad week: the plain mascot, frowning with a sweat drop (made from default.png, 2026-12-12)
  sad: require("../assets/mascots/sad.png"),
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
