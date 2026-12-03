import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton } from "@/components/ui/IconButton";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { radius, spacing, useTheme } from "@/constants/theme";
import { addAddon, removeAddon, setAddonEnabled, StremioAddon, StremioError, useStremioAddons } from "@/utils/stremio";
import { Image } from "expo-image";
import React, { useState } from "react";
import { Alert, Keyboard, ScrollView, Switch, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function AddonCard({ addon }: { addon: StremioAddon }) {
  const theme = useTheme();
  const { manifest } = addon;
  const catalogCount = manifest.catalogs?.length ?? 0;
  const resources = manifest.resources.map((r) => (typeof r === "string" ? r : r.name));
  const summary = [
    manifest.version ? `v${manifest.version}` : null,
    catalogCount ? `${catalogCount} catalog${catalogCount === 1 ? "" : "s"}` : null,
    resources.includes("stream") ? "streams" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  function confirmRemove() {
    Alert.alert("Remove addon", `Remove ${manifest.name}?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removeAddon(addon.url) },
    ]);
  }

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        backgroundColor: theme.surface,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: radius.md,
          backgroundColor: theme.surfaceRaised,
          overflow: "hidden",
        }}
      >
        {manifest.logo?.startsWith("https://") ? (
          <Image source={{ uri: manifest.logo }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
        ) : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText variant="headline" numberOfLines={1}>
          {manifest.name}
        </ThemedText>
        {summary ? (
          <ThemedText variant="caption" tone="secondary" numberOfLines={1}>
            {summary}
          </ThemedText>
        ) : null}
        {manifest.description ? (
          <ThemedText variant="caption" tone="tertiary" numberOfLines={2}>
            {manifest.description}
          </ThemedText>
        ) : null}
      </View>
      <Switch
        value={addon.enabled}
        onValueChange={(v) => setAddonEnabled(addon.url, v)}
        accessibilityLabel={`${manifest.name} enabled`}
      />
      <IconButton icon="delete-outline" onPress={confirmRemove} accessibilityLabel={`Remove ${manifest.name}`} />
    </View>
  );
}

export default function StremioAddonsScreen() {
  const theme = useTheme();
  const addons = useStremioAddons();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleAdd() {
    if (busy || !url.trim()) return;
    Keyboard.dismiss();
    setBusy(true);
    try {
      const addon = await addAddon(url);
      setUrl("");
      Alert.alert("Addon added", `${addon.manifest.name} is ready. Its catalogs now show on Home.`);
    } catch (e) {
      Alert.alert(
        "Couldn't add addon",
        e instanceof StremioError ? e.message : "Check the link and your connection, then try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          back
          title="Stremio addons"
          subtitle="Add an addon by its link to show its catalogs on Home."
        />
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          <TextInput
            value={url}
            onChangeText={setUrl}
            placeholder="https://…/manifest.json"
            placeholderTextColor={theme.textTertiary}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="done"
            onSubmitEditing={handleAdd}
            accessibilityLabel="Addon link"
            style={{
              height: 48,
              paddingHorizontal: spacing.lg,
              borderRadius: radius.lg,
              borderCurve: "continuous",
              backgroundColor: theme.surface,
              color: theme.text,
            }}
          />
          <Button title="Add addon" icon="add" onPress={handleAdd} loading={busy} disabled={!url.trim()} />
          <ThemedText variant="caption" tone="tertiary">
            Only https links are accepted. NetPrime does not include any addons; what an addon offers is up to the addon
            and its author.
          </ThemedText>
        </View>

        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.sm, marginTop: spacing.xl }}>
          {addons.length === 0 ? (
            <EmptyState
              icon="extension"
              title="No addons yet"
              message="Paste an addon link above. You can also paste a stremio:// install link."
            />
          ) : (
            addons.map((addon) => <AddonCard key={addon.url} addon={addon} />)
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
