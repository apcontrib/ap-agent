import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      typography: {
        DEFAULT: {
          css: {
            color: '#e4e4e7',
            a: { color: '#818cf8' },
            strong: { color: '#f4f4f5' },
            h1: { color: '#f4f4f5' },
            h2: { color: '#f4f4f5' },
            h3: { color: '#f4f4f5' },
            h4: { color: '#f4f4f5' },
            code: { color: '#a78bfa', backgroundColor: '#27272a', padding: '2px 6px', borderRadius: '4px' },
            blockquote: { borderLeftColor: '#4f46e5', color: '#a1a1aa' },
            hr: { borderColor: '#3f3f46' },
            'ul li::marker': { color: '#6366f1' },
            'ol li::marker': { color: '#6366f1' },
          },
        },
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};

export default config;
