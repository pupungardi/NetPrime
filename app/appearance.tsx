import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { ListGroup, ListRow } from "@/components/ui/List";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { artwork, radius, spacing, useTheme } from "@/constants/theme";
import {
  ACCENTS,
  AccentId,
  DEFAULT_CUSTOM_COLOR,
  hsvToHex,
  readableOn,
  setAccent,
  setAmoled,
  setCustomColor,
  useAppearance,
} from "@/utils/appearance";
import { LANGUAGES, languageLabel, setLanguage, useIsDeviceLanguage, useLanguage, useT } from "@/utils/i18n";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useMemo, useRef, useState } from "react";
import { Modal, PanResponder, Pressable, ScrollView, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const HUE_STOPS: [string, string, ...string[]] = [
  "#FF0000",
  "#FFFF00",
  "#00FF00",
  "#00FFFF",
  "#0000FF",
  "#FF00FF",
  "#FF0000",
];

function hexToHue(hex: string): number {
  const c = hex.replace("#", "");
  if (c.length < 6) return 330;
  const r = parseInt(c.slice(0, 2), 16) / 255;
  const g = parseInt(c.slice(2, 4), 16) / 255;
  const b = parseInt(c.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 330;
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

/** Horizontal hue strip; drag or tap to pick. */
function HueSlider({ hue, onChange }: { hue: number; onChange: (h: number) => void }) {
  const widthRef = useRef(0);
  const [width, setWidth] = useState(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const responder = useMemo(() => {
    const setFromX = (x: number) => {
      const width = widthRef.current || 1;
      const ratio = Math.min(Math.max(x / width, 0), 1);
      onChangeRef.current(Math.round(ratio * 360));
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => setFromX(e.nativeEvent.locationX),
      onPanResponderMove: (e) => setFromX(e.nativeEvent.locationX),
    });
  }, []);

  const thumbLeft = (hue / 360) * (width || 1);

  return (
    <View
      {...responder.panHandlers}
      accessibilityRole="adjustable"
      accessibilityLabel="Hue"
      accessibilityValue={{ min: 0, max: 360, now: Math.round(hue) }}
      onLayout={(e) => {
        widthRef.current = e.nativeEvent.layout.width;
        setWidth(e.nativeEvent.layout.width);
      }}
      style={{ height: 40, borderRadius: radius.full, overflow: "hidden", justifyContent: "center" }}
    >
      <LinearGradient
        colors={HUE_STOPS}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ height: 40 }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: Math.max(0, Math.min(thumbLeft - 12, (width || 0) - 24)),
          width: 24,
          height: 24,
          borderRadius: 12,
          borderWidth: 3,
          borderColor: "#FFFFFF",
          backgroundColor: "transparent",
        }}
      />
    </View>
  );
}

function Swatch({
  color,
  label,
  selected,
  onPress,
  onLongPress,
  accessibilityLabel,
  renderIcon,
}: {
  color: string;
  label: string;
  selected: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  renderIcon?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => ({ alignItems: "center", gap: spacing.sm, opacity: pressed ? 0.7 : 1 })}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          borderWidth: 2,
          borderColor: selected ? theme.accent : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: color,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: artwork.textMuted,
          }}
        >
          {renderIcon ? (
            <MaterialIcons name="edit" size={22} color={readableOn(color)} />
          ) : selected ? (
            <MaterialIcons name="check" size={24} color={readableOn(color)} />
          ) : null}
        </View>
      </View>
      <ThemedText
        variant="callout"
        tone={selected ? "primary" : "secondary"}
        style={{ fontWeight: selected ? "700" : "500" }}
        numberOfLines={1}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

export default function AppearanceScreen() {
  const theme = useTheme();
  const t = useT();
  const { accentId, customColor, amoled } = useAppearance();
  const language = useLanguage();
  const isDeviceLanguage = useIsDeviceLanguage();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [hue, setHue] = useState(() => hexToHue(customColor));

  const previewColor = hsvToHex(hue, 0.72, 0.95);

  function chooseAccent(id: AccentId) {
    if (id === "custom") {
      setHue(hexToHue(customColor || DEFAULT_CUSTOM_COLOR));
      setPickerOpen(true);
      return;
    }
    setAccent(id);
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <ScreenHeader title={t("appearance.title")} back />

        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListGroup title={t("appearance.theme")}>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "space-between",
                rowGap: spacing.xl,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.xl,
              }}
            >
              {ACCENTS.map((item) => (
                <View key={item.id} style={{ width: "30%", alignItems: "center" }}>
                  <Swatch
                    color={item.id === "custom" ? customColor : item.color}
                    label={t(`theme.${item.id}`)}
                    selected={accentId === item.id}
                    onPress={() => chooseAccent(item.id)}
                    onLongPress={item.id === "custom" ? () => setPickerOpen(true) : undefined}
                    renderIcon={item.id === "custom"}
                  />
                </View>
              ))}
            </View>
          </ListGroup>

          <ListGroup title={t("appearance.display")}>
            <ListRow
              label={t("appearance.amoled")}
              subtitle={t("appearance.amoledDesc")}
              accessory="none"
              onPress={() => setAmoled(!amoled)}
              trailing={
                <Switch
                  value={amoled}
                  onValueChange={setAmoled}
                  trackColor={{ false: theme.surfaceRaised, true: theme.accent }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={theme.surfaceRaised}
                  accessibilityLabel={t("appearance.amoled")}
                />
              }
            />
          </ListGroup>

          <ListGroup title={t("appearance.language")}>
            <ListRow
              icon="translate"
              label={t("appearance.language")}
              value={languageLabel(language)}
              onPress={() => setLanguageOpen(true)}
            />
          </ListGroup>
        </View>
      </ScrollView>

      {/* Custom accent colour */}
      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <Pressable
          onPress={() => setPickerOpen(false)}
          style={{
            flex: 1,
            backgroundColor: artwork.dialogScrim,
            justifyContent: "center",
            padding: spacing.xl,
          }}
        >
          <Pressable
            style={{
              backgroundColor: theme.surface,
              borderRadius: radius.xl,
              borderCurve: "continuous",
              padding: spacing.xl,
              gap: spacing.lg,
            }}
          >
            <ThemedText variant="title">{t("appearance.pickColor")}</ThemedText>
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}>
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: previewColor,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons name="palette" size={24} color={readableOn(previewColor)} />
              </View>
              <View style={{ gap: 2 }}>
                <ThemedText variant="caption" tone="secondary">
                  {t("appearance.preview")}
                </ThemedText>
                <ThemedText variant="headline">{previewColor}</ThemedText>
              </View>
            </View>
            <HueSlider hue={hue} onChange={setHue} />
            <View style={{ gap: spacing.sm }}>
              <Button
                title={t("appearance.save")}
                onPress={() => {
                  setCustomColor(previewColor);
                  setPickerOpen(false);
                }}
              />
              <Button
                title={t("common.cancel")}
                variant="ghost"
                onPress={() => setPickerOpen(false)}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* App language */}
      <Modal
        visible={languageOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLanguageOpen(false)}
      >
        <Pressable
          onPress={() => setLanguageOpen(false)}
          style={{
            flex: 1,
            backgroundColor: artwork.dialogScrim,
            justifyContent: "flex-end",
          }}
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
                marginBottom: spacing.md,
              }}
            >
              <ThemedText variant="title" style={{ flex: 1 }}>
                {t("appearance.language")}
              </ThemedText>
              <IconButton
                icon="close"
                onPress={() => setLanguageOpen(false)}
                accessibilityLabel={t("common.close")}
              />
            </View>

            {[null, ...LANGUAGES.map((l) => l.code)].map((code) => {
              const selected =
                code === null ? isDeviceLanguage : !isDeviceLanguage && code === language;
              const label =
                code === null ? t("appearance.deviceLanguage") : languageLabel(code);
              return (
                <Pressable
                  key={code ?? "device"}
                  onPress={() => {
                    setLanguage(code);
                    setLanguageOpen(false);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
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
                    <ThemedText variant="body">{label}</ThemedText>
                    {code === null ? (
                      <ThemedText variant="caption" tone="secondary">
                        {languageLabel(language)}
                      </ThemedText>
                    ) : null}
                  </View>
                  {selected && <MaterialIcons name="check" size={22} color={theme.accent} />}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
