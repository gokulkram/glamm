import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#f0f4fa",
          100: "#dbe4f3",
          200: "#b7c9e6",
          300: "#8ea8d4",
          400: "#5f80bb",
          500: "#3d5fa0",
          600: "#2a4680",
          700: "#1f3566",
          800: "#162549",
          900: "#0d1730",
          950: "#070e1d",
        },
        gold: {
          50: "#fdf8ec",
          100: "#faeec9",
          200: "#f3da93",
          300: "#eac25c",
          400: "#dfa932",
          500: "#c8911f",
          600: "#a37317",
          700: "#7d5713",
          800: "#5a3e10",
          900: "#3a280a",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        premium: "0 1px 2px 0 rgba(13, 23, 48, 0.04), 0 8px 24px -4px rgba(13, 23, 48, 0.10)",
        glow: "0 0 0 1px rgba(99, 102, 241, 0.08), 0 8px 30px -6px rgba(79, 70, 229, 0.25)",
      },
      borderRadius: {
        "2.5xl": "1.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
