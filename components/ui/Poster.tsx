import { ThemedText } from "@/components/ThemedText";
import { artwork, poster, radius, spacing, useTheme } from "@/constants/theme";
import { posterUrl } from "@/utils/images";
import { usePosterLayout } from "@/utils/layout";
import { MaterialIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Skeleton } from "./Skeleton";
import React from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

/**
 * 2:3 poster used by every row and grid. Optional title/subtitle sit below the
 * artwork; `badge` renders over the bottom-right corner, `overlay` covers the
 * whole artwork (e.g. a Remove action after a long press).
 */
export function Poster({
  path,
  width,
  title,
  subtitle,
  badge,
  typeLabel,
  overlay,
  onPress,
  onLongPress,
  accessibilityHint,
  style,
}: {
  path?: string | null;
  width?: number;
  title?: string;
  subtitle?: string;
  badge?: React.ReactNode;
  typeLabel?: string;
  overlay?: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const { posterWidth, posterRadius } = usePosterLayout();
  const cardWidth = width ?? posterWidth;
  const height = cardWidth * poster.aspect;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [{ width: cardWidth, opacity: pressed ? 0.75 : 1 }, style]}
    >
      <View
        style={{
          width: cardWidth,
          height,
          borderRadius: posterRadius,
          borderCurve: "continuous",
          overflow: "hidden",
          backgroundColor: theme.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {path ? (
          <Image
            source={{ uri: posterUrl(path) }}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={300}
          />
        ) : (
          <MaterialIcons name="movie" size={28} color={theme.textTertiary} />
        )}
        {typeLabel ? (
          <View
            style={{
              position: "absolute",
              left: spacing.sm,
              top: spacing.sm,
              paddingHorizontal: spacing.sm,
              paddingVertical: 2,
              borderRadius: radius.sm,
              backgroundColor: artwork.badge,
            }}
          >
            <ThemedText variant="caption" style={{ color: artwork.text, fontSize: 10 }}>
              {typeLabel}
            </ThemedText>
          </View>
        ) : null}
        {badge ? (
          <View style={{ position: "absolute", right: spacing.sm, bottom: spacing.sm }}>{badge}</View>
        ) : null}
        {overlay ? <View style={StyleSheet.absoluteFill}>{overlay}</View> : null}
      </View>
      {title ? (
        <ThemedText variant="callout" numberOfLines={1} style={{ marginTop: spacing.sm }}>
          {title}
        </ThemedText>
      ) : null}
      {subtitle ? (
        <ThemedText variant="caption" tone="secondary" numberOfLines={1} style={{ marginTop: 2 }}>
          {subtitle}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

/** Pulsing 2:3 block shown while a row or grid is loading. */
export function PosterPlaceholder({ width }: { width?: number }) {
  const { posterWidth, posterRadius } = usePosterLayout();
  const cardWidth = width ?? posterWidth;
  return <Skeleton width={cardWidth} height={cardWidth * poster.aspect} radius={posterRadius} />;
}

/** Four pulsing posters for a loading horizontal row. */
export function PosterRowPlaceholder() {
  return (
    <View
      accessibilityLabel="Loading"
      style={{ flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg, overflow: "hidden" }}
    >
      {[1, 2, 3, 4].map((i) => (
        <PosterPlaceholder key={i} />
      ))}
    </View>
  );
}

/** Rows of pulsing posters for a loading grid. */
export function PosterGridPlaceholder({
  width,
  columns,
  rows = 2,
}: {
  width: number;
  columns: number;
  rows?: number;
}) {
  return (
    <View accessibilityLabel="Loading" style={{ gap: spacing.md }}>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={{ flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg }}>
          {Array.from({ length: columns }, (_, col) => (
            <PosterPlaceholder key={col} width={width} />
          ))}
        </View>
      ))}
    </View>
  );
}
