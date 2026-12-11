/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#05070B',
        midnight: '#0A101D',
        abyss: '#0F182A',
        parchment: '#EDE5D8',
        sand: '#BEB3A0',
        amberGlow: '#D6AE68',
        goldSoft: '#EBD09B',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      backgroundImage: {
        'cinematic-radial':
          'radial-gradient(ellipse at 50% 0%, rgba(28, 43, 75, 0.38) 0%, rgba(5, 7, 11, 0.96) 72%)',
        'amber-aura':
          'radial-gradient(circle, rgba(214, 174, 104, 0.14) 0%, rgba(214, 174, 104, 0) 70%)',
      },
      boxShadow: {
        glass: '0 24px 64px -16px rgba(0, 0, 0, 0.72), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)',
        glow: '0 0 40px -8px rgba(214, 174, 104, 0.35)',
      },
    },
  },
  plugins: [],
};
