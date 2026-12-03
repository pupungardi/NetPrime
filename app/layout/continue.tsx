import { ThemedText } from "@/components/ThemedText";
import { Chip } from "@/components/ui/Chip";
import { ListGroup, ListRow } from "@/components/ui/List";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { poster, radius, spacing, useTheme } from "@/constants/theme";
import { useT } from "@/utils/i18n";
import {
  CONTINUE_LIMITS,
  setContinueWatchingEnabled,
  setContinueWatchingLimit,
  useLayout,
} from "@/utils/layout";
import React from "react";
import { ScrollView, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ContinueWatchingScreen() {
  const theme = useTheme();
  const t = useT();
  const {
    continueWatchingEnabled,
    continueWatchingLimit,
    posterWidth,
    posterRadius,
  } = useLayout();

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <ScreenHeader
          title={t("layout.continueWatching")}
          subtitle={t("layout.continueWatchingDesc")}
          back
        />

        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListGroup>
            <ListRow
              label={t("layout.continueShow")}
              subtitle={t("layout.continueShowDesc")}
              accessory="none"
              onPress={() => setContinueWatchingEnabled(!continueWatchingEnabled)}
              trailing={
                <Switch
                  value={continueWatchingEnabled}
                  onValueChange={setContinueWatchingEnabled}
                  trackColor={{ false: theme.surfaceRaised, true: theme.accent }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={theme.surfaceRaised}
                  accessibilityLabel={t("layout.continueShow")}
                />
              }
            />
          </ListGroup>

          <ListGroup title={t("layout.continueLimit")}>
            <View
              style={{
                padding: spacing.lg,
                gap: spacing.md,
                opacity: continueWatchingEnabled ? 1 : 0.5,
              }}
            >
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                {CONTINUE_LIMITS.map((limit) => (
                  <Chip
                    key={limit}
                    label={t("layout.cards", { count: limit })}
                    selected={continueWatchingLimit === limit}
                    onPress={() => setContinueWatchingLimit(limit)}
                  />
                ))}
              </View>
              <ThemedText variant="caption" tone="secondary">
                {t("layout.continueLimitDesc")}
              </ThemedText>
            </View>
          </ListGroup>

          <ListGroup title={t("layout.preview")}>
            <View style={{ padding: spacing.lg, gap: spacing.md }}>
              <View style={{ flexDirection: "row", gap: spacing.sm, overflow: "hidden" }}>
                {Array.from({
                  length: Math.min(continueWatchingLimit, 6),
                }).map((_, index) => {
                  const cardWidth = Math.min(posterWidth, 74);
                  return (
                    <View
                      key={index}
                      style={{
                        width: cardWidth,
                        height: cardWidth * poster.aspect,
                        borderRadius: posterRadius,
                        borderCurve: "continuous",
                        backgroundColor: continueWatchingEnabled
                          ? theme.surfaceRaised
                          : theme.surface,
                        borderWidth: 1,
                        borderColor: theme.separator,
                      }}
                    />
                  );
                })}
                {continueWatchingLimit > 6 ? (
                  <View
                    style={{
                      flex: 1,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <ThemedText variant="caption" tone="tertiary">
                      +{continueWatchingLimit - 6}
                    </ThemedText>
                  </View>
                ) : null}
              </View>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.sm,
                }}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: radius.full,
                    backgroundColor: continueWatchingEnabled
                      ? theme.accent
                      : theme.textTertiary,
                  }}
                />
                <ThemedText variant="caption" tone="secondary">
                  {continueWatchingEnabled ? t("layout.on") : t("layout.off")}
                </ThemedText>
              </View>
            </View>
          </ListGroup>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
