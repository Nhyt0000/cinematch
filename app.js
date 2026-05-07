// ============================================================
// app.js — Main application logic
// ============================================================

const App = {
  currentPrefs: null,

  async init() {
    if (Storage.isQuizDone() && Storage.getPrefs()) {
      this.currentPrefs = Storage.getPrefs();
      this.showApp();
      this.loadAll(this.currentPrefs);
    } else {
      this.showQuiz();
    }
  },

  showQuiz() {
    document.getElementById('quiz-overlay').style.display = 'flex';
    document.getElementById('app').style.display = 'none';

    Quiz.init((prefs) => {
      this.currentPrefs = prefs;
      document.getElementById('quiz-overlay').style.display = 'none';
      document.getElementById('app').style.display = 'block';
      this.onAppReady();
      this.loadAll(prefs);
    });
  },

  showApp() {
    document.getElementById('quiz-overlay').style.display = 'none';
    document.getElementById('app').style.display = 'block';
    this.onAppReady();
  },

  // Called once #app is visible — safe to query DOM elements inside it
  onAppReady() {
    this.renderFavorites();
    this.bindFilters();
    this.bindSearch();

    const redoBtn = document.getElementById('redo-quiz');
    if (redoBtn) redoBtn.onclick = () => { Storage.clearAll(); location.reload(); };
    this.bindLangHero();
  },

  async loadAll(prefs) {
    this.setActiveFilters(prefs);
    this.loadSection('results-section', 'Your Picks 🎯', () => API.discover(prefs));
    this.loadSection('trending-section', 'Trending This Week 🔥', () => API.trending());
  },

  async loadSection(id, title, fetcher) {
    const sec = document.getElementById(id);
    if (!sec) return;

    sec.innerHTML = `
      <h2 class="sec-title">${title}</h2>
      <div class="grid">
        ${Array(8).fill(0).map(() => `
          <div class="card skel">
            <div class="skel-img"></div>
            <div class="card-body">
              <div class="skel-line"></div>
              <div class="skel-line short"></div>
            </div>
          </div>`).join('')}
      </div>`;

    const movies = await fetcher();
    const grid = sec.querySelector('.grid');
    grid.innerHTML = '';

    if (!movies || !movies.length) {
      grid.innerHTML = '<p class="empty">No results found. Try different filters.</p>';
      return;
    }

    movies.forEach((m, i) => {
      const card = this.createCard(m);
      card.style.animationDelay = `${i * 30}ms`;
      grid.appendChild(card);
    });
  },

  createCard(movie) {
    const card  = document.createElement('div');
    card.className = 'card';
    const title  = movie.title || movie.name || 'Unknown';
    const year   = (movie.release_date || movie.first_air_date || '').slice(0, 4);
    const rating = movie.vote_average?.toFixed(1) || '?';
    const type   = movie.media_type === 'tv' ? 'tv' : 'movie';

    card.innerHTML = `
      <div class="card-img">
        <img src="${API.poster(movie.poster_path)}" alt="${title}" loading="lazy">
        <div class="card-hover">
          <button class="btn-watch">▶ Watch</button>
        </div>
        <span class="card-score">★ ${rating}</span>
      </div>
      <div class="card-body">
        <p class="card-title">${title}</p>
        <p class="card-year">${year}${year ? ' · ' : ''}${type === 'tv' ? 'TV' : 'Film'}</p>
      </div>`;

    card.querySelector('.btn-watch').onclick = (e) => {
      e.stopPropagation();
      Player.open(movie, type);
    };
    card.querySelector('.card-img').onclick = (e) => {
      if (e.target.tagName !== 'BUTTON') Player.open(movie, type);
    };

    return card;
  },

  renderFavorites() {
    const sec  = document.getElementById('favs-section');
    if (!sec) return;
    const favs = Storage.getFavorites();
    if (!favs.length) { sec.innerHTML = ''; return; }
    sec.innerHTML = `<h2 class="sec-title">My Favorites ❤️</h2><div class="grid"></div>`;
    favs.forEach(m => sec.querySelector('.grid').appendChild(this.createCard(m)));
  },

  // ── FILTERS ──────────────────────────────────────────────
  bindFilters() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.onclick = () => {
        const g = btn.dataset.group;
        const v = btn.dataset.val;
        document.querySelectorAll(`.filter-btn[data-group="${g}"]`).forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (!this.currentPrefs) this.currentPrefs = {};
        this.currentPrefs[g] = v;
        Storage.savePrefs(this.currentPrefs);
        this.loadSection('results-section', 'Your Picks 🎯', () => API.discover(this.currentPrefs));
      };
    });
  },

  setActiveFilters(prefs) {
    if (!prefs) return;
    Object.entries(prefs).forEach(([g, v]) => {
      document.querySelectorAll(`.filter-btn[data-group="${g}"]`).forEach(b => b.classList.remove('active'));
      const btn = document.querySelector(`.filter-btn[data-group="${g}"][data-val="${v}"]`);
      if (btn) btn.classList.add('active');
    });
  },

  // ── LANGUAGE HERO ────────────────────────────────────────
  bindLangHero() {
    const LANG_NAMES = {
      any: 'all languages',
      fr: '🇫🇷 French (VO)',
      en: '🇬🇧 English (VO)',
      es: '🇪🇸 Spanish (VO)',
      de: '🇩🇪 German (VO)',
      it: '🇮🇹 Italian (VO)',
      ja: '🇯🇵 Japanese (VO)',
      ko: '🇰🇷 Korean (VO)',
      hi: '🇮🇳 Hindi (VO)',
      pt: '🇧🇷 Portuguese (VO)',
      zh: '🇨🇳 Chinese (VO)',
      ar: '🇸🇦 Arabic (VO)',
    };

    document.querySelectorAll('.lang-hero-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.lang-hero-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const lang = btn.dataset.lang;
        const note = document.getElementById('lang-note');

        // Sync with filter bar too
        document.querySelectorAll('.filter-btn[data-group="language"]').forEach(b => b.classList.remove('active'));
        const filterBtn = document.querySelector(`.filter-btn[data-group="language"][data-val="${lang}"]`);
        if (filterBtn) filterBtn.classList.add('active');

        if (!this.currentPrefs) this.currentPrefs = {};
        this.currentPrefs.language = lang;
        Storage.savePrefs(this.currentPrefs);

        if (note) {
          note.textContent = lang === 'any'
            ? 'Showing all languages · select one to filter original language films'
            : `Showing ${LANG_NAMES[lang]} films only — guaranteed original audio`;
        }

        this.loadSection('results-section', 'Your Picks 🎯', () => API.discover(this.currentPrefs));
      };
    });
  },

  // ── SEARCH ───────────────────────────────────────────────
  bindSearch() {
    const input   = document.getElementById('search-input');
    const results = document.getElementById('search-results');
    if (!input || !results) return;
    let timer;

    input.oninput = () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 2) { results.style.display = 'none'; return; }
      timer = setTimeout(() => this.doSearch(q), 400);
    };

    input.onkeydown = (e) => {
      if (e.key === 'Escape') { results.style.display = 'none'; input.value = ''; }
    };

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrap')) results.style.display = 'none';
    });
  },

  async doSearch(q) {
    const results = document.getElementById('search-results');
    if (!results) return;
    results.style.display = 'block';
    results.innerHTML = '<div class="sr-msg"><div class="spin" style="margin:0 auto"></div></div>';

    const hits = await API.search(q);
    if (!hits.length) { results.innerHTML = '<p class="sr-msg">No results</p>'; return; }

    results.innerHTML = hits.slice(0, 6).map(m => {
      const title = m.title || m.name;
      const year  = (m.release_date || m.first_air_date || '').slice(0, 4);
      const type  = m.media_type === 'tv' ? 'TV' : 'Film';
      return `
        <div class="sr-item" data-id="${m.id}" data-mt="${m.media_type || 'movie'}">
          <img src="${API.poster(m.poster_path)}" alt="${title}">
          <div><strong>${title}</strong><small>${year} · ${type}</small></div>
        </div>`;
    }).join('');

    results.querySelectorAll('.sr-item').forEach(item => {
      item.onclick = () => {
        const movie = hits.find(h => h.id == item.dataset.id);
        if (movie) {
          results.style.display = 'none';
          document.getElementById('search-input').value = '';
          Player.open(movie, item.dataset.mt);
        }
      };
    });
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
