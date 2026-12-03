import appJson from "@/app.json";
import RegionPicker from "@/components/RegionPicker";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/ui/Button";
import { ListGroup, ListRow } from "@/components/ui/List";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { artwork, radius, spacing, useTheme } from "@/constants/theme";
import { useAppearance } from "@/utils/appearance";
import { useT } from "@/utils/i18n";
import {
  checkGithubRelease,
  formatReleaseNotes,
  GITHUB_OWNER,
  GITHUB_REPO,
  GITHUB_URL,
} from "@/utils/checkGithubRelease";
import { useCountryName } from "@/utils/countries";
import { clearAppCache, clearWatchHistory } from "@/utils/history";
import { PlayerMode, setPlayerMode, usePlayerMode } from "@/utils/playerSettings";
import { flagEmoji, useRegion } from "@/utils/region";
import { useStremioAddons } from "@/utils/stremio";
import { getTmdbSession, loginWithTmdb, logoutTmdb } from "@/utils/tmdbAccount";
import { clearTmdbPending, connectTmdbSync, syncWithTmdb } from "@/utils/tmdbSync";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { Alert, Linking, Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MoreScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [aboutVisible, setAboutVisible] = useState(false);
  const [tmdbUser, setTmdbUser] = useState<string | null>(null);
  const [tmdbBusy, setTmdbBusy] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const stremioAddons = useStremioAddons();
  const playerMode = usePlayerMode();
  const region = useRegion();
  const countryName = useCountryName(region);
  const t = useT();
  const { accentId } = useAppearance();

  useFocusEffect(
    useCallback(() => {
      void getTmdbSession().then((s) => setTmdbUser(s?.username ?? null));
    }, []),
  );

  async function connectTmdb() {
    setTmdbBusy(true);
    try {
      const session = await loginWithTmdb();
      if (!session) return; // closed the browser without approving
      setTmdbUser(session.username);
      const synced = await connectTmdbSync();
      Alert.alert(
        "Connected",
        synced
          ? `My List and ratings are now synced with ${session.username}.`
          : `Signed in as ${session.username}. My List and ratings will sync when you're back online.`,
      );
    } catch {
      Alert.alert("Couldn't connect", "Check your connection and try again.");
    } finally {
      setTmdbBusy(false);
    }
  }

  async function handleTmdbSync() {
    if (tmdbBusy) return;
    if (!tmdbUser) {
      Alert.alert(
        "Sync My List with TMDB",
        "Optional. Sign in with a free TMDB account to back up My List and your ratings, and keep them in sync across devices.\n\nYou sign in on themoviedb.org, so this app never sees your password.",
        [
          { text: "Not now", style: "cancel" },
          { text: "Continue", onPress: connectTmdb },
        ],
      );
      return;
    }
    Alert.alert("TMDB sync", `My List and ratings are synced with ${tmdbUser}.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sync now",
        onPress: async () => {
          setTmdbBusy(true);
          const ok = await syncWithTmdb();
          // A session revoked on TMDB is dropped during sync
          const session = await getTmdbSession();
          setTmdbUser(session?.username ?? null);
          setTmdbBusy(false);
          if (!session) {
            Alert.alert("Signed out", "Your TMDB session expired. Connect again to keep syncing.");
          } else {
            Alert.alert(
              ok ? "Synced" : "Sync failed",
              ok ? "My List and ratings are up to date." : "Check your connection and try again.",
            );
          }
        },
      },
      {
        text: "Disconnect",
        style: "destructive",
        onPress: async () => {
          await logoutTmdb();
          clearTmdbPending();
          setTmdbUser(null);
          Alert.alert("Disconnected", "My List and ratings stay on this device.");
        },
      },
    ]);
  }

  function playerLabel(mode: PlayerMode) {
    return t(`player.${mode}`);
  }

  function handlePlayerMode() {
    const pick = (mode: PlayerMode) => ({
      text:
        mode === playerMode
          ? `${playerLabel(mode)} ✓`
          : playerLabel(mode),
      onPress: () => setPlayerMode(mode),
    });
    Alert.alert(t("more.player"), t("more.playerDesc"), [
      pick("auto"),
      pick("native"),
      pick("web"),
    ], { cancelable: true });
  }

  async function handleClearCache() {
    Alert.alert(t("more.clearCache"), t("more.clearCacheBody"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.ok"),
        onPress: async () => {
          await clearAppCache();
          Alert.alert(t("common.done"), t("more.cacheCleared"));
        },
      },
    ]);
  }

  async function handleClearHistory() {
    Alert.alert(t("more.clearHistory"), t("more.clearHistoryBody"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.ok"),
        onPress: async () => {
          await clearWatchHistory();
          Alert.alert(t("common.done"), t("more.historyCleared"));
        },
      },
    ]);
  }

  async function handleCheckUpdate() {
    setCheckingUpdate(true);
    const current = appJson.expo?.version || "0.0.0";
    const res = await checkGithubRelease(GITHUB_OWNER, GITHUB_REPO, current);
    setCheckingUpdate(false);
    if (res.isNewer) {
      const releasePage = res.htmlUrl;
      const notes = formatReleaseNotes(res.body, 600);
      Alert.alert(
        t("update.title"),
        `${t("update.version", { version: res.latestVersion ?? "" })}${notes ? `\n\n${notes}` : ""}`,
        [
          {
            text: t("update.openRelease"),
            onPress: () => releasePage && Linking.openURL(releasePage),
          },
          { text: t("common.ok"), style: "cancel" },
        ],
      );
    } else {
      Alert.alert(t("update.upToDate"), t("update.current", { version: current }));
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <ScreenHeader tab title={t("more.title")} />
        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListGroup title={t("more.library")}>
            <ListRow icon="bookmarks" label={t("more.myList")} onPress={() => router.push("/watchlist")} />
            <ListRow icon="history" label={t("more.history")} onPress={() => router.push("/watchHistory")} />
          </ListGroup>

          <ListGroup title={t("more.preferences")}>
            <ListRow
              icon="dashboard"
              label={t("more.layout")}
              subtitle={t("more.layoutDesc")}
              onPress={() => router.push("/layout-settings" as never)}
            />
            <ListRow
              icon="palette"
              label={t("more.appearance")}
              value={`${t(`theme.${accentId}`)}`}
              onPress={() => router.push("/appearance")}
            />
            <ListRow
              icon="public"
              label={t("more.region")}
              value={`${flagEmoji(region)} ${countryName}`}
              onPress={() => setRegionOpen(true)}
            />
          </ListGroup>

          <ListGroup title={t("more.addons")}>
            <ListRow
              icon="smart-display"
              label={t("more.player")}
              value={playerLabel(playerMode)}
              onPress={handlePlayerMode}
            />
            <ListRow
              icon="extension"
              label={t("more.stremio")}
              value={
                stremioAddons.length
                  ? t("more.stremioOn", {
                      count: stremioAddons.filter((a) => a.enabled).length,
                    })
                  : t("more.stremioOff")
              }
              onPress={() => router.push("/stremioAddons" as never)}
            />
          </ListGroup>

          <ListGroup title={t("more.tmdbSection")}>
            <ListRow
              icon={tmdbUser ? "cloud-done" : "cloud-sync"}
              label={
                tmdbBusy
                  ? t("more.tmdbSyncing")
                  : tmdbUser
                    ? t("more.tmdbConnected")
                    : t("more.tmdbConnect")
              }
              value={tmdbUser ?? undefined}
              onPress={handleTmdbSync}
              disabled={tmdbBusy}
            />
          </ListGroup>

          <ListGroup title={t("more.storage")}>
            <ListRow
              icon="cleaning-services"
              label={t("more.clearCache")}
              onPress={handleClearCache}
              accessory="none"
            />
            <ListRow
              icon="delete-outline"
              label={t("more.clearHistory")}
              onPress={handleClearHistory}
              destructive
              accessory="none"
            />
          </ListGroup>

          <ListGroup title={t("more.about")}>
            <ListRow
              icon="info-outline"
              label={t("more.aboutApp")}
              value={`v${appJson.expo?.version}`}
              onPress={() => setAboutVisible(true)}
            />
            <ListRow
              icon="star-outline"
              label={t("more.star")}
              accessory="external"
              onPress={() => Linking.openURL(GITHUB_URL)}
            />
          </ListGroup>
        </View>
      </ScrollView>

      <RegionPicker visible={regionOpen} onClose={() => setRegionOpen(false)} />

      <Modal
        visible={aboutVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAboutVisible(false)}
      >
        <Pressable
          onPress={() => setAboutVisible(false)}
          style={{
            flex: 1,
            backgroundColor: artwork.dialogScrim,
            justifyContent: "center",
            padding: spacing.xl,
          }}
        >
          {/* Inner Pressable swallows taps so only the backdrop closes the dialog */}
          <Pressable
            style={{
              backgroundColor: theme.surface,
              borderRadius: radius.xl,
              borderCurve: "continuous",
              padding: spacing.xl,
              gap: spacing.lg,
            }}
          >
            <View style={{ gap: spacing.xs }}>
              <ThemedText variant="title">NetPrime</ThemedText>
              <ThemedText variant="callout" tone="secondary">
                {t("more.version", { version: appJson.expo?.version ?? "" })}
              </ThemedText>
            </View>
            <View style={{ gap: spacing.sm }}>
              <Button
                title={t("update.check")}
                icon="system-update"
                onPress={handleCheckUpdate}
                loading={checkingUpdate}
              />
              <Button
                title="View on GitHub"
                variant="secondary"
                icon="code"
                onPress={() => Linking.openURL(GITHUB_URL)}
              />
              <Button title={t("common.close")} variant="ghost" onPress={() => setAboutVisible(false)} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
