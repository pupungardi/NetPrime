import { useMemo } from "react";
import { I18nManager } from "react-native";
import { createMMKV, useMMKVString } from "react-native-mmkv";

// App language. Unset means "follow the device language"; only languages we
// actually ship are offered, everything else falls back to English.
const storage = createMMKV({ id: "i18n" });
const LANGUAGE_KEY = "language";

export type LanguageCode = "en" | "id";

export const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "id", label: "Bahasa Indonesia" },
];

type Vars = Record<string, string | number>;

const en: Record<string, string> = {
  "tabs.home": "Home",
  "tabs.search": "Search",
  "tabs.more": "More",

  "more.title": "More",
  "more.library": "Library",
  "more.myList": "My List",
  "more.history": "Watch history",
  "more.preferences": "Preferences",
  "more.region": "Region",
  "more.appearance": "Appearance",
  "more.storage": "Storage",
  "more.clearCache": "Clear cache",
  "more.clearHistory": "Clear watch history",
  "more.about": "About",
  "more.aboutApp": "About NetPrime",
  "more.star": "Star this project",
  "more.tmdbSection": "TMDB sync · optional",
  "more.tmdbConnect": "Connect TMDB account",
  "more.tmdbConnected": "Connected",
  "more.tmdbSyncing": "Syncing…",
  "more.clearCacheBody": "Clear app cache and history?",
  "more.clearHistoryBody": "Remove all watch history?",
  "more.cacheCleared": "Cache cleared.",
  "more.historyCleared": "History cleared.",
  "more.version": "Version {version}",

  "appearance.title": "Appearance",
  "appearance.theme": "TEMA",
  "appearance.display": "TAMPILAN",
  "appearance.amoled": "Hitam AMOLED",
  "appearance.amoledDesc": "Use a deep black background for OLED screens.",
  "appearance.language": "App language",
  "appearance.languageDesc": "Device language",
  "appearance.deviceLanguage": "Device language",
  "appearance.pickColor": "Pick a colour",
  "appearance.preview": "Preview",
  "appearance.save": "Save",
  "appearance.reset": "Reset",

  "theme.custom": "Custom",
  "theme.melati": "Melati",
  "theme.delima": "Delima",
  "theme.samudra": "Samudra",
  "theme.lavender": "Lavender",
  "theme.zamrud": "Zamrud",
  "theme.amber": "Amber",
  "theme.mawar": "Mawar",

  "update.title": "Update available",
  "update.version": "Version {version}",
  "update.now": "Update now",
  "update.later": "Not now",
  "update.openRelease": "Open release",
  "update.downloading": "Downloading… {percent}%",
  "update.installing": "Opening the installer…",
  "update.failed": "Update failed",
  "update.failedBody": "Couldn't download the update. You can download it from the release page instead.",
  "update.check": "Check for update",
  "update.checking": "Checking…",
  "update.upToDate": "Up to date",
  "update.current": "Current version: {version}",

  "common.cancel": "Cancel",
  "common.ok": "OK",
  "common.done": "Done",
  "common.close": "Close",
};

const id: Record<string, string> = {
  "tabs.home": "Beranda",
  "tabs.search": "Cari",
  "tabs.more": "Lainnya",

  "more.title": "Lainnya",
  "more.library": "Pustaka",
  "more.myList": "Daftar Saya",
  "more.history": "Riwayat tontonan",
  "more.preferences": "Preferensi",
  "more.region": "Wilayah",
  "more.appearance": "Tampilan",
  "more.storage": "Penyimpanan",
  "more.clearCache": "Hapus cache",
  "more.clearHistory": "Hapus riwayat tontonan",
  "more.about": "Tentang",
  "more.aboutApp": "Tentang NetPrime",
  "more.star": "Beri bintang proyek ini",
  "more.tmdbSection": "Sinkron TMDB · opsional",
  "more.tmdbConnect": "Hubungkan akun TMDB",
  "more.tmdbConnected": "Terhubung",
  "more.tmdbSyncing": "Menyinkronkan…",
  "more.clearCacheBody": "Hapus cache dan riwayat aplikasi?",
  "more.clearHistoryBody": "Hapus semua riwayat tontonan?",
  "more.cacheCleared": "Cache dihapus.",
  "more.historyCleared": "Riwayat dihapus.",
  "more.version": "Versi {version}",

  "appearance.title": "Tampilan",
  "appearance.theme": "TEMA",
  "appearance.display": "TAMPILAN",
  "appearance.amoled": "Hitam AMOLED",
  "appearance.amoledDesc": "Gunakan latar belakang hitam pekat untuk layar OLED.",
  "appearance.language": "Bahasa Aplikasi",
  "appearance.languageDesc": "Bahasa perangkat",
  "appearance.deviceLanguage": "Bahasa perangkat",
  "appearance.pickColor": "Pilih warna",
  "appearance.preview": "Pratinjau",
  "appearance.save": "Simpan",
  "appearance.reset": "Atur ulang",

  "theme.custom": "Custom",
  "theme.melati": "Melati",
  "theme.delima": "Delima",
  "theme.samudra": "Samudra",
  "theme.lavender": "Lavender",
  "theme.zamrud": "Zamrud",
  "theme.amber": "Amber",
  "theme.mawar": "Mawar",

  "update.title": "Pembaruan tersedia",
  "update.version": "Versi {version}",
  "update.now": "Perbarui sekarang",
  "update.later": "Nanti",
  "update.openRelease": "Buka rilis",
  "update.downloading": "Mengunduh… {percent}%",
  "update.installing": "Membuka pemasang…",
  "update.failed": "Pembaruan gagal",
  "update.failedBody": "Gagal mengunduh pembaruan. Anda bisa mengunduhnya lewat halaman rilis.",
  "update.check": "Periksa pembaruan",
  "update.checking": "Memeriksa…",
  "update.upToDate": "Sudah terbaru",
  "update.current": "Versi saat ini: {version}",

  "common.cancel": "Batal",
  "common.ok": "OK",
  "common.done": "Selesai",
  "common.close": "Tutup",
};

const dictionaries: Record<LanguageCode, Record<string, string>> = { en, id };

function isSupported(code: string): code is LanguageCode {
  return code === "en" || code === "id";
}

/** "id_ID" -> "id"; anything we don't ship -> "en". */
export function getDeviceLanguage(): LanguageCode {
  const locale = I18nManager.getConstants().localeIdentifier ?? "";
  const code = locale.split(/[-_]/)[0]?.toLowerCase() ?? "";
  return isSupported(code) ? code : "en";
}

/** True when the user follows the device language. */
export function useIsDeviceLanguage(): boolean {
  const [code] = useMMKVString(LANGUAGE_KEY, storage);
  return code === undefined;
}

export function useLanguage(): LanguageCode {
  const [code] = useMMKVString(LANGUAGE_KEY, storage);
  return code && isSupported(code) ? code : getDeviceLanguage();
}

/** Pass null to go back to following the device language. */
export function setLanguage(code: LanguageCode | null): void {
  if (code === null) {
    storage.remove(LANGUAGE_KEY);
  } else {
    storage.set(LANGUAGE_KEY, code);
  }
}

export function translate(language: LanguageCode, key: string, vars?: Vars): string {
  const raw = dictionaries[language][key] ?? en[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name) =>
    name in vars ? String(vars[name]) : match,
  );
}

/** Translation function bound to the current language; re-renders on change. */
export function useT(): (key: string, vars?: Vars) => string {
  const language = useLanguage();
  return useMemo(() => {
    return (key: string, vars?: Vars) => translate(language, key, vars);
  }, [language]);
}

/** Human-readable name of the language currently in effect. */
export function languageLabel(language: LanguageCode): string {
  return LANGUAGES.find((l) => l.code === language)?.label ?? language;
}
