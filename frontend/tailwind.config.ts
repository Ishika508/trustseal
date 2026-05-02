import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        brand: {
          50:  "#f0faf4",
          100: "#d8f3e3",
          200: "#b3e8c8",
          300: "#7dd5a5",
          400: "#45bb7d",
          500: "#22a05e",
          600: "#158049",
          700: "#12673c",
          800: "#115231",
          900: "#0f4429",
          950: "#072518",
        },
        accent: {
          400: "#fb923c",
          500: "#f97316",
          600: "#ea6c0a",
        },
        warn: {
          400: "#fbbf24",
          500: "#f59e0b",
        },
        danger: {
          400: "#f87171",
          500: "#ef4444",
        },
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
      },
      boxShadow: {
        "glow-green": "0 0 24px -4px rgba(34, 160, 94, 0.45)",
        "glow-orange": "0 0 24px -4px rgba(249, 115, 22, 0.45)",
        card: "0 4px 24px -4px rgba(0,0,0,0.12)",
        "card-dark": "0 4px 24px -4px rgba(0,0,0,0.5)",
      },
      animation: {
        "fade-up": "fadeUp 0.4s ease-out forwards",
        "fade-in": "fadeIn 0.3s ease-out forwards",
        "slide-up": "slideUp 0.45s cubic-bezier(0.22,1,0.36,1) forwards",
        "pulse-ring": "pulseRing 1.5s ease-out infinite",
        "scan-line": "scanLine 2s ease-in-out infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(40px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseRing: {
          "0%": { transform: "scale(0.95)", opacity: "1" },
          "70%": { transform: "scale(1.2)", opacity: "0" },
          "100%": { transform: "scale(0.95)", opacity: "0" },
        },
        scanLine: {
          "0%": { top: "0%" },
          "50%": { top: "100%" },
          "100%": { top: "0%" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
