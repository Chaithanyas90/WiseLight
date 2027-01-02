/* ============================================================
   WiseLight — Multi-Curriculum Learning Platform  |  app.js
   Presentation engine shared by every curriculum (FR-12).
   Requires assets/js/curricula.js to be loaded first.

   Modules
     1  Storage            7  Five-tab lesson layout (Req §3)
     2  Theme              8  Quiz engine (FR-07, §3.1)
     3  Page context       9  Flashcards / cheat-sheet search
     4  Progress (per      10 Accordion, hints/solutions, code copy
        curriculum)        11 Day + phase page enhancement
     5  Navigation         12 Completion control
     6  Shared UI helpers  13 Init
   ============================================================ */

'use strict';

/* ───────────────────────────────────────────────────────────
   1. STORAGE
─────────────────────────────────────────────────────────── */
const Store = {
  get(key, fallback = null) {
    try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  },
  set(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  },
  update(key, fn, fallback = {}) {
    this.set(key, fn(this.get(key, fallback)));
  }
};

/* ───────────────────────────────────────────────────────────
   2. THEME (FR-16)
─────────────────────────────────────────────────────────── */
/* ───────────────────────────────────────────────────────────
   UI ICONS + BRAND (Aon United UI: no emoji; Font Awesome 6 Free
   stands in for UuiIcon — see Aon_United_UI_Design_System/README.md)
─────────────────────────────────────────────────────────── */
function faIcon(name, style = 'fa-solid') { return `<i class="${style} fa-${name}" aria-hidden="true"></i>`; }
const WL_PHASE_ICONS = {
  'phase-01':'code', 'phase-02':'database', 'phase-03':'terminal', 'phase-04':'code-branch', 'phase-05':'file-code',
  'phase-17':'box', 'phase-18':'dharmachakra', 'phase-06':'table', 'phase-07':'diagram-project', 'phase-08':'warehouse',
  'cde-snowflake':'snowflake', 'phase-16':'circle-check', 'phase-25':'shield-halved', 'phase-09':'layer-group', 'phase-10':'cubes',
  'phase-11':'bolt', 'phase-12':'fire', 'phase-13':'server', 'phase-14':'wind', 'phase-15':'tower-broadcast',
  'cde-flink':'water', 'phase-19':'screwdriver-wrench', 'phase-20':'rotate', 'phase-21':'cloud', 'phase-22':'cloud',
  'cde-gcp':'cloud', 'phase-23':'sitemap', 'phase-24':'rocket'
};
const WL_CURRICULUM_ICONS = { cde:'cloud', fullstack:'laptop-code', cyber:'user-shield' };
function phaseIcon(p) { return faIcon((p && WL_PHASE_ICONS[p.key]) || 'book-open'); }
function curriculumIcon(c) { return faIcon((c && WL_CURRICULUM_ICONS[c.id]) || 'graduation-cap'); }

/** WiseLight logo: a brain with two strong flexed arms. Arms use currentColor so they follow the theme. */
const WL_LOGO_SVG = `<svg class="wl-brand-logo" viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
  <g stroke="#eb0017" stroke-width="2.4" stroke-linecap="round"><line x1="32" y1="1.8" x2="32" y2="5.2"/><line x1="22.6" y1="4.4" x2="24.4" y2="7.2"/><line x1="41.4" y1="4.4" x2="39.6" y2="7.2"/></g>
  <path fill="#007585" d="M32 11.5C28.6 7.9 21.6 9.2 21.4 14.8 16.6 15.6 16 22.2 19.2 24.6 16 28.4 18.8 34.6 23.8 34.4 25 38.6 30 39.6 32 36.4 34 39.6 39 38.6 40.2 34.4 45.2 34.6 48 28.4 44.8 24.6 48 22.2 47.4 15.6 42.6 14.8 42.4 9.2 35.4 7.9 32 11.5Z"/>
  <g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"><path d="M32 12V36"/><path d="M25.4 15.6c3 1.4 3 4.6.2 6"/><path d="M22.6 26.8c3.4-1.2 6 .6 6.4 3.8"/><path d="M38.6 15.6c-3 1.4-3 4.6-.2 6"/><path d="M41.4 26.8c-3.4-1.2-6 .6-6.4 3.8"/></g>
  <g fill="currentColor">
    <path d="M21 41.5L9.6 44.2C4.2 45.2 2.4 41.8 3 37.6L4.8 24.6 11.4 24.6 12 31.6C13.4 26.6 19.6 26.2 21.4 32.4 22 35.4 22 38.6 21 41.5Z"/><rect x="3" y="14.6" width="10" height="10.6" rx="3.6"/><path d="M13 17.2h1.6a2.4 2.4 0 0 1 0 4.8H13Z"/>
    <g transform="translate(64 0) scale(-1 1)"><path d="M21 41.5L9.6 44.2C4.2 45.2 2.4 41.8 3 37.6L4.8 24.6 11.4 24.6 12 31.6C13.4 26.6 19.6 26.2 21.4 32.4 22 35.4 22 38.6 21 41.5Z"/><rect x="3" y="14.6" width="10" height="10.6" rx="3.6"/><path d="M13 17.2h1.6a2.4 2.4 0 0 1 0 4.8H13Z"/></g>
  </g>
  <g fill="none" stroke="#29b0c3" stroke-width="1.4" stroke-linecap="round"><path d="M13.6 33.4c1.6-2.4 4.4-2.6 5.8-.4"/><path d="M50.4 33.4c-1.6-2.4-4.4-2.6-5.8-.4"/></g>
</svg>`;

function initTheme() {
  const saved = Store.get('cde_theme', 'light');
  document.documentElement.setAttribute('data-theme', saved);
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  const label = t => (t === 'dark' ? faIcon('sun') + '<span class="sr-only">Switch to light theme</span>' : faIcon('moon') + '<span class="sr-only">Switch to dark theme</span>');
  btn.innerHTML = label(saved);
  btn.title = 'Toggle light and dark theme';
  btn.setAttribute('aria-label', 'Toggle light and dark theme');
  btn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    Store.set('cde_theme', next);
    btn.innerHTML = label(next);
  });
}

/* ───────────────────────────────────────────────────────────
   3. PAGE CONTEXT
   Works out where we are from the folder name, so lesson files
   do not need to hard-code curriculum metadata.
─────────────────────────────────────────────────────────── */
const DEFAULT_CURRICULUM = 'cde';

function getPageContext() {
  const parts  = decodeURIComponent(location.pathname).split('/');
  const file   = parts.pop() || 'index.html';
  const folder = parts.pop() || '';
  const params = new URLSearchParams(location.search);
  // Shared phases live in several tracks: ?c=<track>, else the last track the learner used.
  const prefCid = params.get('c') || Store.get('wl_current_curriculum', DEFAULT_CURRICULUM);
  const phase  = (window.WL && WL.phaseByFolder(folder, prefCid)) || null;
  if (phase && phase.path) Store.set('wl_current_curriculum', phase.curriculumId);
  const dayM   = file.match(/^day-(\d+)\.html$/);
  const curriculumId = phase ? phase.curriculumId
                     : (params.get('c') && window.WL && WL.curriculum(params.get('c')) ? WL.curriculum(params.get('c')).id
                     : (Store.get('wl_current_curriculum', DEFAULT_CURRICULUM)));
  return {
    root: phase ? WL.rootFromPhase(phase) : '',
    file, folder, phase,
    curriculumId,
    curriculum: window.WL ? WL.curriculum(curriculumId) : null,
    isDay: !!(phase && dayM),
    isPhaseOverview: !!(phase && file === 'index.html'),
    dayNum: dayM ? parseInt(dayM[1], 10) : null,
    dayKey: dayM ? 'day-' + dayM[1] : null
  };
}
let CTX = null;
function ctx() { return CTX || (CTX = getPageContext()); }

/* ───────────────────────────────────────────────────────────
   4. PROGRESS — independent namespace per curriculum (FR-10, FR-13)
   Shape: wl_progress = { <curriculumId>: { <phaseKey>: { <dayKey>: ISO } } }
   Legacy 'cde_progress' (single curriculum) is migrated once.
─────────────────────────────────────────────────────────── */
const Progress = {
  _key: 'wl_progress',
  _legacyKey: 'cde_progress',
  _streak_key: 'cde_streak',
  _last_key: 'wl_last_lesson',

  _all() {
    let all = Store.get(this._key, null);
    if (!all || typeof all !== 'object') {
      all = { [DEFAULT_CURRICULUM]: Store.get(this._legacyKey, {}) || {} };
      Store.set(this._key, all);
    }
    return all;
  },
  _cid(cid) { return cid || (CTX ? CTX.curriculumId : DEFAULT_CURRICULUM); },

  /** Progress map for one curriculum: { phaseKey: { dayKey: iso } } */
  get(cid) { return this._all()[this._cid(cid)] || {}; },

  isComplete(phase, day, cid) {
    const p = this.get(cid);
    return !!(p[phase] && p[phase][day]);
  },

  _write(cid, fn) {
    const all = this._all();
    const id = this._cid(cid);
    all[id] = fn(all[id] || {});
    Store.set(this._key, all);
  },

  markComplete(phase, day, cid) {
    this._write(cid, p => { (p[phase] = p[phase] || {})[day] = new Date().toISOString(); return p; });
    this._updateStreak();
  },

  markIncomplete(phase, day, cid) {
    this._write(cid, p => { if (p[phase]) delete p[phase][day]; return p; });
  },

  /** Number of days in a phase. */
  phaseTotal(phase, cid) {
    const ph = window.WL ? WL.phase(this._cid(cid), phase) : null;
    return ph ? Math.max(ph.days, ph.authored || 0) : 0;
  },
  phaseDone(phase, cid) { return Object.keys(this.get(cid)[phase] || {}).length; },
  phasePct(phase, cid) {
    const total = this.phaseTotal(phase, cid);
    return total ? Math.min(100, Math.round((this.phaseDone(phase, cid) / total) * 100)) : 0;
  },

  curriculumTotal(cid) {
    return (window.WL ? WL.phases(this._cid(cid)) : []).reduce((s, p) => s + Math.max(p.days, p.authored || 0), 0);
  },
  totalDone(cid) {
    const p = this.get(cid);
    const keys = new Set((window.WL ? WL.phases(this._cid(cid)) : []).map(x => x.key));
    return Object.entries(p).reduce((acc, [k, ph]) => acc + (keys.has(k) ? Object.keys(ph || {}).length : 0), 0);
  },
  totalPct(cid) {
    const total = this.curriculumTotal(cid);
    return total ? Math.min(100, Math.round((this.totalDone(cid) / total) * 100)) : 0;
  },
  /* Core path (Section 11.7): electives and unchosen options do not count. */
  coreTotal(cid) {
    return (window.WL ? WL.corePhases(this._cid(cid)) : []).reduce((s, p) => s + Math.max(p.days, p.authored || 0), 0);
  },
  coreDone(cid) {
    const p = this.get(cid);
    return (window.WL ? WL.corePhases(this._cid(cid)) : []).reduce((acc, ph) => acc + Object.keys(p[ph.key] || {}).length, 0);
  },
  corePct(cid) {
    const total = this.coreTotal(cid);
    return total ? Math.min(100, Math.round((this.coreDone(cid) / total) * 100)) : 0;
  },

  _updateStreak() {
    const today = new Date().toDateString();
    let { lastDate, count } = Store.get(this._streak_key, { lastDate: '', count: 0 });
    if (lastDate === today) return;
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    count = lastDate === yesterday ? count + 1 : 1;
    Store.set(this._streak_key, { lastDate: today, count });
  },
  streak() { return Store.get(this._streak_key, { count: 0 }).count; },

  setLast(cid, info) { Store.update(this._last_key, m => { m[cid] = info; return m; }, {}); },
  getLast(cid) { return (Store.get(this._last_key, {}) || {})[this._cid(cid)] || null; }
};

/* ───────────────────────────────────────────────────────────
   5. NAVIGATION — sidebar generated from curricula.js
─────────────────────────────────────────────────────────── */
function phaseHref(p, root) {
  root = root === undefined ? ctx().root : root;
  return p.folder ? `${root}${WL.phaseDir(p)}/index.html${p.path ? '?c=' + p.curriculumId : ''}` : `${root}roadmap.html?c=${p.curriculumId}#${p.key}`;
}
function lessonCount(p) { return Math.max(p.days, p.authored || 0); }

function buildNavigation(activePage) {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar || !window.WL) return;
  const c = ctx();
  const cur = c.curriculum || WL.curriculum(DEFAULT_CURRICULUM);
  const r = c.root;
  const active = activePage || (c.phase ? c.phase.key : 'dashboard');

  const link = (href, icon, label, isActive, badge = '') =>
    `<a href="${href}" class="nav-link${isActive ? ' active' : ''}"${isActive ? ' aria-current="page"' : ''}>
       <span class="nav-icon" aria-hidden="true">${icon}</span>${label}${badge}</a>`;

  let html = `
    <div class="sidebar-logo">
      <div class="logo-title">${cur.title}</div>
      <div class="logo-sub">${cur.status === 'available' ? `${WL.phases(cur.id).length} phases · ${WL.totalDays(cur.id)} days` : 'Planned'}</div>
    </div>
    <nav class="sidebar-nav" aria-label="Main navigation">
      <div class="nav-section-label">Main</div>
      ${link(r + 'index.html', faIcon('house'), 'Home', active === 'dashboard')}
      ${link(r + 'curricula.html', faIcon('compass'), 'Explore curricula', active === 'curricula')}
      ${link(r + 'roadmap.html?c=' + cur.id, faIcon('map'), 'Roadmap', active === 'roadmap')}`;

  cur.categories.forEach(cat => {
    html += `<div class="nav-section-label">${cat.title}</div>`;
    cat.phases.forEach(ph => {
      const p = WL.phase(cur.id, ph.key);
      const pct = Progress.phasePct(p.key, cur.id);
      const badge = !p.folder ? '<span class="nav-badge nav-badge-muted">Planned</span>'
                  : pct === 100 ? '<span class="nav-badge nav-badge-done">Done</span>'
                  : pct > 0 ? `<span class="nav-badge">${pct}%</span>`
                  : !WL.isCore(p) ? '<span class="nav-badge nav-badge-muted">Elective</span>' : '';
      html += link(phaseHref(p, r), phaseIcon(p), `<span class="nav-num">${p.num}.</span> ${p.name}`, active === p.key, badge);
    });
  });

  html += `</nav>
    <div class="sidebar-footer">
      <div>${cur.title}${WL.hasElectives(cur.id) ? ' core path' : ''}: <strong>${WL.hasElectives(cur.id) ? Progress.corePct(cur.id) : Progress.totalPct(cur.id)}%</strong></div>
      <div>Days completed: <strong>${Progress.totalDone(cur.id)}</strong></div>
    </div>`;
  sidebar.innerHTML = html;
  sidebar.setAttribute('aria-label', 'Site navigation');

  buildAppBar(cur, r);
}

/** Global app bar: panel toggle + WiseLight logo/name at top-left (Azure-portal style), theme + roadmap actions at right. */
function buildAppBar(cur, r) {
  const sidebar = document.getElementById('sidebar');
  document.querySelectorAll('#menuToggle.menu-toggle').forEach(el => el.remove());
  let bar = document.getElementById('wlAppBar');
  if (!bar) {
    bar = document.createElement('header');
    bar.id = 'wlAppBar';
    bar.className = 'wl-appbar';
    document.body.insertBefore(bar, document.body.firstChild);
  }
  bar.innerHTML = `
    <button type="button" class="wl-icon-btn" id="menuToggle" aria-controls="sidebar" aria-expanded="true" aria-label="Show or hide navigation" title="Show or hide navigation">${faIcon('bars')}</button>
    <a class="wl-brand" href="${r}index.html" aria-label="${WL_PLATFORM.name} home">${WL_LOGO_SVG}<span class="wl-brand-name">${WL_PLATFORM.name}</span></a>
    <span class="wl-brand-product">${cur ? cur.title : ''}</span>
    <span class="wl-appbar-spacer"></span>
    <div class="wl-appbar-actions">
      <button type="button" class="wl-search-btn" data-wl-search aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" title="Search all curricula">${faIcon('magnifying-glass')}<span class="wl-search-btn-label">Search</span><span class="wl-search-keys" aria-hidden="true"><kbd>${/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '') ? '⌘' : 'Ctrl'}</kbd><kbd>K</kbd></span></button>
      <a class="wl-appbar-play" href="${r}playground.html" title="Code playground: run your own code in the browser"${/playground\.html$/.test(location.pathname) ? ' aria-current="page"' : ''}>${faIcon('play')}<span>Playground</span></a>
      <a class="wl-icon-btn" href="${r}curricula.html" title="Explore curricula" aria-label="Explore curricula">${faIcon('compass')}</a>
      <a class="wl-icon-btn" href="${r}roadmap.html?c=${cur ? cur.id : ''}" title="Roadmap" aria-label="Roadmap">${faIcon('map')}</a>
      <button type="button" class="wl-icon-btn" id="wlThemeBtn" title="Toggle light and dark theme" aria-label="Toggle light and dark theme"></button>
    </div>`;

  // Favicon = the WiseLight logo
  if (!document.querySelector('link[rel="icon"]')) {
    const fav = document.createElement('link');
    fav.rel = 'icon'; fav.type = 'image/svg+xml'; fav.href = r + 'assets/img/wiselight-logo.svg';
    document.head.appendChild(fav);
  }

  // Theme button in the app bar drives the page's existing toggle (or works alone)
  const themeBtn = document.getElementById('wlThemeBtn');
  const paint = () => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    themeBtn.innerHTML = faIcon(dark ? 'sun' : 'moon');
    themeBtn.setAttribute('aria-pressed', String(dark));
  };
  paint();
  themeBtn.addEventListener('click', () => {
    const pageBtn = document.getElementById('themeToggle');
    if (pageBtn) pageBtn.click();
    else {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      Store.set('cde_theme', next);
    }
    paint();
  });

  // Panel toggle: collapses the rail on desktop, opens it as a drawer on small screens
  const toggle = document.getElementById('menuToggle');
  const small = () => (window.matchMedia ? window.matchMedia('(max-width: 900px)').matches : window.innerWidth <= 900);
  if (Store.get('wl_rail_collapsed', false)) document.body.classList.add('wl-rail-collapsed');
  const sync = () => toggle.setAttribute('aria-expanded', String(small() ? sidebar.classList.contains('open') : !document.body.classList.contains('wl-rail-collapsed')));
  sync();
  toggle.addEventListener('click', () => {
    if (small()) sidebar.classList.toggle('open');
    else { const c = document.body.classList.toggle('wl-rail-collapsed'); Store.set('wl_rail_collapsed', c); }
    sync();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && sidebar && sidebar.classList.contains('open')) { sidebar.classList.remove('open'); sync(); toggle.focus(); }
  });

  // Sticky stack: app bar -> breadcrumb bar -> lesson tabs. Expose the breadcrumb bar height to CSS.
  const tb = document.querySelector('.topbar');
  const setH = () => { const hgt = tb ? tb.offsetHeight : 0; if (hgt > 0) document.documentElement.style.setProperty('--topbar-h', hgt + 'px'); };
  setH();
  window.addEventListener('resize', setH);
  if (tb && window.ResizeObserver) new ResizeObserver(setH).observe(tb);
}

/* ───────────────────────────────────────────────────────────
   6. SHARED UI HELPERS (used by Home / Roadmap / Explore pages)
─────────────────────────────────────────────────────────── */
const WLUI = {
  phaseHref, lessonCount,
  esc(s) { return String(s).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch])); },
  setCurrent(cid) { Store.set('wl_current_curriculum', cid); }
};

/* ───────────────────────────────────────────────────────────
   7. FIVE-TAB DAILY LESSON LAYOUT (Req §3, FR-04)
   The 14 legacy sections are regrouped at runtime into five tabs.
   No lesson content is removed: every original section is moved,
   intact, into its new tab (Req §3.2).
─────────────────────────────────────────────────────────── */
const LESSON_TABS = [
  { id: 'learn',     label: 'Learn',          icon: 'book-open', members: ['objectives', 'theory', 'visual', 'code'] },
  { id: 'practice',  label: 'Practice',       icon: 'dumbbell', members: ['practice', 'miniproject', 'assignments', 'mistakes'] },
  { id: 'revision',  label: 'Quick revision', icon: 'bolt', members: ['summary', 'cheatsheet', 'flashcards'] },
  { id: 'test',      label: 'Test yourself',  icon: 'clipboard-check', members: ['quiz', 'answers', 'interview'] },
  { id: 'resources', label: 'Resources',      icon: 'link', members: ['resources'] }
];
const SECTION_LABELS = {
  objectives: 'Objectives', theory: 'Concepts', visual: 'Visuals', checkpoint: 'Pause and check', code: 'Worked Code',
  practice: 'Exercises', miniproject: 'Mini Project', assignments: 'Assignments', mistakes: 'Common Pitfalls',
  quiz: 'Quiz', answers: 'Answer Key', interview: 'Interview Questions',
  summary: 'Key Takeaways', cheatsheet: 'Cheat Sheet', flashcards: 'Flashcards', resources: 'Resources'
};
const LEGACY_TO_TAB = {};
LESSON_TABS.forEach(t => t.members.forEach(m => { LEGACY_TO_TAB[m] = t.id; }));

function consolidateLessonTabs() {
  const bar = document.querySelector('.section-tabs');
  if (!bar || bar.dataset.consolidated) return;
  const panes = Array.from(document.querySelectorAll('.tab-pane[id]')).filter(p => !p.closest('.section-tabs'));
  if (!panes.length) return;

  // Assign each legacy pane to a tab; unknown sections follow the previous section.
  let lastTab = 'learn';
  const byTab = {}; LESSON_TABS.forEach(t => { byTab[t.id] = []; });
  panes.forEach(p => {
    const tab = LEGACY_TO_TAB[p.id] || lastTab;
    byTab[tab].push(p); lastTab = tab;
  });

  const container = panes[0].parentNode;
  const marker = document.createComment('lesson-tabs');
  container.insertBefore(marker, panes[0]);
  LESSON_TABS.forEach(t => {
    const group = document.createElement('div');
    group.className = 'tab-pane lesson-tab';
    group.id = 'tab-' + t.id;
    group.setAttribute('role', 'tabpanel');
    group.setAttribute('aria-labelledby', 'tabbtn-' + t.id);
    group.tabIndex = 0;

    const members = byTab[t.id];
    if (!members.length && t.id === 'resources') return;   // resources live on the last day of each phase only
    if (members.length > 1) {
      const sub = document.createElement('nav');
      sub.className = 'lesson-subnav';
      sub.setAttribute('aria-label', t.label + ' sections');
      sub.innerHTML = '<span class="lesson-subnav-label">On this tab:</span>' +
        members.map(m => `<a href="#sec-${m.id}" data-jump="sec-${m.id}">${SECTION_LABELS[m.id] || m.id}</a>`).join('');
      group.appendChild(sub);
    }
    if (!members.length) {
      group.innerHTML += '<p class="text-muted">No content has been authored for this section yet.</p>';
    }
    members.forEach(m => {
      const sec = document.createElement('section');
      sec.className = 'lesson-sub lesson-sub-' + m.id;
      sec.id = 'sec-' + m.id;
      sec.setAttribute('aria-label', SECTION_LABELS[m.id] || m.id);
      const eyebrow = document.createElement('div');
      eyebrow.className = 'lesson-sub-eyebrow';
      eyebrow.textContent = SECTION_LABELS[m.id] || m.id;
      sec.appendChild(eyebrow);
      m.classList.remove('tab-pane', 'active');
      m.classList.add('lesson-sub-body');
      sec.appendChild(m);   // original node moved intact (ids, listeners, content preserved)
      group.appendChild(sec);
    });
    container.insertBefore(group, marker);
  });
  marker.remove();

  // Answer key: hidden until the quiz is submitted (no separate Answers tab).
  const answers = document.getElementById('answers');
  if (answers) {
    const sec = answers.closest('.lesson-sub');
    sec.classList.add('answer-key-locked');
    const note = document.createElement('p');
    note.className = 'answer-key-note';
    note.innerHTML = faIcon('lock') + ' Submit the quiz above to unlock the full answer key and explanations.';
    sec.insertBefore(note, answers);
    const sub = document.querySelector('.lesson-subnav a[data-jump="sec-answers"]');
    if (sub) sub.remove();
  }

  // New tab bar
  bar.dataset.consolidated = '1';
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', 'Lesson sections');
  bar.innerHTML = LESSON_TABS.filter(t => document.getElementById('tab-' + t.id)).map((t, i) =>
    `<button class="tab-btn" type="button" role="tab" id="tabbtn-${t.id}" data-tab="tab-${t.id}"
        aria-controls="tab-${t.id}" aria-selected="false" tabindex="-1">
       <span class="tab-ico">${faIcon(t.icon)}</span> ${t.label}<span class="tab-visited" aria-hidden="true"></span>
     </button>`).join('') +
    '<span class="tab-progress" id="tabProgress" aria-live="polite"></span>';
}

function initTabs() {
  const tabs  = Array.from(document.querySelectorAll('.section-tabs .tab-btn'));
  const panes = Array.from(document.querySelectorAll('.tab-pane[id]')).filter(p => !p.closest('.section-tabs'));
  if (!tabs.length) return;
  const pageKey  = 'tab_' + location.pathname;
  const visitKey = 'tabs_visited_' + location.pathname;
  const visited  = new Set(Store.get(visitKey, []));
  const progressEl = document.getElementById('tabProgress');

  function normalise(target) {
    if (!target) return null;
    if (target.startsWith('tab-')) return target;
    return LEGACY_TO_TAB[target] ? 'tab-' + LEGACY_TO_TAB[target] : null;   // legacy saved value
  }

  // Height covered by the sticky chrome (app bar + topbar + lesson tab bar) once the
  // tab bar is stuck. Exposed as --wl-sticky-h so CSS scroll-margin-top keeps
  // jump targets visible beneath it.
  function stickyOffset() {
    const bar = document.querySelector('.section-tabs');
    if (!bar) return 0;
    const cs = window.getComputedStyle ? getComputedStyle(bar) : null;
    const stickTop = cs && cs.position === 'sticky' ? (parseFloat(cs.top) || 0) : 0;
    const h = stickTop + bar.offsetHeight + 8;
    document.documentElement.style.setProperty('--wl-tabs-h', bar.offsetHeight + 'px');
    // The active tab's "On this tab" row is sticky too, so jump targets must clear it as well.
    const sub = document.querySelector('.lesson-tab.active > .lesson-subnav');
    const subH = sub ? sub.offsetHeight : 0;
    document.documentElement.style.setProperty('--wl-sticky-h', (h + subH) + 'px');
    return h;
  }
  // Highlight the section of the active tab that is currently being read.
  function spySubnav() {
    const sub = document.querySelector('.lesson-tab.active > .lesson-subnav');
    if (!sub) return;
    const links = Array.from(sub.querySelectorAll('a[data-jump]'));
    const limit = sub.getBoundingClientRect().bottom + 12;
    let cur = links[0];
    links.forEach(a => { const s = document.getElementById(a.dataset.jump); if (s && s.getBoundingClientRect().top <= limit) cur = a; });
    links.forEach(a => { const on = a === cur; a.classList.toggle('is-active', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  }
  let spyQueued = false;
  window.addEventListener('scroll', () => {
    if (spyQueued) return; spyQueued = true;
    (window.requestAnimationFrame || setTimeout)(() => { spyQueued = false; spySubnav(); });
  }, { passive: true });
  // Bring the start of the active tab into view (only scrolls up past content
  // the reader has already moved beyond; never pushes the page header away).
  function scrollToTabTop(target, { force = false } = {}) {
    const pane = document.getElementById(target);
    if (!pane) return;
    const run = () => {
      const top = Math.max(0, pane.getBoundingClientRect().top + window.scrollY - stickyOffset());
      if (force || window.scrollY > top) window.scrollTo({ top, behavior: 'auto' });
    };
    run();                                         // layout already switched by activate()
    const y = window.scrollY;
    // Re-check once after fonts/images settle, unless something else scrolled meanwhile.
    if (window.requestAnimationFrame) requestAnimationFrame(() => { if (window.scrollY === y) run(); });
  }

  function activate(target, { focus = false, save = true, scroll = false } = {}) {
    target = normalise(target) || tabs[0].dataset.tab;
    if (!document.getElementById(target)) target = tabs[0].dataset.tab;
    tabs.forEach(b => {
      const on = b.dataset.tab === target;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    panes.forEach(p => p.classList.toggle('active', p.id === target));
    document.body.classList.toggle('wl-last-tab', tabs.length > 0 && tabs[tabs.length - 1].dataset.tab === target);
    visited.add(target);
    Store.set(visitKey, Array.from(visited));
    tabs.forEach(b => b.classList.toggle('visited', visited.has(b.dataset.tab)));
    if (save) Store.set(pageKey, target);
    if (progressEl) {
      const i = tabs.findIndex(b => b.dataset.tab === target);
      progressEl.textContent = `Section ${i + 1} of ${tabs.length} · ${visited.size}/${tabs.length} viewed`;
    }
    if (target === 'tab-revision') setTimeout(initFlashcards, 0);
    stickyOffset();
    if (scroll) scrollToTabTop(target);
    spySubnav();
  }

  tabs.forEach((btn, i) => {
    btn.addEventListener('click', () => activate(btn.dataset.tab, { scroll: true }));
    btn.addEventListener('keydown', e => {
      let j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); activate(tabs[j].dataset.tab, { focus: true, scroll: true }); }
    });
  });

  // In-tab jump links
  document.querySelectorAll('.lesson-subnav a[data-jump]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      const el = document.getElementById(a.dataset.jump);
      if (el) { stickyOffset(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
    });
  });

  // Bottom of every tab: step to the previous / next tab. The day navigation
  // (Roadmap, Mark as complete, next day) only shows on the last tab.
  document.body.classList.add('wl-has-tabs');
  tabs.forEach((btn, i) => {
    const pane = document.getElementById(btn.dataset.tab);
    if (!pane || pane.querySelector(':scope > .tab-step-nav')) return;
    const prev = tabs[i - 1], next = tabs[i + 1];
    const label = b => b.textContent.trim();
    const nav = document.createElement('nav');
    nav.className = 'tab-step-nav';
    nav.setAttribute('aria-label', 'Lesson section navigation');
    nav.innerHTML = (prev ? `<button type="button" class="btn btn-ghost tab-step-prev" data-go="${prev.dataset.tab}">← ${label(prev)}</button>` : '<span></span>') +
                    (next ? `<button type="button" class="btn btn-primary tab-step-next" data-go="${next.dataset.tab}">Next: ${label(next)} →</button>` : '');
    pane.appendChild(nav);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.tab-step-nav [data-go]');
    if (!b) return;
    activate(b.dataset.go, { focus: true, scroll: true });
  });

  // Deep link (#quiz, #tab-test, #sec-cheatsheet) > saved tab > first tab
  const hash = location.hash.replace('#', '');
  const hashEl = hash && document.getElementById(hash);
  const hashTab = hashEl && hashEl.closest && hashEl.closest('.lesson-tab');
  const fromHash = hash && (normalise(hash) || (hash.startsWith('sec-') && normalise(hash.slice(4))) || (hashTab && hashTab.id));
  activate(fromHash || Store.get(pageKey, null), { save: !fromHash });
  stickyOffset();
  if (fromHash) setTimeout(() => {
    const el = document.getElementById(hash);
    if (el && !el.classList.contains('lesson-tab') && el.scrollIntoView) { el.scrollIntoView({ block: 'start' }); flashTarget(el); }
    else scrollToTabTop(fromHash, { force: true });
  }, 0);
  window.addEventListener('resize', stickyOffset);
  window.WLActivateTab = id => activate(id, { scroll: true });
  window.WLScrollToTabTop = id => scrollToTabTop(id, { force: true });
}

/* ───────────────────────────────────────────────────────────
   8. QUIZ ENGINE (FR-07, Req §3.1)
   Select → submit → per-question feedback + explanation → score → retry.
─────────────────────────────────────────────────────────── */
function initQuiz() {
  const scope     = document.getElementById('quiz') || document.getElementById('quizContainer');
  const submitBtn = document.getElementById('quizSubmit');
  const resetBtn  = document.getElementById('quizReset');
  const resultEl  = document.getElementById('quizResult');
  if (!scope || !submitBtn) return;
  const questions = Array.from(scope.querySelectorAll('.quiz-q'));
  if (!questions.length) return;

  // Explanations from the answer key, matched by position when counts agree.
  const answersPane = document.getElementById('answers');
  let entries = [];
  if (answersPane) {
    entries = Array.from(answersPane.querySelectorAll('.answer-item'));
    if (!entries.length) entries = Array.from(answersPane.querySelectorAll(':scope > .card, :scope > div > .card'));
  }
  const canExplain = entries.length === questions.length;

  if (resultEl) { resultEl.setAttribute('role', 'status'); resultEl.setAttribute('aria-live', 'polite'); }
  if (resetBtn) resetBtn.innerHTML = faIcon('rotate-left') + ' Retry quiz';

  questions.forEach((q, qi) => {
    const prompt = q.querySelector('.quiz-label, .quiz-text');
    if (prompt) { prompt.id = prompt.id || `quiz-q${qi + 1}-prompt`; q.setAttribute('aria-labelledby', prompt.id); }
    q.setAttribute('role', 'radiogroup');
    const opts = Array.from(q.querySelectorAll('.quiz-opt'));
    opts.forEach((o, oi) => {
      o.setAttribute('role', 'radio');
      o.setAttribute('aria-checked', 'false');
      o.tabIndex = oi === 0 ? 0 : -1;
    });
  });

  let submitted = false;

  function select(opt) {
    if (submitted || !opt) return;
    const q = opt.closest('.quiz-q');
    q.querySelectorAll('.quiz-opt').forEach(o => { o.classList.remove('selected'); o.setAttribute('aria-checked', 'false'); o.tabIndex = -1; });
    opt.classList.add('selected'); opt.setAttribute('aria-checked', 'true'); opt.tabIndex = 0;
    q.classList.remove('q-unanswered-warn');
  }

  scope.addEventListener('click', e => select(e.target.closest('.quiz-opt')));
  scope.addEventListener('keydown', e => {
    const opt = e.target.closest && e.target.closest('.quiz-opt');
    if (!opt) return;
    const opts = Array.from(opt.closest('.quiz-q').querySelectorAll('.quiz-opt'));
    const i = opts.indexOf(opt);
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); select(opt); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = opts[(i + 1) % opts.length]; n.tabIndex = 0; n.focus(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = opts[(i - 1 + opts.length) % opts.length]; n.tabIndex = 0; n.focus(); }
  });

  submitBtn.addEventListener('click', () => {
    if (submitted) return;
    const missing = questions.filter(q => !q.querySelector('.quiz-opt.selected'));
    if (missing.length) {
      missing.forEach(q => q.classList.add('q-unanswered-warn'));
      if (resultEl) {
        resultEl.innerHTML = `<div class="quiz-msg">${faIcon('circle-exclamation')} Answer all ${questions.length} questions before you submit. ${missing.length} ${missing.length === 1 ? 'question is' : 'questions are'} still unanswered.</div>`;
        resultEl.classList.add('show');
      }
      if (missing[0].scrollIntoView) missing[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    let correct = 0, wrong = 0, unanswered = 0;
    const responses = [];
    questions.forEach((q, qi) => {
      const opts = Array.from(q.querySelectorAll('.quiz-opt'));
      const sel  = q.querySelector('.quiz-opt.selected');
      const right = q.querySelector('.quiz-opt[data-correct="true"]');
      if (right) right.classList.add('correct');
      let status;
      if (!sel) { unanswered++; status = 'unanswered'; }
      else if (sel.dataset.correct === 'true') { correct++; status = 'correct'; }
      else { wrong++; status = 'wrong'; sel.classList.add('wrong'); }
      responses.push(sel ? opts.indexOf(sel) : null);
      q.classList.add('q-' + status);
      const badge = document.createElement('div');
      badge.className = 'quiz-status quiz-status-' + status;
      badge.innerHTML = status === 'correct' ? faIcon('circle-check') + ' Correct' : status === 'wrong' ? faIcon('circle-xmark') + ' Incorrect' : faIcon('circle-minus') + ' Not answered';
      q.appendChild(badge);
      if (canExplain) {
        const ex = document.createElement('div');
        ex.className = 'quiz-explain';
        ex.innerHTML = '<div class="quiz-explain-title">Explanation</div>' + entries[qi].innerHTML;
        q.appendChild(ex);
      }
      opts.forEach(o => o.setAttribute('aria-disabled', 'true'));
    });

    submitted = true;
    submitBtn.disabled = true;
    scope.classList.add('quiz-submitted');
    const sec = answersPane && answersPane.closest('.lesson-sub');
    if (sec) sec.classList.remove('answer-key-locked');

    const total = questions.length;
    const pct = Math.round((correct / total) * 100);
    const msg = pct === 100 ? 'Perfect score. All answers are correct.' :
                pct >= 80  ? 'Well done. Review the questions you missed.' :
                pct >= 60  ? 'Good effort. Review the questions you missed, then retry.' :
                             'Revisit the Learn tab, then retry.';
    if (resultEl) {
      resultEl.innerHTML = `<div class="quiz-score">${correct} / ${total}</div>
        <div class="quiz-msg">${pct}% — ${msg}</div>
        <div class="quiz-breakdown"><span class="qb-correct">${faIcon('circle-check')} ${correct} correct</span><span class="qb-wrong">${faIcon('circle-xmark')} ${wrong} incorrect</span><span class="qb-unanswered">${faIcon('circle-minus')} ${unanswered} not answered</span></div>`;
      resultEl.classList.add('show');
    }
    // QuizAttempt (Req §7) — stored locally
    const key = 'quiz_' + location.pathname;
    const attempts = Store.get(key + '_attempts', []);
    const attempt = { curriculumId: ctx().curriculumId, responses, score: correct, total, pct, attemptedAt: new Date().toISOString() };
    attempts.push(attempt);
    Store.set(key + '_attempts', attempts.slice(-20));
    Store.set(key, { score: correct, total, pct, date: attempt.attemptedAt });
    document.dispatchEvent(new CustomEvent('wl:quiz-complete', { detail: { correct, total, pct } }));
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      questions.forEach(q => {
        q.classList.remove('q-correct', 'q-wrong', 'q-unanswered');
        q.querySelectorAll('.quiz-status, .quiz-explain').forEach(n => n.remove());
        q.querySelectorAll('.quiz-opt').forEach((o, i) => {
          o.classList.remove('selected', 'correct', 'wrong');
          o.setAttribute('aria-checked', 'false'); o.removeAttribute('aria-disabled'); o.tabIndex = i === 0 ? 0 : -1;
        });
      });
      submitted = false;
      submitBtn.disabled = false;
      scope.classList.remove('quiz-submitted');
      const sec = answersPane && answersPane.closest('.lesson-sub');
      if (sec) sec.classList.add('answer-key-locked');
      if (resultEl) { resultEl.classList.remove('show'); resultEl.innerHTML = ''; }
      const first = scope.querySelector('.quiz-opt'); if (first) first.focus();
    });
  }
}

/* ───────────────────────────────────────────────────────────
   9a. FLASHCARD ENGINE (FR-08)
─────────────────────────────────────────────────────────── */
function initFlashcards() {
  const CARDS = window.FLASHCARD_DATA || [];
  const area = document.getElementById('flashcardArea');
  if (!CARDS.length || !area) return;
  if (window._fcRender) { window._fcRender(); return; }
  const prevBtn = document.getElementById('fcPrev');
  const nextBtn = document.getElementById('fcNext');
  const counter = document.getElementById('fcCounter');
  const knownBtn  = document.getElementById('fcKnown');
  const reviewBtn = document.getElementById('fcReview');
  const stateKey = 'fc_' + location.pathname;
  const saved = Store.get(stateKey, { known: [], review: [] });
  let idx = 0;
  const known = new Set(saved.known), review = new Set(saved.review);
  const persist = () => Store.set(stateKey, { known: [...known], review: [...review] });
  area.setAttribute('aria-live', 'polite');

  function render() {
    const c = CARDS[idx];
    area.innerHTML = `
      <div class="flashcard" id="flashcard" role="button" tabindex="0" aria-pressed="false"
           aria-label="Flashcard ${idx + 1} of ${CARDS.length}. Press Enter or Space to flip.">
        <div class="fc-face fc-front">
          <div class="fc-label">Question ${idx + 1} of ${CARDS.length}</div>
          <div class="fc-q-mid"><div class="fc-q">${c.q}</div></div>
          <div class="fc-hint">Select or press Enter to reveal the answer</div>
        </div>
        <div class="fc-face fc-back"><div class="fc-a">${c.a}</div></div>
      </div>`;
    const card = document.getElementById('flashcard');
    const flip = () => { const f = card.classList.toggle('flipped'); card.setAttribute('aria-pressed', String(f)); };
    card.addEventListener('click', flip);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
      else if (e.key === 'ArrowRight') { idx = (idx + 1) % CARDS.length; render(); document.getElementById('flashcard').focus(); }
      else if (e.key === 'ArrowLeft') { idx = (idx - 1 + CARDS.length) % CARDS.length; render(); document.getElementById('flashcard').focus(); }
    });
    if (counter) counter.textContent = `${idx + 1} / ${CARDS.length} · ${known.size} known`;
    if (knownBtn)  { knownBtn.style.opacity  = known.has(idx)  ? '1' : '.5'; knownBtn.setAttribute('aria-pressed', String(known.has(idx))); }
    if (reviewBtn) { reviewBtn.style.opacity = review.has(idx) ? '1' : '.5'; reviewBtn.setAttribute('aria-pressed', String(review.has(idx))); }
  }
  window._fcRender = render;
  render();
  if (prevBtn) prevBtn.addEventListener('click', () => { idx = (idx - 1 + CARDS.length) % CARDS.length; render(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { idx = (idx + 1) % CARDS.length; render(); });
  if (knownBtn)  knownBtn.addEventListener('click',  () => { known.add(idx); review.delete(idx); persist(); render(); });
  if (reviewBtn) reviewBtn.addEventListener('click', () => { review.add(idx); known.delete(idx); persist(); render(); });
}

/* ───────────────────────────────────────────────────────────
   9b. CHEAT-SHEET SEARCH (FR-14)
─────────────────────────────────────────────────────────── */
function initCheatSheetSearch() {
  const sheet = document.getElementById('cheatsheet');
  if (!sheet || sheet.querySelector('.cheat-search')) return;
  const wrap = document.createElement('div');
  wrap.className = 'cheat-search';
  wrap.innerHTML = `<label for="cheatSearchInput" class="sr-only">Search the cheat sheet</label>
    <input type="search" id="cheatSearchInput" placeholder="Search this cheat sheet" autocomplete="off">
    <span class="cheat-search-count" id="cheatSearchCount" aria-live="polite"></span>`;
  sheet.insertBefore(wrap, sheet.firstChild);
  const input = wrap.querySelector('input');
  const count = wrap.querySelector('#cheatSearchCount');
  const items = () => Array.from(sheet.querySelectorAll('tr, li, .code-block, .card, .callout, p'))
    .filter(el => !el.closest('.cheat-search') && !(el.tagName === 'TR' && el.querySelector('th')) && !(el.tagName === 'P' && el.closest('.card, .callout, li')));
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    const list = items();
    list.forEach(el => {
      const hit = !q || el.textContent.toLowerCase().includes(q);
      el.classList.toggle('cheat-hidden', !hit);
      if (hit) shown++;
    });
    count.textContent = q ? `${shown} match${shown === 1 ? '' : 'es'}` : '';
  });
}

/* ───────────────────────────────────────────────────────────
   10. ACCORDION, HINTS/SOLUTIONS, CODE COPY (FR-06, FR-15)
─────────────────────────────────────────────────────────── */
function initAccordion() {
  document.querySelectorAll('.iq-header').forEach(header => {
    header.setAttribute('role', 'button');
    header.tabIndex = 0;
    header.setAttribute('aria-expanded', 'false');
    const toggle = () => {
      const body = header.nextElementSibling;
      if (!body) return;
      const isOpen = body.classList.contains('open');
      const scope = header.closest('.lesson-sub-body') || document;
      scope.querySelectorAll('.iq-body').forEach(b => b.classList.remove('open'));
      scope.querySelectorAll('.iq-header').forEach(h => { h.classList.remove('open'); h.setAttribute('aria-expanded', 'false'); });
      if (!isOpen) { body.classList.add('open'); header.classList.add('open'); header.setAttribute('aria-expanded', 'true'); }
    };
    header.addEventListener('click', toggle);
    header.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  });
}

/* Authoring convention: any element with class "hint", "solution" or
   "advanced" is turned into a collapsed <details> so learners are not
   spoiled (progressive disclosure, Req §3.1). */
function initDisclosures() {
  const labels = { hint: 'Show hint', solution: 'Show solution', advanced: 'Go deeper (optional)' };
  Object.keys(labels).forEach(cls => {
    document.querySelectorAll(`.lesson-sub-body .${cls}:not(details)`).forEach(el => {
      const d = document.createElement('details');
      d.className = 'disclosure disclosure-' + cls;
      const s = document.createElement('summary');
      s.textContent = el.dataset.label || labels[cls];
      d.appendChild(s);
      el.parentNode.insertBefore(d, el);
      d.appendChild(el);
    });
  });
}

function initCodeCopy() {
  document.querySelectorAll('.code-copy').forEach(btn => {
    btn.setAttribute('aria-label', 'Copy code to clipboard');
    btn.addEventListener('click', () => {
      const pre = btn.closest('.code-block').querySelector('pre');
      if (!pre) return;
      const orig = btn.textContent;
      const done = () => { btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = orig; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(pre.textContent).then(done).catch(fallback);
      } else fallback();
      function fallback() {
        const ta = document.createElement('textarea');
        ta.value = pre.textContent; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch {}
        document.body.removeChild(ta); done();
      }
    });
  });
}

/* ───────────────────────────────────────────────────────────
   11. DAY + PHASE PAGE ENHANCEMENT
   Breadcrumbs, lesson header, and prev/next phase links are
   derived from curricula.js so they always follow the current
   roadmap order (Req §2, FR-11).
─────────────────────────────────────────────────────────── */
function breadcrumbHtml(parts) {
  return parts.map((p, i) => i === parts.length - 1
    ? `<span class="current" aria-current="page">${p.label}</span>`
    : `<a href="${p.href}">${p.label}</a><span class="sep" aria-hidden="true">›</span>`).join('');
}

function phaseNeighbourLink(p, dir, root) {
  if (!p) return null;
  return { href: phaseHref(p, root), text: dir === 'prev' ? `← Phase ${p.num}: ${p.name}` : `Phase ${p.num}: ${p.name} →` };
}

function enhanceDayPage() {
  const c = ctx(); if (!c.isDay) return;
  const p = c.phase, cur = c.curriculum, total = lessonCount(p);
  const nb = WL.neighbours(cur.id, p.key);

  const bc = document.querySelector('.topbar .breadcrumb');
  if (bc) {
    bc.setAttribute('aria-label', 'Breadcrumb');
    bc.innerHTML = breadcrumbHtml([
      { label: 'Home', href: c.root + 'index.html' },
      { label: cur.title, href: c.root + 'roadmap.html?c=' + cur.id },
      { label: `Phase ${p.num} — ${WLUI.esc(p.name)}`, href: 'index.html' },
      { label: `Day ${c.dayNum}` }
    ]);
  }

  // Lesson header: curriculum · category · phase · day (Req §3.1)
  const page = document.querySelector('.page');
  const h1 = page && page.querySelector('h1');
  if (h1 && !page.querySelector('.lesson-context')) {
    const ctxLine = document.createElement('div');
    ctxLine.className = 'lesson-context';
    ctxLine.innerHTML = `<span>${cur.title}</span><span aria-hidden="true">·</span><span>${p.category}</span><span aria-hidden="true">·</span><span>Phase ${p.num} of ${nb.count}: ${WLUI.esc(p.name)}</span>${WL.hasElectives(cur.id) ? `<span aria-hidden="true">·</span><span class="wl-path-tag ${WL.isCore(p) ? 'core' : 'elective'}">${WL.isCore(p) ? 'Core path' : 'Elective'}</span>` : ''}`;
    h1.parentNode.insertBefore(ctxLine, h1);
  }
  const meta = page && page.querySelector('.meta-bar');
  if (meta) {
    meta.querySelectorAll('.meta-item span').forEach(s => {
      if (/^Day \d+ of \d+/.test(s.textContent.trim())) {
        s.textContent = `Day ${c.dayNum} of ${lessonCount(p)}`;
      }
    });
    const pct = Progress.phasePct(p.key, cur.id);
    const prog = document.createElement('div');
    prog.className = 'meta-item meta-progress';
    prog.innerHTML = `${faIcon('chart-line')} <span id="phaseProgressMeta">Phase ${pct}% complete</span>`;
    meta.appendChild(prog);
  }

  // Prev/next across phase boundaries follow the new roadmap order.
  const nav = page && page.querySelector('.day-nav');
  if (nav) {
    const isLastAuthored = c.dayNum >= (p.authored || 0);
    const next = nav.querySelector('.next-btn');
    if (next && (isLastAuthored || /^\.\.\//.test(next.getAttribute('href') || ''))) {
      const l = phaseNeighbourLink(nb.next, 'next', c.root);
      if (l) { next.setAttribute('href', l.href); next.textContent = `Next: ${l.text}`; }
      else { next.setAttribute('href', c.root + 'roadmap.html?c=' + cur.id); next.textContent = 'Back to roadmap'; }
      next.removeAttribute('aria-disabled');
    }
    const prev = nav.querySelector('.prev-btn');
    if (prev && /^\.\.\//.test(prev.getAttribute('href') || '')) {
      prev.setAttribute('href', 'index.html'); prev.textContent = '← Phase overview';
    }
    if (!nav.querySelector('.roadmap-btn')) {
      const mid = document.createElement('div');
      mid.className = 'day-nav-mid';
      mid.innerHTML = `<a href="../roadmap.html?c=${cur.id}" class="btn btn-ghost roadmap-btn">${faIcon('map')} Roadmap</a>
        <button type="button" class="btn btn-primary" id="markCompleteBtnBottom">${faIcon('circle', 'fa-regular')} Mark as complete</button>`;
      const nextEl = nav.querySelector('.next-btn');
      nav.insertBefore(mid, nextEl || null);
    }
  }

  document.title = `Day ${c.dayNum} — ${p.name} · ${cur.title} · ${WL_PLATFORM.name}`;
  WLUI.setCurrent(cur.id);
  Progress.setLast(cur.id, { phase: p.key, day: c.dayKey, folder: p.folder, file: c.file, title: h1 ? h1.textContent.trim() : `Day ${c.dayNum}`, at: new Date().toISOString() });
}

function enhancePhasePage() {
  const c = ctx(); if (!c.isPhaseOverview) return;
  const p = c.phase, cur = c.curriculum, nb = WL.neighbours(cur.id, p.key);
  const total = lessonCount(p), done = Progress.phaseDone(p.key, cur.id), pct = Progress.phasePct(p.key, cur.id);

  const bc = document.querySelector('.topbar .breadcrumb');
  if (bc) {
    bc.setAttribute('aria-label', 'Breadcrumb');
    bc.innerHTML = breadcrumbHtml([
      { label: 'Home', href: c.root + 'index.html' },
      { label: cur.title, href: c.root + 'roadmap.html?c=' + cur.id },
      { label: `Phase ${p.num} — ${WLUI.esc(p.name)}` }
    ]);
  }
  // Replace "Phase N of 25" labels
  const walker = document.createTreeWalker(document.querySelector('.page') || document.body, NodeFilter.SHOW_TEXT);
  const fix = [];
  while (walker.nextNode()) if (/Phase \d+ of \d+/.test(walker.currentNode.nodeValue)) fix.push(walker.currentNode);
  const pathLabel = WL.hasElectives(cur.id) ? (WL.isCore(p) ? ' · Core path' : ' · Elective') : '';
  fix.forEach(n => { n.nodeValue = n.nodeValue.replace(/Phase \d+ of \d+/, `Phase ${p.num} of ${nb.count} · ${p.category}${pathLabel}`); });

  const heroTitle = document.querySelector('.hero .hero-title');
  if (heroTitle) heroTitle.textContent = p.name;

  // Stats driven by planned duration
  document.querySelectorAll('.stat-card').forEach(card => {
    const lbl = card.querySelector('.stat-label'); const val = card.querySelector('.stat-value');
    if (lbl && val && /total days/i.test(lbl.textContent)) { val.textContent = p.days; lbl.textContent = 'Planned Days'; }
  });
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('statDone', done); set('statPct', pct + '%'); set('phasePctLabel', pct + '%');
  const bar = document.getElementById('phaseProgressBar'); if (bar) bar.style.width = pct + '%';
  set('phaseDoneLabel', `${done} of ${total} days completed`);

  // Prev / next phase links follow the new order
  document.querySelectorAll('.page a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (!/^\.\.\/phase-[^/]+\/index\.html$/.test(href)) return;
    const isPrev = a.textContent.includes('←');
    const l = phaseNeighbourLink(isPrev ? nb.prev : nb.next, isPrev ? 'prev' : 'next', c.root);
    if (l) { a.setAttribute('href', l.href); a.textContent = l.text; }
    else if (isPrev) { a.setAttribute('href', c.root + 'roadmap.html?c=' + cur.id); a.textContent = '← Roadmap'; }
    else { a.setAttribute('href', c.root + 'roadmap.html?c=' + cur.id); a.textContent = 'Roadmap →'; }
  });

  // Hard-coded "Complete → Dashboard" links on the old last phase now point to the next phase
  document.querySelectorAll(`.page a[href="${c.root}index.html"]`).forEach(a => {
    const t = a.textContent;
    if (/Dashboard/.test(t) && t.includes('←')) { a.textContent = '← Home'; return; }
    if (/Complete/i.test(t) && nb.next) { const l = phaseNeighbourLink(nb.next, 'next', c.root); a.setAttribute('href', l.href); a.textContent = l.text; }
  });

  // Day completion markers on the day list (FR-03, FR-10)
  document.querySelectorAll('.page a[href^="day-"]').forEach(a => {
    const m = a.getAttribute('href').match(/^(day-\d+)\.html$/);
    if (!m || !Progress.isComplete(p.key, m[1], cur.id)) return;
    const row = a.closest('.day-item') || a;
    row.classList.add('day-done');
    if (!row.querySelector('.day-done-badge')) {
      const b = document.createElement('span'); b.className = 'day-done-badge'; b.innerHTML = faIcon('circle-check') + ' Done';
      (row.querySelector('.day-num') || row).appendChild(b);
    }
  });

  document.title = `Phase ${p.num} — ${p.name} · ${cur.title} · ${WL_PLATFORM.name}`;
  WLUI.setCurrent(cur.id);
}

/* ───────────────────────────────────────────────────────────
   12. COMPLETION CONTROL (FR-10)
─────────────────────────────────────────────────────────── */
function initDayComplete() {
  const btns = [document.getElementById('markCompleteBtn'), document.getElementById('markCompleteBtnBottom')].filter(Boolean);
  if (!btns.length) return;
  const c = ctx();
  const src = document.getElementById('markCompleteBtn');
  const phase = (src && src.dataset.phase) || (c.phase && c.phase.key);
  const day   = (src && src.dataset.day) || c.dayKey;
  const cid   = c.curriculumId;
  const hasQuiz = !!document.querySelector('.quiz-q') && !!document.getElementById('quizSubmit');
  const quizKey = `wl_quiz_complete_${cid}_${phase}_${day}`;

  // Note under the bottom button: completion is earned by finishing the quiz
  const bottom = document.getElementById('markCompleteBtnBottom');
  if (hasQuiz && !document.getElementById('completeNote')) {
    const note = document.createElement('p');
    note.id = 'completeNote';
    note.className = 'complete-note';
    note.innerHTML = faIcon('circle-info') + ' This day is marked complete automatically when you submit the <strong>Test yourself</strong> quiz with every question answered.';
    const nav = bottom ? bottom.closest('.day-nav') : null;
    if (nav) nav.insertAdjacentElement('afterend', note);
    const qs = document.getElementById('quizSubmit');
    if (qs && !document.getElementById('quizCompleteHint')) {
      const hint = document.createElement('p');
      hint.id = 'quizCompleteHint'; hint.className = 'complete-note';
      hint.innerHTML = faIcon('circle-info') + ' Answer every question, then submit. Submitting marks this day as complete.';
      qs.parentNode.insertBefore(hint, qs.parentNode.firstChild);
    }
  }

  function unlocked() { return !hasQuiz || Store.get(quizKey, false) || Progress.isComplete(phase, day, cid); }

  function refresh() {
    const done = Progress.isComplete(phase, day, cid);
    const open = unlocked();
    btns.forEach(btn => {
      btn.innerHTML = done ? faIcon('circle-check') + ' Completed'
                    : open ? faIcon('circle', 'fa-regular') + ' Mark as complete'
                           : faIcon('lock') + ' Finish the quiz to complete';
      btn.classList.toggle('btn-success', done);
      btn.classList.toggle('btn-primary', !done && open);
      btn.classList.toggle('btn-locked', !done && !open);
      btn.setAttribute('aria-pressed', String(done));
      btn.setAttribute('aria-disabled', String(!done && !open));
      btn.title = done ? 'Completed. Select to mark as not complete.' : open ? 'Mark this day as complete' : 'Go to the Test yourself quiz. Submitting it with every question answered completes this day.';
    });
    const meta = document.getElementById('phaseProgressMeta');
    if (meta) meta.textContent = `Phase ${Progress.phasePct(phase, cid)}% complete`;
  }
  refresh();

  function goToQuiz() {
    const tb = document.getElementById('tabbtn-test');
    if (tb) tb.click();                      // activates the tab and returns to its top
    const q = document.getElementById('quiz') || document.getElementById('quizContainer');
    if (q && q.scrollIntoView) q.scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  btns.forEach(btn => btn.addEventListener('click', () => {
    if (Progress.isComplete(phase, day, cid)) Progress.markIncomplete(phase, day, cid);
    else if (!unlocked()) { goToQuiz(); return; }
    else Progress.markComplete(phase, day, cid);
    refresh();
    buildNavigation(window.CDE_ACTIVE_PAGE);
  }));

  document.addEventListener('wl:quiz-complete', () => {
    Store.set(quizKey, true);
    if (!Progress.isComplete(phase, day, cid)) {
      Progress.markComplete(phase, day, cid);
      buildNavigation(window.CDE_ACTIVE_PAGE);
    }
    refresh();
    const res = document.getElementById('quizResult');
    if (res && !res.querySelector('.quiz-complete-msg')) {
      res.insertAdjacentHTML('beforeend', `<div class="quiz-complete-msg">${faIcon('circle-check')} Day marked as complete.</div>`);
    }
  });
}

/* ───────────────────────────────────────────────────────────
   12b. GLOBAL SEARCH (app bar button, Ctrl/Cmd + K, "/")
   Curricula and phases come from curricula.js; lesson content comes from
   assets/js/search-index.js (built by tools/build_search_index.py), loaded
   the first time search opens.
─────────────────────────────────────────────────────────── */
const SEARCH_INDEX_V = '2026-12-30b';

// Stable ids for lesson headings so search results can deep-link to them.
// Must match slug() in tools/build_search_index.py.
function assignHeadingIds() {
  const page = document.querySelector('.page');
  if (!page) return;
  const used = {};
  page.querySelectorAll('h2, h3, h4').forEach(h => {
    if (h.id) return;
    const s = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/^-+|-+$/g, '');
    const base = 'h-' + (s || 'section');
    used[base] = (used[base] || 0) + 1;
    h.id = used[base] === 1 ? base : base + '-' + used[base];
  });
}

function flashTarget(el) {
  if (!el || !el.classList) return;
  el.classList.remove('wl-hit');
  void el.offsetWidth;
  el.classList.add('wl-hit');
  setTimeout(() => el.classList.remove('wl-hit'), 2200);
}

// Same-page result (or any #anchor change): open the right lesson tab, then scroll to it.
function revealHash() {
  const id = decodeURIComponent(location.hash.replace('#', ''));
  const el = id && document.getElementById(id);
  if (!el) return;
  const tab = el.classList.contains('lesson-tab') ? el : el.closest('.lesson-tab');
  if (tab && window.WLActivateTab && !tab.classList.contains('active')) window.WLActivateTab(tab.id);
  setTimeout(() => {
    if (el !== tab && el.scrollIntoView) el.scrollIntoView({ block: 'start' });
    flashTarget(el);
  }, 30);
}

function initSearch() {
  if (document.getElementById('wlSearch')) return;
  const RECENT_KEY = 'wl_recent_searches';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const wrap = document.createElement('div');
  wrap.className = 'wl-search';
  wrap.id = 'wlSearch';
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="wl-search-backdrop" data-wl-close></div>
    <div class="wl-search-panel" role="dialog" aria-modal="true" aria-labelledby="wlSearchTitle">
      <h2 id="wlSearchTitle" class="wl-visually-hidden">Search all curricula</h2>
      <div class="wl-search-field">
        ${faIcon('magnifying-glass')}
        <input type="search" id="wlSearchInput" role="combobox" aria-expanded="false" aria-controls="wlSearchList"
               aria-autocomplete="list" autocomplete="off" spellcheck="false"
               placeholder="Search topics, lessons and phases in every curriculum">
        <button type="button" class="wl-search-esc" data-wl-close aria-label="Close search">Esc</button>
      </div>
      <div class="wl-search-status" id="wlSearchStatus" aria-live="polite"></div>
      <ul class="wl-search-list" id="wlSearchList" role="listbox" aria-label="Search results"></ul>
      <div class="wl-search-foot" aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  const input = wrap.querySelector('#wlSearchInput');
  const list = wrap.querySelector('#wlSearchList');
  const status = wrap.querySelector('#wlSearchStatus');
  let docs = null, loading = null, results = [], sel = 0, opener = null, timer = null;

  function loadIndex() {
    if (window.WL_SEARCH_INDEX) return Promise.resolve(window.WL_SEARCH_INDEX);
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = ctx().root + 'assets/js/search-index.js?v=' + SEARCH_INDEX_V;
      s.onload = () => window.WL_SEARCH_INDEX ? resolve(window.WL_SEARCH_INDEX) : reject(new Error('empty index'));
      s.onerror = () => { loading = null; s.remove(); reject(new Error('index failed to load')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function buildDocs(idx) {
    const r = ctx().root, out = [];
    const add = o => { o.nt = norm(o.title); o.hay = norm([o.title, o.crumb, o.snip, o.kw].join(' ')); out.push(o); };
    if (window.WL) {
      WL.curricula().forEach(c => {
        add({ kind: 'Curriculum', icon: 'graduation-cap', title: c.courseName || c.title, crumb: c.status === 'available' ? 'Curriculum' : 'Curriculum · Planned',
              snip: c.description || '', kw: c.title, url: r + 'roadmap.html?c=' + c.id, w: 4 });
        WL.phases(c.id).forEach(p => add({ kind: 'Phase', icon: 'layer-group', title: `Phase ${p.num}: ${p.name}`,
              crumb: `${c.title} · ${p.category}${p.folder ? '' : ' · Planned'}`, snip: (p.topics || []).join(' · '), kw: '', url: phaseHref(p, r), w: 4 }));
      });
    }
    [['Playground', 'playground.html', 'Write and run your own Python code in the browser', 'play'],
     ['Explore curricula', 'curricula.html', 'Browse every learning path', 'compass'],
     ['Home', 'index.html', 'Dashboard, progress and continue learning', 'house']]
      .forEach(([t, u, d, i]) => add({ kind: 'Page', icon: i, title: t, crumb: 'WiseLight', snip: d, kw: '', url: r + u, w: 2 }));
    ((idx && idx.pages) || []).forEach(pg => {
      const ph = window.WL ? WL.phaseByFolder(pg.f) : null;
      const cur = ph && window.WL ? WL.curriculum(ph.curriculumId) : null;
      const where = (cur ? cur.title + ' · ' : '') + (ph ? `Phase ${ph.num}: ${ph.name}` : pg.f);
      const url = r + pg.f + '/' + pg.n;
      add({ kind: 'Lesson', icon: 'book-open', title: pg.t, crumb: where, snip: pg.s, kw: '', url, w: 5, pg: url });
      const day = (pg.t.match(/^Day\s+\d+/i) || [pg.t.slice(0, 30)])[0];
      pg.e.forEach(e => add(e[0] === 'h'
        ? { kind: 'Topic', icon: 'hashtag', title: e[2], crumb: `${where} · ${day} · ${e[4]}`, snip: e[3], kw: e[5], url: url + '#' + e[1], w: 3, pg: url }
        : { kind: 'Section', icon: 'bookmark', title: e[2], crumb: `${where} · ${pg.t}`, snip: e[3], kw: e[5], url: url + '#' + e[1], w: 1, pg: url }));
    });
    return out;
  }

  function tokens(q) { return norm(q).split(/[^a-z0-9+#_]+/).filter(Boolean); }

  function run(q) {
    const toks = tokens(q);
    if (!toks.length || !docs) return [];
    const starts = toks.map(t => new RegExp('(^|[^a-z0-9])' + reEsc(t)));
    const phrase = norm(q).trim();
    const scored = [];
    for (const d of docs) {
      let s = 0, ok = true;
      for (let i = 0; i < toks.length; i++) {
        const t = toks[i];
        if (d.hay.indexOf(t) < 0) { ok = false; break; }
        const ti = d.nt.indexOf(t);
        if (ti >= 0) s += starts[i].test(d.nt) ? 12 : 6;
        else s += starts[i].test(d.hay) ? 2 : 1;
      }
      if (!ok) continue;
      if (toks.length > 1 && d.nt.indexOf(phrase) >= 0) s += 10;
      if (d.nt === phrase) s += 15;
      scored.push([s + d.w, d]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    // At most 3 results per lesson page so one lesson can't crowd out the rest.
    const perPage = {}, out = [];
    for (const [, d] of scored) {
      if (d.pg) { perPage[d.pg] = (perPage[d.pg] || 0) + 1; if (perPage[d.pg] > 3) continue; }
      out.push(d);
      if (out.length === 40) break;
    }
    return out;
  }

  function mark(text, toks) {
    text = String(text == null ? '' : text);
    if (!toks.length) return esc(text);
    const re = new RegExp('(' + toks.map(reEsc).join('|') + ')', 'gi');
    return text.split(re).map((part, i) => i % 2 ? '<mark>' + esc(part) + '</mark>' : esc(part)).join('');
  }
  function snippet(text, toks) {
    if (!text) return '';
    const n = norm(text);
    let at = -1;
    toks.some(t => (at = n.indexOf(t)) >= 0);
    if (at > 50) return '…' + text.slice(at - 40);
    return text;
  }

  function recent() { const v = Store.get(RECENT_KEY, []); return Array.isArray(v) ? v : []; }
  function remember(q) {
    q = q.trim(); if (!q) return;
    Store.set(RECENT_KEY, [q].concat(recent().filter(x => x.toLowerCase() !== q.toLowerCase())).slice(0, 6));
  }

  function setSel(i) {
    const items = list.querySelectorAll('[role="option"]');
    if (!items.length) { input.removeAttribute('aria-activedescendant'); return; }
    sel = (i + items.length) % items.length;
    items.forEach((li, k) => li.setAttribute('aria-selected', String(k === sel)));
    input.setAttribute('aria-activedescendant', items[sel].id);
    if (items[sel].scrollIntoView) items[sel].scrollIntoView({ block: 'nearest' });
  }

  function renderEmpty() {
    results = [];
    const rec = recent();
    const c = ctx();
    const topics = (c.phase ? c.phase.topics : null) ||
      (window.WL ? WL.phases(c.curriculumId || DEFAULT_CURRICULUM).slice(0, 10).map(p => (p.topics || [])[0]).filter(Boolean) : []);
    const chip = q => `<button type="button" class="wl-search-chip" data-q="${esc(q)}">${esc(q)}</button>`;
    list.innerHTML =
      (rec.length ? `<li class="wl-search-group" role="presentation">Recent searches</li><li class="wl-search-chips" role="presentation">${rec.map(chip).join('')}</li>` : '') +
      (topics.length ? `<li class="wl-search-group" role="presentation">Try a topic</li><li class="wl-search-chips" role="presentation">${topics.slice(0, 10).map(chip).join('')}</li>` : '');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    status.textContent = docs ? `Search ${docs.length.toLocaleString()} lessons, topics and phases across every curriculum.` : status.textContent;
  }

  function render() {
    const q = input.value;
    if (!q.trim()) { renderEmpty(); return; }
    if (!docs) return;
    const toks = tokens(q);
    results = run(q);
    if (!results.length) {
      list.innerHTML = '';
      input.setAttribute('aria-expanded', 'false');
      status.textContent = `No results for "${q.trim()}". Try fewer or different words.`;
      return;
    }
    status.textContent = `${results.length}${results.length === 40 ? '+' : ''} result${results.length === 1 ? '' : 's'} for "${q.trim()}"`;
    list.innerHTML = results.map((d, i) => `
      <li role="option" id="wlsr-${i}" aria-selected="false" class="wl-search-item" data-i="${i}">
        <a href="${esc(d.url)}" tabindex="-1">
          <span class="wl-search-ico">${faIcon(d.icon)}</span>
          <span class="wl-search-text">
            <span class="wl-search-title">${mark(d.title, toks)}</span>
            <span class="wl-search-crumb"><span class="wl-search-kind">${d.kind}</span>${esc(d.crumb)}</span>
            ${d.snip ? `<span class="wl-search-snip">${mark(snippet(d.snip, toks), toks)}</span>` : ''}
          </span>
        </a>
      </li>`).join('');
    input.setAttribute('aria-expanded', 'true');
    setSel(0);
  }

  function go(i) {
    const d = results[i];
    if (!d) return;
    remember(input.value);
    const target = new URL(d.url, location.href);
    const samePage = target.pathname === location.pathname && target.search === location.search;
    close(false);
    if (samePage && target.hash) {
      if (location.hash === target.hash) revealHash(); else location.hash = target.hash;
    } else {
      location.href = d.url;
    }
  }

  function open(from) {
    opener = from || document.activeElement;
    wrap.hidden = false;
    document.body.classList.add('wl-search-open');
    input.focus();
    input.select();
    if (!docs) {
      status.textContent = 'Loading search…';
      loadIndex().catch(() => null).then(idx => {
        docs = buildDocs(idx);
        render();
        if (!idx) status.textContent = 'Lesson search could not load, so only curricula and phases are searched. Reload to try again.';
      });
    }
    render();
  }

  function close(restore = true) {
    if (wrap.hidden) return;
    wrap.hidden = true;
    document.body.classList.remove('wl-search-open');
    if (restore && opener && opener !== document.body && opener.focus) opener.focus();
    if (document.activeElement === input) input.blur();
  }

  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 80); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(sel + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(sel - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); render(); go(sel); }
  });
  list.addEventListener('click', e => {
    const chip = e.target.closest('.wl-search-chip');
    if (chip) { input.value = chip.dataset.q; render(); input.focus(); return; }
    const li = e.target.closest('.wl-search-item');
    if (!li) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) { remember(input.value); return; }  // new tab: let the link work
    e.preventDefault();
    go(+li.dataset.i);
  });
  list.addEventListener('mousemove', e => { const li = e.target.closest('.wl-search-item'); if (li && +li.dataset.i !== sel) setSel(+li.dataset.i); });
  wrap.addEventListener('click', e => { if (e.target.closest('[data-wl-close]')) close(); });
  wrap.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') {    // keep focus inside the dialog
      const f = Array.from(wrap.querySelectorAll('input, button')).filter(x => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-wl-search]');
    if (b) { e.preventDefault(); open(b); }
  });
  // Warm the index when the pointer heads for the button.
  document.addEventListener('pointerover', e => { if (e.target.closest && e.target.closest('[data-wl-search]')) loadIndex().catch(() => null); });
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (wrap.hidden) open(document.activeElement); else close();
    } else if (e.key === '/' && !typing && wrap.hidden && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      open(document.activeElement);
    }
  });
  window.addEventListener('hashchange', revealHash);
  window.WLSearch = { open, close, run: q => { input.value = q; render(); return results; }, loadIndex };
}

/* ───────────────────────────────────────────────────────────
   13. INIT ALL
─────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  CTX = getPageContext();
  assignHeadingIds();
  initTheme();
  initSearch();
  buildNavigation(window.CDE_ACTIVE_PAGE || (CTX.phase ? CTX.phase.key : 'dashboard'));
  enhanceDayPage();
  enhancePhasePage();
  consolidateLessonTabs();
  initTabs();
  initQuiz();
  initCheatSheetSearch();
  initAccordion();
  initDisclosures();
  initCodeCopy();
  initDayComplete();
  if (!document.querySelector('.section-tabs')) initFlashcards();
});
