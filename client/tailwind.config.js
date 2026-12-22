/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: { ink: '#1A1A1A', mute: '#6B6B6B', line: '#E6E6E3', wash: '#F6F6F4', soft: '#F1F1EE', softer: '#E8E8E4' },
      fontFamily: {
        we: ['Caveat', 'cursive'],
        tube: ['"M PLUS Rounded 1c"', 'sans-serif'],
        sans: ['"M PLUS Rounded 1c"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
