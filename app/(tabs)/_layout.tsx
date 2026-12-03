import { HapticTab } from "@/components/HapticTab";
import TabBarBackground from "@/components/ui/TabBarBackground";
import { useTheme, useThemeScheme } from "@/constants/theme";
import { useT } from "@/utils/i18n";
import { useLayout } from "@/utils/layout";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { StatusBar } from "expo-status-bar";
import { Platform, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const unstable_settings = {
  initialRouteName: "index",
  // Only include these as tabs
  tabs: ["index", "search", "more"],
};

type IconName = ComponentProps<typeof Ionicons>["name"];

// Filled icon when selected, outline otherwise
function tabIcon(active: IconName, inactive: IconName, size = 24) {
  return function TabIcon({ color, focused }: { color: string; focused: boolean }) {
    return <Ionicons size={size} name={focused ? active : inactive} color={color} />;
  };
}

export default function RootLayout() {
  const theme = useTheme();
  const t = useT();
  const scheme = useThemeScheme();
  const { navBarStyle } = useLayout();
  const insets = useSafeAreaInsets();
  const iconSize = navBarStyle === "expanded" ? 26 : navBarStyle === "compact" ? 25 : 24;

  const adaptiveHeight = 49 + insets.bottom;
  const height =
    navBarStyle === "expanded"
      ? 70 + insets.bottom
      : navBarStyle === "compact"
        ? 52 + insets.bottom
        : navBarStyle === "classic"
          ? 56 + insets.bottom
          : adaptiveHeight;

  const tabBarStyle =
    navBarStyle === "adaptive"
      ? Platform.select({
          ios: {
            position: "absolute" as const,
            borderTopColor: theme.separator,
          },
          default: {
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: theme.separator,
            elevation: 0,
          },
        })
      : {
          // Non-adaptive styles stay on screen instead of floating over content
          position: "relative" as const,
          height,
          paddingTop: navBarStyle === "compact" ? 4 : 7,
          paddingBottom: Math.max(insets.bottom, 6),
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.separator,
          backgroundColor:
            navBarStyle === "classic" ? theme.surface : theme.background,
          elevation: 0,
        };

  return (
    <GestureHandlerRootView>
      <StatusBar style={scheme === "light" ? "dark" : "light"} translucent />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: theme.text,
          tabBarInactiveTintColor: theme.textTertiary,
          tabBarButton: HapticTab,
          headerShown: false,
          tabBarBackground: () => (
            <TabBarBackground
              backgroundColor={navBarStyle === "classic" ? theme.surface : theme.background}
            />
          ),
          tabBarHideOnKeyboard: true,
          tabBarShowLabel: navBarStyle !== "compact",
          tabBarLabelStyle: {
            fontSize: navBarStyle === "expanded" ? 12 : 11,
            fontWeight: "600",
          },
          tabBarIconStyle: navBarStyle === "compact" ? { marginTop: 2 } : undefined,
          tabBarStyle,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t("tabs.home"),
            tabBarIcon: tabIcon("home", "home-outline", iconSize),
          }}
        />
        <Tabs.Screen
          name="search"
          options={{
            title: t("tabs.search"),
            tabBarIcon: tabIcon("search", "search-outline", iconSize),
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: t("tabs.more"),
            tabBarIcon: tabIcon("person-circle", "person-circle-outline", iconSize),
          }}
        />
      </Tabs>
    </GestureHandlerRootView>
  );
}
