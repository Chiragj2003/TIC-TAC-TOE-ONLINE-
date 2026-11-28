/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        game: {
          dark: '#0B1020',
          darker: '#070B16',
          card: '#151C32',
          cardLight: '#1E2746',
          border: '#28345A',
          purple: '#7C5CFC',
          purpleHover: '#6946EB',
          teal: '#20D6C7',
          tealHover: '#18BAAD',
          danger: '#FF4D6D',
          warning: '#FFB703',
          success: '#06D6A0',
        },
      },
      fontFamily: {
        gaming: ['"Outfit"', '"Rajdhani"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glow-purple': '0 0 25px -5px rgba(124, 92, 252, 0.45)',
        'glow-teal': '0 0 25px -5px rgba(32, 214, 199, 0.45)',
        'glow-danger': '0 0 25px -5px rgba(255, 77, 109, 0.45)',
        'card-elevated': '0 10px 30px -10px rgba(0, 0, 0, 0.5)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-soft': 'bounce 2s infinite',
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'scale-in': 'scaleIn 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.8)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
}
