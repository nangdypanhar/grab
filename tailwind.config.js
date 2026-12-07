/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        grab: {
          green: '#00B14F',
          'green-dark': '#009A44',
          'green-darker': '#007A36',
          'green-light': '#E6F9EE',
          'green-50': '#F0FFF6',
          dark: '#1A1A1A',
          gray: '#666666',
          'gray-light': '#F5F5F5',
          'gray-mid': '#E0E0E0',
          'gray-text': '#999999',
        },
      },
      fontFamily: {
        grab: ['Nunito', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
