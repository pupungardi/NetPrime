import { ThemedText } from "@/components/ThemedText";
import { Chip } from "@/components/ui/Chip";
import { ListGroup, ListRow } from "@/components/ui/List";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { spacing, useTheme } from "@/constants/theme";
import { useT } from "@/utils/i18n";
import {
  DETAIL_BACKGROUNDS,
  DETAIL_TAB_LAYOUTS,
  EPISODE_LAYOUTS,
  setBlurUnwatched,
  setDetailBackground,
  setDetailTabLayout,
  setEpisodeLayout,
  setHeroTrailer,
  setOverallRatings,
  setShuffleEpisodes,
  useLayout,
} from "@/utils/layout";
import React from "react";
import { ScrollView, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function DetailLayoutScreen() {
  const theme = useTheme();
  const t = useT();
  const layout = useLayout();

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <ScreenHeader
          title={t("layout.detailPage")}
          subtitle={t("layout.detailPageDesc")}
          back
        />

        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListGroup title={t("layout.detailBackground")}>
            <View style={{ padding: spacing.lg, gap: spacing.md }}>
              <ChipRow>
                {DETAIL_BACKGROUNDS.map((id) => (
                  <Chip
                    key={id}
                    label={t(`layout.bg.${id}`)}
                    selected={layout.detailBackground === id}
                    onPress={() => setDetailBackground(id)}
                  />
                ))}
              </ChipRow>
              <ThemedText variant="caption" tone="secondary">
                {t("layout.detailBackgroundDesc")}
              </ThemedText>
            </View>
            <ToggleRow
              label={t("layout.heroTrailer")}
              subtitle={t("layout.heroTrailerDesc")}
              value={layout.heroTrailer}
              onChange={setHeroTrailer}
            />
            <View style={{ padding: spacing.lg, gap: spacing.md }}>
              <ThemedText variant="body">{t("layout.detailTabs")}</ThemedText>
              <ChipRow>
                {DETAIL_TAB_LAYOUTS.map((id) => (
                  <Chip
                    key={id}
                    label={t(`layout.tabs.${id}`)}
                    selected={layout.detailTabLayout === id}
                    onPress={() => setDetailTabLayout(id)}
                  />
                ))}
              </ChipRow>
              <ThemedText variant="caption" tone="secondary">
                {t("layout.detailTabsDesc")}
              </ThemedText>
            </View>
          </ListGroup>

          <ListGroup title={t("layout.detailSection")}>
            <ToggleRow
              label={t("layout.overallRatings")}
              subtitle={t("layout.overallRatingsDesc")}
              value={layout.overallRatings}
              onChange={setOverallRatings}
            />
            <ToggleRow
              label={t("layout.shuffle")}
              subtitle={t("layout.shuffleDesc")}
              value={layout.shuffleEpisodes}
              onChange={setShuffleEpisodes}
            />
            <View style={{ padding: spacing.lg, gap: spacing.md }}>
              <ThemedText variant="body">{t("layout.episodeLayout")}</ThemedText>
              <ChipRow>
                {EPISODE_LAYOUTS.map((id) => (
                  <Chip
                    key={id}
                    label={t(`layout.episode.${id}`)}
                    selected={layout.episodeLayout === id}
                    onPress={() => setEpisodeLayout(id)}
                  />
                ))}
              </ChipRow>
              <ThemedText variant="caption" tone="secondary">
                {t("layout.episodeLayoutDesc")}
              </ThemedText>
            </View>
            <ToggleRow
              label={t("layout.blurUnwatched")}
              subtitle={t("layout.blurUnwatchedDesc")}
              value={layout.blurUnwatched}
              onChange={setBlurUnwatched}
            />
          </ListGroup>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ChipRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>{children}</View>;
}

function ToggleRow({
  label,
  subtitle,
  value,
  onChange,
}: {
  label: string;
  subtitle?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <ListRow
      label={label}
      subtitle={subtitle}
      accessory="none"
      onPress={() => onChange(!value)}
      trailing={
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: theme.surfaceRaised, true: theme.accent }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={theme.surfaceRaised}
          accessibilityLabel={label}
        />
      }
    />
  );
}
