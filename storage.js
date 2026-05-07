const Storage = {
  savePrefs: (p) => localStorage.setItem('cm_prefs', JSON.stringify(p)),
  getPrefs: () => JSON.parse(localStorage.getItem('cm_prefs') || 'null'),
  setQuizDone: (v) => localStorage.setItem('cm_quiz', JSON.stringify(v)),
  isQuizDone: () => JSON.parse(localStorage.getItem('cm_quiz') || 'false'),

  getFavorites: () => JSON.parse(localStorage.getItem('cm_favs') || '[]'),
  isFavorite: (id) => Storage.getFavorites().some(f => f.id === id),
  addFavorite(movie) {
    const favs = this.getFavorites();
    if (!favs.find(f => f.id === movie.id)) {
      favs.push(movie);
      localStorage.setItem('cm_favs', JSON.stringify(favs));
    }
  },
  removeFavorite(id) {
    const favs = this.getFavorites().filter(f => f.id !== id);
    localStorage.setItem('cm_favs', JSON.stringify(favs));
  },
  clearAll() {
    ['cm_prefs','cm_quiz','cm_favs'].forEach(k => localStorage.removeItem(k));
  }
};
