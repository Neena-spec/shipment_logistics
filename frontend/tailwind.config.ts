import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: "#172033",
        signal: "#2f7df6",
        teal: "#0f9f8c",
        amber: "#d97706",
        rose: "#e11d48"
      },
      boxShadow: {
        soft: "0 12px 34px rgba(23, 32, 51, 0.10)"
      }
    }
  },
  plugins: []
};

export default config;
