export interface Palette {
  face_light: string;
  face_dark: string;
  rim_light: string;
  rim_dark: string;
  ring: string;
  crown: string;
  crown_edge: string;
}
type ColorKey =
  | "bg_top"
  | "bg_bottom"
  | "frame_dark"
  | "frame_mid"
  | "frame_light"
  | "sq_dark"
  | "sq_dark_hi"
  | "sq_light"
  | "sq_light_vein"
  | "accent"
  | "accent_light"
  | "accent_dim"
  | "text"
  | "text_muted"
  | "panel"
  | "card"
  | "danger";
export type Theme = Record<ColorKey, string> & { label: string; player: Palette; ai: Palette };
export type ThemeName = "Dark Luxury" | "Crimson Velvet" | "Midnight Emerald";
export type { ColorKey };

export const THEMES: Record<ThemeName, Theme> = {
  "Dark Luxury": {
    label: "LUXURY",
    bg_top: "#16110a",
    bg_bottom: "#000000",
    frame_dark: "#4a3608",
    frame_mid: "#c9a227",
    frame_light: "#fff0b0",
    sq_dark: "#09090b",
    sq_dark_hi: "#1b1b24",
    sq_light: "#241a0b",
    sq_light_vein: "#5e4518",
    accent: "#d4af37",
    accent_light: "#f3dc82",
    accent_dim: "#8a6d1c",
    text: "#f4ecd8",
    text_muted: "#a08a55",
    panel: "#0b0907",
    card: "#15110c",
    danger: "#e03a4b",
    player: {
      face_light: "#ee3b4b",
      face_dark: "#5c0712",
      rim_light: "#ffe08a",
      rim_dark: "#6f520e",
      ring: "#f6d56a",
      crown: "#ffd966",
      crown_edge: "#3b0509",
    },
    ai: {
      face_light: "#fff2b0",
      face_dark: "#9a7412",
      rim_light: "#6d675a",
      rim_dark: "#0a0905",
      ring: "#5a430f",
      crown: "#2a1f06",
      crown_edge: "#f7e08a",
    },
  },
  "Crimson Velvet": {
    label: "VELVET",
    bg_top: "#220509",
    bg_bottom: "#000000",
    frame_dark: "#4d0a14",
    frame_mid: "#b8862b",
    frame_light: "#ffe7a6",
    sq_dark: "#12040a",
    sq_dark_hi: "#2d0912",
    sq_light: "#3a0d14",
    sq_light_vein: "#7d1c28",
    accent: "#e0b24a",
    accent_light: "#ffe19a",
    accent_dim: "#946b22",
    text: "#f9eadb",
    text_muted: "#b48a7c",
    panel: "#0f0306",
    card: "#1a060c",
    danger: "#ff4b5c",
    player: {
      face_light: "#fffaf0",
      face_dark: "#b9a98a",
      rim_light: "#ffffff",
      rim_dark: "#7d6d48",
      ring: "#c9a227",
      crown: "#d4af37",
      crown_edge: "#3f2f08",
    },
    ai: {
      face_light: "#55555e",
      face_dark: "#050507",
      rim_light: "#e0394b",
      rim_dark: "#3a0509",
      ring: "#d62839",
      crown: "#e0b24a",
      crown_edge: "#000000",
    },
  },
  "Midnight Emerald": {
    label: "EMERALD",
    bg_top: "#06201a",
    bg_bottom: "#000000",
    frame_dark: "#35443f",
    frame_mid: "#b8c7c1",
    frame_light: "#f2fff9",
    sq_dark: "#03100d",
    sq_dark_hi: "#0c2c24",
    sq_light: "#0c2a22",
    sq_light_vein: "#1f6050",
    accent: "#4fd1a1",
    accent_light: "#a8f0d6",
    accent_dim: "#2c7a5f",
    text: "#e6f5ef",
    text_muted: "#7fae9d",
    panel: "#040d0a",
    card: "#0a1a15",
    danger: "#ff5a6a",
    player: {
      face_light: "#34e0a1",
      face_dark: "#06573c",
      rim_light: "#d9fff0",
      rim_dark: "#2a7a5e",
      ring: "#a8f0d6",
      crown: "#eafff6",
      crown_edge: "#043326",
    },
    ai: {
      face_light: "#ffffff",
      face_dark: "#8b98a5",
      rim_light: "#c8d2da",
      rim_dark: "#2c343b",
      ring: "#5f6e7a",
      crown: "#23303a",
      crown_edge: "#e6eef4",
    },
  },
};
export const LEVELS: readonly (readonly [name: string, depth: number, seconds: number])[] = [
  ["SQUIRE", 2, 0.4],
  ["KNIGHT", 5, 1.2],
  ["SOVEREIGN", 12, 3],
  ["EMPEROR", 40, 7],
];
