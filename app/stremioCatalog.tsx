import { GRID_COLUMNS, GRID_POSTER_WIDTH } from "@/components/popularList";
import { openStremioTitle } from "@/components/stremioRows";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Poster, PosterGridPlaceholder } from "@/components/ui/Poster";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { spacing, useTheme } from "@/constants/theme";
import { isAbortError } from "@/utils/api";
import {
  catalogTitle,
  fetchCatalog,
  genreOptions,
  StremioMetaPreview,
  supportsSkip,
  useStremioAddons,
} from "@/utils/stremio";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function StremioCatalogScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { addon: addonUrl, catalogType, catalogId } = useLocalSearchParams<{
    addon: string;
    catalogType: string;
    catalogId: string;
  }>();
  const addons = useStremioAddons();
  const addon = addons.find((a) => a.url === addonUrl);
  const catalog = addon?.manifest.catalogs?.find((c) => c.type === catalogType && c.id === catalogId);

  const [genre, setGenre] = useState<string | undefined>(undefined);
  const [items, setItems] = useState<StremioMetaPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [done, setDone] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Guards against a slow page from a previous genre landing in the new list
  const requestId = useRef(0);

  // Latest list for appending without re-creating `load` on every page
  const itemsRef = useRef<StremioMetaPreview[]>([]);
  itemsRef.current = items;

  const paged = catalog ? supportsSkip(catalog) : false;
  const genres = catalog ? genreOptions(catalog) : [];

  const load = useCallback(
    async (replace: boolean, signal?: AbortSignal) => {
      if (!addon || !catalog) return;
      const id = ++requestId.current;
      setLoading(true);
      setError(null);
      try {
        const skip = replace ? 0 : undefined;
        const current = replace ? [] : itemsRef.current;
        const page = await fetchCatalog(addon, catalog, {
          genre,
          skip: skip ?? current.length,
          signal,
        });
        if (id !== requestId.current) return;
        const seen = new Set(current.map((i) => i.id));
        const fresh = page.filter((m) => m.poster && !seen.has(m.id));
        setItems([...current, ...fresh]);
        // No skip support means one page only; an empty or all-duplicate page means the end
        setDone(!paged || fresh.length === 0);
      } catch (e) {
        if (id === requestId.current && !isAbortError(e)) setError(e);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [addon, catalog, genre, paged],
  );

  useEffect(() => {
    const controller = new AbortController();
    setItems([]);
    itemsRef.current = [];
    setDone(false);
    void load(true, controller.signal);
    return () => controller.abort();
  }, [load, attempt]);

  if (!addon || !catalog) {
    return (
      <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
        <ScreenHeader back title="Catalog" />
        <EmptyState icon="extension" title="Catalog not found" message="This addon was removed." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
      <FlatList
        data={items}
        numColumns={GRID_COLUMNS}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={{ gap: spacing.md, paddingHorizontal: spacing.lg }}
        contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xxl }}
        ListHeaderComponent={
          <>
            <ScreenHeader back title={catalogTitle(addon, catalog)} subtitle={addon.manifest.name} />
            {genres.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.md }}
              >
                <Chip label="All" selected={!genre} onPress={() => setGenre(undefined)} />
                {genres.map((g) => (
                  <Chip key={g} label={g} selected={genre === g} onPress={() => setGenre(g)} />
                ))}
              </ScrollView>
            )}
          </>
        }
        renderItem={({ item }) => (
          <Poster
            path={item.poster}
            width={GRID_POSTER_WIDTH}
            onPress={() => openStremioTitle(router, item, addon.url)}
          />
        )}
        onEndReached={() => {
          if (!loading && !error && !done && items.length > 0) void load(false);
        }}
        onEndReachedThreshold={2}
        ListEmptyComponent={
          loading ? (
            <PosterGridPlaceholder width={GRID_POSTER_WIDTH} columns={GRID_COLUMNS} rows={3} />
          ) : error ? (
            <ErrorState error={error} onRetry={() => setAttempt((n) => n + 1)} />
          ) : (
            <EmptyState icon="movie" title="Nothing here" message="This catalog has no titles." />
          )
        }
        ListFooterComponent={
          items.length === 0 ? null : loading ? (
            <PosterGridPlaceholder width={GRID_POSTER_WIDTH} columns={GRID_COLUMNS} rows={1} />
          ) : error ? (
            <ErrorState compact error={error} title="Couldn't load more" onRetry={() => void load(false)} />
          ) : null
        }
      />
    </SafeAreaView>
  );
}
