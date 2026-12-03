import { createMMKV, useMMKVString } from "react-native-mmkv";

const storage = createMMKV({ id: "player" });
const MODE_KEY = "mode";
const LANG_KEY = "subtitleLang";
const PROGRESS_KEY = "progress";

/**
 * auto: the native player when a Stremio addon that serves streams is on, else web providers
 * native: always the native player
 * web: always the web providers (the original player)
 */
export type PlayerMode = "auto" | "native" | "web";

export function usePlayerMode(): PlayerMode {
    const [mode] = useMMKVString(MODE_KEY, storage);
    return mode === "native" || mode === "web" ? mode : "auto";
}

export function setPlayerMode(mode: PlayerMode): void {
    storage.set(MODE_KEY, mode);
}

export const PLAYER_MODE_LABELS: Record<PlayerMode, string> = {
    auto: "Auto",
    native: "Native player",
    web: "Web providers",
};

export function getSubtitleLang(): string | null {
    return storage.getString(LANG_KEY) ?? null;
}

/** Remembers the last subtitle language; null remembers "off". */
export function setSubtitleLang(lang: string | null): void {
    if (lang) storage.set(LANG_KEY, lang);
    else storage.set(LANG_KEY, "off");
}

/* ----------------------------------------------------- resume position */

type ProgressMap = Record<string, number>;

function readProgress(): ProgressMap {
    try {
        const content = storage.getString(PROGRESS_KEY);
        return content ? JSON.parse(content) : {};
    } catch {
        return {};
    }
}

export const progressKey = (type: string, id: string, season?: string, ep?: string) =>
    `${type}:${id}:${season ?? 0}:${ep ?? 0}`;

export function getProgress(key: string): number {
    return readProgress()[key] ?? 0;
}

/** Saves seconds watched; clears the entry when (nearly) finished. Keeps the latest 100 titles. */
export function saveProgress(key: string, seconds: number, duration: number): void {
    const map = readProgress();
    delete map[key]; // re-insert so the most recent is last
    if (seconds > 20 && !(duration > 0 && duration - seconds < 60)) map[key] = Math.floor(seconds);
    const keys = Object.keys(map);
    for (const old of keys.slice(0, Math.max(0, keys.length - 100))) delete map[old];
    storage.set(PROGRESS_KEY, JSON.stringify(map));
}
