/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'olimpo-oro': '#D4AF37', // Un color dorado para tus botones de Zeus
        'olimpo-oscuro': '#1a1a1a',
      }
    },
  },
  plugins: [],
}