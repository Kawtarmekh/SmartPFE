/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Palette officielle SmartPFE
        navy: {
          950: '#050c1a',
          900: '#0a192f',
          850: '#0d203d',
          800: '#112240',
          700: '#1e3a5f',
          600: '#233554',
        },
        // Bleu degré 1 : Royal
        royal: {
          700: '#1e40af',
          600: '#2563eb',
          500: '#3b82f6',
          400: '#60a5fa',
        },
        // Bleu degré 2 : Azur / Sky
        azure: {
          700: '#0369a1',
          600: '#0284c7',
          500: '#0ea5e9',
          400: '#38bdf8',
          300: '#7dd3fc',
          200: '#bae6fd',
          100: '#e0f2fe',
          50: '#f0f9ff',
        },
        // Crème doux universitaire
        cream: {
          50: '#fffdf9',
          100: '#faf6ee',
          200: '#f5efeb',
          300: '#efe8de',
          400: '#e5ddd0',
          500: '#d7cbb9',
        },
        // Corail dynamique
        coral: {
          50: '#fff5f3',
          100: '#ffeae6',
          200: '#ffd0c7',
          300: '#ffa798',
          400: '#fa7268',
          500: '#ff6f61',
          600: '#e25f51',
          700: '#c5493c',
        },
        // Alias de compatibilité
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0284c7',
          600: '#0369a1',
          700: '#1e40af',
          800: '#112240',
          900: '#0a192f',
          950: '#050c1a',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
