import { View } from "react-native";
import Svg, { Ellipse, Path, Polygon } from "react-native-svg";

import { colors } from "../config/theme";

// The drawings of the Debrief cards, like the client's mockup: the laurel wreath and the mountain with its flag

const SIZE = 112;
const CENTER = SIZE / 2;
const RADIUS = 46;
// Degrees on the left branch, from the bottom up (0 = right, 90 = bottom): the right branch is its mirror
const LEAF_ANGLES = [106, 124, 142, 160, 178, 196, 214];

// Two leaves at each step of a branch: one leaning out, one leaning in
const LEAVES = LEAF_ANGLES.flatMap((angle) =>
  [-1, 1].map((side) => {
    const radians = (angle * Math.PI) / 180;
    const radius = RADIUS - side * 4;
    return { x: CENTER + radius * Math.cos(radians), y: CENTER + radius * Math.sin(radians), turn: angle + 90 + side * 30 };
  })
);

// A laurel wreath around its child (the champion's avatar, the trophy)
export function Laurels({ children }: { children: React.ReactNode }) {
  const leaves = LEAVES.flatMap((leaf, index) => [
    <Ellipse
      key={`left-${index}`}
      cx={leaf.x}
      cy={leaf.y}
      rx={8}
      ry={3.2}
      fill={colors.accent}
      transform={`rotate(${leaf.turn} ${leaf.x} ${leaf.y})`}
    />,
    <Ellipse
      key={`right-${index}`}
      cx={SIZE - leaf.x}
      cy={leaf.y}
      rx={8}
      ry={3.2}
      fill={colors.accent}
      transform={`rotate(${180 - leaf.turn} ${SIZE - leaf.x} ${leaf.y})`}
    />,
  ]);

  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" }}>
      <Svg width={SIZE} height={SIZE} style={{ position: "absolute" }}>
        {leaves}
      </Svg>
      {children}
    </View>
  );
}

// The dark mountains behind the comeback, with a flag on the highest peak
export function Mountain() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 160 200" preserveAspectRatio="xMidYMax slice">
      <Polygon points="0,200 0,150 38,108 66,140 112,66 160,130 160,200" fill="#1B2531" />
      <Polygon points="0,200 0,176 46,132 84,172 118,140 160,180 160,200" fill="#141C26" />
      <Polygon points="112,66 124,82 116,79 110,86 105,77" fill="#3A4756" />
      <Path d="M112 66 V46" stroke="#5A6776" strokeWidth={2} />
      <Polygon points="113,46 128,51 113,56" fill={colors.accent} />
    </Svg>
  );
}
