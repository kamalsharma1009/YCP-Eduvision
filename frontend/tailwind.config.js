/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F8F8F3',
        stone: '#F1EFE8',
        mint: '#DDF3E9',
        sage: '#B8DCCB',
        lavender: '#E8E1FA',
        peach: '#F8E4DD',
        butter: '#FCE9C8',
        charcoal: '#242424',
        muted: '#6B6B64',
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        soft: '0 2px 14px rgba(36, 36, 36, 0.04)',
        card: '0 6px 24px rgba(36, 36, 36, 0.05)',
      },
    },
  },
  plugins: [],
};
