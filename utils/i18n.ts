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

  "more.layout": "Layout",
  "more.layoutDesc": "Home, cards, details, streams, and navigation",
  "more.addons": "Addons",
  "more.player": "Player",
  "more.playerDesc": "Auto plays natively when a Stremio addon with streams is on, and uses web providers otherwise.",
  "more.stremio": "Stremio addons",
  "more.stremioOn": "{count} on",
  "more.stremioOff": "None added",
  "player.auto": "Auto",
  "player.native": "Native player",
  "player.web": "Web providers",

  "layout.title": "Layout",
  "layout.homeSection": "BERANDA",
  "layout.homeLayout": "Tata Letak Beranda",
  "layout.homeLayoutDesc": "Hero, catalog type, and unreleased titles",
  "layout.continueWatching": "Lanjutkan Menonton",
  "layout.continueWatchingDesc": "Row visibility and number of cards",
  "layout.posterCards": "Gaya Kartu Poster",
  "layout.posterCardsDesc": "Card width and corner radius",
  "layout.detailSection": "HALAMAN DETAIL",
  "layout.detailPage": "Halaman Detail",
  "layout.detailPageDesc": "Hero, tabs, ratings, and episodes",
  "layout.navSection": "NAVIGATION BAR",
  "layout.navBar": "Gaya Navigation Bar",
  "layout.navBarDesc": "Choose how the bottom tabs look",

  "layout.hero": "Tampilkan Bagian Hero",
  "layout.heroDesc": "Show the large trending billboard at the top of Home.",
  "layout.catalogType": "Tampilkan Jenis Katalog",
  "layout.catalogTypeDesc": "Add a Movie or Series label to Home posters.",
  "layout.hideUnreleased": "Sembunyikan Konten Belum Rilis",
  "layout.hideUnreleasedDesc": "Leave out titles that haven't been released yet.",
  "layout.continueShow": "Tampilkan Baris",
  "layout.continueShowDesc": "Show Continue Watching on Home.",
  "layout.continueLimit": "Jumlah Kartu",
  "layout.continueLimitDesc": "How many titles the row can show.",
  "layout.cards": "{count} cards",
  "layout.preview": "Pratinjau",
  "layout.previewMovie": "Movie title",
  "layout.previewSeries": "Series title",
  "layout.autoSave": "Changes are saved automatically.",
  "layout.width": "Lebar Kartu",
  "layout.radius": "Sudut Kartu",
  "layout.width.kompak": "Kompak",
  "layout.width.padat": "Padat",
  "layout.width.standar": "Standar",
  "layout.width.seimbang": "Seimbang",
  "layout.width.nyaman": "Nyaman",
  "layout.width.besar": "Besar",
  "layout.radius.tajam": "Tajam",
  "layout.radius.halus": "Halus",
  "layout.radius.klasik": "Klasik",
  "layout.radius.membulat": "Membulat",
  "layout.radius.pil": "Pil",
  "layout.detailBackground": "Latar Hero",
  "layout.detailBackgroundDesc": "Artwork used behind the title on the detail page.",
  "layout.bg.poster": "Poster",
  "layout.bg.backdrop": "Backdrop",
  "layout.bg.solid": "Warna Solid",
  "layout.heroTrailer": "Putar Trailer di Hero",
  "layout.heroTrailerDesc": "Add a trailer shortcut on the detail hero.",
  "layout.detailTabs": "Tata Letak Tab",
  "layout.detailTabsDesc": "Show detail sections as tabs or one continuous page.",
  "layout.tabs.sections": "Halaman",
  "layout.tabs.tabs": "Tab",
  "layout.overallRatings": "Rating Keseluruhan",
  "layout.overallRatingsDesc": "Show the community rating on the detail page.",
  "layout.shuffle": "Acak Episode",
  "layout.shuffleDesc": "Add a shuffle button to the episode list.",
  "layout.shuffleShort": "Shuffle",
  "layout.episodeLayout": "Kartu Episode",
  "layout.episodeLayoutDesc": "Choose between horizontal cards and a list.",
  "layout.episode.list": "Daftar",
  "layout.episode.cards": "Kartu Horizontal",
  "layout.blurUnwatched": "Blur Episode Belum Ditonton",
  "layout.blurUnwatchedDesc": "Hide spoilers by blurring unwatched episode stills.",
  "layout.nav.adaptive": "Adaptif",
  "layout.nav.expanded": "Selalu Diperluas",
  "layout.nav.compact": "Selalu Ringkas",
  "layout.nav.classic": "Klasik",
  "layout.typeFilm": "Film",
  "layout.typeSeries": "Serial",
  "layout.tabAbout": "About",
  "layout.tabRecommendations": "Recommendations",
  "layout.tabEpisodes": "Episodes",
  "layout.finish": "Selesai",
  "layout.on": "Aktif",
  "layout.off": "Nonaktif",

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

  "more.layout": "Tata Letak",
  "more.layoutDesc": "Beranda, kartu, detail, aliran, dan navigasi",
  "more.addons": "Addon",
  "more.player": "Pemutar",
  "more.playerDesc": "Auto memakai pemutar native saat addon Stremio dengan stream aktif, dan penyedia web jika tidak.",
  "more.stremio": "Addon Stremio",
  "more.stremioOn": "{count} aktif",
  "more.stremioOff": "Belum ada",
  "player.auto": "Otomatis",
  "player.native": "Pemutar native",
  "player.web": "Penyedia web",

  "layout.title": "Tata Letak",
  "layout.homeSection": "BERANDA",
  "layout.homeLayout": "Tata Letak Beranda",
  "layout.homeLayoutDesc": "Hero, jenis katalog, dan konten belum rilis",
  "layout.continueWatching": "Lanjutkan Menonton",
  "layout.continueWatchingDesc": "Visibilitas baris dan jumlah kartu",
  "layout.posterCards": "Gaya Kartu Poster",
  "layout.posterCardsDesc": "Lebar kartu dan sudut membulat",
  "layout.detailSection": "HALAMAN DETAIL",
  "layout.detailPage": "Halaman Detail",
  "layout.detailPageDesc": "Hero, tab, rating, dan episode",
  "layout.navSection": "NAVIGATION BAR",
  "layout.navBar": "Gaya Navigation Bar",
  "layout.navBarDesc": "Pilih tampilan tab di bawah",

  "layout.hero": "Tampilkan Bagian Hero",
  "layout.heroDesc": "Tampilkan billboard trending besar di atas Beranda.",
  "layout.catalogType": "Tampilkan Jenis Katalog",
  "layout.catalogTypeDesc": "Tambahkan label Film atau Serial pada poster Beranda.",
  "layout.hideUnreleased": "Sembunyikan Konten Belum Rilis",
  "layout.hideUnreleasedDesc": "Jangan tampilkan judul yang belum dirilis.",
  "layout.continueShow": "Tampilkan Baris",
  "layout.continueShowDesc": "Tampilkan Lanjutkan Menonton di Beranda.",
  "layout.continueLimit": "Jumlah Kartu",
  "layout.continueLimitDesc": "Berapa banyak judul yang ditampilkan.",
  "layout.cards": "{count} kartu",
  "layout.preview": "Pratinjau",
  "layout.previewMovie": "Judul Film",
  "layout.previewSeries": "Judul Serial",
  "layout.autoSave": "Perubahan tersimpan otomatis.",
  "layout.width": "Lebar Kartu",
  "layout.radius": "Sudut Kartu",
  "layout.width.kompak": "Kompak",
  "layout.width.padat": "Padat",
  "layout.width.standar": "Standar",
  "layout.width.seimbang": "Seimbang",
  "layout.width.nyaman": "Nyaman",
  "layout.width.besar": "Besar",
  "layout.radius.tajam": "Tajam",
  "layout.radius.halus": "Halus",
  "layout.radius.klasik": "Klasik",
  "layout.radius.membulat": "Membulat",
  "layout.radius.pil": "Pil",
  "layout.detailBackground": "Latar Hero",
  "layout.detailBackgroundDesc": "Gambar yang dipakai di belakang judul halaman detail.",
  "layout.bg.poster": "Poster",
  "layout.bg.backdrop": "Backdrop",
  "layout.bg.solid": "Warna Solid",
  "layout.heroTrailer": "Putar Trailer di Hero",
  "layout.heroTrailerDesc": "Tambahkan tombol trailer pada hero halaman detail.",
  "layout.detailTabs": "Tata Letak Tab",
  "layout.detailTabsDesc": "Tampilkan bagian detail sebagai tab atau satu halaman.",
  "layout.tabs.sections": "Halaman",
  "layout.tabs.tabs": "Tab",
  "layout.overallRatings": "Rating Keseluruhan",
  "layout.overallRatingsDesc": "Tampilkan rating komunitas di halaman detail.",
  "layout.shuffle": "Acak Episode",
  "layout.shuffleDesc": "Tambahkan tombol acak pada daftar episode.",
  "layout.shuffleShort": "Acak",
  "layout.episodeLayout": "Kartu Episode",
  "layout.episodeLayoutDesc": "Pilih antara kartu horizontal dan daftar.",
  "layout.episode.list": "Daftar",
  "layout.episode.cards": "Kartu Horizontal",
  "layout.blurUnwatched": "Blur Episode Belum Ditonton",
  "layout.blurUnwatchedDesc": "Samarkan still episode yang belum ditonton agar tidak bocor.",
  "layout.nav.adaptive": "Adaptif",
  "layout.nav.expanded": "Selalu Diperluas",
  "layout.nav.compact": "Selalu Ringkas",
  "layout.nav.classic": "Klasik",
  "layout.typeFilm": "Film",
  "layout.typeSeries": "Serial",
  "layout.tabAbout": "Tentang",
  "layout.tabRecommendations": "Rekomendasi",
  "layout.tabEpisodes": "Episode",
  "layout.finish": "Selesai",
  "layout.on": "Aktif",
  "layout.off": "Nonaktif",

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
