import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: ["class", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        urgency: {
          critical: "#dc2626",
          high: "#ea580c",
          medium: "#ca8a04",
          low: "#0284c7",
        },
      },
    },
  },
  plugins: [],
};

export default config;
