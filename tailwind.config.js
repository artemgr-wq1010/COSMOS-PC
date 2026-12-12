/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      colors: {
        cosmos: {
          bg: '#000000',
          surface: '#0A0A0A',
          elevated: '#111111',
          hover: '#171717',
          border: '#262626',
          borderHover: '#404040',
          muted: '#8A8A8A',
          subtle: '#525252',
        },
      },
    },
  },
  plugins: [],
};
