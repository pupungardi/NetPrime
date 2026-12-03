import { ErrorState } from "@/components/ui/ErrorState";
import { Poster, PosterRowPlaceholder } from "@/components/ui/Poster";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { spacing } from "@/constants/theme";
import { isAbortError } from "@/utils/api";
import {
  catalogTitle,
  fetchCatalog,
  HomeCatalog,
  homeCatalogs,
  StremioMetaPreview,
  useStremioAddons,
} from "@/utils/stremio";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList } from "react-native";

const ROW_LIMIT = 15;
const MAX_ROWS = 8;

const rowListStyle = { paddingHorizontal: spacing.lg, gap: spacing.md } as const;

export function openStremioTitle(
  router: ReturnType<typeof useRouter>,
  item: StremioMetaPreview,
  addonUrl: string,
) {
  router.push({
    pathname: "/(player)/stremioDetails",
    params: { type: item.type, id: item.id, addon: addonUrl, name: item.name, poster: item.poster ?? "" },
  });
}

function StremioRow({ addon, catalog }: HomeCatalog) {
  const router = useRouter();
  const [items, setItems] = useState<StremioMetaPreview[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const title = catalogTitle(addon, catalog);

  useEffect(() => {
    const controller = new AbortController();
    setItems(null);
    setError(null);
    fetchCatalog(addon, catalog, { signal: controller.signal })
      .then((metas) => setItems(metas.filter((m) => !!m.poster)))
      .catch((e) => {
        if (!isAbortError(e)) setError(e);
      });
    return () => controller.abort();
    // Keyed by identity, not object: toggling another addon must not reload this row
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addon.url, catalog.type, catalog.id, attempt]);

  // Nothing worth showing: keep Home clean
  if (items?.length === 0) return null;

  return (
    <>
      <SectionHeader
        title={title}
        onSeeAll={() =>
          router.push({
            pathname: "/stremioCatalog",
            params: { addon: addon.url, catalogType: catalog.type, catalogId: catalog.id },
          })
        }
      />
      {error ? (
        <ErrorState
          compact
          error={error}
          title={`Couldn't load ${title}`}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : items === null ? (
        <PosterRowPlaceholder />
      ) : (
        <FlatList
          data={items.slice(0, ROW_LIMIT)}
          horizontal
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={rowListStyle}
          renderItem={({ item }) => (
            <Poster path={item.poster} onPress={() => openStremioTitle(router, item, addon.url)} />
          )}
        />
      )}
    </>
  );
}

/** One row per browsable catalog of every enabled Stremio addon. Renders nothing with no addons. */
export function StremioRows() {
  const addons = useStremioAddons();
  const catalogs = useMemo(() => homeCatalogs(addons).slice(0, MAX_ROWS), [addons]);
  return (
    <>
      {catalogs.map((c) => (
        <StremioRow key={`${c.addon.url}|${c.catalog.type}|${c.catalog.id}`} {...c} />
      ))}
    </>
  );
}
