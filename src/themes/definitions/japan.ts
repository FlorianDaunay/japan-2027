import { defineTheme } from "../define";

/** The app's own pair: washi paper with a torii vermilion by day, indigo ink by night. */
export default [
  defineTheme({
    id: "sakura",
    name: "Sakura",
    description: "Washi paper, torii vermilion.",
    scheme: "light",
    colors: {
      canvas: "#F7F3EE",
      surface: "#FFFDFA",
      surfaceHover: "#F1EBE3",
      border: "#E6DDD2",
      textPrimary: "#26211D",
      textSecondary: "#5B524A",
      textMuted: "#968B80",
      accent: "#C8442D",
      success: "#3E8E5A",
      warning: "#B7791F",
      danger: "#C0362C",
    },
    radius: { control: "0.75rem", tile: "1rem", card: "1.25rem" },
    fonts: { sans: '"Nunito", Inter, -apple-system, "Segoe UI", sans-serif' },
  }),
  defineTheme({
    id: "yoru",
    name: "Yoru",
    description: "Indigo night, lantern glow.",
    scheme: "dark",
    colors: {
      canvas: "#14161F",
      surface: "#1C1F2B",
      surfaceHover: "#252938",
      border: "#2E3345",
      textPrimary: "#ECE8E1",
      textSecondary: "#B4AFA6",
      textMuted: "#7D7A75",
      accent: "#F0775B",
      success: "#6CC58B",
      warning: "#E8B04B",
      danger: "#F06A5E",
    },
    radius: { control: "0.75rem", tile: "1rem", card: "1.25rem" },
    fonts: { sans: '"Nunito", Inter, -apple-system, "Segoe UI", sans-serif' },
  }),
];
