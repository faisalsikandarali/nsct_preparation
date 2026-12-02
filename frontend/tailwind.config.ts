import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#FAF6F0',
          surface: '#FFFFFF',
          ink: '#1C1917',
          text: '#1C1917',
          muted: '#57534E',
          accent: '#EA580C',
          accentHover: '#C2410C',
          teal: '#0D9488',
          danger: '#DC2626',
        },
      },
      fontFamily: {
        heading: ['var(--font-syne)', 'sans-serif'],
        body: ['var(--font-work-sans)', '-apple-system', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
      },
      borderRadius: {
        card: '20px',
        control: '12px',
        pill: '999px',
      },
      boxShadow: {
        elevated: '0 14px 36px -14px rgba(28, 25, 23, 0.12)',
        terracottaGlow: '0 10px 30px -10px rgba(234, 88, 12, 0.42)',
      },
    },
  },
  plugins: [],
};

export default config;
