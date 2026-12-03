import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { Colors, radius, spacing, artwork } from "@/constants/theme";
import { getNextEpisode, markEpisodeWatched, NextEpisode } from "@/utils/episodes";
import { addToWatchHistory } from "@/utils/history";
import {
  getProgress,
  getSubtitleLang,
  progressKey,
  saveProgress,
  setSubtitleLang,
} from "@/utils/playerSettings";
import { fetchSubtitleList, StremioSubtitle, useStremioAddons, videoIdFor } from "@/utils/stremio";
import { Cue, cueAt, parseSubtitles } from "@/utils/subtitles";
import { MaterialIcons } from "@expo/vector-icons";
import { useKeepAwake } from "expo-keep-awake";
import { useGlobalSearchParams, useNavigation, useRouter } from "expo-router";
import * as ScreenOrientation from "expo-screen-orientation";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// The player is always dark, whatever the system theme
const dark = Colors.dark;

const LANGUAGES: Record<string, string> = {
  eng: "English", ind: "Indonesian", msa: "Malay", may: "Malay", spa: "Spanish", por: "Portuguese",
  fra: "French", fre: "French", deu: "German", ger: "German", ita: "Italian", rus: "Russian",
  ara: "Arabic", tur: "Turkish", jpn: "Japanese", kor: "Korean", zho: "Chinese", chi: "Chinese",
  hin: "Hindi", vie: "Vietnamese", tha: "Thai", nld: "Dutch", dut: "Dutch", pol: "Polish",
  en: "English", id: "Indonesian", es: "Spanish", pt: "Portuguese", fr: "French", de: "German",
  it: "Italian", ru: "Russian", ar: "Arabic", tr: "Turkish", ja: "Japanese", ko: "Korean",
  zh: "Chinese", hi: "Hindi", vi: "Vietnamese", th: "Thai", nl: "Dutch", pl: "Polish",
};

interface SubOption {
  key: string;
  url: string;
  lang: string; // as the addon gave it, used to remember the choice
  label: string;
}

function labelTracks(list: StremioSubtitle[]): SubOption[] {
  const seen = new Map<string, number>();
  return list.map((s, i) => {
    const code = s.lang.toLowerCase();
    const name = LANGUAGES[code] ?? s.lang.toUpperCase();
    const n = (seen.get(name) ?? 0) + 1;
    seen.set(name, n);
    return { key: `${i}:${s.url}`, url: s.url, lang: code, label: n > 1 ? `${name} ${n}` : name };
  });
}

async function fetchText(url: string, signal: AbortSignal): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  const forward = () => controller.abort();
  signal.addEventListener("abort", forward);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (text.length > 3_000_000) throw new Error("Subtitle file too large");
    return text;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", forward);
  }
}

const fmtDelay = (d: number) => `${d > 0 ? "+" : ""}${d.toFixed(1)}s`;

export default function NativePlayer() {
  useKeepAwake();
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const params = useGlobalSearchParams<{
    id: string;
    type: string;
    season?: string;
    ep?: string;
    title?: string;
    poster_path?: string;
    imdb?: string;
    url: string;
    headers?: string;
    subs?: string;
  }>();
  const { id, type, season, ep, title, poster_path, imdb, url } = params;
  const addons = useStremioAddons();

  const source = useMemo(() => {
    let headers: Record<string, string> | undefined;
    try {
      headers = params.headers ? JSON.parse(params.headers) : undefined;
    } catch {
      headers = undefined;
    }
    return { uri: url, headers };
  }, [url, params.headers]);

  const player = useVideoPlayer(source, (p) => {
    p.timeUpdateEventInterval = 0.25;
    p.play();
  });

  const key = progressKey(type, id, season, ep);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState(false);
  const [ended, setEnded] = useState(false);
  const [nextEpisode, setNextEpisode] = useState<NextEpisode | null>(null);

  const [tracks, setTracks] = useState<SubOption[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [userChose, setUserChose] = useState(false);
  const [cues, setCues] = useState<Cue[]>([]);
  const [subError, setSubError] = useState(false);
  const [delay, setDelay] = useState(0);
  const [line, setLine] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // The listener below outlives renders, so it reads these through refs
  const cuesRef = useRef<Cue[]>([]);
  cuesRef.current = cues;
  const delayRef = useRef(0);
  delayRef.current = delay;
  const lastSaved = useRef(0);

  useEffect(() => {
    navigation.setOptions({ headerShown: false, animation: "fade" });
  }, [navigation]);

  // Landscape for the whole screen; back to free rotation on the way out
  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    return () => {
      void ScreenOrientation.unlockAsync();
    };
  }, []);

  // Player events
  useEffect(() => {
    const subs = [
      player.addListener("statusChange", ({ status }) => {
        if (status === "error") setError(true);
      }),
      player.addListener("timeUpdate", ({ currentTime }) => {
        const cue = cueAt(cuesRef.current, currentTime - delayRef.current);
        setLine((prev) => (prev === (cue?.text ?? null) ? prev : (cue?.text ?? null)));
        if (currentTime - lastSaved.current >= 5 || currentTime < lastSaved.current) {
          lastSaved.current = currentTime;
          saveProgress(key, currentTime, player.duration);
        }
      }),
      player.addListener("playToEnd", () => {
        saveProgress(key, player.duration, player.duration); // finished: forget the position
        setEnded(true);
      }),
      player.addListener("sourceLoad", () => {
        setStarted(true);
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, [player, key]);

  // Once the video is ready: resume, and record it in history like the web player does
  const recorded = useRef(false);
  useEffect(() => {
    if (!started || recorded.current) return;
    recorded.current = true;
    const saved = getProgress(key);
    if (saved > 0) player.currentTime = saved;
    void addToWatchHistory({
      id,
      title: title || `${type === "tv" ? "TV" : "Movie"} ${id}`,
      type,
      season,
      episode: ep,
      poster_path,
    });
    if (type === "tv" && season && ep) markEpisodeWatched(id, Number(season), Number(ep));
  }, [started, key, player, id, title, type, season, ep, poster_path]);

  // Next episode, offered when this one ends
  useEffect(() => {
    setNextEpisode(null);
    if (type !== "tv" || !id || !season || !ep) return;
    let active = true;
    getNextEpisode(id, Number(season), Number(ep)).then((next) => {
      if (active) setNextEpisode(next);
    });
    return () => {
      active = false;
    };
  }, [id, type, season, ep]);

  // Subtitle files: the ones the stream came with, plus whatever addons offer
  useEffect(() => {
    const controller = new AbortController();
    let inline: StremioSubtitle[] = [];
    try {
      inline = params.subs ? JSON.parse(params.subs) : [];
    } catch {
      inline = [];
    }
    setTracks(labelTracks(inline));
    if (imdb) {
      const stremioType = type === "tv" ? "series" : "movie";
      fetchSubtitleList(addons, stremioType, videoIdFor(imdb, stremioType, season, ep), controller.signal).then(
        (extra) => {
          if (controller.signal.aborted) return;
          const urls = new Set(inline.map((s) => s.url));
          setTracks(labelTracks([...inline, ...extra.filter((s) => !urls.has(s.url))]));
        },
      );
    }
    return () => controller.abort();
    // Addons are read once per video; toggling one mid-playback shouldn't reload subtitles
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imdb, type, season, ep, params.subs]);

  // Turn on the language used last time, unless the user already picked something
  useEffect(() => {
    if (userChose || selected || tracks.length === 0) return;
    const wanted = getSubtitleLang();
    if (!wanted || wanted === "off") return;
    const match = tracks.find((t) => t.lang === wanted);
    if (match) setSelected(match.key);
  }, [tracks, userChose, selected]);

  // Download and parse the chosen subtitle file
  useEffect(() => {
    setCues([]);
    setLine(null);
    setSubError(false);
    const track = tracks.find((t) => t.key === selected);
    if (!track) return;
    const controller = new AbortController();
    fetchText(track.url, controller.signal)
      .then((text) => {
        const parsed = parseSubtitles(text);
        if (controller.signal.aborted) return;
        if (parsed.length === 0) setSubError(true);
        setCues(parsed);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSubError(true);
      });
    return () => controller.abort();
  }, [selected, tracks]);

  function choose(track: SubOption | null) {
    setUserChose(true);
    setSelected(track?.key ?? null);
    setSubtitleLang(track?.lang ?? null);
  }

  function playNext() {
    if (!nextEpisode) return;
    router.replace({
      pathname: "/(player)/streams",
      params: {
        id,
        type,
        title,
        poster_path,
        season: String(nextEpisode.season),
        ep: String(nextEpisode.episode),
      },
    });
  }

  const topInset = Math.max(insets.top, spacing.md);
  const leftInset = Math.max(insets.left, spacing.lg);
  const rightInset = Math.max(insets.right, spacing.lg);

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <StatusBar hidden />
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        nativeControls
        contentFit="contain"
        allowsFullscreen={false}
        allowsPictureInPicture
      />

      {!started && !error && (
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]} pointerEvents="none">
          <ActivityIndicator size="large" color={artwork.text} />
        </View>
      )}

      {line ? (
        <View
          pointerEvents="none"
          style={{ position: "absolute", left: spacing.xxxl, right: spacing.xxxl, bottom: spacing.xxxl + spacing.lg, alignItems: "center" }}
        >
          <ThemedText
            variant="headline"
            style={{
              color: artwork.text,
              textAlign: "center",
              textShadowColor: "#000",
              textShadowRadius: 4,
              textShadowOffset: { width: 0, height: 1 },
            }}
          >
            {line}
          </ThemedText>
        </View>
      ) : null}

      <IconButton
        icon="arrow-back"
        overlay
        onPress={() => router.back()}
        accessibilityLabel="Back"
        style={{ position: "absolute", top: topInset, left: leftInset }}
      />
      <IconButton
        icon={selected ? "subtitles" : "subtitles-off"}
        overlay
        onPress={() => setPickerOpen(true)}
        accessibilityLabel="Subtitles"
        style={{ position: "absolute", top: topInset, right: rightInset }}
      />

      {ended && nextEpisode ? (
        <View style={{ position: "absolute", right: rightInset, bottom: spacing.xxxl + spacing.lg }}>
          <Button
            title={`Next: S${nextEpisode.season} · E${nextEpisode.episode}`}
            icon="skip-next"
            onPress={playNext}
          />
        </View>
      ) : null}

      {error ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { alignItems: "center", justifyContent: "center", gap: spacing.md, backgroundColor: "#000000CC", padding: spacing.xl },
          ]}
        >
          <MaterialIcons name="error-outline" size={36} color={artwork.text} />
          <ThemedText variant="headline" style={{ color: artwork.text }}>
            This source won&rsquo;t play
          </ThemedText>
          <ThemedText variant="callout" style={{ color: artwork.textMuted, textAlign: "center" }}>
            It may be offline or in a format this device can&rsquo;t decode. Try another source.
          </ThemedText>
          <Button title="Choose another source" icon="arrow-back" onPress={() => router.back()} />
        </View>
      ) : null}

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <Pressable
          onPress={() => setPickerOpen(false)}
          style={{ flex: 1, backgroundColor: artwork.dialogScrim, alignItems: "center", justifyContent: "center", padding: spacing.lg }}
        >
          {/* Inner Pressable swallows taps so only the backdrop closes the dialog */}
          <Pressable
            style={{
              width: "100%",
              maxWidth: 420,
              backgroundColor: dark.surface,
              borderRadius: radius.xl,
              borderCurve: "continuous",
              padding: spacing.lg,
              gap: spacing.md,
            }}
          >
            <ThemedText variant="title" style={{ color: dark.text }}>
              Subtitles
            </ThemedText>
            <ScrollView style={{ maxHeight: 150 }}>
              <TrackRow label="Off" active={!selected} onPress={() => choose(null)} />
              {tracks.map((t) => (
                <TrackRow key={t.key} label={t.label} active={selected === t.key} onPress={() => choose(t)} />
              ))}
              {tracks.length === 0 && (
                <ThemedText variant="caption" style={{ color: dark.textSecondary, padding: spacing.md }}>
                  {imdb ? "No subtitles found. Subtitle addons add them here." : "Subtitles need an IMDb id for this title."}
                </ThemedText>
              )}
            </ScrollView>
            {subError ? (
              <ThemedText variant="caption" style={{ color: dark.textSecondary }}>
                That subtitle file couldn&rsquo;t be loaded. Try another.
              </ThemedText>
            ) : null}
            {selected ? (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <ThemedText variant="callout" style={{ color: dark.text }}>
                  Delay {fmtDelay(delay)}
                </ThemedText>
                <View style={{ flexDirection: "row", gap: spacing.sm }}>
                  <Button size="sm" variant="secondary" icon="remove" accessibilityLabel="Show subtitles earlier" onPress={() => setDelay((d) => Math.round((d - 0.5) * 10) / 10)} />
                  <Button size="sm" variant="secondary" icon="add" accessibilityLabel="Show subtitles later" onPress={() => setDelay((d) => Math.round((d + 0.5) * 10) / 10)} />
                </View>
              </View>
            ) : null}
            <Button title="Done" variant="ghost" onPress={() => setPickerOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function TrackRow({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 44,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        backgroundColor: pressed ? dark.surfaceRaised : "transparent",
      })}
    >
      <ThemedText variant="body" style={{ color: dark.text }}>
        {label}
      </ThemedText>
      {active ? <MaterialIcons name="check" size={20} color={dark.accent} /> : null}
    </Pressable>
  );
}
