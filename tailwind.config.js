/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1457D9',
          hover: '#1047B3',
          container: '#DBE1FF',
          onContainer: '#002A77',
        },
        navy: {
          DEFAULT: '#0B2A5B',
          deep: '#071C3E',
          container: '#E1E8FF',
        },
        canvas: '#F5F8FF',
        surface: {
          DEFAULT: '#FFFFFF',
          low: '#F5F8FF',
          container: '#EEF3FF',
          high: '#E1E8FF',
          highest: '#D8E2FF',
        },
        borderc: {
          DEFAULT: '#D3DCF0',
          strong: '#6B7894',
        },
        muted: '#434E68',
        success: {
          DEFAULT: '#15803D',
          container: '#DCFCE7',
          onContainer: '#14532D',
        },
        warning: {
          DEFAULT: '#B45309',
          container: '#FEF3C7',
          onContainer: '#78350F',
        },
        danger: {
          DEFAULT: '#B91C1C',
          container: '#FEE2E2',
          onContainer: '#7F1D1D',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"Red Hat Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 4px 16px -2px rgba(11, 42, 91, 0.06)',
        'card-hover': '0 8px 24px -4px rgba(20, 87, 217, 0.12)',
        nav: '0 -2px 12px rgba(11, 42, 91, 0.06)',
      },
      borderRadius: {
        card: '16px',
        btn: '12px',
      },
    },
  },
  plugins: [],
};
