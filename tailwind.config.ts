import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          blue: "#87CEEB",
          "blue-dark": "#6ebad8",
        },
        accent: {
          dark: "#2D3142",
        },
        body: "#555555",
        light: "#888888",
      },
      fontFamily: {
        quicksand: ["Quicksand", "sans-serif"],
        mulish: ["Mulish", "sans-serif"],
      },
      borderRadius: {
        xl2: "50px",
        xl3: "30px",
        xl4: "20px",
      },
      boxShadow: {
        soft: "0 10px 30px rgba(135, 206, 235, 0.2)",
        card: "0 4px 20px rgba(45, 49, 66, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
