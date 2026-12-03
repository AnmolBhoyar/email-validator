/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "var(--ink)",
          soft: "var(--ink-soft)",
          mute: "var(--ink-mute)",
        },
        line: "var(--line)",
        accent: {
          DEFAULT: "var(--accent)",
          dark: "var(--accent-dark)",
          soft: "var(--accent-soft)",
        },
        surface: {
          DEFAULT: "var(--bg)",
          elevated: "var(--bg-elevated)",
          soft: "var(--bg-soft)",
        },
      },
      fontFamily: {
        sans: ['"Manrope"', "Segoe UI", "sans-serif"],
        display: ['"Syne"', "Segoe UI", "sans-serif"],
      },
      maxWidth: {
        shell: "1120px",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        DEFAULT: "var(--radius)",
        md: "var(--radius)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
      },
      boxShadow: {
        soft: "var(--shadow)",
        lift: "var(--shadow-lg)",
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
