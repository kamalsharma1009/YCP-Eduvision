/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: 'rgb(var(--bg-ivory) / <alpha-value>)',
        stone: 'rgb(var(--bg-stone) / <alpha-value>)',
        surface: 'rgb(var(--bg-surface) / <alpha-value>)',
        mint: 'rgb(var(--accent-mint) / <alpha-value>)',
        sage: 'rgb(var(--accent-sage) / <alpha-value>)',
        lavender: 'rgb(var(--accent-lavender) / <alpha-value>)',
        peach: 'rgb(var(--accent-peach) / <alpha-value>)',
        butter: 'rgb(var(--accent-butter) / <alpha-value>)',
        charcoal: 'rgb(var(--text-charcoal) / <alpha-value>)',
        muted: 'rgb(var(--text-muted) / <alpha-value>)',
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
        soft: '0 2px 14px rgba(0, 0, 0, 0.05)',
        card: '0 8px 28px rgba(0, 0, 0, 0.07)',
      },
    },
  },
  plugins: [],
};
