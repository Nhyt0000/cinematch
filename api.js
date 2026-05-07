const TMDB_KEY = '63e7ac167119cbaf9ea9ab34f1189aed';
const BASE = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/w500';
const IMG_BIG = 'https://image.tmdb.org/t/p/w1280';

// TMDB genre IDs
const GENRES = {
  action:    28,
  comedy:    35,
  horror:    27,
  romance:   10749,
  scifi:     878,
  thriller:  53,
  animation: 16,
  drama:     18,
  crime:     80,
  documentary: 99,
  fantasy:   14,
  mystery:   9648,
};

const API = {
  async get(path, params = {}) {
    const url = new URL(`${BASE}${path}`);
    url.searchParams.set('api_key', TMDB_KEY);
    url.searchParams.set('language', 'en-US');
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      return await res.json();
    } catch(e) {
      console.error('API error:', e);
      return null;
    }
  },

  // Fetch movies/shows with filters
  async discover(prefs) {
    const type = prefs.type === 'tv' ? 'tv' : 'movie';
    const params = {
      sort_by: 'popularity.desc',
      include_adult: false,
      'vote_count.gte': 50,
    };

    // Genre filter
    if (prefs.genre && GENRES[prefs.genre]) {
      params.with_genres = GENRES[prefs.genre];
    }

    // Year filter
    const now = new Date().getFullYear();
    if (prefs.era === 'new') {
      params[type === 'movie' ? 'primary_release_date.gte' : 'first_air_date.gte'] = `${now - 3}-01-01`;
    } else if (prefs.era === 'classic') {
      params[type === 'movie' ? 'primary_release_date.lte' : 'first_air_date.lte'] = `${now - 15}-12-31`;
    }

    // Rating filter
    if (prefs.rating === 'top') {
      params['vote_average.gte'] = 7.5;
      params['vote_count.gte'] = 200;
    }

    const data = await this.get(`/discover/${type}`, params);
    return data ? data.results.slice(0, 20) : [];
  },

  async trending() {
    const data = await this.get('/trending/all/week');
    return data ? data.results.slice(0, 20) : [];
  },

  async search(query) {
    const data = await this.get('/search/multi', { query });
    if (!data) return [];
    return data.results.filter(r => r.media_type !== 'person' && (r.poster_path || r.backdrop_path));
  },

  async getTrailer(id, type = 'movie') {
    const data = await this.get(`/${type}/${id}/videos`);
    if (!data) return null;
    const t = data.results.find(v => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'));
    return t ? t.key : null;
  },

  async getDetails(id, type = 'movie') {
    return await this.get(`/${type}/${id}`);
  },

  poster(path) {
    return path ? IMG + path : `https://placehold.co/300x450/111/444?text=No+Image`;
  },
  backdrop(path) {
    return path ? IMG_BIG + path : '';
  },
  ytEmbed(key) {
    return `https://www.youtube.com/embed/${key}?autoplay=1&rel=0`;
  }
};
