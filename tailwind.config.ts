import type { Config } from "tailwindcss";

// LOJASLEO design tokens — see README "Identidade visual" for rationale.
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        base: "#0B0F1A",       // fundo principal
        surface: "#131826",    // cards / superfícies elevadas
        surface2: "#1B2233",   // superfícies ainda mais elevadas (hover, modais)
        border: "#242C3E",
        text: "#E8ECF1",
        muted: "#8A93A6",
        primary: "#3DD9C4",    // ciano — preço, CTAs, confiança
        primaryDark: "#22B8A4",
        accent: "#7C6CFF",     // violeta — destaques, ofertas
        danger: "#FF6B6B",
        success: "#4ADE80",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
      },
    },
  },
  plugins: [],
};
export default config;
