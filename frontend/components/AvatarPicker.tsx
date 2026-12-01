import { Image, StyleSheet, TouchableOpacity, View } from "react-native";

import { AVATAR_IMAGES, AVATARS } from "../config/avatars";
import { colors } from "../config/theme";

type Props = {
  // The avatar I have now: it gets the accent ring
  selected?: string | null;
  onSelect: (avatar: string) => void;
};

// The grid of mascot avatars on the Profil page: a tap picks one
export default function AvatarPicker({ selected, onSelect }: Props) {
  const choices = AVATARS.map((avatar) => (
    <TouchableOpacity
      key={avatar}
      style={[styles.avatarChoice, selected === avatar && styles.avatarSelected]}
      onPress={() => onSelect(avatar)}
    >
      <Image source={AVATAR_IMAGES[avatar]} style={styles.avatarImage} />
    </TouchableOpacity>
  ));

  return <View style={styles.avatarGrid}>{choices}</View>;
}

const styles = StyleSheet.create({
  avatarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  // The ring around the picture: invisible until it's the one I have
  avatarChoice: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderColor: "transparent",
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarSelected: {
    borderColor: colors.accent,
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
});
