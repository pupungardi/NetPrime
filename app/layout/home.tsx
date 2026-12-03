import { ListGroup, ListRow } from "@/components/ui/List";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { spacing, useTheme } from "@/constants/theme";
import { useT } from "@/utils/i18n";
import {
  setHeroEnabled,
  setHideUnreleased,
  setShowCatalogType,
  useLayout,
} from "@/utils/layout";
import React from "react";
import { ScrollView, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomeLayoutScreen() {
  const theme = useTheme();
  const t = useT();
  const { heroEnabled, showCatalogType, hideUnreleased } = useLayout();

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <ScreenHeader
          title={t("layout.homeLayout")}
          subtitle={t("layout.homeLayoutDesc")}
          back
        />

        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListGroup>
            <ToggleRow
              label={t("layout.hero")}
              subtitle={t("layout.heroDesc")}
              value={heroEnabled}
              onChange={setHeroEnabled}
            />
            <ToggleRow
              label={t("layout.catalogType")}
              subtitle={t("layout.catalogTypeDesc")}
              value={showCatalogType}
              onChange={setShowCatalogType}
            />
            <ToggleRow
              label={t("layout.hideUnreleased")}
              subtitle={t("layout.hideUnreleasedDesc")}
              value={hideUnreleased}
              onChange={setHideUnreleased}
            />
          </ListGroup>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function ToggleRow({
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
