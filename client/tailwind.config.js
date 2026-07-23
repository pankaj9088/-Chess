/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // support class-based dark mode
  theme: {
    extend: {
      colors: {
        chess: {
          emerald: '#10b981',
          emeraldDark: '#047857',
          emeraldLight: '#34d399',
          gold: '#fbbf24',
          goldDark: '#d97706',
          slate: '#334155',
          bgDark: '#0f172a',
          bgLight: '#f8fafc',
          cardDark: '#1e293b',
          cardLight: '#ffffff'
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
