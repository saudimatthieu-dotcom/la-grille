import { ScrollView, useWindowDimensions } from "react-native";

import type { Token } from "../data/api";
import type { MyLeague } from "./HomeLeagueCard";
import LastGridSlide from "./LastGridSlide";

type Props = {
  token: Token;
  leagues: MyLeague[];
  onOpen: (league: MyLeague, gridId: string) => void;
};

const GAP = 10;

// Swipe from one league's last corrected grid to the next
export default function LastGridCarousel({ token, leagues, onOpen }: Props) {
  const { width } = useWindowDimensions();
  // The page has 20 of padding on each side; with several leagues, 24 more let the next card peek
  const slideWidth = width - 40 - (leagues.length > 1 ? 24 : 0);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={slideWidth + GAP}
      decelerationRate="fast"
      contentContainerStyle={{ gap: GAP }}
    >
      {leagues.map((league) => (
        <LastGridSlide
          key={league._id}
          token={token}
          league={league}
          width={slideWidth}
          onOpen={(gridId) => onOpen(league, gridId)}
        />
      ))}
    </ScrollView>
  );
}
