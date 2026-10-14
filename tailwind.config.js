/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      spacing: { 13: '3.25rem' },
      colors: {
        parchment: '#F8F5EE',
        espresso: '#140D0B',
        gold: { DEFAULT: '#B5893D', dk: '#C89D4F', line: '#C59B52', lineDk: '#9E7B3B' },
        emerald: { DEFAULT: '#18795B', dot: '#1F7A5A', dk: '#4CC39A' },
      },
      // Layered shadow recipes from Design.md, recoloured to warm tones.
      boxShadow: {
        card: '0 18px 45px -12px rgba(60,40,20,0.18), 0 1px 2px rgba(60,40,20,0.06)',
        cardDk: '0 18px 45px 0 rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.03)',
        glow: '0 0 0 3px rgba(200,157,79,0.18), 0 4px 12px rgba(200,157,79,0.25)',
      },
      transitionTimingFunction: { terminal: 'cubic-bezier(0.2, 0, 0, 1)' },
      keyframes: {
        blink: { '0%,49%': { opacity: 1 }, '50%,100%': { opacity: 0 } },
        rise: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
        slideIn: { from: { opacity: 0, transform: 'translateX(16px)' }, to: { opacity: 1, transform: 'none' } },
      },
      animation: {
        blink: 'blink 1s steps(1) infinite',
        rise: 'rise 300ms cubic-bezier(0.2,0,0,1) both',
        slideIn: 'slideIn 300ms cubic-bezier(0.2,0,0,1) both',
      },
    },
  },
  plugins: [],
};
