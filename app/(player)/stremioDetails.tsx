import DetailsHero, { DetailsSkeleton } from "@/components/DetailsHero";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/ui/Button";
import { ExpandableText } from "@/components/ui/ExpandableText";
import { spacing, useTheme } from "@/constants/theme";
import { isAbortError } from "@/utils/api";
import { fetchMeta, resolveToTmdb, StremioMeta, useStremioAddons } from "@/utils/stremio";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import { Alert, ScrollView, useColorScheme, View } from "react-native";

export const options = {
  animation: "fade",
};

const asList = (v: string[] | string | undefined): string[] =>
  Array.isArray(v) ? v : typeof v === "string" && v ? [v] : [];

/**
 * Details for a title that came from a Stremio addon. The addon supplies the
 * artwork and description; Watch hands the title to NetPrime's own details and
 * player by looking up its IMDb id on TMDB.
 */
export default function StremioDetails() {
  const router = useRouter();
  const navigation = useNavigation();
  const theme = useTheme();
  const colorScheme = useColorScheme();
  const { type, id, addon, name, poster } = useLocalSearchParams<{
    type: string;
    id: string;
    addon?: string;
    name?: string;
    poster?: string;
  }>();
  const addons = useStremioAddons();
  const [meta, setMeta] = useState<StremioMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    navigation.setOptions({ headerShown: false, animation: "fade" });
  }, [navigation]);

  // Addons are read once per title; toggling one while viewing must not refetch
  const addonsRef = useRef(addons);
  addonsRef.current = addons;
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchMeta(addonsRef.current, type, id, addon, controller.signal)
      .then(setMeta)
      .catch((e) => {
        if (!isAbortError(e)) setMeta(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [type, id, addon]);

  if (loading) return <DetailsSkeleton />;

  // If no addon serves full details, the catalog's own name and poster still make a usable page
  const title = meta?.name ?? name ?? "Untitled";
  const posterUrl = meta?.poster ?? (poster || undefined);
  const year = meta?.year ?? meta?.releaseInfo;
  const rating = meta?.imdbRating ? `★ ${meta.imdbRating}` : null;
  const genres = (meta?.genres ?? []).join(", ");
  const cast = asList(meta?.cast).slice(0, 10);
  const directors = asList(meta?.director);
  const seasons = new Set((meta?.videos ?? []).filter((v) => (v.season ?? 0) > 0).map((v) => v.season));

  async function handleWatch() {
    if (opening) return;
    setOpening(true);
    try {
      const match = await resolveToTmdb(id, type);
      if (!match) {
        Alert.alert("Can't play this title", "NetPrime couldn't match it to a movie or show it can play.");
        return;
      }
      router.push({
        pathname: match.type === "tv" ? "/(player)/tvDetails" : "/(player)/details",
        params: { id: String(match.id), type: match.type },
      });
    } catch {
      Alert.alert("Couldn't open", "Check your connection and try again.");
    } finally {
      setOpening(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <StatusBar style={colorScheme === "light" ? "dark" : "light"} />
      <ScrollView
        style={{ flex: 1 }}
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxxl }}
      >
        <DetailsHero
          posterPath={posterUrl}
          backdropPath={meta?.background}
          title={title}
          meta={[year, meta?.runtime, rating, seasons.size > 0 ? `${seasons.size} season${seasons.size === 1 ? "" : "s"}` : null]}
          genres={genres}
        />

        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}>
          <Button title="Watch" icon="play-arrow" onPress={handleWatch} loading={opening} />
          {meta?.description ? <ExpandableText text={meta.description} /> : null}
          {directors.length > 0 && (
            <View style={{ gap: 2 }}>
              <ThemedText variant="overline" tone="tertiary">
                Directed by
              </ThemedText>
              <ThemedText variant="body">{directors.join(", ")}</ThemedText>
            </View>
          )}
          {cast.length > 0 && (
            <View style={{ gap: 2 }}>
              <ThemedText variant="overline" tone="tertiary">
                Cast
              </ThemedText>
              <ThemedText variant="body">{cast.join(", ")}</ThemedText>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
