/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink:    { DEFAULT: '#171C23', muted: '#5C6470' },
        stone:  { DEFAULT: '#F4F2F3', line: '#D9D6D8' },
        teal:   { DEFAULT: '#5F8787', 700: '#456969', 300: '#8DB0B0', 50: '#E3ECEC' },
        orange: { DEFAULT: '#FF9F1B', 700: '#9A5A00' },
        status: {
          available: '#28704D', availableBg: '#DCEFE5',
          rented:    '#456969', rentedBg:    '#E3ECEC',
          danger:    '#B42318', dangerBg:    '#FBE2DF',
        },
      },
      // Identity 1.1: Aljazeera for Arabic headings, Tajawal for Arabic text, Segoe UI Variable /
      // Source Sans for Latin.
      fontFamily: {
        sans: ['Tajawal', 'Segoe UI Variable', 'Segoe UI', '"Source Sans 3"', 'system-ui', 'sans-serif'],
        heading: ['Aljazeera', 'Tajawal', 'Segoe UI Variable', 'Segoe UI', '"Source Sans 3"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        display: ['40px', { lineHeight: '56px', fontWeight: '800' }],
        heading: ['24px', { lineHeight: '36px', fontWeight: '700' }],
        body:    ['16px', { lineHeight: '28px' }],
        caption: ['13px', { lineHeight: '20px', fontWeight: '600' }],
      },
      borderRadius: { card: '16px', control: '12px' },
    },
  },
};
