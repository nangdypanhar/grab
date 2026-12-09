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
          'green-hover': '#009E47',
          'green-active': '#00873D',
          'green-dark': '#006C31',
          'green-darker': '#005339',
          'green-light': '#8FDFB1',
          'green-subtle': '#C2EDD4',
          'green-50': '#E5F7ED',
          yellow: '#FFD84D',
          dark: '#1C1C1C',
          'neutral-700': '#6E6E6E',
          'neutral-500': '#9A9A9A',
          'neutral-300': '#DBDBDB',
          'neutral-200': '#E5E5E5',
          'neutral-100': '#F2F2F2',
          'neutral-50': '#F7F7F7',
          'error': '#D93A2B',
          'error-bg': '#FDECEA',
          'warning': '#9A6A00',
          'warning-bg': '#FFF6DB',
          'info': '#1A6ED8',
          'info-bg': '#E8F1FD',
          'success': '#00873D',
          'success-bg': '#E5F7ED',
        },
      },
      fontFamily: {
        grab: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'grab-sm': '4px',
        'grab-md': '8px',
        'grab-lg': '12px',
        'grab-xl': '16px',
      },
      boxShadow: {
        'grab-sm': '0 1px 4px rgba(0,0,0,0.05)',
        'grab-md': '0 2px 10px rgba(0,0,0,0.08)',
        'grab-lg': '0 8px 24px rgba(0,0,0,0.12)',
        'grab-xl': '0 16px 40px rgba(0,0,0,0.18)',
      },
      spacing: {
        'grab-xs': '4px',
        'grab-sm': '8px',
        'grab-md': '16px',
        'grab-lg': '24px',
        'grab-xl': '32px',
        'grab-2xl': '48px',
      },
    },
  },
  plugins: [],
}
