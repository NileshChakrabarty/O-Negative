/** @type {import('tailwindcss').Config} */
const token = (name) => `var(--${name})`;

module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      paper: token('paper'),
      surface: token('surface'),
      sunken: token('sunken'),
      ink: token('ink'),
      'ink-2': token('ink-2'),
      'ink-3': token('ink-3'),
      line: token('line'),
      'line-strong': token('line-strong'),
      blood: token('blood'),
      'blood-fill': token('blood-fill'),
      'blood-fill-hover': token('blood-fill-hover'),
      'blood-wash': token('blood-wash'),
      safe: token('safe'),
      'safe-wash': token('safe-wash'),
      wait: token('wait'),
      'wait-wash': token('wait-wash'),
      info: token('info'),
      'info-wash': token('info-wash'),
    },
    fontFamily: {
      sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
    },
    fontSize: {
      xs: ['13px', '18px'],
      sm: ['15px', '22px'],
      base: ['17px', '26px'],
      lg: ['20px', '28px'],
      xl: ['26px', '32px'],
      '2xl': ['34px', '40px'],
    },
    extend: {
      maxWidth: { page: '1120px' },
      borderRadius: { control: '8px', card: '12px' },
      boxShadow: {
        raised: '0 1px 2px rgba(26,23,20,0.06), 0 8px 24px rgba(26,23,20,0.08)',
      },
      transitionDuration: { fast: '120ms', enter: '200ms' },
    },
  },
  plugins: [],
};
