import { useMemo } from "react";
import { createMMKV, useMMKVString } from "react-native-mmkv";
import { fetchJson, tmdbGet } from "./api";

// NetPrime acts as a client for the Stremio addon protocol (v3). Nothing is
// bundled: the user adds addon manifest URLs themselves, and they are kept on
// the device only.
const storage = createMMKV({ id: "stremio" });
const ADDONS_KEY = "addons";

export type StremioType = "movie" | "series";
const SUPPORTED_TYPES: string[] = ["movie", "series"];

export interface StremioExtra {
    name: string;
    isRequired?: boolean;
    options?: string[];
}

export interface StremioCatalog {
    id: string;
    type: string;
    name?: string;
    extra?: StremioExtra[];
    extraRequired?: string[];
    extraSupported?: string[];
}

export interface StremioResource {
    name: string;
    types?: string[];
    idPrefixes?: string[];
}

export interface StremioManifest {
    id: string;
    name: string;
    version?: string;
    description?: string;
    logo?: string;
    resources: (string | StremioResource)[];
    types?: string[];
    idPrefixes?: string[];
    catalogs?: StremioCatalog[];
}

export interface StremioAddon {
    /** Base URL without a trailing slash or /manifest.json; the key of the addon */
    url: string;
    enabled: boolean;
    manifest: StremioManifest;
}

/** What a catalog returns for each title (Stremio calls it a "meta preview"). */
export interface StremioMetaPreview {
    id: string;
    type: string;
    name: string;
    poster?: string;
    background?: string;
    description?: string;
    releaseInfo?: string;
    imdbRating?: string;
    genres?: string[];
}

export interface StremioVideo {
    id: string;
    title?: string;
    name?: string;
    season?: number;
    episode?: number;
    released?: string;
    thumbnail?: string;
}

export interface StremioMeta extends StremioMetaPreview {
    logo?: string;
    runtime?: string;
    year?: string;
    cast?: string[];
    director?: string[] | string;
    videos?: StremioVideo[];
}

/* ------------------------------------------------------------------ URLs */

/**
 * Accepts what people paste: an https link, a stremio:// install link, with or
 * without /manifest.json. Returns the base URL, or null when it isn't usable.
 * Only https is accepted so an addon can't be reached over plain text.
 */
export function normalizeAddonUrl(input: string): string | null {
    let url = input.trim();
    if (!url) return null;
    url = url.replace(/^stremio:\/\//i, "https://");
    if (!/^https:\/\//i.test(url)) return null;
    url = url.replace(/[?#].*$/, "").replace(/\/manifest\.json$/i, "").replace(/\/+$/, "");
    try {
        const parsed = new URL(url);
        if (!parsed.hostname) return null;
    } catch {
        return null;
    }
    return url;
}

const encode = (s: string) => encodeURIComponent(s);

/* ------------------------------------------------------------------ store */

function parseAddons(content: string | undefined): StremioAddon[] {
    try {
        const list = content ? JSON.parse(content) : [];
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
}

export function getAddons(): StremioAddon[] {
    return parseAddons(storage.getString(ADDONS_KEY));
}

function saveAddons(list: StremioAddon[]): void {
    storage.set(ADDONS_KEY, JSON.stringify(list));
}

/** Re-renders when addons are added, removed or toggled. */
export function useStremioAddons(): StremioAddon[] {
    const [content] = useMMKVString(ADDONS_KEY, storage);
    return useMemo(() => parseAddons(content), [content]);
}

export class StremioError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "StremioError";
    }
}

export async function fetchManifest(baseUrl: string): Promise<StremioManifest> {
    let data: any;
    try {
        data = await fetchJson(`${baseUrl}/manifest.json`);
    } catch {
        throw new StremioError("Couldn't reach that addon. Check the link and your connection.");
    }
    if (!data || typeof data.id !== "string" || typeof data.name !== "string" || !Array.isArray(data.resources)) {
        throw new StremioError("That link isn't a Stremio addon manifest.");
    }
    return {
        id: data.id,
        name: data.name,
        version: data.version,
        description: data.description,
        logo: typeof data.logo === "string" ? data.logo : undefined,
        resources: data.resources,
        types: Array.isArray(data.types) ? data.types : undefined,
        idPrefixes: Array.isArray(data.idPrefixes) ? data.idPrefixes : undefined,
        catalogs: Array.isArray(data.catalogs) ? data.catalogs : [],
    };
}

/** Adds an addon from a pasted link. Throws StremioError with a message fit to show. */
export async function addAddon(input: string): Promise<StremioAddon> {
    const url = normalizeAddonUrl(input);
    if (!url) throw new StremioError("Enter a valid https:// addon link.");
    const list = getAddons();
    if (list.some((a) => a.url === url)) throw new StremioError("That addon is already added.");
    const manifest = await fetchManifest(url);
    const addon: StremioAddon = { url, enabled: true, manifest };
    saveAddons([...getAddons(), addon]);
    return addon;
}

export function removeAddon(url: string): void {
    saveAddons(getAddons().filter((a) => a.url !== url));
}

export function setAddonEnabled(url: string, enabled: boolean): void {
    saveAddons(getAddons().map((a) => (a.url === url ? { ...a, enabled } : a)));
}

/* -------------------------------------------------------------- capabilities */

function resourceOf(addon: StremioAddon, name: string): StremioResource | null {
    for (const r of addon.manifest.resources) {
        if (typeof r === "string") {
            if (r === name) return { name, types: addon.manifest.types, idPrefixes: addon.manifest.idPrefixes };
        } else if (r?.name === name) {
            return {
                name,
                types: r.types ?? addon.manifest.types,
                idPrefixes: r.idPrefixes ?? addon.manifest.idPrefixes,
            };
        }
    }
    return null;
}

/** Does this addon serve `resource` (meta, stream, subtitles) for this type and id? */
export function canServe(addon: StremioAddon, resource: string, type: string, id: string): boolean {
    const r = resourceOf(addon, resource);
    if (!r) return false;
    if (r.types && !r.types.includes(type)) return false;
    if (r.idPrefixes && !r.idPrefixes.some((p) => id.startsWith(p))) return false;
    return true;
}

export const canServeMeta = (addon: StremioAddon, type: string, id: string) => canServe(addon, "meta", type, id);

/** Enabled addons that can supply streams, which is what the native player needs. */
export function hasStreamAddons(addons: StremioAddon[]): boolean {
    return addons.some((a) => a.enabled && resourceOf(a, "stream") !== null);
}

function extras(catalog: StremioCatalog): StremioExtra[] {
    if (Array.isArray(catalog.extra)) return catalog.extra;
    // Older manifests list names only
    return [
        ...(catalog.extraRequired ?? []).map((name) => ({ name, isRequired: true })),
        ...(catalog.extraSupported ?? []).filter((n) => !catalog.extraRequired?.includes(n)).map((name) => ({ name })),
    ];
}

/** A catalog that can be shown with no input from the user (no required filter or search). */
export function isBrowsable(catalog: StremioCatalog): boolean {
    return SUPPORTED_TYPES.includes(catalog.type) && !extras(catalog).some((e) => e.isRequired);
}

export const supportsSkip = (catalog: StremioCatalog) => extras(catalog).some((e) => e.name === "skip");

export function genreOptions(catalog: StremioCatalog): string[] {
    return extras(catalog).find((e) => e.name === "genre")?.options ?? [];
}

export function catalogTitle(addon: StremioAddon, catalog: StremioCatalog): string {
    const typeLabel = catalog.type === "series" ? "Series" : "Movies";
    const name = catalog.name?.trim() || catalog.id;
    return name.toLowerCase().includes(typeLabel.toLowerCase()) ? name : `${name} · ${typeLabel}`;
}

export interface HomeCatalog {
    addon: StremioAddon;
    catalog: StremioCatalog;
}

const CATALOGS_PER_ADDON = 3;

/** Catalogs from enabled addons that suit a Home row. */
export function homeCatalogs(addons: StremioAddon[]): HomeCatalog[] {
    const out: HomeCatalog[] = [];
    for (const addon of addons) {
        if (!addon.enabled) continue;
        const browsable = (addon.manifest.catalogs ?? []).filter(isBrowsable).slice(0, CATALOGS_PER_ADDON);
        for (const catalog of browsable) out.push({ addon, catalog });
    }
    return out;
}

/* -------------------------------------------------------------------- data */

export async function fetchCatalog(
    addon: StremioAddon,
    catalog: StremioCatalog,
    { skip, genre, signal }: { skip?: number; genre?: string; signal?: AbortSignal } = {},
): Promise<StremioMetaPreview[]> {
    const parts: string[] = [];
    if (genre) parts.push(`genre=${encode(genre)}`);
    if (skip) parts.push(`skip=${skip}`);
    const extra = parts.length ? `/${parts.join("&")}` : "";
    const data = await fetchJson<{ metas?: any[] }>(
        `${addon.url}/catalog/${encode(catalog.type)}/${encode(catalog.id)}${extra}.json`,
        { signal },
    );
    return (Array.isArray(data.metas) ? data.metas : [])
        .filter((m) => m && typeof m.id === "string" && typeof m.name === "string")
        .map((m) => ({ ...m, poster: toHttps(m.poster), background: toHttps(m.background) }));
}

/**
 * Full details for a title. Tries the addon it came from first, then any other
 * enabled addon that serves meta for it (catalog-only addons usually rely on one).
 */
export async function fetchMeta(
    addons: StremioAddon[],
    type: string,
    id: string,
    preferredUrl?: string,
    signal?: AbortSignal,
): Promise<StremioMeta | null> {
    const candidates = addons
        .filter((a) => a.enabled && canServeMeta(a, type, id))
        .sort((a, b) => Number(b.url === preferredUrl) - Number(a.url === preferredUrl));
    for (const addon of candidates) {
        try {
            const data = await fetchJson<{ meta?: any }>(
                `${addon.url}/meta/${encode(type)}/${encode(id)}.json`,
                { signal },
            );
            const m = data.meta;
            if (m && typeof m.name === "string") {
                return { ...m, id: m.id ?? id, type: m.type ?? type, poster: toHttps(m.poster), background: toHttps(m.background), logo: toHttps(m.logo) };
            }
        } catch (e) {
            if (e instanceof Error && e.name === "AbortError") throw e;
        }
    }
    return null;
}

/* ------------------------------------------------- hand-off to NetPrime's player */

export interface TmdbMatch {
    id: number;
    type: "movie" | "tv";
}

/**
 * Stremio titles are identified by IMDb ids ("tt0111161"). TMDB can look those
 * up, which lets a Stremio title open NetPrime's own details and player.
 */
export async function resolveToTmdb(imdbId: string, type: string): Promise<TmdbMatch | null> {
    if (!/^tt\d+$/.test(imdbId)) return null;
    const data = await tmdbGet(`find/${imdbId}?external_source=imdb_id`);
    const movie = data?.movie_results?.[0];
    const show = data?.tv_results?.[0];
    if (type === "movie" && movie) return { id: movie.id, type: "movie" };
    if (type === "series" && show) return { id: show.id, type: "tv" };
    if (movie) return { id: movie.id, type: "movie" };
    if (show) return { id: show.id, type: "tv" };
    return null;
}

function toHttps(url: unknown): string | undefined {
    if (typeof url !== "string" || !url) return undefined;
    if (url.startsWith("http://")) return `https://${url.slice(7)}`;
    return url.startsWith("https://") ? url : undefined;
}

/* ---------------------------------------------------------------- streams */

export interface StremioSubtitle {
    id?: string;
    url: string;
    lang: string;
}

export interface AddonStream {
    key: string;
    addonName: string;
    url: string;
    headers?: Record<string, string>;
    /** Provider and quality as the addon labels it, e.g. "1080p" */
    name: string;
    /** First line of the description: usually the file name */
    title: string;
    /** Remaining description lines: size, seeders, language... */
    detail: string;
    quality: number; // 2160, 1080, 720, 480 or 0 when unknown
    subtitles: StremioSubtitle[];
}

const QUALITY_PATTERNS: [RegExp, number][] = [
    [/\b(2160p|4k|uhd)\b/i, 2160],
    [/\b1080p\b/i, 1080],
    [/\b720p\b/i, 720],
    [/\b(480p|sd)\b/i, 480],
];

function qualityOf(text: string): number {
    for (const [re, q] of QUALITY_PATTERNS) if (re.test(text)) return q;
    return 0;
}

/** The id an addon expects: "tt123" for a movie, "tt123:1:2" for season 1 episode 2. */
export function videoIdFor(imdbId: string, type: string, season?: string | number, episode?: string | number): string {
    return type === "series" && season !== undefined && episode !== undefined
        ? `${imdbId}:${season}:${episode}`
        : imdbId;
}

/** TMDB id to IMDb id, which is what Stremio addons are keyed by. */
export async function getImdbId(tmdbId: string, type: "movie" | "tv", signal?: AbortSignal): Promise<string | null> {
    const data = await tmdbGet(`${type}/${tmdbId}/external_ids`, signal);
    return typeof data?.imdb_id === "string" && /^tt\d+$/.test(data.imdb_id) ? data.imdb_id : null;
}

function cleanLabel(s: unknown): string {
    return typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "";
}

/**
 * Streams one addon offers for a title. Only direct https links are kept:
 * torrents (infoHash), YouTube and external pages can't be played natively,
 * and plain http is blocked by Android.
 */
export async function fetchAddonStreams(
    addon: StremioAddon,
    type: string,
    videoId: string,
    signal?: AbortSignal,
): Promise<AddonStream[]> {
    if (!canServe(addon, "stream", type, videoId)) return [];
    const data = await fetchJson<{ streams?: any[] }>(
        `${addon.url}/stream/${encode(type)}/${encode(videoId)}.json`,
        { signal },
    );
    const out: AddonStream[] = [];
    (Array.isArray(data.streams) ? data.streams : []).forEach((st, i) => {
        if (!st || typeof st.url !== "string" || !st.url.startsWith("https://")) return;
        const name = cleanLabel(st.name);
        const lines = String(st.description ?? st.title ?? "")
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean);
        const request = st.behaviorHints?.proxyHeaders?.request;
        out.push({
            key: `${addon.url}#${i}`,
            addonName: addon.manifest.name,
            url: st.url,
            headers: request && typeof request === "object" ? request : undefined,
            name,
            title: lines[0] ?? st.behaviorHints?.filename ?? name ?? "Stream",
            detail: lines.slice(1).join("  ·  "),
            quality: qualityOf(`${name} ${lines.join(" ")}`),
            subtitles: (Array.isArray(st.subtitles) ? st.subtitles : [])
                .filter((x: any) => typeof x?.url === "string" && x.url.startsWith("https://"))
                .map((x: any) => ({ id: x.id, url: x.url, lang: String(x.lang ?? "und") })),
        });
    });
    return out;
}

/** Subtitle files from every enabled addon that offers them for this title. */
export async function fetchSubtitleList(
    addons: StremioAddon[],
    type: string,
    videoId: string,
    signal?: AbortSignal,
): Promise<StremioSubtitle[]> {
    const lists = await Promise.all(
        addons
            .filter((a) => a.enabled && canServe(a, "subtitles", type, videoId))
            .map((a) =>
                fetchJson<{ subtitles?: any[] }>(`${a.url}/subtitles/${encode(type)}/${encode(videoId)}.json`, { signal })
                    .then((d) => (Array.isArray(d.subtitles) ? d.subtitles : []))
                    .catch(() => []),
            ),
    );
    return lists
        .flat()
        .filter((x: any) => typeof x?.url === "string" && x.url.startsWith("https://"))
        .map((x: any) => ({ id: x.id, url: x.url, lang: String(x.lang ?? "und") }));
}
