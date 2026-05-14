/**
 * DEE FLIX — app.js
 * API : The Movie Database (TMDb)
 * Obtenez une clé gratuite : https://www.themoviedb.org/settings/api
 */

const API_KEY = '87134e804ed6823daaf92437c7a5c727'; // ← Remplacez par votre clé TMDb

const BASE      = 'https://api.themoviedb.org/3';
const IMG_W500  = 'https://image.tmdb.org/t/p/w500';
const IMG_W1280 = 'https://image.tmdb.org/t/p/w1280';
const IMG_W92   = 'https://image.tmdb.org/t/p/w92';

const FALLBACK_POSTER = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750"><rect fill="#1e1e1e" width="500" height="750"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#555" font-family="sans-serif" font-size="22">Pas d\'affiche</text></svg>'
);

/* ── State ── */
let state = {
  query: '',
  genre: '',
  sort: 'popularity.desc',
  page: 1,
  totalPages: 1,
};

/* ── DOM ── */
const grid        = document.getElementById('movie-grid');
const searchInput = document.getElementById('movie-search');
const sortSelect  = document.getElementById('sort-select');
const pagination  = document.getElementById('pagination');
const catalogTitle= document.getElementById('catalog-title');
const overlay     = document.getElementById('modal-overlay');
const modalClose  = document.getElementById('modal-close');

/* ── API helper ── */
async function tmdb(path, params = {}) {
  if (!API_KEY || API_KEY === 'VOTRE_CLE_API_ICI') {
    throw new Error('Clé API manquante — ajoutez votre clé TMDb dans app.js (constante API_KEY)');
  }
  const url = new URL(BASE + path);
  url.searchParams.set('api_key', API_KEY);
  url.searchParams.set('language', 'fr-FR');
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString());
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.status_message || `Erreur HTTP ${res.status}`);
  }
  return res.json();
}

/* ── Utilities ── */
function escape(s) {
  const d = document.createElement('div');
  d.textContent = s ?? '';
  return d.innerHTML;
}

function poster(path, size = IMG_W500) {
  return path ? size + path : FALLBACK_POSTER;
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
}

function formatMoney(n) {
  if (!n || n === 0) return '—';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

/* ── Hero Banner ── */
async function loadHero() {
  try {
    const data = await tmdb('/movie/now_playing', { page: 1 });
    const picks = data.results.filter(m => m.backdrop_path && m.overview);
    if (!picks.length) return;
    const movie = picks[Math.floor(Math.random() * Math.min(picks.length, 5))];

    document.getElementById('hero-bg').style.backgroundImage = `url(${poster(movie.backdrop_path, IMG_W1280)})`;
    document.getElementById('hero-title').textContent = movie.title || movie.original_title;
    document.getElementById('hero-overview').textContent = movie.overview;

    const meta = document.getElementById('hero-meta');
    meta.innerHTML = `
      <span class="star">★</span>
      <span class="score">${movie.vote_average?.toFixed(1) ?? '—'}</span>
      <span>${movie.release_date ? new Date(movie.release_date).getFullYear() : '—'}</span>
    `;

    document.getElementById('hero-btn').onclick = () => openModal(movie.id);
  } catch (_) { /* héro silencieux */ }
}

/* ── Movie Grid ── */
async function loadMovies() {
  grid.innerHTML = '<p class="msg">Chargement…</p>';
  pagination.innerHTML = '';

  try {
    let data;
    if (state.query.trim()) {
      data = await tmdb('/search/movie', { query: state.query, page: state.page, include_adult: false });
      catalogTitle.textContent = `Résultats pour « ${state.query} »`;
    } else {
      data = await tmdb('/discover/movie', {
        sort_by: state.sort,
        with_genres: state.genre,
        page: state.page,
        'vote_count.gte': 100,
      });
      catalogTitle.textContent = state.genre ? 'Films par genre' : 'Films populaires';
    }

    state.totalPages = Math.min(data.total_pages || 1, 20);

    if (!data.results?.length) {
      grid.innerHTML = '<p class="msg">Aucun film trouvé.</p>';
      return;
    }

    renderCards(data.results);
    renderPagination();
  } catch (e) {
    grid.innerHTML = `<p class="msg" style="color:#ef5350">${escape(e.message)}</p>`;
  }
}

function renderCards(movies) {
  grid.innerHTML = '';
  const frag = document.createDocumentFragment();

  for (const m of movies) {
    const title  = m.title || m.original_title || 'Sans titre';
    const rating = typeof m.vote_average === 'number' ? m.vote_average.toFixed(1) : '—';
    const year   = m.release_date ? new Date(m.release_date).getFullYear() : '—';

    const card = document.createElement('div');
    card.className = 'card';
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Voir les détails de ${title}`);
    card.innerHTML = `
      <img class="card-poster" src="${poster(m.poster_path)}" alt="${escape(title)}" loading="lazy" width="300" height="450">
      <div class="card-info">
        <p class="card-title">${escape(title)}</p>
        <div class="card-bottom">
          <span class="card-rating">★ ${escape(rating)}</span>
          <span class="card-year">${year}</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => openModal(m.id));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter') openModal(m.id); });
    frag.appendChild(card);
  }
  grid.appendChild(frag);
}

/* ── Pagination ── */
function renderPagination() {
  pagination.innerHTML = '';
  const p = state.page;
  const total = state.totalPages;
  if (total <= 1) return;

  const pages = [];
  if (p > 1) pages.push({ label: '← Précédent', val: p - 1 });
  const start = Math.max(1, p - 2);
  const end   = Math.min(total, p + 2);
  for (let i = start; i <= end; i++) pages.push({ label: String(i), val: i, active: i === p });
  if (p < total) pages.push({ label: 'Suivant →', val: p + 1 });

  for (const { label, val, active } of pages) {
    const btn = document.createElement('button');
    btn.className = 'page-btn' + (active ? ' active' : '');
    btn.textContent = label;
    btn.addEventListener('click', () => {
      state.page = val;
      loadMovies();
      window.scrollTo({ top: document.querySelector('.catalog').offsetTop - 80, behavior: 'smooth' });
    });
    pagination.appendChild(btn);
  }
}

/* ── Modal détail ── */
async function openModal(id) {
  overlay.removeAttribute('hidden');
  document.body.style.overflow = 'hidden';

  // Reset
  document.getElementById('modal-backdrop').style.backgroundImage = '';
  document.getElementById('modal-poster').src = FALLBACK_POSTER;
  document.getElementById('modal-title').textContent = 'Chargement…';
  document.getElementById('modal-tagline').textContent = '';
  document.getElementById('modal-tags').innerHTML = '';
  document.getElementById('modal-overview').textContent = '';
  document.getElementById('modal-details').innerHTML = '';
  document.getElementById('modal-cast').innerHTML = '';
  document.getElementById('modal-trailer').innerHTML = '';
  document.getElementById('modal-score').textContent = '';

  try {
    const [detail, credits, videos] = await Promise.all([
      tmdb(`/movie/${id}`, { append_to_response: 'release_dates' }),
      tmdb(`/movie/${id}/credits`),
      tmdb(`/movie/${id}/videos`),
    ]);

    // Backdrop
    if (detail.backdrop_path) {
      document.getElementById('modal-backdrop').style.backgroundImage = `url(${poster(detail.backdrop_path, IMG_W1280)})`;
    }

    // Poster
    const posterEl = document.getElementById('modal-poster');
    posterEl.src = poster(detail.poster_path);
    posterEl.alt = detail.title;

    // Score
    document.getElementById('modal-score').textContent = `★ ${detail.vote_average?.toFixed(1) ?? '—'}`;

    // Textes
    document.getElementById('modal-tagline').textContent = detail.tagline || '';
    document.getElementById('modal-title').textContent = detail.title || detail.original_title;
    document.getElementById('modal-overview').textContent = detail.overview || 'Pas de synopsis disponible.';

    // Tags genres
    const tagsEl = document.getElementById('modal-tags');
    tagsEl.innerHTML = '';
    (detail.genres || []).forEach(g => {
      const span = document.createElement('span');
      span.className = 'tag';
      span.textContent = g.name;
      tagsEl.appendChild(span);
    });

    // Détails
    document.getElementById('modal-details').innerHTML = `
      <div class="detail-item"><label>Date de sortie</label><span>${formatDate(detail.release_date)}</span></div>
      <div class="detail-item"><label>Durée</label><span>${detail.runtime ? detail.runtime + ' min' : '—'}</span></div>
      <div class="detail-item"><label>Budget</label><span>${formatMoney(detail.budget)}</span></div>
      <div class="detail-item"><label>Recettes</label><span>${formatMoney(detail.revenue)}</span></div>
      <div class="detail-item"><label>Pays</label><span>${(detail.production_countries || []).map(c => c.iso_3166_1).join(', ') || '—'}</span></div>
      <div class="detail-item"><label>Votes</label><span>${(detail.vote_count || 0).toLocaleString('fr-FR')}</span></div>
    `;

    // Casting
    const castEl = document.getElementById('modal-cast');
    const topCast = (credits.cast || []).slice(0, 8);
    if (topCast.length) {
      castEl.innerHTML = '<h4>Casting</h4>';
      const grid = document.createElement('div');
      grid.className = 'cast-grid';
      for (const actor of topCast) {
        const div = document.createElement('div');
        div.className = 'cast-card';
        const imgSrc = actor.profile_path ? IMG_W92 + actor.profile_path : FALLBACK_POSTER;
        div.innerHTML = `
          <img class="cast-photo" src="${imgSrc}" alt="${escape(actor.name)}" loading="lazy" width="60" height="60">
          <p class="cast-name">${escape(actor.name)}</p>
        `;
        grid.appendChild(div);
      }
      castEl.appendChild(grid);
    }

    // Bande-annonce
    const trailerEl = document.getElementById('modal-trailer');
    const trailers = (videos.results || []).filter(v => v.site === 'YouTube' && v.type === 'Trailer');
    if (trailers.length) {
      const key = trailers[0].key;
      trailerEl.innerHTML = `
        <h4>Bande-annonce</h4>
        <iframe class="trailer-embed"
          src="https://www.youtube.com/embed/${key}?rel=0"
          title="Bande-annonce"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen></iframe>
      `;
    } else {
      trailerEl.innerHTML = '';
    }

  } catch (e) {
    document.getElementById('modal-title').textContent = 'Erreur';
    document.getElementById('modal-overview').textContent = e.message;
  }
}

function closeModal() {
  overlay.setAttribute('hidden', '');
  document.body.style.overflow = '';
}

/* ── Events ── */
modalClose.addEventListener('click', closeModal);
overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

sortSelect.addEventListener('change', () => {
  state.sort = sortSelect.value;
  state.page = 1;
  loadMovies();
});

document.getElementById('genre-nav').addEventListener('click', (e) => {
  const btn = e.target.closest('.genre-btn');
  if (!btn) return;
  document.querySelectorAll('.genre-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.genre = btn.dataset.genre;
  state.query = '';
  state.page = 1;
  searchInput.value = '';
  loadMovies();
});

let debounce = null;
searchInput.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => {
    state.query = searchInput.value.trim();
    state.page = 1;
    loadMovies();
  }, 350);
});

searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    clearTimeout(debounce);
    state.query = searchInput.value.trim();
    state.page = 1;
    loadMovies();
  }
});

/* ── Init ── */
loadHero();
loadMovies();
