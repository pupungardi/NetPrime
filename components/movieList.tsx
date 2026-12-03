// Trending Shows row on Home

import { ErrorState } from "@/components/ui/ErrorState";
import { Poster, PosterRowPlaceholder } from "@/components/ui/Poster";
import { spacing } from "@/constants/theme";
import { useMovieContext } from "@/contexts/movieContext";
import { Series } from "@/contexts/movieContext/types";
import { isReleased } from "@/utils/dates";
import { useT } from "@/utils/i18n";
import { useLayout } from "@/utils/layout";
import { useRouter } from "expo-router";
import React from "react";
import { FlatList } from "react-native";

const MovieList: React.FC = React.memo(function MovieList() {
  const router = useRouter();
  const t = useT();
  const { heroEnabled, hideUnreleased, showCatalogType } = useLayout();
  const { loadingSeries, seriesError, series, fetchPopularSeries } = useMovieContext();

  const handlePress = (id: number) => {
    router.push({
      pathname: "/(player)/tvDetails",
      params: { id: id.toString() },
    });
  };

  if (series.length === 0) {
    if (seriesError && !loadingSeries) {
      return (
        <ErrorState
          compact
          error={seriesError}
          title="Couldn't load trending shows"
          onRetry={() => fetchPopularSeries(1)}
        />
      );
    }
    return <PosterRowPlaceholder />;
  }

  const visible = hideUnreleased
    ? series.filter((item) => isReleased(item.first_air_date))
    : series;
  if (visible.length === 0) return null;

  return (
    <FlatList
      // First show is the hero billboard above; keep it in the row when the hero is hidden
      data={visible.slice(heroEnabled ? 1 : 0, heroEnabled ? 11 : 10)}
      horizontal
      renderItem={({ item }: { item: Series }) => (
        <Poster
          path={item.poster_path}
          typeLabel={showCatalogType ? t("layout.typeSeries") : undefined}
          onPress={() => handlePress(item.id)}
        />
      )}
      keyExtractor={(item) => item.id.toString()}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
      showsHorizontalScrollIndicator={false}
    />
  );
});

export default MovieList;
