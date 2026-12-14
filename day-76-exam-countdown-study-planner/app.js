'use strict';
/* ExamOrbit — Exam Countdown & Smart Study Planner (Day 76). Plain JS, no build step. */
const $ = (s, r = document) => r.querySelector(s);
const KEY = 'examorbit.v1';
const PALETTE = [['#8b5cf6','#ec4899'],['#06b6d4','#3b82f6'],['#f59e0b','#ef4444'],['#10b981','#06b6d4'],['#ec4899','#f59e0b'],['#6366f1','#22d3ee']];
const TIPS = ['Small steps every day beat all-nighters 🌙','Done is better than perfect ✅','Protect your streak — just one topic today 🔥','Revise out loud, it sticks twice as fast 🗣️','Sleep is part of the syllabus 😴'];

/* ---------- date helpers ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayStr = () => ymd(new Date());
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const fmt = (s, o) => parse(s).toLocaleDateString('en-IN', o || { weekday: 'short', day: 'numeric', month: 'short' });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- state ---------- */
let S = load();
function sample() {
  const t = todayStr();
  const mk = (name, emoji, days, color, topics, done) => ({ id: uid(), name, emoji, date: addDays(t, days), color,
    topics: topics.map((x, i) => ({ id: uid(), t: x, done: i < done })) });
  return {
    sample: true, theme: 'dark', selected: null, snap: { date: '', map: {} },
    streak: { count: 6, last: addDays(t, -1), prev: null },
    subjects: [
      mk('Data Structures & Algorithms', '💻', 9, 0, ['Arrays & Linked Lists','Stacks & Queues','Trees & BST','AVL & Heaps','Graphs: BFS / DFS','Shortest Paths','Sorting Algorithms','Hashing','Dynamic Programming','Revision: past papers'], 2),
      mk('Discrete Mathematics', '🧮', 5, 1, ['Logic & Proofs','Sets & Relations','Functions','Combinatorics','Graph Theory','Recurrence Relations'], 1),
      mk('Digital Logic Design', '⚡', 15, 2, ['Number Systems','Boolean Algebra & K-maps','Combinational Circuits','Flip-flops','Counters & Registers','FSM Design','Memory & PLA','Revision: past papers'], 0),
      mk('OOP with Java', '☕', 21, 3, ['Classes & Objects','Inheritance','Polymorphism','Interfaces','Exceptions','Collections','Multithreading','File I/O'], 0)
    ]
  };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.subjects) return s; } catch (e) {}
  return sample();
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* ---------- planning engine ---------- */
const daysLeft = sub => diffDays(todayStr(), sub.date);
function replan(sub) {
  const t = todayStr(), d = Math.max(1, daysLeft(sub));
  const old = (S.snap.map[sub.id] || []).filter(id => sub.topics.some(x => x.id === id));
  const doneToday = old.filter(id => sub.topics.find(x => x.id === id).done);
  const undone = sub.topics.filter(x => !x.done);
  const quota = Math.ceil((undone.length + doneToday.length) / d);
  const fresh = undone.filter(x => !doneToday.includes(x.id)).slice(0, Math.max(0, quota - doneToday.length)).map(x => x.id);
  S.snap.map[sub.id] = doneToday.concat(fresh);
}
function ensurePlan() {
  const t = todayStr();
  if (S.snap.date !== t) {
    S.snap = { date: t, map: {} };
    S.subjects.forEach(s => daysLeft(s) >= 0 && replan(s));
    save();
  }
}
const planIds = sub => (daysLeft(sub) >= 0 ? S.snap.map[sub.id] || [] : []);
const todayTasks = () => S.subjects.flatMap(s => planIds(s).map(id => ({ s, t: s.topics.find(x => x.id === id) })).filter(x => x.t));
function projection(sub) { // when each remaining topic is scheduled
  const inToday = new Set(planIds(sub)), t = todayStr();
  const rest = sub.topics.filter(x => !x.done && !inToday.has(x.id));
  const span = Math.max(1, daysLeft(sub) - 1), out = {};
  rest.forEach((x, i) => { out[x.id] = addDays(t, Math.min(daysLeft(sub), 1 + Math.floor(i * span / rest.length))); });
  return out;
}
const pct = sub => sub.topics.length ? Math.round(sub.topics.filter(x => x.done).length / sub.topics.length * 100) : 0;
function streakNow() { const s = S.streak, t = todayStr(); return s.last === t || s.last === addDays(t, -1) ? s.count : 0; }

/* ---------- animated numbers + rings ---------- */
const prev = {};
function countUp(el, to) {
  const key = el.dataset.k, from = prev[key] ?? 0; prev[key] = to;
  if (from === to || matchMedia('(prefers-reduced-motion:reduce)').matches) { el.textContent = to; return; }
  const t0 = performance.now(), dur = 900;
  const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
let gid = 0;
function ring(key, value, size, stroke, c1, c2) {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r, id = 'g' + (++gid), from = prev['ring' + key] ?? 0;
  prev['ring' + key] = value;
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" style="transform:rotate(-90deg)">' +
    '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' +
    '<circle class="track" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke-width="' + stroke + '"/>' +
    '<circle class="arc" data-v="' + value + '" data-c="' + C + '" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="url(#' + id + ')" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + C * (1 - from / 100) + '"/></svg>';
}
function animateRings() {
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('.arc').forEach(a => {
    a.style.strokeDashoffset = a.dataset.c * (1 - a.dataset.v / 100); })));
  document.querySelectorAll('[data-count]').forEach(el => countUp(el, +el.dataset.count));
}
const num = (key, v) => '<span data-k="' + key + '" data-count="' + v + '">' + (prev[key] ?? 0) + '</span>';

/* ---------- render ---------- */
function render() {
  ensurePlan(); gid = 0;
  document.documentElement.dataset.theme = S.theme;
  $('#themeBtn').textContent = S.theme === 'dark' ? '🌙' : '☀️';
  $('#sampleNote').textContent = S.sample ? '· sample data — tap Add exam to make it yours, or ' : '';
  if (S.sample) { const b = document.createElement('a'); b.href = '#'; b.id = 'clearSample'; b.textContent = 'clear it'; b.style.color = 'var(--a2)'; $('#sampleNote').append(b); b.onclick = e => { e.preventDefault(); S.subjects = []; S.sample = false; S.snap = { date: '', map: {} }; S.streak = { count: 0, last: '', prev: null }; save(); render(); }; }
  const subs = [...S.subjects].sort((a, b) => a.date.localeCompare(b.date));
  const live = subs.filter(s => daysLeft(s) >= 0);
  if (!S.selected || !S.subjects.some(s => s.id === S.selected)) S.selected = (live[0] || subs[0] || {}).id || null;
  renderHero(live); renderToday(); renderCards(subs); renderPlan(); renderDetail();
  animateRings(); tick();
}
function renderHero(live) {
  const n = live[0], el = $('#hero');
  if (!n) { el.innerHTML = '<div class="empty"><b>🎒</b>No upcoming exams. Add one and I will build your plan.</div>'; return; }
  const q = planIds(n).length, d = daysLeft(n);
  el.innerHTML = '<span class="pill">⏳ Next exam</span>' +
    '<h1>' + n.emoji + ' <span class="grad">' + esc(n.name) + '</span></h1>' +
    '<p>' + fmt(n.date, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · 9:00 AM · ' + (d === 0 ? 'Today is the day, you got this! 💪' : (q ? q + ' topic' + (q > 1 ? 's' : '') + ' on today\'s plan' : 'nothing left to plan 🎉')) + '</p>' +
    '<div class="tiles" data-exam="' + n.date + '"><div class="tile"><b id="cdD">0</b><span>days</span></div><div class="tile"><b id="cdH">0</b><span>hours</span></div><div class="tile"><b id="cdM">0</b><span>mins</span></div><div class="tile"><b id="cdS">0</b><span>secs</span></div></div>';
}
function renderToday() {
  const tasks = todayTasks(), done = tasks.filter(x => x.t.done).length, p = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const all = S.subjects.flatMap(s => s.topics), overall = all.length ? Math.round(all.filter(x => x.done).length / all.length * 100) : 0;
  $('#todayCard').innerHTML = '<div class="today-top"><div class="ringwrap">' + ring('today', p, 116, 11, '#8b5cf6', '#ec4899') +
    '<div class="mid"><b>' + num('todayPct', p) + '%</b><small>today</small></div></div>' +
    '<div><h3>' + (tasks.length && done === tasks.length ? 'Day complete! 🎉' : 'Today\'s mission') + '</h3><p>' + done + ' of ' + tasks.length + ' topics done.<br>' + TIPS[new Date().getDate() % TIPS.length] + '</p></div></div>' +
    '<div class="chips"><div class="chip"><b><span class="flame">🔥</span> ' + num('streak', streakNow()) + '</b><small>day streak</small></div>' +
    '<div class="chip"><b>' + num('overall', overall) + '%</b><small>covered</small></div>' +
    '<div class="chip"><b>' + num('exams', S.subjects.filter(s => daysLeft(s) >= 0).length) + '</b><small>exams left</small></div></div>';
}
function renderCards(subs) {
  $('#exams').innerHTML = subs.length ? subs.map((s, i) => {
    const d = daysLeft(s), [c1, c2] = PALETTE[s.color % PALETTE.length], p = pct(s);
    const badge = d < 0 ? '<span class="badge">Exam over ✔</span>' : d <= 3 ? '<span class="badge hot">🚨 Crunch time</span>' : d <= 7 ? '<span class="badge warn">⚡ This week</span>' : '<span class="badge ok">🌿 On track</span>';
    return '<article class="glass card' + (s.id === S.selected ? ' sel' : '') + '" data-id="' + s.id + '" style="--c1:' + c1 + ';--c2:' + c2 + ';animation-delay:' + i * 70 + 'ms">' +
      '<div class="card-head"><div><h3>' + esc(s.name) + '</h3><div class="date">' + fmt(s.date) + '</div></div><span class="emoji">' + s.emoji + '</span></div>' +
      '<div class="card-body"><div class="days"><b>' + (d < 0 ? '–' : num('d' + s.id, d)) + '</b><span>' + (d === 0 ? 'exam today' : d === 1 ? 'day to go' : d < 0 ? 'finished' : 'days to go') + '</span></div>' +
      '<div class="ringwrap">' + ring('s' + s.id, p, 78, 8, c1, c2) + '<div class="mid"><b style="font-size:1rem">' + p + '%</b></div></div></div>' + badge + '</article>';
  }).join('') : '<div class="glass empty" style="grid-column:1/-1"><b>🚀</b>No exams yet. Hit “Add exam” to start.</div>';
}
function renderPlan() {
  const tasks = todayTasks(), by = {};
  tasks.forEach(x => (by[x.s.id] = by[x.s.id] || { s: x.s, items: [] }).items.push(x.t));
  const done = tasks.filter(x => x.t.done).length;
  $('#plan').innerHTML = '<h3>✅ Today\'s plan <span class="pill">' + done + '/' + tasks.length + '</span></h3><div class="sub">Auto-spread so you finish everything before exam day. Tick topics as you go.</div>' +
    (tasks.length ? '<div class="scroll">' + Object.values(by).map(g => { const [c1, c2] = PALETTE[g.s.color % PALETTE.length];
      return '<div class="group" style="--c1:' + c1 + ';--c2:' + c2 + '"><h4>' + g.s.emoji + ' ' + esc(g.s.name) + '</h4>' + g.items.map(t =>
        '<div class="task' + (t.done ? ' done' : '') + '" data-s="' + g.s.id + '" data-t="' + t.id + '" role="checkbox" aria-checked="' + t.done + '" tabindex="0"><span class="check">✓</span><span class="t">' + esc(t.t) + '</span></div>').join('') + '</div>'; }).join('') + '</div>'
      : '<div class="empty"><b>🌴</b>Nothing planned today. Add an exam or enjoy the break!</div>');
}
function renderDetail() {
  const s = S.subjects.find(x => x.id === S.selected), el = $('#detail');
  if (!s) { el.innerHTML = '<div class="empty"><b>👆</b>Select an exam card to see its full schedule.</div>'; return; }
  const [c1, c2] = PALETTE[s.color % PALETTE.length], proj = projection(s), inToday = new Set(planIds(s)), d = daysLeft(s);
  el.style.setProperty('--c1', c1); el.style.setProperty('--c2', c2);
  el.innerHTML = '<div class="det-head"><span class="emoji">' + s.emoji + '</span><div><h3 style="margin:0">' + esc(s.name) + '</h3><div class="sub" style="margin:0">' + s.topics.filter(x => x.done).length + ' / ' + s.topics.length + ' topics · ' + (d < 0 ? 'exam over' : d + ' day' + (d === 1 ? '' : 's') + ' left') + '</div></div></div>' +
    '<div class="det-tools"><input type="date" id="editDate" value="' + s.date + '" aria-label="Exam date"><button class="btn sm danger" id="delSub">🗑 Delete exam</button></div>' +
    '<div class="scroll">' + s.topics.map(t => '<div class="task' + (t.done ? ' done' : '') + '" data-s="' + s.id + '" data-t="' + t.id + '" role="checkbox" aria-checked="' + t.done + '" tabindex="0"><span class="check">✓</span><span class="t">' + esc(t.t) + '</span><span class="when">' +
      (t.done ? 'done' : inToday.has(t.id) ? '📌 today' : proj[t.id] ? fmt(proj[t.id], { day: 'numeric', month: 'short' }) : '') + '</span></div>').join('') + '</div>' +
    '<form class="addtopic" id="addTopic"><input name="t" placeholder="Add a topic…" maxlength="80" autocomplete="off" required><button class="btn primary sm">Add</button></form>';
}

/* ---------- live ticker ---------- */
let timer;
function tick() {
  clearInterval(timer);
  const box = $('.tiles'); if (!box) return;
  const go = () => { const ms = Math.max(0, parse(box.dataset.exam).getTime() + 9 * 36e5 - Date.now()), s = Math.floor(ms / 1000);
    $('#cdD').textContent = Math.floor(s / 86400); $('#cdH').textContent = pad(Math.floor(s % 86400 / 3600)); $('#cdM').textContent = pad(Math.floor(s % 3600 / 60)); $('#cdS').textContent = pad(s % 60); };
  go(); timer = setInterval(go, 1000);
}

/* ---------- actions ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 3200); }
function dayComplete() { const t = todayTasks(); return t.length > 0 && t.every(x => x.t.done); }
function toggle(sid, tid) {
  const s = S.subjects.find(x => x.id === sid), t = s && s.topics.find(x => x.id === tid); if (!t) return;
  t.done = !t.done; const T = todayStr();
  if (t.done && dayComplete() && S.streak.last !== T) {
    S.streak.prev = { count: S.streak.count, last: S.streak.last };
    S.streak.count = S.streak.last === addDays(T, -1) ? S.streak.count + 1 : 1; S.streak.last = T;
    setTimeout(() => { confetti(); toast('Day complete! 🔥 ' + S.streak.count + '-day streak'); }, 350);
  } else if (!t.done && S.streak.last === T && !dayComplete() && S.streak.prev) { S.streak = S.streak.prev; }
  save(); render();
}
function addSubject(f) {
  const topics = f.topics.split(/\n|,/).map(x => x.trim()).filter(Boolean).slice(0, 40);
  const sub = { id: uid(), name: f.name.trim(), emoji: f.emoji, date: f.date, color: S.subjects.length % PALETTE.length, topics: (topics.length ? topics : ['Full syllabus revision']).map(x => ({ id: uid(), t: x, done: false })) };
  if (S.sample) { S.subjects = []; S.sample = false; S.streak = { count: 0, last: '', prev: null }; S.snap = { date: '', map: {} }; }
  S.subjects.push(sub); S.selected = sub.id; ensurePlan(); replan(sub); save(); render(); toast('Plan ready for ' + sub.name + ' 🚀');
}

document.addEventListener('click', e => {
  const task = e.target.closest('.task'); if (task) return toggle(task.dataset.s, task.dataset.t);
  const card = e.target.closest('.card'); if (card) { S.selected = card.dataset.id; save(); render(); return $('#detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  if (e.target.closest('[data-close]') || e.target.classList.contains('modal')) document.querySelectorAll('.modal').forEach(m => m.hidden = true);
  const del = e.target.closest('#delSub');
  if (del) { if (del.dataset.sure) { S.subjects = S.subjects.filter(x => x.id !== S.selected); delete S.snap.map[S.selected]; S.selected = null; save(); render(); } else { del.dataset.sure = 1; del.textContent = 'Sure? Tap again'; setTimeout(() => { del.dataset.sure = ''; del.textContent = '🗑 Delete exam'; }, 2500); } }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('task')) { e.preventDefault(); toggle(e.target.dataset.s, e.target.dataset.t); } if (e.key === 'Escape') document.querySelectorAll('.modal').forEach(m => m.hidden = true); });
document.addEventListener('change', e => { if (e.target.id === 'editDate' && e.target.value) { const s = S.subjects.find(x => x.id === S.selected); s.date = e.target.value; replan(s); save(); render(); toast('Exam date updated, plan re-spread 📅'); } });
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'addForm') { addSubject(Object.fromEntries(new FormData(e.target))); e.target.reset(); $('#addModal').hidden = true; }
  if (e.target.id === 'addTopic') { const s = S.subjects.find(x => x.id === S.selected), v = e.target.t.value.trim(); if (v) { s.topics.push({ id: uid(), t: v, done: false }); replan(s); save(); render(); } }
});
$('#addBtn').onclick = () => { const f = $('#addForm'); f.date.min = todayStr(); f.date.value = addDays(todayStr(), 14); $('#addModal').hidden = false; f.name.focus(); };
$('#themeBtn').onclick = () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); render(); };
$('#shareBtn').onclick = openCard;

/* ---------- confetti ---------- */
function confetti() {
  window.__confettiCount = (window.__confettiCount || 0) + 1;
  const cv = $('#confetti'), ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.scale(dpr, dpr);
  const cols = ['#8b5cf6', '#ec4899', '#f59e0b', '#34d399', '#38bdf8', '#fff'];
  const ps = Array.from({ length: 170 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .6, vx: (Math.random() - .5) * 18, vy: -Math.random() * 20 - 6,
    w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[Math.floor(Math.random() * cols.length)] }));
  let f = 0;
  (function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach(p => { p.vy += .45; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - f / 150); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); });
    if (++f < 150) requestAnimationFrame(draw); else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })();
}

/* ---------- PNG progress card ---------- */
async function openCard() {
  try { await document.fonts.load('700 40px Poppins'); } catch (e) {}
  const W = 1080, subs = [...S.subjects].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6), H = Math.max(900, 560 + subs.length * 120 + 120);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), F = 'Poppins, system-ui, sans-serif';
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1a1146'); g.addColorStop(.55, '#2b1253'); g.addColorStop(1, '#0b1a3a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  [[100, 120, 380, '#8b5cf655'], [W - 80, 520, 330, '#ec489944'], [300, H - 80, 340, '#06b6d444']].forEach(([x, y, r, col]) => { const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, 'transparent'); c.fillStyle = rg; c.fillRect(0, 0, W, H); });
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  c.fillStyle = '#fff'; c.font = '700 54px ' + F; c.fillText('🎯 My Study Progress', 70, 120);
  c.fillStyle = '#b8bbe0'; c.font = '400 28px ' + F; c.fillText(fmt(todayStr(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 70, 168);
  const all = S.subjects.flatMap(s => s.topics), overall = all.length ? all.filter(x => x.done).length / all.length : 0, tt = todayTasks();
  rr(70, 215, W - 140, 270, 36); c.fillStyle = 'rgba(255,255,255,.08)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.stroke();
  const cx = 230, cy = 350, R = 92; c.lineWidth = 24; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
  const ag = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R); ag.addColorStop(0, '#8b5cf6'); ag.addColorStop(1, '#f59e0b'); c.strokeStyle = ag; c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(.005, overall)); c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 46px ' + F; c.fillText(Math.round(overall * 100) + '%', cx, cy + 16); c.textAlign = 'left';
  c.font = '700 64px ' + F; c.fillText('🔥 ' + streakNow(), 400, 335); c.font = '400 26px ' + F; c.fillStyle = '#b8bbe0'; c.fillText('day streak', 400, 378);
  c.fillStyle = '#fff'; c.font = '600 30px ' + F; c.fillText('✅ ' + tt.filter(x => x.t.done).length + '/' + tt.length + ' topics today', 400, 440);
  subs.forEach((s, i) => { const y = 540 + i * 120, [c1, c2] = PALETTE[s.color % PALETTE.length], p = pct(s) / 100, d = daysLeft(s);
    c.fillStyle = '#fff'; c.font = '600 32px ' + F; c.fillText(s.emoji + ' ' + (s.name.length > 26 ? s.name.slice(0, 25) + '…' : s.name), 70, y + 30);
    c.textAlign = 'right'; c.fillStyle = d <= 3 && d >= 0 ? '#f87171' : '#b8bbe0'; c.font = '500 26px ' + F; c.fillText(d < 0 ? 'done ✔' : d + (d === 1 ? ' day left' : ' days left'), W - 70, y + 30); c.textAlign = 'left';
    rr(70, y + 52, W - 140, 22, 11); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill();
    const bg = c.createLinearGradient(70, 0, W - 70, 0); bg.addColorStop(0, c1); bg.addColorStop(1, c2); rr(70, y + 52, Math.max(22, (W - 140) * p), 22, 11); c.fillStyle = bg; c.fill(); });
  c.fillStyle = '#8f93bd'; c.font = '500 24px ' + F; c.textAlign = 'center'; c.fillText('Made with ExamOrbit · #100DaysOfCode Day 76', W / 2, H - 50);
  const url = cv.toDataURL('image/png'); $('#cardImg').src = url; $('#dlCard').href = url; $('#cardModal').hidden = false;
  const ns = $('#nativeShare'); ns.hidden = true;
  const blob = await new Promise(r => cv.toBlob(r)), file = new File([blob], 'study-progress.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { ns.hidden = false; ns.onclick = () => navigator.share({ files: [file], title: 'My study progress' }).catch(() => {}); }
}

render();
setInterval(() => { if (S.snap.date !== todayStr()) render(); }, 60000);
