import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1.25rem",
        sm: "1.5rem",
        lg: "2rem",
        xl: "2.5rem",
      },
      screens: {
        "2xl": "1320px",
      },
    },
    extend: {
      colors: {
        midnight: "#0A1128",
        navy: "#0F172A",
        slatecard: "#1E293B",
        champagne: "#C5A059",
        imperial: "#D4AF37",
        ivory: "#FAF9F6",
        mutedslate: "#64748B",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "#0A1128",
          foreground: "#FAF9F6",
        },
        secondary: {
          DEFAULT: "#0F172A",
          foreground: "#FFFFFF",
        },
        accent: {
          DEFAULT: "#C5A059",
          hover: "#D4AF37",
          foreground: "#0A1128",
        },
        muted: {
          DEFAULT: "#F1EFEA",
          foreground: "#64748B",
        },
        destructive: {
          DEFAULT: "#991B1B",
          foreground: "#FFFFFF",
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#0A1128",
        },
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Georgia", "Cambria", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        data: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        editorial: "0 1px 2px rgba(10, 17, 40, 0.04), 0 8px 24px -12px rgba(10, 17, 40, 0.08)",
        "editorial-lg": "0 4px 12px rgba(10, 17, 40, 0.06), 0 24px 48px -20px rgba(10, 17, 40, 0.14)",
        "gold-subtle": "0 0 0 1px rgba(197, 160, 89, 0.28), 0 10px 30px -15px rgba(197, 160, 89, 0.25)",
      },
      borderRadius: {
        none: "0px",
        sm: "2px",
        DEFAULT: "4px",
        md: "6px",
        lg: "8px",
      },
      letterSpacing: {
        editorial: "0.18em",
      },
    },
  },
  plugins: [],
};

export default config;
