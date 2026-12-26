/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: 'rgb(var(--bg-ivory) / <alpha-value>)',
        canvas: '#EAE8F4',
        stone: 'rgb(var(--bg-stone) / <alpha-value>)',
        surface: '#FFFFFF',
        darknav: '#171717',
        limeaccent: '#D8FF50',
        mint: 'rgb(var(--accent-mint) / <alpha-value>)',
        sage: 'rgb(var(--accent-sage) / <alpha-value>)',
        lavender: 'rgb(var(--accent-lavender) / <alpha-value>)',
        peach: 'rgb(var(--accent-peach) / <alpha-value>)',
        butter: 'rgb(var(--accent-butter) / <alpha-value>)',
        skyaccent: '#A8DFFF',
        coralaccent: '#FFB6A8',
        purpleaccent: '#BCA7FF',
        charcoal: 'rgb(var(--text-charcoal) / <alpha-value>)',
        muted: 'rgb(var(--text-muted) / <alpha-value>)',
        borderlight: '#EAEAEA',
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '1.75rem',
      },
      boxShadow: {
        soft: '0 2px 14px rgba(23, 23, 23, 0.04)',
        card: '0 10px 30px rgba(23, 23, 23, 0.06)',
      },
    },
  },
  plugins: [],
};
