import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { ListGroup, ListRow } from "@/components/ui/List";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { artwork, radius, spacing, useTheme } from "@/constants/theme";
import { useT } from "@/utils/i18n";
import {
  NAV_BAR_STYLES,
  NavBarStyleId,
  setNavBarStyle,
  useLayout,
} from "@/utils/layout";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LayoutScreen() {
  const theme = useTheme();
  const t = useT();
  const router = useRouter();
  const layout = useLayout();
  const [navOpen, setNavOpen] = useState(false);

  const homeOnCount = [
    layout.heroEnabled,
    layout.showCatalogType,
    layout.hideUnreleased,
  ].filter(Boolean).length;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <ScreenHeader title={t("layout.title")} back />

        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListGroup title={t("layout.homeSection")}>
            <ListRow
              icon="space-dashboard"
              label={t("layout.homeLayout")}
              subtitle={t("layout.homeLayoutDesc")}
              value={`${homeOnCount}/3`}
              onPress={() => router.push("/layout/home" as never)}
            />
            <ListRow
              icon="play-circle-outline"
              label={t("layout.continueWatching")}
              subtitle={t("layout.continueWatchingDesc")}
              value={
                layout.continueWatchingEnabled
                  ? `${layout.continueWatchingLimit} ${t("layout.on").toLowerCase()}`
                  : t("layout.off")
              }
              onPress={() => router.push("/layout/continue" as never)}
            />
            <ListRow
              icon="grid-view"
              label={t("layout.posterCards")}
              subtitle={t("layout.posterCardsDesc")}
              value={`${t(`layout.width.${layout.posterWidthId}`)} · ${t(`layout.radius.${layout.posterRadiusId}`)}`}
              onPress={() => router.push("/layout/poster-style" as never)}
            />
          </ListGroup>

          <ListGroup title={t("layout.detailSection")}>
            <ListRow
              icon="movie-filter"
              label={t("layout.detailPage")}
              subtitle={t("layout.detailPageDesc")}
              value={t(`layout.tabs.${layout.detailTabLayout}`)}
              onPress={() => router.push("/layout/details" as never)}
            />
          </ListGroup>

          <ListGroup title={t("layout.navSection")}>
            <ListRow
              icon="view-carousel"
              label={t("layout.navBar")}
              subtitle={t("layout.navBarDesc")}
              value={t(`layout.nav.${layout.navBarStyle}`)}
              onPress={() => setNavOpen(true)}
            />
          </ListGroup>
        </View>
      </ScrollView>

      <NavBarSheet
        visible={navOpen}
        selected={layout.navBarStyle}
        onSelect={setNavBarStyle}
        onClose={() => setNavOpen(false)}
      />
    </SafeAreaView>
  );
}

function NavBarSheet({
  visible,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selected: NavBarStyleId;
  onSelect: (id: NavBarStyleId) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const t = useT();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{ flex: 1, backgroundColor: artwork.dialogScrim, justifyContent: "flex-end" }}
      >
        <Pressable
          style={{
            backgroundColor: theme.background,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            borderCurve: "continuous",
            paddingTop: spacing.lg,
            paddingBottom: spacing.xxl,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: spacing.lg,
              gap: spacing.md,
              marginBottom: spacing.sm,
            }}
          >
            <ThemedText variant="title" style={{ flex: 1 }}>
              {t("layout.navBar")}
            </ThemedText>
            <IconButton icon="close" onPress={onClose} accessibilityLabel={t("common.close")} />
          </View>

          {NAV_BAR_STYLES.map((id) => {
            const isSelected = id === selected;
            return (
              <Pressable
                key={id}
                onPress={() => onSelect(id)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  minHeight: 52,
                  paddingHorizontal: spacing.lg,
                  gap: spacing.md,
                  backgroundColor: pressed ? theme.surface : "transparent",
                })}
              >
                <View style={{ flex: 1 }}>
                  <ThemedText variant="body">{t(`layout.nav.${id}`)}</ThemedText>
                </View>
                {isSelected ? (
                  <MaterialIcons name="check" size={22} color={theme.accent} />
                ) : null}
              </Pressable>
            );
          })}

          <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg }}>
            <Button title={t("layout.finish")} onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
