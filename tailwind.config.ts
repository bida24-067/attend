import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        gisNavy: '#0F2557',
        gisNavyDark: '#091738',
        gisGold: '#FABC03',
        gisGoldDark: '#D9A300',
        gisGoldLight: '#FEF6D8',
        canvas: '#FBFBFB',
        card: '#FFFFFF',
        textPrimary: '#0F172A',
        textMuted: '#475569',
        borderSubtle: '#E2E8F0',
        statusPresent: '#16A34A',
        statusPresentBg: '#DCFCE7',
        statusLate: '#D97706',
        statusLateBg: '#FEF3C7',
        statusAbsent: '#DC2626',
        statusAbsentBg: '#FEE2E2',
        statusExcused: '#2563EB',
        statusExcusedBg: '#DBEAFE',
      },
      fontFamily: {
        sans: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
        inter: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
