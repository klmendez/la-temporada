/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        amarillo: {
          DEFAULT: '#F5C518',
          dark: '#D4A914',
          light: '#FDE68A',
        },
        rojo: {
          DEFAULT: '#E63946',
          dark: '#C1121F',
        },
        crema: '#FFFBF0',
      },
      fontFamily: {
        montserrat: ['Montserrat', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

