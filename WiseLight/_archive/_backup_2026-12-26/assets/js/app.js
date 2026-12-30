/* ============================================================
   Cloud Data Engineer — Learning Platform  |  app.js
   All modules: Theme, Storage, Progress, Navigation,
                Tabs, Quiz, Flashcard, Accordion, CodeCopy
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
   2. THEME
─────────────────────────────────────────────────────────── */
function initTheme() {
  const saved = Store.get('cde_theme', 'dark');
  document.documentElement.setAttribute('data-theme', saved);
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  btn.textContent = saved === 'dark' ? '☀️ Light' : '🌙 Dark';
  btn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    Store.set('cde_theme', next);
    btn.textContent = next === 'dark' ? '☀️ Light' : '🌙 Dark';
  });
}

/* ───────────────────────────────────────────────────────────
   3. PROGRESS
─────────────────────────────────────────────────────────── */
const CURRICULUM = {
  'phase-01': { name: 'Python Programming',        days: 14 },
  'phase-02': { name: 'SQL',                        days: 12 },
  'phase-03': { name: 'Linux',                      days: 8  },
  'phase-04': { name: 'Git & GitHub',               days: 6  },
  'phase-05': { name: 'Shell Scripting',            days: 6  },
  'phase-06': { name: 'Python Libraries for Data',  days: 10 },
  'phase-07': { name: 'Data Modeling',              days: 6  },
  'phase-08': { name: 'Data Warehousing',           days: 7  },
  'phase-09': { name: 'Lakehouse & Modern Data Storage', days: 8  },
  'phase-10': { name: 'dbt',                               days: 6  },
  'phase-11': { name: 'Apache Spark',                      days: 9  },
  'phase-12': { name: 'PySpark',                           days: 10 },
  'phase-13': { name: 'Databricks',                        days: 9  },
  'phase-14': { name: 'Apache Airflow',                    days: 7  },
  'phase-15': { name: 'Kafka',                             days: 6  },
  'phase-16': { name: 'Data Quality & Observability',      days: 8  },
  'phase-17': { name: 'Docker',                            days: 5  },
  'phase-18': { name: 'Kubernetes',                        days: 8  },
  'phase-19': { name: 'Terraform',                         days: 6  },
  'phase-20': { name: 'CI/CD',                             days: 6  },
  'phase-21': { name: 'AWS for Data Engineers',            days: 10 },
  'phase-22': { name: 'Azure for Data Engineers',          days: 10 },
  'phase-23': { name: 'System Design',                     days: 8  },
  'phase-24': { name: 'End-to-End Projects',               days: 18 },
  'phase-25': { name: 'Data Governance',                   days: 8  }
};

const Progress = {
  _key: 'cde_progress',
  _streak_key: 'cde_streak',
  _startDate_key: 'cde_start',

  get() { return Store.get(this._key, {}); },

  isComplete(phase, day) {
    const p = this.get();
    return !!(p[phase] && p[phase][day]);
  },

  markComplete(phase, day) {
    Store.update(this._key, p => {
      if (!p[phase]) p[phase] = {};
      p[phase][day] = new Date().toISOString();
      return p;
    }, {});
    this._updateStreak();
  },

  markIncomplete(phase, day) {
    Store.update(this._key, p => {
      if (p[phase]) delete p[phase][day];
      return p;
    }, {});
  },

  phasePct(phase) {
    const total = (CURRICULUM[phase] || {}).days || 0;
    if (!total) return 0;
    const done = Object.keys(this.get()[phase] || {}).length;
    return Math.round((done / total) * 100);
  },

  totalPct() {
    let total = 0, done = 0;
    const p = this.get();
    for (const [k, v] of Object.entries(CURRICULUM)) {
      total += v.days;
      done  += Object.keys(p[k] || {}).length;
    }
    return total ? Math.round((done / total) * 100) : 0;
  },

  totalDone() {
    const p = this.get();
    return Object.values(p).reduce((acc, ph) => acc + Object.keys(ph).length, 0);
  },

  _updateStreak() {
    const today = new Date().toDateString();
    let { lastDate, count } = Store.get(this._streak_key, { lastDate: '', count: 0 });
    if (lastDate === today) return;
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    count = lastDate === yesterday ? count + 1 : 1;
    Store.set(this._streak_key, { lastDate: today, count });
  },

  streak() {
    return Store.get(this._streak_key, { count: 0 }).count;
  }
};

/* ───────────────────────────────────────────────────────────
   4. NAVIGATION
─────────────────────────────────────────────────────────── */
const NAV_ITEMS = [
  { section: 'Main' },
  { icon:'🏠', label:'Dashboard',     href:'../index.html',          id:'dashboard' },
  { icon:'🗺️', label:'Roadmap',       href:'../roadmap.html',        id:'roadmap' },
  { section: 'Foundations' },
  { icon:'🐍', label:'Python',        href:'../phase-01_Python/index.html', id:'phase-01', phase:true },
  { icon:'🗃️', label:'SQL',           href:'../phase-02_SQL/index.html',  id:'phase-02', phase:true },
  { icon:'🖥️', label:'Linux',         href:'../phase-03_Linux/index.html',  id:'phase-03', phase:true },
  { icon:'🔀', label:'Git & GitHub',  href:'../phase-04_Git/index.html',  id:'phase-04', phase:true },
  { icon:'📜', label:'Shell Scripting',href:'../phase-05_Shell_Scripting/index.html', id:'phase-05', phase:true },
  { icon:'📊', label:'Python Libraries',      href:'../phase-06_Python_Libraries/index.html', id:'phase-06', phase:true },
  { icon:'🏛️', label:'Data Modeling',          href:'../phase-07_Data_Modeling/index.html', id:'phase-07', phase:true },
  { icon:'🏭', label:'Data Warehousing',       href:'../phase-08_Data_Warehousing/index.html', id:'phase-08', phase:true },
  { section: 'Modern Data Stack' },
  { icon:'🧁', label:'Lakehouse & Delta Lake', href:'../phase-09_Lakehouse/index.html', id:'phase-09', phase:true },
  { icon:'🧱', label:'dbt',                    href:'../phase-10_dbt/index.html', id:'phase-10', phase:true },
  { icon:'⚡', label:'Apache Spark',           href:'../phase-11_Spark/index.html', id:'phase-11', phase:true },
  { icon:'🔬', label:'PySpark',              href:'../phase-12_PySpark/index.html', id:'phase-12', phase:true },
  { icon:'🔷', label:'Databricks',             href:'../phase-13_Databricks/index.html', id:'phase-13', phase:true },
  { section: 'Pipelines & Streaming' },
  { icon:'🌪️', label:'Apache Airflow',         href:'../phase-14_Airflow/index.html', id:'phase-14', phase:true },
  { icon:'📡', label:'Kafka',                  href:'../phase-15_Kafka/index.html', id:'phase-15', phase:true },
  { icon:'✅', label:'Data Quality',           href:'../phase-16_Data_Quality/index.html', id:'phase-16', phase:true },
  { section: 'Infrastructure' },
  { icon:'🐳', label:'Docker',                 href:'../phase-17_Docker/index.html', id:'phase-17', phase:true },
  { icon:'⎈️', label:'Kubernetes',             href:'../phase-18_Kubernetes/index.html', id:'phase-18', phase:true },
  { icon:'🔧', label:'Terraform',              href:'../phase-19_Terraform/index.html', id:'phase-19', phase:true },
  { icon:'🔄', label:'CI/CD',                  href:'../phase-20_CICD/index.html', id:'phase-20', phase:true },
  { section: 'Cloud Platforms' },
  { icon:'☁️', label:'AWS',                    href:'../phase-21_AWS/index.html', id:'phase-21', phase:true },
  { icon:'🌐', label:'Azure',                  href:'../phase-22_Azure/index.html', id:'phase-22', phase:true },
  { section: 'Advanced' },
  { icon:'📝', label:'System Design',          href:'../phase-23_System_Design/index.html', id:'phase-23', phase:true },
  { icon:'🚀', label:'End-to-End Projects',    href:'../phase-24_Projects/index.html', id:'phase-24', phase:true },
  { icon:'🛡️', label:'Data Governance',       href:'../phase-25_Governance/index.html', id:'phase-25', phase:true },
];

/* ── OLD NAV_ITEMS (superseded – revised curriculum order applied above) ──
  { icon:'📊', label:'Python Libraries',href:'#',                     id:'phase-06', soon:true },
  { icon:'🏛️', label:'Data Modeling',  href:'#',                      id:'phase-07', soon:true },
  { icon:'🏭', label:'Data Warehousing',href:'#',                     id:'phase-08', soon:true },
  { section: 'Big Data & Cloud' },
  { icon:'⚡', label:'Apache Spark',  href:'#',                      id:'phase-09', soon:true },
  { icon:'🌪️', label:'Apache Airflow', href:'#',                      id:'phase-10', soon:true },
  { icon:'☁️', label:'AWS',           href:'#',                      id:'phase-11', soon:true },
  { icon:'📡', label:'Kafka',          href:'#',                      id:'phase-12', soon:true },
  { section: 'DevOps & Infra' },
  { icon:'🐳', label:'Docker',         href:'#',                      id:'phase-17', soon:true },
  { icon:'🔧', label:'Terraform',       href:'#',                      id:'phase-19', soon:true },
  { icon:'🔄', label:'CI/CD',           href:'#',                      id:'phase-20', soon:true },
  { icon:'⎈️', label:'Kubernetes',     href:'#',                      id:'phase-18b', soon:true },
  { section: 'Modern Stack' },
  { icon:'🧁', label:'Delta Lake / Lakehouse',href:'#',                id:'phase-9b', soon:true },
  { icon:'🔷', label:'Databricks',      href:'#',                      id:'phase-13b', soon:true },
  { icon:'☁️', label:'Azure',           href:'#',                      id:'phase-22b', soon:true },
  { icon:'🧱', label:'dbt',             href:'#',                      id:'phase-10b', soon:true },
  { section: 'Advanced' },
  { icon:'🔬', label:'PySpark',         href:'#',                      id:'phase-12b', soon:true },
  { icon:'📝', label:'System Design',   href:'#',                      id:'phase-23b', soon:true },
  { icon:'✅', label:'Data Quality',   href:'#',                      id:'phase-16b', soon:true },
  { icon:'🛡️', label:'Data Governance',href:'#',                     id:'phase-25b', soon:true },
  { icon:'📁', label:'Projects',        href:'#',                      id:'projects',  soon:true },
── END OLD NAV_ITEMS */

function buildNavigation(activePage) {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  const progress = Progress.get();

  let html = `
    <div class="sidebar-logo">
      <div class="logo-title">🚀 Cloud Data Engineer</div>
      <div class="logo-sub">Zero-to-Hero · 25 Phases · 210 Days</div>
    </div>
    <nav class="sidebar-nav">`;

  for (const item of NAV_ITEMS) {
    if (item.section) {
      html += `<div class="nav-section-label">${item.section}</div>`;
      continue;
    }
    const isActive = activePage === item.id;
    const pct = item.phase ? Progress.phasePct(item.id) : null;
    const badge = item.soon ? '<span class="nav-badge" style="background:var(--border-light);color:var(--text-muted)">Soon</span>'
                : (pct === 100 ? '<span class="nav-badge" style="background:var(--success)">Done</span>'
                : (pct > 0   ? `<span class="nav-badge">${pct}%</span>` : ''));
    html += `<a href="${item.href}" class="nav-link${isActive ? ' active' : ''}">
               <span class="nav-icon">${item.icon}</span>
               ${item.label}${badge}
             </a>`;
  }

  html += `</nav>
    <div class="sidebar-footer">
      <div>Total Progress: <strong>${Progress.totalPct()}%</strong></div>
      <div>Days completed: <strong>${Progress.totalDone()}</strong></div>
    </div>`;

  sidebar.innerHTML = html;

  // Mobile menu toggle
  const toggle = document.getElementById('menuToggle');
  if (toggle) {
    toggle.addEventListener('click', () => sidebar.classList.toggle('open'));
  }
}

/* ───────────────────────────────────────────────────────────
   5. TABS
─────────────────────────────────────────────────────────── */
function initTabs() {
  const tabs  = document.querySelectorAll('.tab-btn');
  const panes = document.querySelectorAll('.tab-pane');
  if (!tabs.length) return;

  // Restore saved tab
  const pageKey = 'tab_' + location.pathname;
  const saved   = Store.get(pageKey, null);
  if (saved) activateTab(saved);

  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      activateTab(target);
      Store.set(pageKey, target);
    });
  });

  function activateTab(target) {
    tabs.forEach(b  => b.classList.toggle('active',  b.dataset.tab === target));
    panes.forEach(p => p.classList.toggle('active',  p.id === target));
    if (target === 'flashcards') { setTimeout(initFlashcards, 0); }
  }
}

/* ───────────────────────────────────────────────────────────
   6. QUIZ ENGINE
─────────────────────────────────────────────────────────── */
function initQuiz() {
  const container = document.getElementById('quizContainer');
  const submitBtn = document.getElementById('quizSubmit');
  const resetBtn  = document.getElementById('quizReset');
  const resultEl  = document.getElementById('quizResult');
  if (!container || !submitBtn) return;

  let submitted = false;

  // Select option
  container.addEventListener('click', e => {
    if (submitted) return;
    const opt = e.target.closest('.quiz-opt');
    if (!opt) return;
    const q = opt.closest('.quiz-q');
    q.querySelectorAll('.quiz-opt').forEach(o => o.classList.remove('selected'));
    opt.classList.add('selected');
  });

  // Submit
  submitBtn.addEventListener('click', () => {
    if (submitted) return;
    const questions = container.querySelectorAll('.quiz-q');
    let score = 0;

    questions.forEach(q => {
      const selected = q.querySelector('.quiz-opt.selected');
      const correct  = q.querySelector('.quiz-opt[data-correct="true"]');
      if (correct) correct.classList.add('correct');
      if (selected) {
        if (selected.dataset.correct === 'true') { score++; }
        else { selected.classList.add('wrong'); }
      }
    });

    submitted = true;
    submitBtn.disabled = true;

    const pct = Math.round((score / questions.length) * 100);
    const msg = pct === 100 ? '🎉 Perfect score! Outstanding work!' :
                pct >= 80  ? '👍 Great job! Almost there.' :
                pct >= 60  ? '💪 Good effort. Review the missed questions.' :
                             '📚 Take your time to review the theory again.';
    resultEl.innerHTML = `<div class="quiz-score">${score} / ${questions.length}</div>
      <div class="quiz-msg">${pct}% — ${msg}</div>`;
    resultEl.classList.add('show');

    // Save score
    const pageKey = 'quiz_' + location.pathname;
    Store.set(pageKey, { score, total: questions.length, pct, date: new Date().toISOString() });
  });

  // Reset
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      container.querySelectorAll('.quiz-opt').forEach(o => {
        o.classList.remove('selected', 'correct', 'wrong');
      });
      submitted = false;
      submitBtn.disabled = false;
      resultEl.classList.remove('show');
    });
  }
}

/* ───────────────────────────────────────────────────────────
   7. FLASHCARD ENGINE
─────────────────────────────────────────────────────────── */
function initFlashcards() {
  const CARDS = window.FLASHCARD_DATA || [];
  if (!CARDS.length) return;
  const area    = document.getElementById('flashcardArea');
  if (!area) return;
  // Already initialised — just re-render in case height was 0 when hidden
  if (window._fcRender) { window._fcRender(); return; }
  const prevBtn = document.getElementById('fcPrev');
  const nextBtn = document.getElementById('fcNext');
  const counter = document.getElementById('fcCounter');
  const knownBtn  = document.getElementById('fcKnown');
  const reviewBtn = document.getElementById('fcReview');

  let idx   = 0;
  let known = new Set();
  let review= new Set();

  function render() {
    const c = CARDS[idx];
    area.innerHTML = `
      <div class="flashcard" id="flashcard">
        <div class="fc-face fc-front">
          <div class="fc-label">💭 Question ${idx+1} of ${CARDS.length}</div>
          <div class="fc-q-mid"><div class="fc-q">${c.q}</div></div>
          <div class="fc-hint">↩ Click to reveal answer</div>
        </div>
        <div class="fc-face fc-back">
          <div class="fc-a">${c.a}</div>
        </div>
      </div>`;
    document.getElementById('flashcard').addEventListener('click', () => {
      document.getElementById('flashcard').classList.toggle('flipped');
    });
    if (counter) counter.textContent = `${idx + 1} / ${CARDS.length}`;
    if (knownBtn)  knownBtn.style.opacity  = known.has(idx)  ? '1' : '.4';
    if (reviewBtn) reviewBtn.style.opacity = review.has(idx) ? '1' : '.4';
  }

  window._fcRender = render;
  render();
  if (prevBtn) prevBtn.addEventListener('click', () => { idx = (idx - 1 + CARDS.length) % CARDS.length; render(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { idx = (idx + 1) % CARDS.length; render(); });
  if (knownBtn) knownBtn.addEventListener('click', () => { known.add(idx); review.delete(idx); render(); });
  if (reviewBtn) reviewBtn.addEventListener('click', () => { review.add(idx); known.delete(idx); render(); });
}

/* ───────────────────────────────────────────────────────────
   8. ACCORDION (Interview Questions)
─────────────────────────────────────────────────────────── */
function initAccordion() {
  document.querySelectorAll('.iq-header').forEach(header => {
    header.addEventListener('click', () => {
      const body   = header.nextElementSibling;
      const isOpen = body.classList.contains('open');
      // Close all
      document.querySelectorAll('.iq-body').forEach(b  => b.classList.remove('open'));
      document.querySelectorAll('.iq-header').forEach(h => h.classList.remove('open'));
      if (!isOpen) {
        body.classList.add('open');
        header.classList.add('open');
      }
    });
  });
}

/* ───────────────────────────────────────────────────────────
   9. CODE COPY BUTTONS
─────────────────────────────────────────────────────────── */
function initCodeCopy() {
  document.querySelectorAll('.code-copy').forEach(btn => {
    btn.addEventListener('click', () => {
      const pre = btn.closest('.code-block').querySelector('pre');
      if (!pre) return;
      navigator.clipboard.writeText(pre.textContent).then(() => {
        const orig = btn.textContent;
        btn.textContent = '✓ Copied!';
        setTimeout(() => btn.textContent = orig, 1800);
      }).catch(() => {
        // fallback
        const ta = document.createElement('textarea');
        ta.value = pre.textContent; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy');
        document.body.removeChild(ta);
        btn.textContent = '✓ Copied!';
        setTimeout(() => btn.textContent = btn.dataset.orig || '📋 Copy', 1800);
      });
    });
  });
}

/* ───────────────────────────────────────────────────────────
   10. PROGRESS CHECK BUTTON (Day pages)
─────────────────────────────────────────────────────────── */
function initDayComplete() {
  const btn = document.getElementById('markCompleteBtn');
  if (!btn) return;
  const phase = btn.dataset.phase;
  const day   = btn.dataset.day;

  function refresh() {
    if (Progress.isComplete(phase, day)) {
      btn.textContent = '✅ Completed';
      btn.classList.remove('btn-primary');
      btn.classList.add('btn-success');
    } else {
      btn.textContent = '○ Mark as Complete';
      btn.classList.remove('btn-success');
      btn.classList.add('btn-primary');
    }
  }
  refresh();

  btn.addEventListener('click', () => {
    if (Progress.isComplete(phase, day)) {
      Progress.markIncomplete(phase, day);
    } else {
      Progress.markComplete(phase, day);
    }
    refresh();
    // Update sidebar counts
    buildNavigation(window.CDE_ACTIVE_PAGE);
  });
}

/* ───────────────────────────────────────────────────────────
   11. INIT ALL
─────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  buildNavigation(window.CDE_ACTIVE_PAGE || 'dashboard');
  initTabs();
  initQuiz();
  initFlashcards();
  initAccordion();
  initCodeCopy();
  initDayComplete();
});
