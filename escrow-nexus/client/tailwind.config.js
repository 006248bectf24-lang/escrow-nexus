/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#040b16',
          900: '#071122',
          800: '#0b182e',
          700: '#112240',
        },
      },
      boxShadow: {
        cyanGlow: '0 0 25px rgba(14, 165, 233, 0.22)',
      },
    },
  },
  plugins: [],
};
