/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        navy: {
          950: '#060913',
          900: '#0b1021',
          850: '#0f162d',
          800: '#131c36',
          700: '#1c2747',
          600: '#27355e',
        },
      },
      boxShadow: {
        glow: '0 0 30px -5px rgba(124, 58, 237, 0.35)',
        'glow-sm': '0 0 15px -3px rgba(139, 92, 246, 0.25)',
      },
    },
  },
  plugins: [],
};
