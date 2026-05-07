// ============================================================
// player.js — Trailer + HTML5 + Vidsrc streaming
// ============================================================

const Player = {
  movie: null,

  async open(movie, type) {
    this.movie = movie;

    const title        = movie.title || movie.name || 'Unknown';
    const year         = (movie.release_date || movie.first_air_date || '').slice(0, 4);
    const rating       = movie.vote_average?.toFixed(1) || '?';
    const overview     = movie.overview || 'No description available.';
    const isFav        = Storage.isFavorite(movie.id);
    const detectedType = type || (movie.media_type === 'tv' ? 'tv' : 'movie');

    const modal = document.getElementById('modal');
    modal.innerHTML = `
      <div class="modal-bg" id="modal-bg">
        <div class="modal-box">

          <div class="modal-top">
            <div class="modal-meta">
              <h2>${title}</h2>
              <div class="modal-tags">
                <span>${year}</span>
                <span>⭐ ${rating}</span>
                <span>${(movie.original_language || '').toUpperCase()}</span>
                <span>${detectedType === 'tv' ? 'TV Show' : 'Movie'}</span>
              </div>
            </div>
            <div class="modal-actions">
              <button class="btn-fav-modal ${isFav ? 'on' : ''}" id="fav-modal-btn">
                ${isFav ? '❤️' : '🤍'} ${isFav ? 'Saved' : 'Save'}
              </button>
              <button class="btn-close-modal" id="modal-close">✕</button>
            </div>
          </div>

          <div class="player-tabs">
            <button class="ptab active" data-tab="trailer">🎬 Trailer</button>
            <button class="ptab" data-tab="stream">▶ Stream</button>
          </div>

          <div class="player-body" id="player-body">
            <div class="p-loading"><div class="spin"></div><p>Loading trailer...</p></div>
          </div>

          <p class="modal-overview">${overview}</p>
        </div>
      </div>
    `;

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    // Load trailer by default
    this.loadTrailer(movie.id, detectedType);

    // Close handlers
    document.getElementById('modal-close').onclick = () => this.close();
    document.getElementById('modal-bg').onclick = (e) => {
      if (e.target.id === 'modal-bg') this.close();
    };
    document.addEventListener('keydown', this._escHandler = (e) => {
      if (e.key === 'Escape') this.close();
    });

    // Tab switching
    document.querySelectorAll('.ptab').forEach(tab => {
      tab.onclick = () => {
        document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        if      (tab.dataset.tab === 'trailer') this.loadTrailer(movie.id, detectedType);
        else if (tab.dataset.tab === 'stream')  this.loadVidsrc();
      };
    });

    // Favorite button
    document.getElementById('fav-modal-btn').onclick = () => {
      const btn = document.getElementById('fav-modal-btn');
      if (Storage.isFavorite(movie.id)) {
        Storage.removeFavorite(movie.id);
        btn.innerHTML = '🤍 Save';
        btn.classList.remove('on');
      } else {
        Storage.addFavorite(movie);
        btn.innerHTML = '❤️ Saved';
        btn.classList.add('on');
      }
      App.renderFavorites();
    };
  },

  // ── TRAILER (YouTube) ────────────────────────────────────
  async loadTrailer(id, type) {
    const body = document.getElementById('player-body');
    body.innerHTML = `<div class="p-loading"><div class="spin"></div><p>Looking for trailer...</p></div>`;

    const key = await API.getTrailer(id, type);
    if (key) {
      body.innerHTML = `
        <div class="yt-wrap">
          <iframe
            src="${API.ytEmbed(key)}"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>`;
    } else {
      body.innerHTML = `
        <div class="p-loading">
          <p style="font-size:2rem">🎬</p>
          <p>No trailer found</p>
        </div>`;
    }
  },

  // ── VIDSRC STREAM ────────────────────────────────────────
  loadVidsrc(lang = 'default') {
    const body = document.getElementById('player-body');
    const id   = this.movie?.id;
    const type = this.movie?.media_type === 'tv' ? 'tv' : 'movie';

    if (!id) {
      body.innerHTML = `<div class="p-loading"><p>❌ Movie ID not found.</p></div>`;
      return;
    }

    const langs = [
      { code: 'default', label: '🌐 Default' },
      { code: 'fr',      label: '🇫🇷 Français' },
      { code: 'en',      label: '🇬🇧 English' },
      { code: 'es',      label: '🇪🇸 Español' },
      { code: 'de',      label: '🇩🇪 Deutsch' },
      { code: 'it',      label: '🇮🇹 Italiano' },
      { code: 'pt',      label: '🇧🇷 Português' },
      { code: 'ar',      label: '🇸🇦 العربية' },
      { code: 'ja',      label: '🇯🇵 日本語' },
    ];

    // multiembed.mov — supports audio language selection natively
    const langParam = lang !== 'default' ? `&lang=${lang}` : '';
    const url = type === 'tv'
      ? `https://multiembed.mov/?video_id=${id}&tmdb=1&tv=1${langParam}`
      : `https://multiembed.mov/?video_id=${id}&tmdb=1${langParam}`;

    body.style.flexDirection = 'column';
    body.style.alignItems    = 'stretch';

    body.innerHTML = `
      <div class="lang-bar">
        ${langs.map(l => `
          <button class="lang-btn ${l.code === lang ? 'active' : ''}" data-lang="${l.code}">
            ${l.label}
          </button>`).join('')}
        <button class="lang-btn fs-btn" id="btn-fullscreen" title="Fullscreen" style="margin-left:auto">⛶ Fullscreen</button>
      </div>
      <iframe
        id="stream-iframe"
        src="${url}"
        style="width:100%;aspect-ratio:16/9;border:none;display:block;"
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        allowfullscreen
        referrerpolicy="no-referrer-when-downgrade"
      ></iframe>`;

    // Fullscreen via native API on the modal itself
    document.getElementById('btn-fullscreen').onclick = () => {
      const btn = document.getElementById('btn-fullscreen');
      
      // If already in fullscreen, exit
      if (document.fullscreenElement) {
        document.exitFullscreen();
        btn.textContent = '⛶ Fullscreen';
        return;
      }

      // Try to go fullscreen on the modal container
      const modal = document.getElementById('modal');
      const req = modal.requestFullscreen 
        || modal.webkitRequestFullscreen 
        || modal.mozRequestFullScreen 
        || modal.msRequestFullscreen;

      if (req) {
        req.call(modal).then(() => {
          btn.textContent = '✕ Exit fullscreen';
        }).catch(err => {
          // requestFullscreen failed — fallback to CSS expand
          console.warn('requestFullscreen failed:', err);
          const box = document.querySelector('.modal-box');
          const bg  = document.querySelector('.modal-bg');
          box.classList.toggle('modal-fullscreen');
          bg.classList.toggle('modal-bg-fullscreen');
          btn.textContent = box.classList.contains('modal-fullscreen') ? '✕ Exit' : '⛶ Fullscreen';
        });
      }
    };

    // Update button text when user exits fullscreen via Escape key
    document.addEventListener('fullscreenchange', () => {
      const btn = document.getElementById('btn-fullscreen');
      if (btn && !document.fullscreenElement) {
        btn.textContent = '⛶ Fullscreen';
      }
    });

    body.querySelectorAll('.lang-btn').forEach(btn => {
      btn.onclick = () => {
        body.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.loadVidsrc(btn.dataset.lang);
      };
    });
  },


  // ── CLOSE ────────────────────────────────────────────────
  close() {
    document.getElementById('modal').style.display = 'none';
    document.getElementById('modal').innerHTML = '';
    document.body.style.overflow = '';
    document.removeEventListener('keydown', this._escHandler);
  }
};