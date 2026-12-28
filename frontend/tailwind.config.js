/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#eef2f9',
          100: '#d8e2f0',
          700: '#162849',
          800: '#0f1d38',
          900: '#0b152a',
          950: '#070e1d',
        },
        brand: {
          blue: '#2563eb',
          purple: '#7c3aed',
          cyan: '#06b6d4',
        },
      },
    },
  },
  plugins: [],
}
