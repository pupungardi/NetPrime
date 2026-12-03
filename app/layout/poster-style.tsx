import { ThemedText } from "@/components/ThemedText";
import { Chip } from "@/components/ui/Chip";
import { Poster } from "@/components/ui/Poster";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { spacing, useTheme } from "@/constants/theme";
import { useT } from "@/utils/i18n";
import {
  POSTER_RADII,
  POSTER_WIDTHS,
  setPosterRadius,
  setPosterWidth,
  useLayout,
} from "@/utils/layout";
import React from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PosterStyleScreen() {
  const theme = useTheme();
  const t = useT();
  const { posterWidthId, posterRadiusId, posterWidth, posterRadius } = useLayout();

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <ScreenHeader
          title={t("layout.posterCards")}
          subtitle={t("layout.posterCardsDesc")}
          back
        />

        <View style={{ paddingHorizontal: spacing.lg }}>
          <View
            style={{
              backgroundColor: theme.surface,
              borderRadius: 20,
              borderCurve: "continuous",
              paddingVertical: spacing.xl,
              marginBottom: spacing.xl,
              gap: spacing.md,
            }}
          >
            <ThemedText
              variant="overline"
              tone="tertiary"
              style={{ paddingHorizontal: spacing.lg }}
            >
              {t("layout.preview")}
            </ThemedText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: spacing.lg,
                gap: spacing.md,
                alignItems: "flex-start",
              }}
            >
              <Poster
                title={t("layout.previewMovie")}
                subtitle={`${posterWidth}pt · r${posterRadius}`}
                badge={
                  <View
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      backgroundColor: "rgba(0,0,0,0.65)",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <View
                      style={{
                        width: 0,
                        height: 0,
                        borderTopWidth: 5,
                        borderBottomWidth: 5,
                        borderLeftWidth: 8,
                        borderTopColor: "transparent",
                        borderBottomColor: "transparent",
                        borderLeftColor: "#FFFFFF",
                      }}
                    />
                  </View>
                }
              />
              <Poster
                title={t("layout.previewSeries")}
                subtitle={`S1 · E1`}
              />
              <Poster title={t("layout.previewMovie")} />
            </ScrollView>
            <ThemedText
              variant="caption"
              tone="tertiary"
              style={{ paddingHorizontal: spacing.lg }}
            >
              {t("layout.autoSave")}
            </ThemedText>
          </View>

          <View style={{ marginBottom: spacing.xl, gap: spacing.sm }}>
            <ThemedText variant="overline" tone="tertiary" style={{ marginLeft: spacing.xs }}>
              {t("layout.width")}
            </ThemedText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              {POSTER_WIDTHS.map((item) => (
                <Chip
                  key={item.id}
                  label={t(`layout.width.${item.id}`)}
                  selected={posterWidthId === item.id}
                  onPress={() => setPosterWidth(item.id)}
                />
              ))}
            </View>
          </View>

          <View style={{ marginBottom: spacing.xl, gap: spacing.sm }}>
            <ThemedText variant="overline" tone="tertiary" style={{ marginLeft: spacing.xs }}>
              {t("layout.radius")}
            </ThemedText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              {POSTER_RADII.map((item) => (
                <Chip
                  key={item.id}
                  label={t(`layout.radius.${item.id}`)}
                  selected={posterRadiusId === item.id}
                  onPress={() => setPosterRadius(item.id)}
                />
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
