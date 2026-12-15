/* Focus Garden popup: renders state from chrome.storage and sends actions to the service worker. */
const { STAGES, STAGE_NAMES, MODES, BADGES, dayKey, addDays, liveStreak, withDefaults } = window.FG;
const $ = (id) => document.getElementById(id);
const CIRC = 2 * Math.PI * 104;

let state = withDefaults({});
let lastStage = -1;
let lastHue = null;
let tickTimer = null;

const SETTINGS_ROWS = [
  { key: 'focus', label: '🎯 Focus length', min: 5, max: 90, step: 5, unit: 'min' },
  { key: 'short', label: '☕ Short break', min: 1, max: 30, step: 1, unit: 'min' },
  { key: 'long', label: '🌴 Long break', min: 5, max: 60, step: 5, unit: 'min' },
  { key: 'longEvery', label: '🔁 Long break every', min: 2, max: 8, step: 1, unit: 'sessions' },
  { key: 'dailyGoal', label: '🏁 Daily goal', min: 1, max: 16, step: 1, unit: 'sessions' }
];

function send(type, extra = {}) {
  return new Promise((resolve) => {
    try {
      chrome.runtime.sendMessage({ type, ...extra }, (res) => {
        void chrome.runtime.lastError;
        if (res && res.ok && res.state) {
          state = withDefaults(res.state);
          render();
        }
        resolve(res);
      });
    } catch (e) {
      resolve(null);
    }
  });
}

function fmt(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function fmtMinutes(min) {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function remaining() {
  const t = state.timer;
  return t.status === 'running' ? Math.max(0, t.endAt - Date.now()) : t.remainingMs;
}

function greeting() {
  const h = new Date().getHours();
  const today = state.stats.history[dayKey(new Date())] || 0;
  if (state.timer.status === 'running') return state.timer.mode === 'focus' ? 'Deep focus mode 🌿' : 'Break time, stretch a bit ☕';
  if (state.stats.totalSessions === 0) return 'Plant your first seed today';
  if (today >= state.settings.dailyGoal) return 'Daily goal smashed 🏆';
  if (h < 12) return 'Good morning, let it grow';
  if (h < 17) return 'Good afternoon, keep growing';
  return 'Good evening, one more?';
}

/* ---------- Timer view ---------- */
function buildTicks() {
  const g = $('ticks');
  let html = '';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    const r1 = long ? 86 : 89;
    const r2 = 93;
    html += `<line x1="${120 + r1 * Math.cos(a)}" y1="${120 + r1 * Math.sin(a)}" x2="${120 + r2 * Math.cos(a)}" y2="${120 + r2 * Math.sin(a)}" ${long ? 'style="stroke:rgba(255,255,255,.28)"' : ''}/>`;
  }
  g.innerHTML = html;
  const bar = $('ringBar');
  bar.style.strokeDasharray = String(CIRC);
}

function updateClock() {
  const t = state.timer;
  const rem = remaining();
  const progress = t.totalMs ? 1 - rem / t.totalMs : 0;
  $('time').textContent = fmt(rem);
  $('ringBar').style.strokeDashoffset = String(CIRC * (1 - progress));
  $('ringDot').style.transform = `rotate(${progress * 360}deg)`;
  $('ringDot').style.opacity = progress > 0.002 ? '1' : '0';
  const plant = document.querySelector('#plantHolder .plant');
  const stage = Math.min(state.stats.plantSessions, STAGES);
  const partial = t.mode === 'focus' && t.status !== 'idle' && stage < STAGES ? progress : 0;
  window.FGPlant.setGrowth(plant, stage, partial);
  document.title = t.status === 'running' ? `${fmt(rem)} · Focus Garden` : 'Focus Garden';
  if (t.status === 'running' && rem <= 0) send('sync');
}

function renderTimer() {
  const { timer, stats, settings } = state;
  document.body.classList.remove('mode-focus', 'mode-short', 'mode-long', 'running', 'paused', 'idle');
  document.body.classList.add(`mode-${timer.mode}`, timer.status);
  document.body.classList.toggle('fresh', stats.plantSessions === 0 && timer.status === 'idle' && timer.mode === 'focus');

  const idx = ['focus', 'short', 'long'].indexOf(timer.mode);
  document.querySelectorAll('.seg').forEach((b) => b.classList.toggle('active', b.dataset.mode === timer.mode));
  $('segPill').style.transform = `translateX(${idx * 100}%)`;

  const stage = Math.min(stats.plantSessions, STAGES);
  if (stage !== lastStage || stats.plantHue !== lastHue) {
    const holder = $('plantHolder');
    const fresh = lastStage === -1 || stats.plantHue !== lastHue;
    if (fresh) {
      holder.innerHTML = window.FGPlant.svg(0, stats.plantHue);
      const plant = holder.querySelector('.plant');
      // Let the browser paint stage 0 first so the parts animate in.
      requestAnimationFrame(() => requestAnimationFrame(() => window.FGPlant.setGrowth(plant, stage)));
    } else {
      holder.classList.remove('pop');
      void holder.offsetWidth;
      holder.classList.add('pop');
    }
    lastStage = stage;
    lastHue = stats.plantHue;
  }

  $('stageChip').textContent = STAGE_NAMES[stage];
  const left = STAGES - stage;
  let hint;
  if (stage === 0) hint = timer.status === 'idle' ? 'Start a session to plant it' : 'Growing while you focus…';
  else if (stage >= STAGES) hint = 'Moved to your garden. New seed next!';
  else hint = `${left} more session${left === 1 ? '' : 's'} to bloom`;
  $('stageHint').textContent = hint;
  $('stageDots').innerHTML = Array.from({ length: STAGES }, (_, i) => `<i class="${i < stage ? 'on' : ''}"></i>`).join('');

  const label = MODES[timer.mode].label.toLowerCase();
  if (timer.status === 'running') {
    $('mainIcon').textContent = '❚❚';
    $('mainLabel').textContent = 'Pause';
  } else if (timer.status === 'paused') {
    $('mainIcon').textContent = '▶';
    $('mainLabel').textContent = 'Resume';
  } else {
    $('mainIcon').textContent = '▶';
    $('mainLabel').textContent = `Start ${label}`;
  }

  const today = stats.history[dayKey(new Date())] || 0;
  $('todayCount').textContent = `${today}/${settings.dailyGoal}`;
  $('goalRing').style.setProperty('--p', Math.min(100, (today / settings.dailyGoal) * 100));
  $('focusTime').textContent = stats.totalMinutes < 60 ? `${stats.totalMinutes}m` : `${(stats.totalMinutes / 60).toFixed(1).replace(/\.0$/, '')}h`;
  $('gardenCount').textContent = stats.garden.length;

  const streak = liveStreak(stats);
  $('streakNum').textContent = streak;
  $('streakPill').classList.toggle('hot', streak > 0);
  $('streakPill').title = streak ? `${streak}-day streak (best ${stats.bestStreak})` : 'Finish a session to start a streak';
  $('greeting').textContent = greeting();

  updateClock();
  clearInterval(tickTimer);
  if (timer.status === 'running') tickTimer = setInterval(updateClock, 250);
}

/* ---------- Garden view ---------- */
function renderGarden() {
  const { stats } = state;
  const plants = stats.garden.slice(-11).reverse();
  const slots = [];
  const stage = Math.min(stats.plantSessions, STAGES);
  if (stage < STAGES) {
    slots.push(`<div class="pot-slot growing" title="Growing now: ${STAGE_NAMES[stage]}">${window.FGPlant.svg(stage, stats.plantHue, { mini: true })}<span class="date">growing</span></div>`);
  }
  for (const p of plants) {
    const d = new Date(`${p.date}T00:00:00`);
    const label = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    slots.push(`<div class="pot-slot" title="Bloomed on ${label}">${window.FGPlant.svg(6, p.hue, { mini: true })}<span class="date">${label}</span></div>`);
  }
  while (slots.length < 8 || slots.length % 4) slots.push('<div class="pot-slot empty"></div>');
  $('shelf').innerHTML = slots.join('');
  $('shelf').querySelectorAll('.plant').forEach((el) => window.FGPlant.setGrowth(el, Number(el.dataset.stage)));
  $('gardenSub').textContent = `${stats.garden.length} plant${stats.garden.length === 1 ? '' : 's'} grown`;

  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => addDays(now, i - 6));
  const counts = days.map((d) => stats.history[dayKey(d)] || 0);
  const max = Math.max(4, ...counts);
  $('week').innerHTML = days
    .map((d, i) => {
      const c = counts[i];
      const h = c ? Math.max(8, (c / max) * 70) : 4;
      const name = i === 6 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
      return `<div class="bar ${i === 6 ? 'today' : ''}"><em>${c || ''}</em><i class="${c ? '' : 'zero'}" style="height:${h}px;animation-delay:${i * 0.05}s"></i><small>${name}</small></div>`;
    })
    .join('');
  const week = counts.reduce((a, b) => a + b, 0);
  $('weekSub').textContent = `${week} session${week === 1 ? '' : 's'}`;
  $('tSessions').textContent = stats.totalSessions;
  $('tHours').textContent = fmtMinutes(stats.totalMinutes);
  $('tBest').textContent = `${stats.bestStreak}🔥`;
}

/* ---------- Badges view ---------- */
function renderBadges() {
  const got = state.stats.badges;
  const n = BADGES.filter((b) => got[b.id]).length;
  $('badgeSub').textContent = `${n}/${BADGES.length} unlocked`;
  $('badgeBar').style.width = `${(n / BADGES.length) * 100}%`;
  $('badges').innerHTML = BADGES.map((b) => {
    const on = !!got[b.id];
    return `<div class="badge glass ${on ? 'unlocked' : 'locked'}" title="${b.hint}"><span class="ic">${b.icon}</span><b>${b.name}</b><span>${on ? 'Unlocked ' + got[b.id].slice(5).split('-').reverse().join('/') : b.hint}</span></div>`;
  }).join('');
}

/* ---------- Settings view ---------- */
function renderSettings() {
  const s = state.settings;
  $('settingsList').innerHTML = SETTINGS_ROWS.map(
    (r) => `<div class="row"><span>${r.label}</span><div class="stepper" data-key="${r.key}">
      <button data-d="-1" aria-label="Decrease">−</button><output>${s[r.key]} ${r.unit === 'min' ? 'min' : ''}</output><button data-d="1" aria-label="Increase">+</button></div></div>`
  ).join('');
  document.querySelectorAll('.toggle input').forEach((i) => (i.checked = !!s[i.dataset.key]));
}

function render() {
  renderTimer();
  const active = document.querySelector('.view.active').id;
  if (active === 'view-garden') renderGarden();
  if (active === 'view-badges') renderBadges();
  if (active === 'view-settings') renderSettings();
  maybeCelebrate();
}

/* ---------- Celebration ---------- */
function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.remove('show'), 3200);
}

function maybeCelebrate() {
  const lc = state.stats.lastCompleted;
  if (!lc || !lc.at) return;
  const seen = Number(localStorage.getItem('fg-seen') || 0);
  if (lc.at <= seen) return;
  localStorage.setItem('fg-seen', String(lc.at));
  if (Date.now() - lc.at > 6 * 3600 * 1000) return;
  if (lc.mode !== 'focus') return;
  confetti(lc.bloomed ? 260 : 150);
  if (state.settings.sound && document.hasFocus()) window.FGSound.chime('focus');
  const names = (lc.newBadges || []).map((id) => BADGES.find((b) => b.id === id)).filter(Boolean);
  if (names.length) toast(`${names[0].icon} Badge unlocked: ${names[0].name}`);
  else if (lc.bloomed) toast('🌸 Full bloom! Added to your garden');
  else toast('🌱 Session done. Your plant grew!');
}

function confetti(count = 150) {
  const c = $('confetti');
  const ctx = c.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr;
  c.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const colors = ['#8b5cf6', '#ec4899', '#34d399', '#fde68a', '#22d3ee', '#fb923c'];
  const parts = Array.from({ length: count }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 60,
    y: innerHeight * 0.38,
    vx: (Math.random() - 0.5) * 11,
    vy: -Math.random() * 11 - 3,
    r: Math.random() * 6 + 3,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)],
    leaf: Math.random() < 0.25
  }));
  let frame = 0;
  (function step() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.28;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, 1 - frame / 160);
      ctx.fillStyle = p.leaf ? '#34d399' : p.color;
      if (p.leaf) {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r / 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      }
      ctx.restore();
    }
    frame += 1;
    if (frame < 170) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })();
}

/* ---------- Events ---------- */
function showView(name) {
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${name}`));
  document.querySelectorAll('.nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
  render();
}

function bind() {
  $('mainBtn').addEventListener('click', () => {
    if (state.settings.sound) window.FGSound.click();
    send('toggle');
  });
  $('resetBtn').addEventListener('click', () => send('reset'));
  $('skipBtn').addEventListener('click', () => send('skip'));
  document.querySelectorAll('.seg').forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.mode === state.timer.mode) return;
      if (state.timer.status === 'running' && !confirm('Switch mode? The current timer will reset.')) return;
      send('mode', { mode: b.dataset.mode });
    })
  );
  document.querySelectorAll('.nav button').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));

  $('settingsList').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-d]');
    if (!btn) return;
    const key = btn.parentElement.dataset.key;
    const row = SETTINGS_ROWS.find((r) => r.key === key);
    const value = Math.min(row.max, Math.max(row.min, state.settings[key] + Number(btn.dataset.d) * row.step));
    send('settings', { settings: { [key]: value } });
  });
  document.querySelectorAll('.toggle input').forEach((i) =>
    i.addEventListener('change', () => send('settings', { settings: { [i.dataset.key]: i.checked } }))
  );
  $('wipeBtn').addEventListener('click', () => {
    if (confirm('Reset all sessions, streaks, garden and badges?')) {
      localStorage.removeItem('fg-seen');
      lastStage = -1;
      send('wipe');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea')) return;
    if (e.code === 'Space') { e.preventDefault(); send('toggle'); }
    else if (e.key === 'r' || e.key === 'R') send('reset');
    else if (e.key === 's' || e.key === 'S') send('skip');
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    chrome.storage.local.get(['settings', 'timer', 'stats'], (data) => {
      state = withDefaults(data);
      render();
    });
  });
}

async function init() {
  buildTicks();
  bind();
  const data = await chrome.storage.local.get(['settings', 'timer', 'stats']);
  state = withDefaults(data);
  if (!data.stats) localStorage.setItem('fg-seen', String(Date.now()));
  render();
  send('sync');
}

init();
