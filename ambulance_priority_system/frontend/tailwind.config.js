/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
        display: ['Clash Display', 'DM Sans', 'sans-serif'],
      },
      colors: {
        ambulance: {
          red: '#E53935',
          dark: '#B71C1C',
          light: '#FFCDD2',
        },
        signal: {
          green: '#4CAF50',
          red: '#F44336',
          yellow: '#FFC107',
        },
      },
      animation: {
        'pulse-slow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
}
