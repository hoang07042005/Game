module.exports = {
  darkMode: 'class',
  content: ['./index.html', './pages/room.html', './games/*.html', './js/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        game: ['Nunito', 'sans-serif'],
      },
      colors: {
        brand: { amber: '#f59e0b', gold: '#fbbf24', emerald: '#10b981', rose: '#f43f5e' },
      },
    },
  },
};
