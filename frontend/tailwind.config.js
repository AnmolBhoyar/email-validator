/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0a0a0a",
          soft: "#3f3f46",
          mute: "#71717a",
        },
        line: "#e4e4e7",
        accent: {
          DEFAULT: "#0d9488",
          dark: "#0f766e",
          soft: "#ccfbf1",
        },
      },
      fontFamily: {
        sans: ['"Manrope"', "Segoe UI", "sans-serif"],
        display: ['"Syne"', "Segoe UI", "sans-serif"],
      },
      maxWidth: {
        shell: "1120px",
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        draw: {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
      },
      animation: {
        rise: "rise 0.45s ease-out both",
        "rise-slow": "rise 0.7s ease-out both",
        draw: "draw 0.5s ease-out both",
      },
    },
  },
  plugins: [],
};
