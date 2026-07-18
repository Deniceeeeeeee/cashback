import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "sans-serif"],
        display: ["var(--font-space-grotesk)", "Space Grotesk", "sans-serif"]
      },
      colors: {
        midnight: "#070a13",
        panel: "rgba(16, 22, 38, 0.72)",
        cyan: "#55e6ff",
        mint: "#7df8c9",
        violet: "#8b5cf6",
        danger: "#ff6b7a",
        warning: "#f8c76b"
      },
      boxShadow: {
        glow: "0 0 36px rgba(85, 230, 255, 0.18)"
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" }
        }
      },
      animation: {
        float: "float 5s ease-in-out infinite"
      }
    }
  },
  plugins: []
};

export default config;
