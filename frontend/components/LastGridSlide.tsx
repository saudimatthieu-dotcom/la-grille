import { View } from "react-native";

import type { Token } from "../data/api";
import { useLastGrid } from "../data/useLastGrid";
import type { MyLeague } from "./HomeLeagueCard";
import LastGridCard from "./LastGridCard";

type Props = {
  token: Token;
  league: MyLeague;
  width: number;
  onOpen: (gridId: string) => void;
};

// One league's last corrected grid — nothing while it has none
export default function LastGridSlide({ token, league, width, onOpen }: Props) {
  const lastGrid = useLastGrid(token, league._id);

  if (!lastGrid) {
    return null;
  }

  return (
    <View style={{ width }}>
      <LastGridCard lastGrid={lastGrid} leagueName={league.name} onOpen={() => onOpen(lastGrid.gridId)} />
    </View>
  );
}
