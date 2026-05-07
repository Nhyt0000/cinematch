// ============================================================
// quiz.js — Simple 4-step preference quiz
// ============================================================

const STEPS = [
  {
    id: 'genre',
    question: "What are you in the mood for?",
    options: [
      { value: 'action',      label: 'Action',      emoji: '💥' },
      { value: 'comedy',      label: 'Comedy',      emoji: '😂' },
      { value: 'horror',      label: 'Horror',      emoji: '👻' },
      { value: 'romance',     label: 'Romance',     emoji: '💕' },
      { value: 'scifi',       label: 'Sci-Fi',      emoji: '🚀' },
      { value: 'thriller',    label: 'Thriller',    emoji: '🔪' },
      { value: 'drama',       label: 'Drama',       emoji: '🎭' },
      { value: 'crime',       label: 'Crime',       emoji: '🕵️' },
      { value: 'animation',   label: 'Animation',   emoji: '🎨' },
      { value: 'documentary', label: 'Documentary', emoji: '🎙️' },
    ]
  },
  {
    id: 'type',
    question: "Movie or TV show?",
    options: [
      { value: 'movie', label: 'Movie',   emoji: '🎬' },
      { value: 'tv',    label: 'TV Show', emoji: '📺' },
    ]
  },
  {
    id: 'era',
    question: "Any preference on era?",
    options: [
      { value: 'new',     label: 'Recent (last 3 years)', emoji: '🆕' },
      { value: 'classic', label: 'Classic (15+ years old)', emoji: '⭐' },
      { value: 'any',     label: 'Doesn\'t matter',        emoji: '🎲' },
    ]
  },
  {
    id: 'rating',
    question: "How picky are you?",
    options: [
      { value: 'top',  label: 'Top rated only (7.5+)', emoji: '🏆' },
      { value: 'any',  label: 'Show me everything',    emoji: '🎯' },
    ]
  }
];

const Quiz = {
  step: 0,
  answers: {},
  onDone: null,

  init(onDone) {
    this.step = 0;
    this.answers = {};
    this.onDone = onDone;
    this.render();
  },

  render() {
    const el = document.getElementById('quiz-overlay');
    el.innerHTML = '';

    // Logo
    const logo = document.createElement('div');
    logo.className = 'quiz-logo';
    logo.innerHTML = 'CINE<span>MATCH</span>';
    el.appendChild(logo);

    // Progress dots
    const dots = document.createElement('div');
    dots.className = 'quiz-dots';
    dots.innerHTML = STEPS.map((_, i) =>
      `<div class="dot ${i < this.step ? 'done' : ''} ${i === this.step ? 'active' : ''}"></div>`
    ).join('');
    el.appendChild(dots);

    if (this.step >= STEPS.length) {
      this.renderSummary(el);
      return;
    }

    const s = STEPS[this.step];
    const card = document.createElement('div');
    card.className = 'quiz-card';
    card.innerHTML = `<h2>${s.question}</h2>`;
    el.appendChild(card);

    const grid = document.createElement('div');
    grid.className = `quiz-opts ${s.options.length === 2 ? 'two-col' : 'multi-col'}`;

    s.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'quiz-opt';
      btn.innerHTML = `<span>${opt.emoji}</span><strong>${opt.label}</strong>`;
      btn.onclick = () => {
        this.answers[s.id] = opt.value;
        document.querySelectorAll('.quiz-opt').forEach(b => b.classList.remove('sel'));
        btn.classList.add('sel');
        setTimeout(() => { this.step++; this.render(); }, 350);
      };
      grid.appendChild(btn);
    });

    card.appendChild(grid);

    // animate in
    requestAnimationFrame(() => card.classList.add('show'));
  },

  renderSummary(el) {
    const card = document.createElement('div');
    card.className = 'quiz-card';
    card.innerHTML = `
      <h2>Perfect! Here's what we're looking for:</h2>
      <div class="recap">
        ${Object.entries(this.answers).map(([k, v]) => {
          const step = STEPS.find(s => s.id === k);
          const opt = step?.options.find(o => o.value === v);
          return `<span class="recap-tag">${opt?.emoji} ${opt?.label}</span>`;
        }).join('')}
      </div>
      <button class="btn-find" id="quiz-go">Find my matches →</button>
    `;
    el.appendChild(card);
    requestAnimationFrame(() => card.classList.add('show'));

    document.getElementById('quiz-go').onclick = () => {
      Storage.savePrefs(this.answers);
      Storage.setQuizDone(true);
      this.onDone(this.answers);
    };
  }
};
