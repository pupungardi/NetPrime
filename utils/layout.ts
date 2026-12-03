import { radius } from "@/constants/theme";
import {
  createMMKV,
  useMMKVBoolean,
  useMMKVNumber,
  useMMKVString,
} from "react-native-mmkv";

// User layout preferences: Home sections, poster cards, detail page and the
// bottom navigation bar. Kept apart from the appearance/i18n keys.
const storage = createMMKV({ id: "layout" });

const HERO_KEY = "heroEnabled";
const CATALOG_TYPE_KEY = "showCatalogType";
const HIDE_UNRELEASED_KEY = "hideUnreleased";
const CONTINUE_ENABLED_KEY = "continueWatchingEnabled";
const CONTINUE_LIMIT_KEY = "continueWatchingLimit";
const POSTER_WIDTH_KEY = "posterWidth";
const POSTER_RADIUS_KEY = "posterRadius";
const DETAIL_BACKGROUND_KEY = "detailBackground";
const HERO_TRAILER_KEY = "heroTrailer";
const DETAIL_TAB_KEY = "detailTabLayout";
const OVERALL_RATINGS_KEY = "overallRatings";
const SHUFFLE_KEY = "shuffleEpisodes";
const EPISODE_LAYOUT_KEY = "episodeLayout";
const BLUR_UNWATCHED_KEY = "blurUnwatched";
const NAV_BAR_KEY = "navBarStyle";

export type PosterWidthId =
  | "kompak"
  | "padat"
  | "standar"
  | "seimbang"
  | "nyaman"
  | "besar";

export type PosterRadiusId = "tajam" | "halus" | "klasik" | "membulat" | "pil";

export type DetailBackgroundId = "poster" | "backdrop" | "solid";

export type DetailTabLayoutId = "sections" | "tabs";

export type EpisodeLayoutId = "list" | "cards";

export type NavBarStyleId = "adaptive" | "expanded" | "compact" | "classic";

export const POSTER_WIDTHS: { id: PosterWidthId; width: number }[] = [
  { id: "kompak", width: 92 },
  { id: "padat", width: 102 },
  { id: "standar", width: 112 },
  { id: "seimbang", width: 124 },
  { id: "nyaman", width: 138 },
  { id: "besar", width: 152 },
];

export const POSTER_RADII: { id: PosterRadiusId; radius: number }[] = [
  { id: "tajam", radius: 4 },
  { id: "halus", radius: 8 },
  { id: "klasik", radius: radius.md },
  { id: "membulat", radius: 18 },
  { id: "pil", radius: 28 },
];

export const DETAIL_BACKGROUNDS: DetailBackgroundId[] = ["poster", "backdrop", "solid"];
export const DETAIL_TAB_LAYOUTS: DetailTabLayoutId[] = ["sections", "tabs"];
export const EPISODE_LAYOUTS: EpisodeLayoutId[] = ["list", "cards"];
export const NAV_BAR_STYLES: NavBarStyleId[] = [
  "adaptive",
  "expanded",
  "compact",
  "classic",
];

export const DEFAULT_POSTER_WIDTH_ID: PosterWidthId = "standar";
export const DEFAULT_POSTER_RADIUS_ID: PosterRadiusId = "klasik";
export const DEFAULT_NAV_BAR_STYLE: NavBarStyleId = "adaptive";

const CONTINUE_LIMITS = [5, 10, 15];
export { CONTINUE_LIMITS };

export function posterWidthFor(id: PosterWidthId): number {
  return POSTER_WIDTHS.find((w) => w.id === id)?.width ?? 112;
}

export function posterRadiusFor(id: PosterRadiusId): number {
  return POSTER_RADII.find((r) => r.id === id)?.radius ?? radius.md;
}

export function navBarStyleFor(value: string | undefined): NavBarStyleId {
  return NAV_BAR_STYLES.includes(value as NavBarStyleId)
    ? (value as NavBarStyleId)
    : DEFAULT_NAV_BAR_STYLE;
}

export function posterWidthIdFor(value: string | undefined): PosterWidthId {
  return POSTER_WIDTHS.some((w) => w.id === value)
    ? (value as PosterWidthId)
    : DEFAULT_POSTER_WIDTH_ID;
}

export function posterRadiusIdFor(value: string | undefined): PosterRadiusId {
  return POSTER_RADII.some((r) => r.id === value)
    ? (value as PosterRadiusId)
    : DEFAULT_POSTER_RADIUS_ID;
}

/** All layout settings; re-renders when any of them changes. */
export function useLayout() {
  const [hero] = useMMKVBoolean(HERO_KEY, storage);
  const [catalogType] = useMMKVBoolean(CATALOG_TYPE_KEY, storage);
  const [hideUnreleased] = useMMKVBoolean(HIDE_UNRELEASED_KEY, storage);
  const [continueEnabled] = useMMKVBoolean(CONTINUE_ENABLED_KEY, storage);
  const [continueLimit] = useMMKVNumber(CONTINUE_LIMIT_KEY, storage);
  const [posterWidthIdRaw] = useMMKVString(POSTER_WIDTH_KEY, storage);
  const [posterRadiusIdRaw] = useMMKVString(POSTER_RADIUS_KEY, storage);
  const [detailBackgroundRaw] = useMMKVString(DETAIL_BACKGROUND_KEY, storage);
  const [heroTrailer] = useMMKVBoolean(HERO_TRAILER_KEY, storage);
  const [detailTabRaw] = useMMKVString(DETAIL_TAB_KEY, storage);
  const [overallRatings] = useMMKVBoolean(OVERALL_RATINGS_KEY, storage);
  const [shuffle] = useMMKVBoolean(SHUFFLE_KEY, storage);
  const [episodeLayoutRaw] = useMMKVString(EPISODE_LAYOUT_KEY, storage);
  const [blurUnwatched] = useMMKVBoolean(BLUR_UNWATCHED_KEY, storage);
  const [navBarRaw] = useMMKVString(NAV_BAR_KEY, storage);

  const posterWidthId = posterWidthIdFor(posterWidthIdRaw);
  const posterRadiusId = posterRadiusIdFor(posterRadiusIdRaw);
  const detailBackground = DETAIL_BACKGROUNDS.includes(
    detailBackgroundRaw as DetailBackgroundId,
  )
    ? (detailBackgroundRaw as DetailBackgroundId)
    : "poster";
  const detailTabLayout = DETAIL_TAB_LAYOUTS.includes(
    detailTabRaw as DetailTabLayoutId,
  )
    ? (detailTabRaw as DetailTabLayoutId)
    : "sections";
  const episodeLayout = EPISODE_LAYOUTS.includes(episodeLayoutRaw as EpisodeLayoutId)
    ? (episodeLayoutRaw as EpisodeLayoutId)
    : "list";

  return {
    heroEnabled: hero ?? true,
    showCatalogType: catalogType ?? false,
    hideUnreleased: hideUnreleased ?? false,
    continueWatchingEnabled: continueEnabled ?? true,
    continueWatchingLimit: CONTINUE_LIMITS.includes(continueLimit ?? -1)
      ? (continueLimit as number)
      : 15,
    posterWidthId,
    posterWidth: posterWidthFor(posterWidthId),
    posterRadiusId,
    posterRadius: posterRadiusFor(posterRadiusId),
    detailBackground,
    heroTrailer: heroTrailer ?? false,
    detailTabLayout,
    overallRatings: overallRatings ?? true,
    shuffleEpisodes: shuffle ?? false,
    episodeLayout,
    blurUnwatched: blurUnwatched ?? false,
    navBarStyle: navBarStyleFor(navBarRaw),
  };
}

/** Just the poster tokens, so cards avoid reading every layout key. */
export function usePosterLayout() {
  const [widthId] = useMMKVString(POSTER_WIDTH_KEY, storage);
  const [radiusId] = useMMKVString(POSTER_RADIUS_KEY, storage);
  const posterWidthId = posterWidthIdFor(widthId);
  const posterRadiusId = posterRadiusIdFor(radiusId);
  return {
    posterWidthId,
    posterWidth: posterWidthFor(posterWidthId),
    posterRadiusId,
    posterRadius: posterRadiusFor(posterRadiusId),
  };
}

export function setHeroEnabled(on: boolean): void {
  storage.set(HERO_KEY, on);
}

export function setShowCatalogType(on: boolean): void {
  storage.set(CATALOG_TYPE_KEY, on);
}

export function setHideUnreleased(on: boolean): void {
  storage.set(HIDE_UNRELEASED_KEY, on);
}

export function setContinueWatchingEnabled(on: boolean): void {
  storage.set(CONTINUE_ENABLED_KEY, on);
}

export function setContinueWatchingLimit(limit: number): void {
  storage.set(CONTINUE_LIMIT_KEY, limit);
}

export function setPosterWidth(id: PosterWidthId): void {
  storage.set(POSTER_WIDTH_KEY, id);
}

export function setPosterRadius(id: PosterRadiusId): void {
  storage.set(POSTER_RADIUS_KEY, id);
}

export function setDetailBackground(id: DetailBackgroundId): void {
  storage.set(DETAIL_BACKGROUND_KEY, id);
}

export function setHeroTrailer(on: boolean): void {
  storage.set(HERO_TRAILER_KEY, on);
}

export function setDetailTabLayout(id: DetailTabLayoutId): void {
  storage.set(DETAIL_TAB_KEY, id);
}

export function setOverallRatings(on: boolean): void {
  storage.set(OVERALL_RATINGS_KEY, on);
}

export function setShuffleEpisodes(on: boolean): void {
  storage.set(SHUFFLE_KEY, on);
}

export function setEpisodeLayout(id: EpisodeLayoutId): void {
  storage.set(EPISODE_LAYOUT_KEY, id);
}

export function setBlurUnwatched(on: boolean): void {
  storage.set(BLUR_UNWATCHED_KEY, on);
}

export function setNavBarStyle(id: NavBarStyleId): void {
  storage.set(NAV_BAR_KEY, id);
}
