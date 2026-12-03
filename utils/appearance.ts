import { createMMKV, useMMKVBoolean, useMMKVString } from "react-native-mmkv";

// User appearance settings: accent colour ("Tema") and the AMOLED black mode.
// Kept in its own MMKV instance so it never clashes with the region/language keys.
const storage = createMMKV({ id: "appearance" });

const ACCENT_KEY = "accent";
const CUSTOM_KEY = "customAccent";
const AMOLED_KEY = "amoled";

export type AccentId =
  | "custom"
  | "melati"
  | "delima"
  | "samudra"
  | "lavender"
  | "zamrud"
  | "amber"
  | "mawar";

export const DEFAULT_ACCENT_ID: AccentId = "samudra";
export const DEFAULT_CUSTOM_COLOR = "#FF6B9A";

/** Swatches shown on the Appearance screen, in grid order. */
export const ACCENTS: { id: AccentId; color: string }[] = [
  { id: "custom", color: DEFAULT_CUSTOM_COLOR },
  { id: "melati", color: "#FFFFFF" },
  { id: "delima", color: "#E53935" },
  { id: "samudra", color: "#2196F3" },
  { id: "lavender", color: "#8E24AA" },
  { id: "zamrud", color: "#2E7D32" },
  { id: "amber", color: "#F57C00" },
  { id: "mawar", color: "#D81B60" },
];

function accentColor(id: AccentId, custom: string): string {
  return id === "custom"
    ? custom
    : (ACCENTS.find((a) => a.id === id)?.color ?? DEFAULT_CUSTOM_COLOR);
}

/** Re-renders whenever the accent or the AMOLED switch changes. */
export function useAppearance() {
  const [accentId] = useMMKVString(ACCENT_KEY, storage);
  const [custom] = useMMKVString(CUSTOM_KEY, storage);
  const [amoled] = useMMKVBoolean(AMOLED_KEY, storage);

  const id = (accentId as AccentId | undefined) ?? DEFAULT_ACCENT_ID;
  return {
    accentId: id,
    accentColor: accentColor(id, custom ?? DEFAULT_CUSTOM_COLOR),
    customColor: custom ?? DEFAULT_CUSTOM_COLOR,
    amoled: amoled ?? false,
  };
}

export function setAccent(id: AccentId): void {
  storage.set(ACCENT_KEY, id);
}

/** Picking a custom colour also switches the accent to "custom". */
export function setCustomColor(hex: string): void {
  storage.set(CUSTOM_KEY, hex);
  storage.set(ACCENT_KEY, "custom");
}

export function setAmoled(on: boolean): void {
  storage.set(AMOLED_KEY, on);
}

/** Black or white, whichever stays readable on `hex` (6-digit hex only). */
export function readableOn(hex: string): string {
  const c = hex.replace("#", "");
  if (c.length < 6) return "#FFFFFF";
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#000000" : "#FFFFFF";
}

/** HSV (h 0-360, s/v 0-1) -> "#RRGGBB" */
export function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] =
    hp < 1
      ? [c, x, 0]
      : hp < 2
        ? [x, c, 0]
        : hp < 3
          ? [0, c, x]
          : hp < 4
            ? [0, x, c]
            : hp < 5
              ? [x, 0, c]
              : [c, 0, x];
  const m = v - c;
  const to = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${to(r1)}${to(g1)}${to(b1)}`.toUpperCase();
}
