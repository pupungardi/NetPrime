import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import React, { useEffect, useState } from "react";
import { Alert, Linking, Modal, ScrollView, View } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/ui/Button";
import { artwork, radius, spacing, useTheme, useThemeScheme } from "@/constants/theme";
import { MovieContextProvider } from "./../contexts/movieContext";
import appJson from "../app.json";
import {
  checkGithubRelease,
  formatReleaseNotes,
  GITHUB_OWNER,
  GITHUB_REPO,
} from "../utils/checkGithubRelease";
import { downloadAndInstallApk } from "../utils/appUpdate";
import { useT } from "../utils/i18n";
import { syncWithTmdb } from "../utils/tmdbSync";

export const unstable_settings = {
  initialRouteName: "index",
  // Only include these as tabs
};

export default function RootLayout() {
  const theme = useTheme();
  const scheme = useThemeScheme();
  const t = useT();
  const [modalVisible, setModalVisible] = useState(false);
  const [releaseUrl, setReleaseUrl] = useState<string | undefined>(undefined);
  const [apkUrl, setApkUrl] = useState<string | undefined>(undefined);
  const [latestVersion, setLatestVersion] = useState<string | undefined>(
    undefined,
  );
  const [releaseNotes, setReleaseNotes] = useState("");
  const [updating, setUpdating] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.background);
  }, [theme.background]);

  // Send changes made offline and pull edits from the TMDB website (no-op when signed out)
  useEffect(() => {
    void syncWithTmdb();
  }, []);

  useEffect(() => {
    let mounted = true;
    async function runCheck() {
      try {
        const currentVersion = appJson.expo?.version || "0.0.0";
        const res = await checkGithubRelease(GITHUB_OWNER, GITHUB_REPO, currentVersion);
        if (!mounted) return;
        if (res.isNewer) {
          setLatestVersion(res.latestVersion);
          setReleaseUrl(res.htmlUrl);
          setApkUrl(res.apkUrl);
          setReleaseNotes(formatReleaseNotes(res.body));
          setModalVisible(true);
        }
      } catch {
        // ignore
      }
    }
    runCheck();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleUpdate() {
    if (!apkUrl) {
      if (releaseUrl) await Linking.openURL(releaseUrl);
      return;
    }
    setUpdating(true);
    setProgress(0);
    try {
      await downloadAndInstallApk(apkUrl, (ratio) => setProgress(ratio));
      setModalVisible(false);
    } catch {
      Alert.alert(
        t("update.failed"),
        t("update.failedBody"),
        [
          {
            text: t("update.openRelease"),
            onPress: () => releaseUrl && Linking.openURL(releaseUrl),
          },
          { text: t("common.close"), style: "cancel" },
        ],
      );
    } finally {
      setUpdating(false);
    }
  }

  return (
    <MovieContextProvider>
      <StatusBar style={scheme === "light" ? "dark" : "light"} translucent />
      <Stack screenOptions={{ headerShown: false }} />

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: artwork.dialogScrim,
            justifyContent: "center",
            padding: spacing.xl,
          }}
        >
          <View
            style={{
              backgroundColor: theme.surface,
              borderRadius: radius.xl,
              borderCurve: "continuous",
              padding: spacing.xl,
              gap: spacing.lg,
            }}
          >
            <View style={{ gap: spacing.xs }}>
              <ThemedText variant="title">{t("update.title")}</ThemedText>
              <ThemedText variant="callout" tone="secondary">
                {latestVersion
                  ? t("update.version", { version: latestVersion })
                  : t("update.title")}
              </ThemedText>
            </View>
            {releaseNotes ? (
              <ScrollView style={{ maxHeight: 240 }}>
                <ThemedText variant="callout" tone="secondary">
                  {releaseNotes}
                </ThemedText>
              </ScrollView>
            ) : null}
            {updating ? (
              <ThemedText variant="callout" tone="secondary">
                {progress > 0
                  ? t("update.downloading", { percent: Math.round(progress * 100) })
                  : t("update.installing")}
              </ThemedText>
            ) : null}
            <View style={{ gap: spacing.sm }}>
              <Button
                title={t("update.now")}
                icon="system-update"
                onPress={handleUpdate}
                loading={updating}
              />
              <Button
                title={t("common.close")}
                variant="ghost"
                onPress={() => setModalVisible(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </MovieContextProvider>
  );
}
