/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './404.html', './js/**/*.js', './scripts/**/*.mjs'],
  theme: {
    extend: {
      colors: {
        brandNavy: '#0B3D91',
        brandNavyDark: '#07263B',
        brandPrimary: '#3BA7F2',
        brandWarm: '#0B3D91',
        brandWarmHover: '#092F6D',
        pageBg: '#E8F6FF',
        cardBg: '#FFFFFF',
        textMain: '#132D46',
        textMuted: '#4B637A',
        borderSubtle: '#E5EBF0'
      },
      fontFamily: {
        heading: ['Lora', 'Georgia', 'serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      screens: {
        xs: '360px',
      }
    }
  },
  plugins: [],
};
