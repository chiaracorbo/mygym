/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0b0b0c',
        surface: '#17181a',
        raised: '#222326',
        line: '#2e3034',
        ink: '#f4f5f0',
        muted: '#a3a6a0',
        lime: { DEFAULT: '#dcf563', soft: '#c9e24d', ink: '#111208' },
        danger: '#ff8a7a',
      },
      fontFamily: {
        sans: ['"Outfit Variable"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        card: '28px',
        tile: '20px',
      },
      minHeight: { touch: '48px' },
      minWidth: { touch: '48px' },
    },
  },
  plugins: [],
}
