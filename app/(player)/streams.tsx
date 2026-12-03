import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { radius, spacing, useTheme } from "@/constants/theme";
import { isAbortError } from "@/utils/api";
import {
  AddonStream,
  fetchAddonStreams,
  getImdbId,
  videoIdFor,
  useStremioAddons,
} from "@/utils/stremio";
import { useGlobalSearchParams, useNavigation, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const qualityLabel = (q: number) => (q === 2160 ? "4K" : q ? `${q}p` : "");

/**
 * Lists the streams Stremio addons offer for a title. Streams appear as each
 * addon answers, so one slow addon doesn't hold up the rest.
 */
export default function StreamsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const navigation = useNavigation();
  // Same params the web player takes (id is the TMDB id), passed through unchanged
  const params = useGlobalSearchParams<{
    id: string;
    type: string;
    season?: string;
    ep?: string;
    title?: string;
    poster_path?: string;
  }>();
  const { id, type, season, ep, title } = params;
  const addons = useStremioAddons();
  const addonsRef = useRef(addons);
  addonsRef.current = addons;

  const [imdbId, setImdbId] = useState<string | null>(null);
  const [streams, setStreams] = useState<AddonStream[]>([]);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<string | null>(null);

  const stremioType = type === "tv" ? "series" : "movie";

  useEffect(() => {
    navigation.setOptions({ headerShown: false, animation: "fade" });
  }, [navigation]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setStreams([]);
    setError(null);
    setImdbId(null);
    setFilter(null);
    setPending(1); // the IMDb lookup

    (async () => {
      try {
        const imdb = await getImdbId(id, type === "tv" ? "tv" : "movie", signal);
        if (signal.aborted) return;
        if (!imdb) {
          setPending(0);
          return;
        }
        setImdbId(imdb);
        const videoId = videoIdFor(imdb, stremioType, season, ep);
        const sources = addonsRef.current.filter((a) => a.enabled);
        setPending(sources.length);
        sources.forEach((addon) => {
          fetchAddonStreams(addon, stremioType, videoId, signal)
            .then((list) => {
              if (!signal.aborted && list.length) setStreams((prev) => [...prev, ...list]);
            })
            .catch(() => {
              // One addon failing is normal; the others still count
            })
            .finally(() => {
              if (!signal.aborted) setPending((n) => n - 1);
            });
        });
      } catch (e) {
        if (!isAbortError(e) && !signal.aborted) {
          setError(e);
          setPending(0);
        }
      }
    })();

    return () => controller.abort();
  }, [id, type, season, ep, stremioType, attempt]);

  const addonNames = useMemo(() => [...new Set(streams.map((s) => s.addonName))], [streams]);
  const sorted = useMemo(
    () =>
      streams
        .filter((s) => !filter || s.addonName === filter)
        .sort((a, b) => b.quality - a.quality),
    [streams, filter],
  );

  const subtitle = [
    title,
    type === "tv" && season && ep ? `S${season} · E${ep}` : null,
  ]
    .filter(Boolean)
    .join("  ·  ");

  function openWebProviders() {
    router.replace({ pathname: "/(player)/player", params: { ...params, web: "1" } });
  }

  function play(stream: AddonStream) {
    router.push({
      pathname: "/(player)/nativePlayer",
      params: {
        ...params,
        imdb: imdbId ?? "",
        url: stream.url,
        headers: stream.headers ? JSON.stringify(stream.headers) : "",
        subs: JSON.stringify(stream.subtitles.slice(0, 30)),
      },
    });
  }

  const loading = pending > 0;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
      <FlatList
        data={sorted}
        keyExtractor={(s) => s.key}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxl, gap: spacing.sm }}
        ListHeaderComponent={
          <>
            <ScreenHeader back title="Choose a source" subtitle={subtitle || undefined} />
            <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}>
              <Button
                title="Use web providers instead"
                variant="secondary"
                icon="language"
                size="sm"
                onPress={openWebProviders}
              />
            </View>
            {addonNames.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.md }}
              >
                <Chip label="All" selected={!filter} onPress={() => setFilter(null)} />
                {addonNames.map((n) => (
                  <Chip key={n} label={n} selected={filter === n} onPress={() => setFilter(n)} />
                ))}
              </ScrollView>
            )}
          </>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => play(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.addonName} ${qualityLabel(item.quality)} ${item.title}`}
            style={({ pressed }) => ({
              marginHorizontal: spacing.lg,
              padding: spacing.md,
              gap: spacing.xs,
              borderRadius: radius.lg,
              borderCurve: "continuous",
              backgroundColor: pressed ? theme.surfaceRaised : theme.surface,
            })}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
              {item.quality > 0 && (
                <View
                  style={{
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 2,
                    borderRadius: radius.sm,
                    backgroundColor: theme.accent,
                  }}
                >
                  <ThemedText variant="caption" style={{ color: theme.onAccent }}>
                    {qualityLabel(item.quality)}
                  </ThemedText>
                </View>
              )}
              <ThemedText variant="caption" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
                {item.addonName}
                {item.name ? `  ·  ${item.name}` : ""}
              </ThemedText>
            </View>
            <ThemedText variant="callout" numberOfLines={2}>
              {item.title}
            </ThemedText>
            {item.detail ? (
              <ThemedText variant="caption" tone="tertiary" numberOfLines={2}>
                {item.detail}
              </ThemedText>
            ) : null}
          </Pressable>
        )}
        ListEmptyComponent={
          error ? (
            <ErrorState error={error} onRetry={() => setAttempt((n) => n + 1)} onBack={() => router.back()} />
          ) : loading ? null : (
            <EmptyState
              icon="movie"
              title="No playable sources"
              message={
                imdbId === null
                  ? "This title has no IMDb id, which Stremio addons need to find streams."
                  : addons.some((a) => a.enabled)
                    ? "Your addons have no direct https streams for this title. Torrent-only sources can't be played yet."
                    : "No addons are turned on. Add one in More, then Stremio addons."
              }
              action={<Button title="Use web providers" icon="language" onPress={openWebProviders} />}
            />
          )
        }
        ListFooterComponent={
          loading ? (
            <View style={{ flexDirection: "row", justifyContent: "center", gap: spacing.sm, padding: spacing.lg }}>
              <ActivityIndicator color={theme.textSecondary} />
              <ThemedText variant="callout" tone="secondary">
                Looking for sources…
              </ThemedText>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}
