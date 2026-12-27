const appRoot = document.querySelector('#app');
const toastRegion = document.querySelector('#toast-region');
const continentNames = {
  Africa: 'África', America: 'América', Asia: 'Asia', Europe: 'Europa', Oceania: 'Oceanía',
};
const modeNames = {
  'guess-country': 'Adivina el país',
  'guess-capital': 'Adivina la capital',
  'guess-symbol': 'Adivina el símbolo',
  'guess-element': 'Adivina el elemento',
};
const iconPaths = {
  compass: '<circle cx="12" cy="12" r="9.3"/><path d="m15.8 8.2-2.7 5-5 2.7 2.7-5 5-2.7Z"/><path d="M12 2.7v2M12 19.3v2M2.7 12h2m14.6 0h2"/>',
  globe: '<circle cx="12" cy="12" r="9.2"/><path d="M3 12h18M12 2.8c2.3 2.4 3.4 5.5 3.4 9.2s-1.1 6.8-3.4 9.2c-2.3-2.4-3.4-5.5-3.4-9.2S9.7 5.2 12 2.8Z"/><path d="M5.2 6.5h13.6M5.2 17.5h13.6"/>',
  brain: '<path d="M12 4.1c-1.7-2-4.9-1.2-5.4 1.4-2.4.2-3.6 2.8-2.3 4.6-2 1.7-1 5 1.6 5.4.5 2.5 3.8 3.3 5.5 1.4V4.1Z" fill="#e58b51"/><path d="M12 4.1c1.7-2 4.9-1.2 5.4 1.4 2.4.2 3.6 2.8 2.3 4.6 2 1.7 1 5-1.6 5.4-.5 2.5-3.8 3.3-5.5 1.4V4.1Z" fill="#c3a55b"/><path d="M9 6.2c-.3 1.3 0 2.3 1.3 3M6.6 10.2c1.3-.4 2.4-.1 3.2 1M7.2 14.6c1.3-.8 2.5-.7 3.6.3M15 6.2c.3 1.3 0 2.3-1.3 3M17.4 10.2c-1.3-.4-2.4-.1-3.2 1M16.8 14.6c-1.3-.8-2.5-.7-3.6.3"/><circle cx="12" cy="10.8" r="1.7" fill="#f5f4ed"/><circle cx="12" cy="10.8" r=".7" fill="#2f7864"/><circle cx="8.7" cy="7.8" r="1" fill="#dbe7cf"/><circle cx="15.3" cy="7.8" r="1" fill="#f5f4ed"/><circle cx="8.7" cy="14" r="1" fill="#6fa37b"/><circle cx="15.3" cy="14" r="1" fill="#e58b51"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/><path d="M17 6h3v3"/>',
  bookmark: '<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9m-3 3 3 3m-6 0 3 3"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  logout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5m7 7-7-7 7-7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m18 6-12 12M6 6l12 12"/>',
  star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  spark: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
};

const state = {
  user: null,
  page: 'home',
  authMode: 'login',
  datasets: [],
  dataset: 'capitales',
  setup: { mode: 'guess-capital', count: '10', continent: 'all', difficulty: 'easy', showAtomicNumber: false, studyMode: false, timer: false },
  game: null,
  statsMode: 'guess-country',
  studyDataset: 'capitales',
  studyMode: 'guess-capital',
  studyContinent: 'all',
  stats: null,
  markedItems: [],
  adminUsers: [],
  adminSelected: null,
  adminDetail: null,
  adminTempPassword: '',
  menuOpen: false,
};

function icon(name, className = '') {
  return `<svg class="ui-icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] ?? iconPaths.spark}</svg>`;
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function flag(code, className = 'table-flag', alt = '') {
  if (!code) return '';
  return `<img class="${className}" src="/flags/${escapeHtml(code.toLowerCase())}.svg?v=2" alt="${escapeHtml(alt)}" loading="lazy">`;
}

function dateLabel(value, withTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', withTime
    ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function continentLabel(continent) {
  return continentNames[continent] ?? 'Todo el mundo';
}

function showToast(message, type = '') {
  const element = document.createElement('div');
  element.className = `toast ${type}`;
  element.textContent = message;
  toastRegion.append(element);
  window.setTimeout(() => element.remove(), 4200);
}

class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers ?? {});
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  const response = await fetch(path, {
    ...options,
    headers,
    credentials: 'same-origin',
    body: options.body && !(options.body instanceof FormData) ? JSON.stringify(options.body) : options.body,
  });
  const payload = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !path.includes('/auth/login') && !path.includes('/auth/register')) {
      stopTimer();
      state.user = null;
      state.page = 'auth';
      render();
    }
    throw new ApiError(payload.error ?? 'No se pudo completar la petición.', response.status, payload);
  }
  return payload;
}

function appFooter() {
  return `<footer class="app-footer"><span>Juegos para memorizar · Aprende conectando ideas.</span><span>Datos: <a href="https://es.wikipedia.org/wiki/Anexo:Pa%C3%ADses" target="_blank" rel="noreferrer">Wikipedia en español</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>) · Códigos: <a href="https://github.com/mledoze/countries" target="_blank" rel="noreferrer">mledoze/countries</a> (<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL 1.0</a>)</span></footer>`;
}

function launchPerfectGameConfetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const existing = document.querySelector('.confetti-layer');
  if (existing) existing.remove();

  const layer = document.createElement('div');
  layer.className = 'confetti-layer';
  layer.setAttribute('aria-hidden', 'true');

  const colors = ['#c3a55b', '#e58b51', '#6fa37b', '#dbe7cf', '#f6efe0'];
  const pieceCount = window.innerWidth < 600 ? 60 : 100;

  for (let index = 0; index < pieceCount; index += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.setProperty('--confetti-color', colors[index % colors.length]);
    piece.style.setProperty('--confetti-left', `${Math.random() * 100}%`);
    piece.style.setProperty('--confetti-delay', `${Math.random() * 0.55}s`);
    piece.style.setProperty('--confetti-duration', `${2.6 + Math.random() * 1.8}s`);
    piece.style.setProperty('--confetti-drift', `${-90 + Math.random() * 180}px`);
    piece.style.setProperty('--confetti-spin', `${360 + Math.random() * 900}deg`);
    piece.style.setProperty('--confetti-size', `${6 + Math.random() * 7}px`);
    layer.append(piece);
  }

  document.body.append(layer);
  window.setTimeout(() => layer.remove(), 5000);
}

function authView() {
  const registering = state.authMode === 'register';
  return `<section class="auth-layout">
    <div class="auth-story">
      <a class="brand-lockup" href="#" aria-label="Juegos para memorizar, inicio">
        <span class="brand-emblem">${icon('brain')}</span>
        <span><span class="brand-name">Juegos para memorizar</span><span class="brand-caption">Aprende jugando</span></span>
      </a>
      <div class="eyebrow">Un mundo de conexiones</div>
      <h1>Aprende jugando.<br><em>Una pregunta</em><br>a la vez.</h1>
      <p class="auth-lede">Pon a prueba lo que sabes, guarda lo que te cuesta y construye tu propio mapa de aprendizaje.</p>
      <div class="auth-coordinate"><span class="coordinate-line"></span><span>40° 25′ N &nbsp;·&nbsp; 3° 42′ O</span></div>
    </div>
    <section class="auth-card" aria-labelledby="auth-title">
      <h2 id="auth-title">${registering ? 'Crea tu cuenta' : 'Qué bueno verte'}</h2>
      <p class="muted-copy">${registering ? 'Guarda tu progreso y vuelve cuando quieras.' : 'Entra para continuar tu viaje por el conocimiento.'}</p>
      <div class="auth-switch" role="tablist" aria-label="Acceso o registro">
        <button type="button" class="${!registering ? 'active' : ''}" data-action="auth-mode" data-mode="login" role="tab" aria-selected="${!registering}">Iniciar sesión</button>
        <button type="button" class="${registering ? 'active' : ''}" data-action="auth-mode" data-mode="register" role="tab" aria-selected="${registering}">Crear cuenta</button>
      </div>
      <form class="form-stack" id="auth-form">
        <label class="field-label">Nombre de usuario
          <input class="text-input" name="username" type="text" autocomplete="${registering ? 'username' : 'username'}" minlength="3" maxlength="30" pattern="[A-Za-z0-9._-]{3,30}" required placeholder="Por ejemplo, atlas_7">
          <span class="form-help">3–30 caracteres: letras, números, punto, guion o guion bajo.</span>
        </label>
        <label class="field-label">Contraseña
          <input class="text-input" name="password" type="password" autocomplete="${registering ? 'new-password' : 'current-password'}" minlength="8" maxlength="72" required placeholder="Al menos 8 caracteres">
        </label>
        <p class="form-error" id="auth-error" role="alert"></p>
        <button class="button button-primary button-wide" type="submit">${registering ? 'Crear cuenta' : 'Entrar'} ${icon('arrow')}</button>
      </form>
      <p class="small-text muted" style="margin:18px 0 0">La contraseña se guarda protegida y nunca se muestra.</p>
    </section>
  </section>`;
}

function navLink(view, label, active, iconName = null) {
  return `<button type="button" class="nav-link ${active === view ? 'active' : ''}" data-action="navigate" data-view="${view}">${iconName ? icon(iconName) : ''}${label}</button>`;
}

function shell(content, active = state.page) {
  const admin = state.user?.role === 'admin';
  const initial = escapeHtml(state.user?.username?.slice(0, 1) ?? 'U');
  const username = escapeHtml(state.user?.username ?? '');
  const mainLinks = [
    navLink('home', 'Inicio', active),
    navLink('stats', 'Estadísticas', active, 'chart'),
    navLink('study', 'Marcadas', active, 'bookmark'),
  ].join('');
  const mobileLinks = `${mainLinks}${navLink('password', 'Cambiar contraseña', active, 'key')}${admin ? navLink('admin', 'Administración', active, 'users') : ''}<button type="button" class="nav-link" data-action="logout">${icon('logout')} Cerrar sesión</button>`;
  return `<header class="site-header">
    <a class="brand-lockup" href="#" data-action="navigate" data-view="home" aria-label="Juegos para memorizar, inicio">
      <span class="brand-emblem">${icon('brain')}</span>
      <span><span class="brand-name">Juegos para memorizar</span><span class="brand-caption">Aprende jugando</span></span>
    </a>
    <nav class="nav-links" aria-label="Navegación principal">${mainLinks}</nav>
    <div class="header-user">
      <div class="user-chip"><span class="user-avatar">${initial}</span><span class="user-name">${username}</span></div>
      <button type="button" class="icon-button header-menu-button" data-action="toggle-mobile-menu" aria-label="Abrir menú">☰</button>
      <button type="button" class="icon-button desktop-account-button" data-action="toggle-account-menu" aria-label="Menú de cuenta" aria-expanded="${state.menuOpen}">⌄</button>
      ${state.menuOpen ? `<div class="account-popover">${navLink('password', 'Cambiar contraseña', active, 'key')}${admin ? navLink('admin', 'Administración', active, 'users') : ''}<button type="button" class="nav-link" data-action="logout">${icon('logout')} Cerrar sesión</button></div>` : ''}
    </div>
    <nav class="mobile-nav ${state.menuOpen ? 'open' : ''}" aria-label="Menú móvil">${mobileLinks}</nav>
  </header>
  <main class="page-content">${content}</main>
  ${appFooter()}`;
}

function homeView() {
  const datasetCount = state.datasets.length;
  if (!datasetCount) return shell('<div class="empty-state"><h3>No hay conjuntos disponibles</h3></div>');
  const datasetCards = state.datasets.map((dataset) => `<article class="dataset-card">
      <div class="dataset-copy">
        <div class="dataset-icon">${icon(dataset.icon === 'flask' ? 'brain' : 'globe')}</div>
        <div><h3>${escapeHtml(dataset.name)}</h3><p>${escapeHtml(dataset.description)}</p><div class="dataset-meta" style="margin-top:12px"><span>${dataset.itemCount} elementos</span><span class="meta-dot"></span><span>${dataset.modes.length} modos de juego</span></div></div>
      </div>
      <button type="button" class="button button-primary" data-action="open-dataset" data-dataset="${escapeHtml(dataset.slug)}">Explorar ${icon('arrow')}</button>
    </article>`).join('');
  return shell(`<section class="home-hero">
      <div class="home-hero-copy">
        <div class="eyebrow">Tu colección personal</div>
        <h1>Hola, ${escapeHtml(state.user.username)}.</h1>
        <p>Un poco de curiosidad cada día puede llevarte muy lejos. ¿Qué te gustaría explorar ahora?</p>
      </div>
      <div class="hero-ornament" aria-hidden="true">${icon('brain')}</div>
    </section>
    <div class="section-heading"><h2>Elige un conjunto</h2><p>Más colecciones llegarán pronto</p></div>
    <div class="dataset-grid">${datasetCards}</div>
    <div class="home-shortcuts">
      <button type="button" class="shortcut-card" data-action="navigate" data-view="stats"><span class="shortcut-icon">${icon('chart')}</span><span><strong>Tu progreso</strong><span>Estadísticas por modo</span></span></button>
      <button type="button" class="shortcut-card" data-action="navigate" data-view="study"><span class="shortcut-icon">${icon('bookmark')}</span><span><strong>Modo estudio</strong><span>Practica lo que te cuesta</span></span></button>
      <button type="button" class="shortcut-card" data-action="navigate" data-view="password"><span class="shortcut-icon">${icon('key')}</span><span><strong>Tu cuenta</strong><span>Cambia tu contraseña</span></span></button>
    </div>`);
}

function countChoice(value, label, selected) {
  return `<label class="choice-pill"><input type="radio" name="count" value="${value}" ${selected === value ? 'checked' : ''}><span>${label}</span></label>`;
}

function continentChoices(selected) {
  const values = [['all', 'Todo el mundo'], ...Object.entries(continentNames)];
  return values.map(([value, label]) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${label}</option>`).join('');
}

function setupView() {
  const setup = state.setup;
  const modeName = modeNames[setup.mode];
  const markedCount = state.currentStudyCount ?? 0;
  const dataset = state.datasets.find((item) => item.slug === state.dataset);
  const allCount = dataset?.itemCount ?? 0;
  const baseAvailableCount = state.dataset === 'elementos-quimicos'
    ? (setup.difficulty === 'hard' ? 118 : 73)
    : allCount;
  const availableCount = setup.studyMode ? markedCount : baseAvailableCount;
  const actualCount = setup.count === 'all' ? availableCount : Math.min(Number(setup.count), availableCount);
  const countSummary = setup.count !== 'all' && actualCount < Number(setup.count)
    ? `${actualCount} disponibles (límite ${setup.count})`
    : `${actualCount}`;
  const modeCards = (dataset?.modes ?? []).map((mode) => {
    const isSelected = setup.mode === mode.id;
    const isSymbol = mode.id === 'guess-symbol';
    const isElement = mode.id === 'guess-element';
    const iconName = isSymbol ? 'brain' : isElement ? 'spark' : mode.id === 'guess-capital' ? 'globe' : 'compass';
    const description = isSymbol
      ? 'Ves el nombre del elemento y eliges su símbolo.'
      : isElement
        ? 'Ves el símbolo y eliges el elemento.'
        : mode.prompt === 'capital'
          ? 'Ves una capital y eliges el país correcto.'
          : 'Ves un país y eliges su capital.';
    return `<button type="button" class="mode-card ${isSelected ? 'selected' : ''}" data-action="select-mode" data-mode="${escapeHtml(mode.id)}">
      <span class="mode-icon">${icon(iconName)}</span><strong>${escapeHtml(mode.label)}</strong><span>${description}</span>
    </button>`;
  }).join('');
  return shell(`<div class="page-heading">
      <div><div class="eyebrow">${escapeHtml(dataset?.name ?? 'Conjunto')}</div><h1>Prepara tu partida</h1><p>Elige cómo quieres poner a prueba tu memoria. Podrás guardar cualquier pregunta para estudiarla después.</p></div>
      <button type="button" class="button" data-action="navigate" data-view="home">${icon('back')} Volver</button>
    </div>
    <form id="game-setup-form" class="setup-layout">
      <div>
        <section class="panel">
          <h2>Elige el modo</h2><p class="panel-intro">¿Qué relación quieres practicar?</p>
          <div class="mode-grid">${modeCards}</div>
        </section>
        <section class="panel">
          <h2>Alcance de la partida</h2><p class="panel-intro">${state.dataset === 'elementos-quimicos' ? 'Ajusta el número de preguntas y las propiedades químicas.' : 'Ajusta el número de preguntas y el área geográfica.'}</p>
          <div class="setup-options">
            <div><div class="field-label" style="margin-bottom:10px">Número de preguntas</div><div class="choice-group">${countChoice('10', '10', setup.count)}${countChoice('20', '20', setup.count)}${state.dataset === 'elementos-quimicos' ? countChoice('50', '50', setup.count) : ''}${countChoice('all', 'Todas', setup.count)}</div></div>
            ${state.dataset === 'elementos-quimicos' ? `
              <label class="field-label">Dificultad
                <select class="select-input" name="difficulty">
                  <option value="easy" ${setup.difficulty === 'easy' ? 'selected' : ''}>Fácil · elementos básicos</option>
                  <option value="hard" ${setup.difficulty === 'hard' ? 'selected' : ''}>Difícil · los 118 elementos</option>
                </select>
              </label>
              <div class="toggle-row"><div class="toggle-copy"><strong>Número atómico</strong><span>Muestra el número atómico junto a la pregunta.</span></div><label class="switch"><input type="checkbox" name="showAtomicNumber" ${setup.showAtomicNumber ? 'checked' : ''}><span></span><span class="sr-only">Mostrar número atómico</span></label></div>
            ` : `
              <label class="field-label">Continente
                <select class="select-input" name="continent">${continentChoices(setup.continent)}</select>
              </label>
            `}
            <div class="toggle-row"><div class="toggle-copy"><strong>Modo estudio</strong><span>Usa solo las preguntas guardadas para este modo.</span></div><label class="switch"><input type="checkbox" name="studyMode" ${setup.studyMode ? 'checked' : ''}><span></span><span class="sr-only">Activar modo estudio</span></label></div>
          </div>
        </section>
        <section class="panel">
          <h2>Tu ritmo</h2><p class="panel-intro">Practica sin presión o añade un pequeño reto.</p>
          <div class="toggle-row"><div class="toggle-copy"><strong>Temporizador</strong><span>10 segundos por pregunta. El tiempo agotado cuenta como fallo.</span></div><label class="switch"><input type="checkbox" name="timer" ${setup.timer ? 'checked' : ''}><span></span><span class="sr-only">Activar temporizador</span></label></div>
        </section>
      </div>
      <aside class="panel setup-summary">
        <div class="eyebrow">Resumen</div><h2>${escapeHtml(modeName)}</h2><p>${setup.studyMode ? 'Solo aparecerán las preguntas que tienes guardadas para este modo.' : 'Opciones aleatorias de todo el conjunto, sin repetir preguntas en una partida.'}</p>
        <div class="summary-rule"></div>
        <dl class="summary-details">
          <div class="summary-detail"><dt>Preguntas</dt><dd>${setup.count === 'all' ? `Todas · ${actualCount}` : countSummary}</dd></div>
          <div class="summary-detail"><dt>Zona</dt><dd>${state.dataset === 'elementos-quimicos'
            ? escapeHtml(setup.difficulty === 'hard' ? 'Difícil · 118 elementos' : 'Fácil · elementos básicos')
            : escapeHtml(continentLabel(setup.continent))}</dd></div>
          ${state.dataset === 'elementos-quimicos' ? '<div class="summary-detail"><dt>Número atómico</dt><dd>' + (setup.showAtomicNumber ? 'Visible' : 'Oculto') + '</dd></div>' : ''}
          <div class="summary-detail"><dt>Modalidad</dt><dd>${setup.studyMode ? `Estudio · ${markedCount} guardadas` : 'Partida normal'}</dd></div>
          <div class="summary-detail"><dt>Temporizador</dt><dd>${setup.timer ? '10 segundos' : 'Desactivado'}</dd></div>
        </dl>
        ${setup.studyMode && markedCount === 0 ? '<div class="study-empty-warning">Aún no tienes preguntas guardadas en este modo y filtro. Juega una partida normal y marca preguntas o falla alguna para añadirlas.</div>' : ''}
        <button class="button button-accent button-wide" type="submit" ${setup.studyMode && markedCount === 0 ? 'disabled' : ''}>Empezar partida ${icon('arrow')}</button>
      </aside>
    </form>`);
}

function gameView() {
  const game = state.game;
  const { question, feedback } = game;
  const progressPercent = Math.round(((question.position - 1) / question.total) * 100);
  const timer = question.timerSeconds ? `<div class="timer-row" id="timer-row"><span>${icon('clock')}</span><span id="timer-time">10</span><div class="timer-track"><span id="timer-bar" style="width:100%"></span></div></div>` : '';
  const options = question.options.map((option, index) => {
    let statusClass = '';
    if (feedback) {
      if (option.id === feedback.correctAnswer.id) statusClass = 'correct';
      else if (option.id === feedback.selected?.id) statusClass = 'incorrect';
    }
    const flagImage = option.flag ? flag(option.flag, 'option-flag', `Bandera de ${option.label}`) : '';
    return `<button type="button" class="answer-option ${statusClass}" data-action="answer" data-option="${escapeHtml(option.id)}" ${feedback ? 'disabled' : ''}>
      <span class="option-letter">${String.fromCharCode(65 + index)}</span>${flagImage}<span class="option-label">${escapeHtml(option.label)}</span>${feedback && option.id === feedback.correctAnswer.id ? '<span class="option-check">✓</span>' : ''}
    </button>`;
  }).join('');
  let prompt;
  if (question.prompt.type === 'country') {
    prompt = `<div class="game-card-head"><div><div class="prompt-label">¿Cuál es su capital?</div><h1 class="prompt-title">${escapeHtml(question.prompt.text)}</h1><p class="prompt-caption">Elige la capital de este país.</p></div>${flag(question.prompt.flag, 'prompt-flag', `Bandera de ${question.prompt.text}`)}</div>`;
  } else if (question.prompt.type === 'element-name') {
    prompt = `<div class="game-card-head"><div><div class="prompt-label">¿Cuál es su símbolo químico?</div><h1 class="prompt-title">${escapeHtml(question.prompt.text)}</h1><p class="prompt-caption">${escapeHtml(question.prompt.category)} · Periodo ${question.prompt.period}</p></div>${question.prompt.atomicNumber ? `<div class="element-token"><span>${question.prompt.atomicNumber}</span></div>` : ''}</div>`;
  } else if (question.prompt.type === 'element-symbol') {
    prompt = `<div class="game-card-head"><div><div class="prompt-label">¿Qué elemento tiene este símbolo?</div><h1 class="prompt-title">${escapeHtml(question.prompt.text)}</h1><p class="prompt-caption">${escapeHtml(question.prompt.category)} · Periodo ${question.prompt.period}</p></div>${question.prompt.atomicNumber ? `<div class="element-token"><span>${question.prompt.atomicNumber}</span></div>` : ''}</div>`;
  } else if (question.prompt.type === 'capital') {
    prompt = `<div class="game-card-head"><div><div class="prompt-label">¿A qué país pertenece esta capital?</div><h1 class="prompt-title">${escapeHtml(question.prompt.text)}</h1><p class="prompt-caption">Elige el país correcto.</p></div></div>`;
  } else {
    prompt = `<div class="game-card-head"><div><div class="prompt-label">Pregunta de conocimiento</div><h1 class="prompt-title">${escapeHtml(question.prompt.text)}</h1></div></div>`;
  }
  const feedbackView = feedback ? `<div class="answer-feedback ${feedback.correct ? 'success' : 'failure'}" role="status">
      <strong>${feedback.timedOut ? 'Se acabó el tiempo' : feedback.correct ? '¡Correcto!' : 'Casi. La respuesta era ' + escapeHtml(feedback.correctAnswer.label) + '.'}</strong>
      <p>${feedback.correct ? `La respuesta es ${escapeHtml(feedback.correctAnswer.label)}.` : feedback.selected ? `Habías elegido ${escapeHtml(feedback.selected.label)}.` : `La respuesta correcta es ${escapeHtml(feedback.correctAnswer.label)}.`}</p>
      ${feedback.note ? `<p class="note">${escapeHtml(feedback.note)}</p>` : ''}
      <p class="small-text">Siguiente pregunta en 2 segundos…</p>
    </div>` : '';
  return shell(`<div class="game-wrap">
      <div class="game-topline"><span class="game-mode-label">${escapeHtml(modeNames[question.mode])}${game.studyMode ? ' · Modo estudio' : ''}</span><span class="game-progress-copy" aria-label="Pregunta ${question.position} de ${question.total}"><span class="progress-copy-label">Pregunta</span><strong>${question.position}</strong><span class="progress-copy-total">de ${question.total}</span></span></div>
      <div class="progress-track" aria-label="Progreso de la partida"><div class="progress-value" style="width:${progressPercent}%"></div></div>
      <section class="game-card">
        ${prompt}
        <div class="game-card-tools"><button type="button" class="mark-button ${question.marked ? 'marked' : ''}" data-action="mark-current" aria-pressed="${question.marked}"><span class="mark-star">${question.marked ? '★' : '☆'}</span>${question.marked ? 'Guardada para estudiar' : 'Marcar para estudiar'}</button>${timer}</div>
        <div class="option-grid">${options}</div>
        ${feedbackView}
      </section>
      <div class="game-footer"><button type="button" class="button button-quiet button-small" data-action="quit-game">Salir de la partida</button></div>
    </div>`);
}

function renderTrend(trend) {
  const width = 760;
  const height = 190;
  const padX = 28;
  const padTop = 15;
  const padBottom = 30;
  const points = trend.length ? trend : [];
  const y = (percentage) => padTop + ((100 - percentage) / 100) * (height - padTop - padBottom);
  const x = (index) => points.length < 2 ? width / 2 : padX + index * ((width - padX * 2) / (points.length - 1));
  const percentages = points.map((point) => point.answers ? Math.round((point.correct / point.answers) * 100) : 0);
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${x(index)} ${y(percentages[index])}`).join(' ');
  const area = points.length ? `${line} L ${x(points.length - 1)} ${height - padBottom} L ${x(0)} ${height - padBottom} Z` : '';
  const pointsHtml = points.map((point, index) => `<circle class="chart-point" cx="${x(index)}" cy="${y(percentages[index])}" r="4"><title>${dateLabel(point.day)}: ${percentages[index]}% (${point.correct}/${point.answers})</title></circle>`).join('');
  const labels = points.length ? [points[0], points[Math.floor((points.length - 1) / 2)], points.at(-1)] : [];
  const labelPositions = points.length ? [x(0), x(Math.floor((points.length - 1) / 2)), x(points.length - 1)] : [];
  const labelsHtml = labels.map((point, index) => `<text class="chart-label" x="${labelPositions[index]}" y="${height - 7}" text-anchor="${index === 0 ? 'start' : index === labels.length - 1 ? 'end' : 'middle'}">${escapeHtml(new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(new Date(`${point.day}T12:00:00`)))}</text>`).join('');
  const grid = [0, 50, 100].map((value) => `<line class="chart-grid" x1="${padX}" x2="${width - padX}" y1="${y(value)}" y2="${y(value)}"/><text class="chart-label" x="0" y="${y(value) + 3}">${value}%</text>`).join('');
  if (!points.length) return '<div class="empty-state"><h3>Tu gráfica empezará aquí</h3><p>Juega una partida y verás tu evolución de aciertos de los últimos 30 días.</p></div>';
  return `<div class="chart-wrap"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Porcentaje de aciertos en los últimos 30 días"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#65a17b" stop-opacity=".22"/><stop offset="1" stop-color="#65a17b" stop-opacity="0"/></linearGradient></defs>${grid}<path class="chart-area" d="${area}"/><path class="chart-line" d="${line}"/>${pointsHtml}${labelsHtml}</svg></div>`;
}

function statsView() {
  if (!state.stats) return shell('<div class="loading-screen"><span class="spinner"></span><span>Cargando tus estadísticas…</span></div>');
  const stats = state.stats;
  const statsOptions = state.datasets.flatMap((dataset) => (dataset.modes ?? []).map((mode) => ({
    dataset: dataset.slug,
    datasetName: dataset.name,
    modeId: mode.id,
    modeName: mode.label,
  })));
  const modeOptions = statsOptions.map((option) => {
    const selected = option.dataset === state.dataset && option.modeId === state.statsMode;
    return `<option value="${escapeHtml(`${option.dataset}|${option.modeId}`)}" ${selected ? 'selected' : ''}>${escapeHtml(`${option.datasetName} · ${option.modeName}`)}</option>`;
  }).join('');
  const isElements = state.dataset === 'elementos-quimicos';
  const itemRows = stats.items.map((item) => `<tr>
    <td><span class="table-name">${isElements ? `<span class="element-table-symbol">${escapeHtml(item.symbol)}</span>` : flag(item.flag, 'table-flag', `Bandera de ${item.name}`)}${escapeHtml(item.name)}</span></td>
    <td>${isElements ? escapeHtml(String(item.atomicNumber)) : escapeHtml(item.capital)}</td><td>${item.answers}</td><td>${item.correct}</td><td>${item.incorrect}</td>
    <td><span class="accuracy-pill ${item.accuracy === null ? '' : item.accuracy < 50 ? 'low' : item.accuracy >= 80 ? 'high' : ''}">${item.accuracy === null ? '—' : `${item.accuracy}%`}</span></td>
  </tr>`).join('');
  const historyRows = stats.history.map((game) => `<tr>
    <td>${dateLabel(game.created_at, true)}</td><td>${game.study_mode ? 'Estudio' : 'Normal'}</td><td>${escapeHtml(continentLabel(game.continent))}</td>
    <td>${game.score}/${game.question_count}</td><td>${game.status === 'completed' ? 'Finalizada' : 'En curso'}</td>
  </tr>`).join('');
  return shell(`<div class="page-heading">
      <div><div class="eyebrow">Tu recorrido</div><h1>Estadísticas</h1><p>Descubre qué ya tienes asimilado y dónde conviene volver a practicar.</p></div>
      <label class="stats-toolbar"><span class="field-label">Modo</span><select id="stats-mode" class="select-input">${modeOptions}</select></label>
    </div>
    <div class="stats-cards">
      <article class="stat-card"><span>Partidas jugadas</span><strong>${stats.summary.games}</strong></article>
      <article class="stat-card"><span>Preguntas respondidas</span><strong>${stats.summary.answers}</strong></article>
      <article class="stat-card"><span>Aciertos</span><strong>${stats.summary.correct}</strong></article>
      <article class="stat-card"><span>Porcentaje de acierto</span><strong>${stats.summary.accuracy}%</strong></article>
    </div>
    <section class="panel"><div class="section-heading" style="margin:0"><h2>Evolución de los últimos 30 días</h2><p>${stats.summary.marked} preguntas en estudio</p></div>${renderTrend(stats.trend)}</section>
    <section class="panel"><div class="section-heading" style="margin:0"><h2>Progreso por pregunta</h2><p>${stats.items.filter((item) => item.answers).length} ${isElements ? 'elementos practicados' : 'países practicados'}</p></div>
      <div class="table-wrap"><table><thead><tr><th>${isElements ? 'Elemento' : 'País'}</th><th>${isElements ? 'Número atómico' : 'Capital'}</th><th>Intentos</th><th>Aciertos</th><th>Fallos</th><th>Acierto</th></tr></thead><tbody>${itemRows}</tbody></table></div>
    </section>
    <section class="panel"><div class="section-heading" style="margin:0"><h2>Historial de partidas</h2><p>Se muestran las 50 más recientes</p></div>
      ${historyRows ? `<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Zona</th><th>Resultado</th><th>Estado</th></tr></thead><tbody>${historyRows}</tbody></table></div>` : '<div class="empty-state" style="margin-top:18px"><h3>Aún no hay partidas</h3><p>Cuando termines una partida, aparecerá aquí.</p></div>'}
    </section>`);
}

function studyView() {
  const items = state.markedItems;
  const selectedMode = state.studyMode;
  const isElements = state.studyDataset === 'elementos-quimicos';
  const studyOptions = state.datasets.flatMap((dataset) => (dataset.modes ?? []).map((mode) => ({
    dataset: dataset.slug,
    datasetName: dataset.name,
    modeId: mode.id,
    modeName: mode.label,
  })));
  const modeOptions = studyOptions.map((option) => {
    const selected = option.dataset === state.studyDataset && option.modeId === selectedMode;
    return `<option value="${escapeHtml(`${option.dataset}|${option.modeId}`)}" ${selected ? 'selected' : ''}>${escapeHtml(`${option.datasetName} · ${option.modeName}`)}</option>`;
  }).join('');
  const rows = items.map((item) => {
    const main = isElements
      ? `<span class="element-table-symbol">${escapeHtml(item.symbol)}</span><div><strong>${escapeHtml(item.name)}</strong><span>N.º ${escapeHtml(String(item.atomicNumber))} · ${escapeHtml(item.category)} · Periodo ${escapeHtml(String(item.period))} · Guardada ${dateLabel(item.createdAt)}</span></div>`
      : `${flag(item.flag, 'table-flag', `Bandera de ${item.name}`)}<div><strong>${escapeHtml(item.name)} <span class="muted">↔</span> ${escapeHtml(item.capital)}</strong><span>${escapeHtml(continentLabel(item.continent))} · Guardada ${dateLabel(item.createdAt)}</span></div>`;
    return `<article class="marked-item">
      <div class="marked-main">${main}</div>
      <button type="button" class="button button-small" data-action="remove-mark" data-item="${escapeHtml(item.id)}" aria-label="Quitar ${escapeHtml(item.name)} del estudio">Quitar</button>
    </article>`;
  }).join('');
  return shell(`<div class="page-heading">
      <div><div class="eyebrow">Aprendizaje a tu medida</div><h1>Preguntas marcadas</h1><p>Los fallos también se guardan automáticamente. Cada dirección de juego tiene su propia lista.</p></div>
      <button type="button" class="button button-primary" data-action="open-study-game" ${items.length ? '' : 'disabled'}>Jugar estas preguntas ${icon('arrow')}</button>
    </div>
    <div class="panel">
      <div class="study-controls" style="margin-bottom:18px">
        <label class="field-label">Juego y modo
          <select id="study-game-mode" class="select-input">${modeOptions}</select>
        </label>
        ${isElements ? '' : `<label class="field-label study-continent-filter">Continente<select id="study-continent" class="select-input" style="margin-top:7px">${continentChoices(state.studyContinent)}</select></label>`}
      </div>
      <p class="muted small-text">${items.length} ${items.length === 1 ? 'pregunta guardada' : 'preguntas guardadas'} en «${escapeHtml(modeNames[selectedMode])}».</p>
      ${rows ? `<div class="marked-list">${rows}</div>` : `<div class="empty-state"><span class="empty-symbol">${icon('bookmark')}</span><h3>Aquí aparecerán tus preguntas</h3><p>Marca una pregunta durante el juego o falla una respuesta. Se guardará para este modo y podrás quitarla cuando quieras.</p></div>`}
    </div>`);
}

function passwordView() {
  const forced = state.user.mustChangePassword;
  return shell(`<div class="page-heading"><div><div class="eyebrow">Seguridad de la cuenta</div><h1>${forced ? 'Actualiza tu contraseña' : 'Cambiar contraseña'}</h1><p>${forced ? 'El superusuario te ha asignado una clave temporal. Cámbiala para continuar.' : 'Elige una contraseña que no uses en otros sitios.'}</p></div></div>
    <section class="panel" style="max-width:560px">
      <form id="password-form" class="form-stack">
        ${forced ? '' : '<label class="field-label">Contraseña actual<input class="text-input" type="password" name="currentPassword" autocomplete="current-password" required></label>'}
        <label class="field-label">Nueva contraseña<input class="text-input" type="password" name="newPassword" minlength="8" maxlength="72" autocomplete="new-password" required><span class="form-help">Al menos 8 caracteres.</span></label>
        <label class="field-label">Repite la nueva contraseña<input class="text-input" type="password" name="confirmPassword" minlength="8" maxlength="72" autocomplete="new-password" required></label>
        <p class="form-error" id="password-error" role="alert"></p>
        <button class="button button-primary" type="submit">Guardar contraseña ${icon('arrow')}</button>
      </form>
    </section>`);
}

function adminView() {
  const rows = state.adminUsers.map((user) => `<article class="admin-user-row">
    <strong>${escapeHtml(user.username)}${user.role === 'admin' ? ' · Superusuario' : ''}</strong>
    <span>${user.active ? '<span class="status-dot">Activa</span>' : '<span class="status-dot inactive">Desactivada</span>'}</span>
    <span>${user.games} partidas · Alta ${dateLabel(user.created_at)}</span>
    <div class="admin-user-actions">
      <button type="button" class="button button-small" data-action="admin-detail" data-user="${user.id}">Ver historial</button>
      ${user.id === state.user.id ? '' : `<button type="button" class="button button-small" data-action="admin-reset" data-user="${user.id}">Clave temporal</button><button type="button" class="button button-small ${user.active ? 'button-danger' : ''}" data-action="admin-toggle" data-user="${user.id}" data-active="${!user.active}">${user.active ? 'Desactivar' : 'Reactivar'}</button>`}
    </div>
  </article>`).join('');
  let detail = '';
  if (state.adminTempPassword) {
    detail += `<div class="answer-feedback success" role="status"><strong>Contraseña temporal generada</strong><p>Compártela con la persona. Solo se muestra ahora y tendrá que cambiarla al iniciar sesión.</p><p><code>${escapeHtml(state.adminTempPassword)}</code> <button type="button" class="button button-small" data-action="copy-temp">Copiar</button></p></div>`;
  }
  if (state.adminDetail) {
    const user = state.adminDetail.user;
    const games = state.adminDetail.games;
    detail += `<section class="admin-detail"><div class="section-heading" style="margin:0"><h2>Historial de ${escapeHtml(user.username)}</h2><button class="button button-small" type="button" data-action="close-admin-detail">Cerrar</button></div>
      ${games.length ? games.map((game) => `<details class="admin-game"><summary>${dateLabel(game.created_at, true)} · ${escapeHtml(modeNames[game.mode] ?? game.mode)} · ${game.score}/${game.question_count}<span>${game.studyMode ? 'Estudio' : 'Normal'} · ${escapeHtml(continentLabel(game.continent))}</span></summary>
        <div style="margin-top:12px">${game.answers.map((answer) => `<div class="admin-answer"><span>${answer.position}. ${escapeHtml(answer.item.name)} ↔ ${escapeHtml(answer.item.capital)}${answer.timedOut ? ' · tiempo agotado' : ''}</span><strong style="color:${answer.correct ? '#287151' : '#a34c43'}">${answer.correct ? 'Acierto' : answer.selected ? `Falló: ${escapeHtml(answer.selected.label)}` : 'Sin respuesta'}</strong></div>`).join('')}</div>
      </details>`).join('') : '<div class="empty-state"><h3>Sin partidas todavía</h3></div>'}
    </section>`;
  }
  return shell(`<div class="page-heading"><div><div class="eyebrow">Gestión de cuentas</div><h1>Administración</h1><p>Consulta usuarios y su historial, desactiva cuentas o genera claves temporales. Las contraseñas existentes nunca se pueden consultar.</p></div><button type="button" class="button" data-action="admin-refresh">Actualizar lista</button></div>
    <section class="panel"><div class="section-heading" style="margin:0 0 18px"><h2>Usuarios registrados</h2><p>${state.adminUsers.length} cuentas</p></div>${rows || '<div class="empty-state"><h3>No hay usuarios todavía</h3></div>'}${detail}</section>`);
}

function summaryView() {
  const summary = state.summary;
  const ratio = summary.game.total ? Math.round(summary.game.score / summary.game.total * 100) : 0;
  const mistakes = summary.results.filter((result) => !result.correct);
  const mistakesHtml = mistakes.length ? mistakes.map((result) => `<article class="result-row">
    <span class="result-status">${result.timedOut ? '⌛' : '×'}</span>
    <div><strong>${escapeHtml(result.item.name)} ↔ ${escapeHtml(result.item.capital)}</strong><p>${result.timedOut ? 'Se agotó el tiempo' : `Tu respuesta: ${escapeHtml(result.selected?.label ?? 'Sin respuesta')} · Correcta: ${escapeHtml(result.correctAnswer.label)}`}</p></div>
    <button type="button" class="button button-small" data-action="summary-mark" data-item="${escapeHtml(result.itemId)}" data-marked="${result.marked ? 'true' : 'false'}">${result.marked ? 'Guardada' : 'Estudiar'}</button>
  </article>`).join('') : '<div class="empty-state"><span class="empty-symbol">✓</span><h3>¡Todo correcto!</h3><p>No has fallado ninguna pregunta en esta partida. Sigue así.</p></div>';
  return shell(`<div class="page-heading"><div><div class="eyebrow">Partida completada</div><h1>Buen trabajo.</h1><p>Repasa los fallos para convertirlos en aciertos la próxima vez.</p></div></div>
    <section class="result-hero"><div><div class="eyebrow" style="color:#d6bd80">${escapeHtml(modeNames[summary.game.mode])}${summary.game.studyMode ? ' · Modo estudio' : ''}</div><div class="result-score">${summary.game.score}<small>/ ${summary.game.total}</small></div><p>${ratio}% de acierto · ${escapeHtml(continentLabel(summary.game.continent))}${summary.game.timerSeconds ? ` · Temporizador de ${summary.game.timerSeconds} segundos` : ''}</p></div>
      <div class="result-actions"><button type="button" class="button button-primary" data-action="play-again">Jugar otra vez ${icon('arrow')}</button><button type="button" class="button" data-action="open-summary-stats" data-dataset="${escapeHtml(state.summary.dataset ?? state.dataset)}" data-mode="${escapeHtml(summary.game.mode)}">Ver estadísticas</button></div>
    </section>
    <div class="section-heading"><h2>Preguntas falladas</h2><p>${mistakes.length} para revisar</p></div>
    <div class="result-list">${mistakesHtml}</div>`);
}

function render() {
  if (!state.user) {
    appRoot.innerHTML = authView();
    bindEvents();
    return;
  }
  if (state.user.mustChangePassword && state.page !== 'password') state.page = 'password';
  if (state.page === 'home') appRoot.innerHTML = homeView();
  else if (state.page === 'setup') appRoot.innerHTML = setupView();
  else if (state.page === 'game') appRoot.innerHTML = gameView();
  else if (state.page === 'summary') appRoot.innerHTML = summaryView();
  else if (state.page === 'stats') appRoot.innerHTML = statsView();
  else if (state.page === 'study') appRoot.innerHTML = studyView();
  else if (state.page === 'password') appRoot.innerHTML = passwordView();
  else if (state.page === 'admin') appRoot.innerHTML = adminView();
  else appRoot.innerHTML = homeView();
  bindEvents();
  if (state.page === 'summary'
    && state.summary?.game?.total
    && state.summary.game.score === state.summary.game.total) {
    launchPerfectGameConfetti();
  }
  if (state.page === 'game' && state.game && !state.game.feedback) startTimer();
}

function bindEvents() {
  appRoot.querySelectorAll('form').forEach((form) => {
    form.addEventListener('submit', handleSubmit);
  });
  appRoot.querySelectorAll('[data-action]').forEach((element) => {
    element.addEventListener('click', handleAction);
  });
  appRoot.querySelector('#stats-mode')?.addEventListener('change', async (event) => {
    const [dataset, mode] = String(event.target.value).split('|');
    if (!dataset || !mode) return;
    state.dataset = dataset;
    state.statsMode = mode;
    state.stats = null;
    render();
    await loadStats();
  });
  appRoot.querySelector('#study-continent')?.addEventListener('change', async (event) => {
    state.studyContinent = event.target.value;
    await loadStudy();
  });
  appRoot.querySelector('#study-game-mode')?.addEventListener('change', async (event) => {
    const [dataset, mode] = String(event.target.value).split('|');
    if (!dataset || !mode) return;
    state.studyDataset = dataset;
    state.studyMode = mode;
    state.dataset = dataset;
    await loadStudy();
  });
  appRoot.querySelector('#game-setup-form')?.addEventListener('change', async (event) => {
    if (event.target.name === 'count') state.setup.count = event.target.value;
    if (event.target.name === 'continent') state.setup.continent = event.target.value;
    if (event.target.name === 'difficulty') state.setup.difficulty = event.target.value;
    if (event.target.name === 'showAtomicNumber') state.setup.showAtomicNumber = event.target.checked;
    if (event.target.name === 'timer') state.setup.timer = event.target.checked;
    if (event.target.name === 'studyMode') {
      state.setup.studyMode = event.target.checked;
      await loadStudyCount();
    } else if (event.target.name === 'continent' && state.setup.studyMode) {
      await loadStudyCount();
    }
    render();
  });
}

async function handleSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (form.id === 'auth-form') {
    const formData = new FormData(form);
    const error = appRoot.querySelector('#auth-error');
    error.textContent = '';
    try {
      const endpoint = state.authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const result = await api(endpoint, { method: 'POST', body: Object.fromEntries(formData) });
      state.user = result.user;
      state.menuOpen = false;
      state.page = result.user.mustChangePassword ? 'password' : 'home';
      await loadDatasets();
      render();
    } catch (requestError) {
      error.textContent = requestError.message;
    }
  } else if (form.id === 'game-setup-form') {
    const data = new FormData(form);
    state.setup.count = data.get('count') ?? state.setup.count;
    state.setup.continent = data.get('continent') ?? state.setup.continent;
    state.setup.difficulty = data.get('difficulty') ?? state.setup.difficulty;
    state.setup.showAtomicNumber = data.has('showAtomicNumber');
    state.setup.timer = data.has('timer');
    await startGame();
  } else if (form.id === 'password-form') {
    const data = Object.fromEntries(new FormData(form));
    const error = appRoot.querySelector('#password-error');
    error.textContent = '';
    if (data.newPassword !== data.confirmPassword) {
      error.textContent = 'Las contraseñas no coinciden.';
      return;
    }
    try {
      const result = await api('/api/auth/change-password', { method: 'POST', body: data });
      state.user = result.user;
      state.page = 'home';
      showToast('Contraseña actualizada.');
      await loadDatasets();
      render();
    } catch (requestError) {
      error.textContent = requestError.message;
    }
  }
}

async function handleAction(event) {
  const button = event.currentTarget;
  if (button instanceof HTMLAnchorElement) event.preventDefault();
  const action = button.dataset.action;
  try {
    if (action === 'auth-mode') {
      state.authMode = button.dataset.mode;
      render();
    } else if (action === 'navigate') {
      state.menuOpen = false;
      const view = button.dataset.view;
      if (view !== 'admin') state.adminTempPassword = '';
      if (view === 'stats') {
        const dataset = state.datasets.find((item) => item.slug === state.dataset)
          ?? state.datasets[0];
        const validMode = dataset?.modes?.find((mode) => mode.id === state.statsMode)
          ?? dataset?.modes?.[0];
        if (dataset) state.dataset = dataset.slug;
        if (validMode) state.statsMode = validMode.id;
        state.page = 'stats'; state.stats = null; render(); await loadStats();
      } else if (view === 'study') {
        const studyDataset = state.datasets.find((dataset) => dataset.slug === state.studyDataset)
          ?? state.datasets[0];
        const studyMode = studyDataset?.modes?.find((mode) => mode.id === state.studyMode)
          ?? studyDataset?.modes?.[0];
        if (studyDataset) state.studyDataset = studyDataset.slug;
        if (studyMode) state.studyMode = studyMode.id;
        state.dataset = state.studyDataset;
        state.page = 'study'; render(); await loadStudy();
      } else if (view === 'admin') {
        state.page = 'admin'; state.adminDetail = null; render(); await loadAdminUsers();
      } else {
        stopTimer(); state.page = view; state.menuOpen = false; render();
      }
    } else if (action === 'open-summary-stats') {
      state.dataset = button.dataset.dataset;
      state.statsMode = button.dataset.mode;
      state.stats = null;
      state.page = 'stats';
      render();
      await loadStats();
    } else if (action === 'open-dataset') {
      state.dataset = button.dataset.dataset;
      const dataset = state.datasets.find((item) => item.slug === state.dataset);
      state.setup = { ...state.setup, mode: dataset?.modes?.[0]?.id ?? 'guess-symbol', studyMode: false, continent: 'all', difficulty: 'easy', showAtomicNumber: false };
      state.page = 'setup';
      await loadStudyCount();
      render();
    } else if (action === 'open-game') {
      state.setup = { ...state.setup, mode: 'guess-capital', studyMode: false };
      state.page = 'setup'; await loadStudyCount(); render();
    } else if (action === 'select-mode') {
      state.setup.mode = button.dataset.mode;
      if (state.setup.studyMode) await loadStudyCount();
      render();
    } else if (action === 'toggle-mobile-menu' || action === 'toggle-account-menu') {
      state.menuOpen = !state.menuOpen; render();
    } else if (action === 'logout') {
      stopTimer();
      await api('/api/auth/logout', { method: 'POST', body: {} });
      state.user = null; state.page = 'auth'; state.menuOpen = false; render();
    } else if (action === 'answer') {
      await answerQuestion(button.dataset.option, false);
    } else if (action === 'mark-current') {
      await toggleCurrentMark();
    } else if (action === 'quit-game') {
      stopTimer(); state.game = null; state.page = 'home'; render();
    } else if (action === 'play-again') {
      state.setup.mode = state.summary.game.mode;
      state.setup.studyMode = state.summary.game.studyMode;
      state.setup.continent = state.summary.game.continent;
      state.setup.difficulty = state.summary.game.difficulty ?? 'easy';
      state.setup.showAtomicNumber = state.summary.game.showAtomicNumber ?? false;
      state.setup.timer = Boolean(state.summary.game.timerSeconds);
      state.page = 'setup'; await loadStudyCount(); render();
    } else if (action === 'open-study-game') {
      state.dataset = state.studyDataset;
      state.setup.mode = state.studyMode;
      state.setup.continent = state.studyContinent;
      state.setup.studyMode = true;
      state.setup.count = '10';
      state.page = 'setup'; await loadStudyCount(); render();
    } else if (action === 'remove-mark') {
      await setMarked(button.dataset.item, state.studyMode, false);
      await loadStudy();
    } else if (action === 'summary-mark') {
      const newState = button.dataset.marked !== 'true';
      await setMarked(button.dataset.item, state.summary.game.mode, newState);
      button.dataset.marked = String(newState);
      button.textContent = newState ? 'Guardada' : 'Estudiar';
    } else if (action === 'admin-refresh') {
      await loadAdminUsers();
    } else if (action === 'admin-detail') {
      state.adminSelected = Number(button.dataset.user); state.adminTempPassword = '';
      await loadAdminDetail(state.adminSelected);
    } else if (action === 'close-admin-detail') {
      state.adminDetail = null; render();
    } else if (action === 'admin-toggle') {
      const userId = button.dataset.user;
      const active = button.dataset.active === 'true';
      if (!active && !window.confirm('¿Desactivar esta cuenta? Se conservarán el historial y las preguntas de estudio.')) return;
      await api(`/api/admin/users/${userId}/active`, { method: 'PATCH', body: { active } });
      showToast(active ? 'Cuenta reactivada.' : 'Cuenta desactivada.');
      await loadAdminUsers();
      if (state.adminSelected === Number(userId)) await loadAdminDetail(Number(userId));
    } else if (action === 'admin-reset') {
      if (!window.confirm('Se generará una nueva contraseña temporal y se cerrará el acceso normal hasta que se cambie. ¿Continuar?')) return;
      const result = await api(`/api/admin/users/${button.dataset.user}/reset-password`, { method: 'POST', body: {} });
      state.adminTempPassword = result.temporaryPassword;
      state.adminSelected = Number(button.dataset.user);
      render();
    } else if (action === 'copy-temp') {
      await navigator.clipboard.writeText(state.adminTempPassword);
      showToast('Contraseña temporal copiada.');
    }
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function loadDatasets() {
  const result = await api('/api/datasets');
  state.datasets = result.datasets;
}

async function loadStudyCount() {
  try {
    const result = await api(`/api/study?dataset=${encodeURIComponent(state.dataset)}&mode=${encodeURIComponent(state.setup.mode)}&continent=${encodeURIComponent(state.setup.continent)}`);
    state.currentStudyCount = result.items.length;
  } catch {
    state.currentStudyCount = 0;
  }
}

async function refreshSetupCounts() {
  if (state.setup.studyMode) await loadStudyCount();
}

async function startGame() {
  try {
    const result = await api('/api/games', {
      method: 'POST',
      body: {
        dataset: state.dataset,
        mode: state.setup.mode,
        count: state.setup.count,
        continent: state.setup.continent,
        difficulty: state.setup.difficulty,
        showAtomicNumber: state.setup.showAtomicNumber,
        studyMode: state.setup.studyMode,
        timerSeconds: state.setup.timer ? 10 : null,
      },
    });
    state.game = { ...result.game, question: result.question, feedback: null, answering: false, timerInterval: null };
    state.page = 'game';
    render();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function stopTimer() {
  if (state.game?.timerInterval) window.clearInterval(state.game.timerInterval);
  if (state.game?.nextTimeout) window.clearTimeout(state.game.nextTimeout);
  if (state.game) state.game.timerInterval = null;
}

function startTimer() {
  const game = state.game;
  if (!game?.question?.timerSeconds || game.feedback || game.timerInterval) return;
  const started = Date.now();
  const totalMs = game.question.timerSeconds * 1000;
  const update = () => {
    const elapsed = Date.now() - started;
    const remaining = Math.max(0, totalMs - elapsed);
    const seconds = Math.ceil(remaining / 1000);
    const timeLabel = appRoot.querySelector('#timer-time');
    const timerRow = appRoot.querySelector('#timer-row');
    const bar = appRoot.querySelector('#timer-bar');
    if (timeLabel) timeLabel.textContent = String(seconds);
    if (bar) bar.style.width = `${Math.max(0, (remaining / totalMs) * 100)}%`;
    if (timerRow) timerRow.classList.toggle('urgent', remaining <= 3000);
    if (remaining <= 0) {
      stopTimer();
      answerQuestion(null, true);
    }
  };
  update();
  game.timerInterval = window.setInterval(update, 100);
}

async function answerQuestion(optionId, timedOut) {
  const game = state.game;
  if (!game || game.answering || game.feedback) return;
  game.answering = true;
  stopTimer();
  try {
    const response = await api(`/api/games/${game.id}/answer`, {
      method: 'POST', body: timedOut ? { timedOut: true } : { optionId },
    });
    game.feedback = response;
    game.question.marked = response.marked;
    render();
    game.nextTimeout = window.setTimeout(async () => {
      if (response.isLast) {
        try {
          state.summary = await api(`/api/games/${game.id}/summary`);
          state.page = 'summary'; state.game = null; render();
        } catch (error) { showToast(error.message, 'error'); }
        return;
      }
      try {
        const next = await api(`/api/games/${game.id}/current`);
        game.question = next.question;
        game.feedback = null;
        game.answering = false;
        render();
      } catch (error) { showToast(error.message, 'error'); }
    }, 2000);
  } catch (error) {
    if (error.status === 409 && timedOut && error.payload.retryAfterMs) {
      game.answering = false;
      game.nextTimeout = window.setTimeout(() => answerQuestion(null, true), error.payload.retryAfterMs + 50);
      return;
    }
    game.answering = false;
    if (game.question.timerSeconds) startTimer();
    showToast(error.message, 'error');
  }
}

async function toggleCurrentMark() {
  const question = state.game?.question;
  if (!question) return;
  const marked = !question.marked;
  await setMarked(question.itemId, question.mode, marked);
  question.marked = marked;
  const button = appRoot.querySelector('[data-action="mark-current"]');
  if (button) {
    button.classList.toggle('marked', marked);
    button.setAttribute('aria-pressed', String(marked));
    button.innerHTML = `<span class="mark-star">${marked ? '★' : '☆'}</span>${marked ? 'Guardada para estudiar' : 'Marcar para estudiar'}`;
  }
  if (state.game.feedback) state.game.feedback.marked = marked;
  showToast(marked ? 'Pregunta guardada en este modo.' : 'Pregunta quitada del estudio.');
}

async function setMarked(itemId, mode, marked) {
  await api(`/api/study/${encodeURIComponent(state.dataset)}/${encodeURIComponent(mode)}/${encodeURIComponent(itemId)}`, {
    method: 'PUT', body: { marked },
  });
}

async function loadStats() {
  try {
    state.stats = await api(`/api/stats?dataset=${encodeURIComponent(state.dataset)}&mode=${encodeURIComponent(state.statsMode)}`);
    if (state.page === 'stats') render();
  } catch (error) { showToast(error.message, 'error'); }
}

async function loadStudy() {
  try {
    const result = await api(`/api/study?dataset=${encodeURIComponent(state.studyDataset)}&mode=${encodeURIComponent(state.studyMode)}&continent=${encodeURIComponent(state.studyContinent)}`);
    state.markedItems = result.items;
    if (state.page === 'study') render();
  } catch (error) { showToast(error.message, 'error'); }
}

async function loadAdminUsers() {
  try {
    const result = await api('/api/admin/users');
    state.adminUsers = result.users;
    if (state.page === 'admin') render();
  } catch (error) { showToast(error.message, 'error'); }
}

async function loadAdminDetail(userId) {
  try {
    state.adminDetail = await api(`/api/admin/users/${userId}`);
    render();
  } catch (error) { showToast(error.message, 'error'); }
}

async function initialize() {
  try {
    const result = await api('/api/auth/me');
    state.user = result.user;
    if (!state.user.mustChangePassword) await loadDatasets();
    state.page = state.user.mustChangePassword ? 'password' : 'home';
  } catch {
    state.user = null;
    state.page = 'auth';
  }
  render();
}

initialize();
