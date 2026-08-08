import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // 귀엽고 따뜻한 파스텔 팔레트
        cream: {
          50: "#FFFDFB",
          100: "#FFF9F5",
          200: "#FFF1E8",
        },
        peach: {
          50: "#FFF5F1",
          100: "#FFE0D6",
          200: "#FFC9B9",
          300: "#FFB5A7",
          400: "#FF9E8A",
          500: "#F0876D",
          600: "#E0705A",
        },
        mint: {
          100: "#E4F7EE",
          200: "#B5EAD7",
          300: "#8FD9B6",
        },
        lavender: {
          50: "#F4F5FC",
          100: "#EEEFF7",
          200: "#C7CEEA",
          300: "#A5AEE0",
          400: "#8B96D6",
        },
        butter: {
          200: "#FFF3B0",
          300: "#FFE680",
        },
        ink: {
          700: "#4A3F35",
          800: "#3D3226",
          900: "#2A231B",
        },
      },
      fontFamily: {
        sans: [
          "Pretendard",
          "-apple-system",
          "BlinkMacSystemFont",
          "system-ui",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Apple SD Gothic Neo",
          "sans-serif",
        ],
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
      },
      boxShadow: {
        soft: "0 8px 30px -8px rgba(240, 135, 109, 0.25)",
        card: "0 4px 20px -6px rgba(0, 0, 0, 0.06)",
        glass: "0 8px 32px -8px rgba(91, 74, 53, 0.18)",
        pop: "0 18px 50px -12px rgba(240, 135, 109, 0.45)",
        glow: "0 0 0 1px rgba(255,255,255,0.5) inset, 0 8px 30px -6px rgba(255,181,167,0.4)",
      },
      backgroundImage: {
        "peach-gradient": "linear-gradient(135deg, #FFB5A7 0%, #FF9E8A 100%)",
        "lavender-gradient": "linear-gradient(135deg, #C7CEEA 0%, #A5AEE0 100%)",
        "sunset": "linear-gradient(135deg, #FFB5A7 0%, #FFE680 100%)",
        "dreamy": "linear-gradient(135deg, #FFB5A7 0%, #C7CEEA 50%, #B5EAD7 100%)",
      },
      keyframes: {
        "float-in": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(-3deg)" },
          "50%": { transform: "rotate(3deg)" },
        },
        "blob-drift": {
          "0%, 100%": { transform: "translate(0,0) scale(1)" },
          "33%": { transform: "translate(30px,-20px) scale(1.08)" },
          "66%": { transform: "translate(-20px,20px) scale(0.96)" },
        },
      },
      animation: {
        "float-in": "float-in 0.5s ease-out both",
        "fade-in": "fade-in 0.4s ease-out both",
        wiggle: "wiggle 0.5s ease-in-out",
        "blob-drift": "blob-drift 18s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
