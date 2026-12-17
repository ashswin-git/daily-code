/* BunkMeter · Day 79 · Attendance Calculator (75% rule) */
(function () {
  "use strict";

  /* ---------- Pure logic (also exported for tests) ---------- */
  const pct = (a, t) => (t > 0 ? a / t : 1);

  // Max classes you can skip and still stay >= target
  function canSkip(a, t, p) {
    if (p <= 0) return Infinity;
    if (t === 0) return 0;
    if (a / t < p) return 0;
    return Math.max(0, Math.floor(a / p - t + 1e-9));
  }
  // Min classes you must attend in a row to reach target
  function mustAttend(a, t, p) {
    if (t === 0 || a / t >= p) return 0;
    if (p >= 1) return Infinity;
    return Math.max(0, Math.ceil((p * t - a) / (1 - p) - 1e-9));
  }
  function simulate(a, t, skip, attend) {
    return { a: a + attend, t: t + skip + attend };
  }
  function status(a, t, p) {
    if (t === 0) return "safe";
    const r = a / t;
    if (r < p) return "danger";
    return canSkip(a, t, p) <= 1 ? "edge" : "safe";
  }

  const api = { pct, canSkip, mustAttend, simulate, status };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  /* ---------- State ---------- */
  const KEY = "bunkmeter.v1";
  const SAMPLE = [
    { icon: "🌳", name: "DSA", a: 38, t: 45 },
    { icon: "🗄️", name: "DBMS", a: 30, t: 42 },
    { icon: "🖥️", name: "OS", a: 33, t: 40 },
    { icon: "🔌", name: "COA", a: 22, t: 32 },
    { icon: "➗", name: "Maths III", a: 40, t: 48 },
    { icon: "🐍", name: "Python Lab", a: 18, t: 20 },
  ];
  const uid = () => Math.random().toString(36).slice(2, 9);
  let S = load();
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.subjects)) return s;
    } catch (e) {}
    return { subjects: SAMPLE.map((x) => ({ ...x, id: uid() })), target: 75, mode: "roast", theme: "dark", sample: true, plan: null };
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));

  const $ = (s) => document.querySelector(s);
  const P = () => S.target / 100;
  const fmt = (x) => (Math.round(x * 1000) / 10).toFixed(1).replace(/\.0$/, "");

  /* ---------- Count-up ---------- */
  const shown = new WeakMap();
  function countUp(el, to, dec = 0) {
    const from = shown.get(el) ?? 0;
    shown.set(el, to);
    const start = performance.now(), dur = 900;
    const step = (now) => {
      const k = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - k, 3);
      const v = from + (to - from) * e;
      el.textContent = dec ? v.toFixed(dec).replace(/\.0$/, "") : Math.round(v);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Messages ---------- */
  const MSG = {
    roast: {
      allSafe: ["Attendance itni achhi? Professor bhi tumse attendance lete honge 😏", "All safe. Ab bunk karo, warna log topper samjhenge 😎"],
      few: ["Kuch subjects ICU me hain 🚑 — {n} pe dhyaan do, warna detention pakka.", "Danger zone me {n} {s}. Canteen thoda kam, class thodi zyada 🍟➡️📚"],
      many: ["Bhai, college aate bhi ho ya sirf fees bharte ho? 💀 {n} subjects red me.", "{n} subjects danger zone me. HOD ka call aane wala hai 📞"],
    },
    praise: {
      allSafe: ["Legend! Every subject is above target 🏆 Keep that streak going.", "Perfect balance — safe everywhere. You've earned a guilt free chai break ☕"],
      few: ["Almost there 💪 Only {n} {s} left to rescue. You've got this!", "Great going! Fix {n} {s} and you're fully safe ✨"],
      many: ["Every class counts 🌱 Start with the easiest of your {n} red subjects today.", "Comeback season starts now 🚀 {n} subjects to rescue, one class at a time."],
    },
  };
  const pick = (arr) => arr[Math.floor(Date.now() / 60000) % arr.length];

  /* ---------- Render ---------- */
  let prevAllSafe = null;
  function render() {
    const p = P(), subs = S.subjects;
    document.documentElement.dataset.theme = S.theme;
    $("#themeBtn").textContent = S.theme === "dark" ? "🌙" : "☀️";
    $("#target").value = S.target;
    $("#targetVal").textContent = S.target + "%";
    document.querySelectorAll("#modeSeg button").forEach((b) => b.classList.toggle("on", b.dataset.mode === S.mode));
    $("#sampleNote").innerHTML = S.sample ? 'sample B.Tech CSE data · <a href="#" id="clearSample" style="color:inherit">clear</a>' : subs.length + " subjects";

    const A = subs.reduce((s, x) => s + x.a, 0), T = subs.reduce((s, x) => s + x.t, 0);
    const overall = pct(A, T);
    const sts = subs.map((x) => status(x.a, x.t, p));
    const nDanger = sts.filter((s) => s === "danger").length;
    const bunks = subs.reduce((s, x) => s + canSkip(x.a, x.t, p), 0);
    const need = subs.reduce((s, x) => { const m = mustAttend(x.a, x.t, p); return s + (isFinite(m) ? m : 0); }, 0);

    // gauge
    const g = Math.max(0, Math.min(1, overall));
    $("#gFill").style.strokeDashoffset = 314.16 * (1 - g);
    $("#needle").style.transform = `rotate(${-90 + 180 * g}deg)`;
    $("#gTarget").style.transform = `rotate(${-90 + 180 * p}deg)`;
    countUp($("#overallPct"), subs.length ? overall * 100 : 0, 1);
    countUp($("#stSafe"), subs.length - nDanger);
    countUp($("#stRisk"), nDanger);
    countUp($("#stBunk"), bunks);
    countUp($("#stNeed"), need);

    const pill = $("#statusPill");
    pill.className = "status-pill" + (nDanger ? " danger" : sts.includes("edge") ? " warn" : "");
    pill.textContent = !subs.length ? "Add a subject to start" : nDanger ? `🚨 ${nDanger} in danger zone` : sts.includes("edge") ? "⚖️ Safe, but on the edge" : "🛡️ All subjects safe";
    const bucket = nDanger === 0 ? "allSafe" : nDanger <= 2 ? "few" : "many";
    const mood = $("#mood");
    mood.textContent = subs.length ? pick(MSG[S.mode][bucket]).replace("{n}", nDanger).replace("{s}", nDanger === 1 ? "subject" : "subjects") : "Add your subjects and BunkMeter does the maths.";
    mood.style.animation = "none"; void mood.offsetWidth; mood.style.animation = "";

    // cards
    const box = $("#cards");
    if (!subs.length) {
      box.innerHTML = '<div class="glass empty">📭 No subjects yet. Tap <b>＋ Add subject</b> to begin.</div>';
    } else {
      box.innerHTML = subs.map((x, i) => card(x, sts[i], p, i)).join("");
      requestAnimationFrame(() => box.querySelectorAll(".fl").forEach((c) => (c.style.strokeDashoffset = c.dataset.off)));
    }

    renderPlanner();
    const allSafe = subs.length > 0 && nDanger === 0;
    if (allSafe && prevAllSafe === false) { confetti(); toast("🎉 All subjects safe! Party time"); }
    prevAllSafe = allSafe;
    save();
  }

  const C = 2 * Math.PI * 38;
  const colorFor = (st) => (st === "danger" ? "var(--danger)" : st === "edge" ? "var(--warn)" : "var(--safe)");
  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function card(x, st, p, i) {
    const r = pct(x.a, x.t), sk = canSkip(x.a, x.t, p), ma = mustAttend(x.a, x.t, p);
    const tag = { safe: "SAFE", edge: "ON EDGE", danger: "DANGER" }[st];
    let verdict;
    if (x.t === 0) verdict = `<b>—</b><span class="muted">No classes held yet</span>`;
    else if (st === "danger") verdict = isFinite(ma) ? `<b style="color:var(--danger)">${ma}</b>class${ma === 1 ? "" : "es"} to attend in a row to hit ${S.target}% 📚` : `<b>∞</b><span class="muted">100% is out of reach now</span>`;
    else verdict = sk ? `<b style="color:var(--safe)">${sk}</b>class${sk === 1 ? "" : "es"} you can safely bunk 😎` : `<b style="color:var(--warn)">0</b>bunks left. Next skip drops you below ${S.target}% ⚠️`;
    return `<article class="glass card" data-id="${x.id}" style="animation-delay:${i * 60}ms">
      <div class="card-head"><div class="card-icon">${esc(x.icon || "📘")}</div>
        <h4>${esc(x.name)}<small>${x.a} / ${x.t} attended</small></h4><span class="tag ${st}">${tag}</span></div>
      <div class="card-body">
        <div class="ring"><svg viewBox="0 0 92 92" width="92" height="92"><circle class="tr" cx="46" cy="46" r="38"/>
          <circle class="fl" cx="46" cy="46" r="38" stroke="${colorFor(st)}" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${C * (1 - Math.min(1, r))}"/></svg>
          <span>${x.t ? fmt(r) : 0}%</span></div>
        <div class="verdict">${verdict}</div>
      </div>
      <div class="card-actions">
        <button data-act="present" title="Attended today's class">✅ Present</button>
        <button data-act="absent" title="Missed today's class">❌ Absent</button>
        <button class="mini" data-act="edit" title="Edit">✏️</button>
        <button class="mini" data-act="del" title="Delete">🗑️</button>
      </div></article>`;
  }

  function renderPlanner() {
    const sel = $("#planSub"), p = P();
    const opts = '<option value="all">🌐 All subjects (overall)</option>' + S.subjects.map((x) => `<option value="${x.id}">${esc(x.icon)} ${esc(x.name)}</option>`).join("");
    if (sel.innerHTML !== opts) sel.innerHTML = opts;
    if (S.plan && [...sel.options].some((o) => o.value === S.plan)) sel.value = S.plan;
    let a, t;
    if (sel.value === "all") { a = S.subjects.reduce((s, x) => s + x.a, 0); t = S.subjects.reduce((s, x) => s + x.t, 0); }
    else { const x = S.subjects.find((y) => y.id === sel.value) || { a: 0, t: 0 }; a = x.a; t = x.t; }
    const skip = +$("#skipN").value, att = +$("#attN").value;
    $("#skipVal").textContent = skip; $("#attVal").textContent = att;
    const s = simulate(a, t, skip, att);
    const now = pct(a, t), after = pct(s.a, s.t);
    $("#simNow").textContent = (t ? fmt(now) : 0) + "%";
    $("#simAfter").textContent = (s.t ? fmt(after) : 0) + "%";
    const fill = $("#simFill");
    fill.style.width = Math.min(100, after * 100) + "%";
    const ok = after >= p;
    fill.style.background = !ok ? "linear-gradient(90deg,#ff4d6d,#ff7a59)" : after - p < 0.03 ? "linear-gradient(90deg,#ffb347,#ffd166)" : "linear-gradient(90deg,#22d3ee,#2ee59d)";
    $("#simTarget").style.left = `calc(${S.target}% - 1px)`;
    const msg = $("#simMsg");
    if (!s.t) msg.textContent = "No classes to simulate yet.";
    else if (ok) {
      const left = canSkip(s.a, s.t, p);
      msg.innerHTML = `✅ Safe! You'd still be at <b>${fmt(after)}%</b>${left ? ` with <b>${left}</b> more bunk${left === 1 ? "" : "s"} in the bank.` : ", but with zero bunks left."}`;
    } else {
      const m = mustAttend(s.a, s.t, p);
      msg.innerHTML = `🚨 Danger! You'd drop to <b>${fmt(after)}%</b>. ${isFinite(m) ? `Then you'd need <b>${m}</b> straight classes to recover.` : "Target is out of reach."}`;
    }
  }

  /* ---------- Events ---------- */
  $("#cards").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    const el = b.closest(".card"), x = S.subjects.find((y) => y.id === el.dataset.id); if (!x) return;
    const act = b.dataset.act;
    S.sample = false;
    if (act === "present") { x.a++; x.t++; toast(`✅ Marked present in ${x.name}`); }
    else if (act === "absent") { x.t++; toast(`❌ Marked absent in ${x.name}`); }
    else if (act === "edit") return openForm(x);
    else if (act === "del") { if (!confirm(`Delete ${x.name}?`)) return; S.subjects = S.subjects.filter((y) => y !== x); }
    render();
    const n = document.querySelector(`.card[data-id="${x.id}"]`); if (n) { n.style.animation = "none"; n.classList.add("bump"); }
  });
  document.addEventListener("click", (e) => {
    if (e.target.id === "clearSample") { e.preventDefault(); if (confirm("Clear sample subjects and start fresh?")) { S.subjects = []; S.sample = false; render(); } }
  });
  $("#target").addEventListener("input", (e) => { S.target = +e.target.value; render(); });
  $("#modeSeg").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { S.mode = b.dataset.mode; render(); } });
  $("#themeBtn").addEventListener("click", () => { S.theme = S.theme === "dark" ? "light" : "dark"; render(); });
  $("#planSub").addEventListener("change", (e) => { S.plan = e.target.value; renderPlanner(); save(); });
  $("#skipN").addEventListener("input", renderPlanner);
  $("#attN").addEventListener("input", renderPlanner);
  $("#shareBtn").addEventListener("click", reportCard);

  let editing = null;
  function openForm(x) {
    editing = x || null;
    $("#formTitle").textContent = x ? "Edit subject" : "Add subject";
    $("#fIcon").value = x ? x.icon : "📘"; $("#fName").value = x ? x.name : "";
    $("#fAtt").value = x ? x.a : 0; $("#fTot").value = x ? x.t : 0;
    $("#formErr").textContent = "";
    $("#modal").hidden = false; setTimeout(() => $("#fName").focus(), 50);
  }
  const closeForm = () => ($("#modal").hidden = true);
  $("#addBtn").addEventListener("click", () => openForm());
  $("#cancelBtn").addEventListener("click", closeForm);
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeForm(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeForm(); });
  $("#form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#fName").value.trim(), a = Math.floor(+$("#fAtt").value), t = Math.floor(+$("#fTot").value);
    if (!name) return ($("#formErr").textContent = "Give the subject a name.");
    if (a < 0 || t < 0 || !isFinite(a) || !isFinite(t)) return ($("#formErr").textContent = "Numbers can't be negative.");
    if (a > t) return ($("#formErr").textContent = "Attended can't be more than total classes.");
    const icon = $("#fIcon").value.trim() || "📘";
    if (editing) Object.assign(editing, { name, a, t, icon });
    else S.subjects.push({ id: uid(), name, a, t, icon });
    S.sample = false; closeForm(); render(); toast(editing ? "✏️ Subject updated" : "✨ Subject added");
  });

  /* ---------- Toast ---------- */
  let tt;
  function toast(m) { const el = $("#toast"); el.textContent = m; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 2000); }

  /* ---------- Confetti ---------- */
  function confetti() {
    const cv = $("#confetti"), ctx = cv.getContext("2d");
    cv.width = innerWidth; cv.height = innerHeight;
    const cols = ["#7c5cff", "#22d3ee", "#2ee59d", "#ffb347", "#ff4d9d", "#fff"];
    const ps = Array.from({ length: 170 }, () => ({
      x: cv.width / 2 + (Math.random() - 0.5) * 200, y: cv.height * 0.35,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, s: 5 + Math.random() * 6,
      c: cols[(Math.random() * cols.length) | 0], r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
    }));
    let f = 0;
    (function tick() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ps.forEach((q) => { q.vy += 0.35; q.vx *= 0.99; q.x += q.vx; q.y += q.vy; q.r += q.vr;
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.fillStyle = q.c; ctx.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); ctx.restore(); });
      if (++f < 200) requestAnimationFrame(tick); else ctx.clearRect(0, 0, cv.width, cv.height);
    })();
  }

  /* ---------- Report card PNG ---------- */
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function reportCard() {
    const subs = S.subjects, p = P();
    const W = 1080, rowH = 112, H = Math.max(1350, 560 + subs.length * rowH + 140);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    const bg = c.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#12122e"); bg.addColorStop(1, "#060612"); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    [[150, 120, "#7c5cff"], [W - 120, H - 160, "#22d3ee"]].forEach(([x, y, col]) => { const g = c.createRadialGradient(x, y, 0, x, y, 420); g.addColorStop(0, col + "66"); g.addColorStop(1, "transparent"); c.fillStyle = g; c.fillRect(0, 0, W, H); });
    const F = (w, s) => `${w} ${s}px Poppins, system-ui, sans-serif`;
    c.fillStyle = "#fff"; c.font = F(800, 58); c.fillText("📊 Attendance Report", 70, 120);
    c.fillStyle = "#9aa0c7"; c.font = F(500, 28);
    c.fillText(`${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}  ·  Target ${S.target}%`, 72, 168);
    const A = subs.reduce((s, x) => s + x.a, 0), T = subs.reduce((s, x) => s + x.t, 0), ov = pct(A, T);
    const nD = subs.filter((x) => status(x.a, x.t, p) === "danger").length;
    // gauge
    const cx = W / 2, cy = 430, R = 170;
    c.lineCap = "round"; c.lineWidth = 34; c.strokeStyle = "rgba(255,255,255,.1)"; c.beginPath(); c.arc(cx, cy, R, Math.PI, 2 * Math.PI); c.stroke();
    const gg = c.createLinearGradient(cx - R, 0, cx + R, 0); gg.addColorStop(0, "#ff4d6d"); gg.addColorStop(0.55, "#ffb347"); gg.addColorStop(1, "#2ee59d");
    c.strokeStyle = gg; c.beginPath(); c.arc(cx, cy, R, Math.PI, Math.PI + Math.PI * Math.min(1, ov)); c.stroke();
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = F(800, 84); c.fillText(fmt(ov) + "%", cx, cy - 10);
    c.font = F(600, 30); c.fillStyle = nD ? "#ff4d6d" : "#2ee59d"; c.fillText(nD ? `🚨 ${nD} subject${nD > 1 ? "s" : ""} in danger` : "🛡️ All subjects safe", cx, cy + 50);
    c.textAlign = "left";
    // rows
    let y = 540;
    subs.forEach((x) => {
      const st = status(x.a, x.t, p), r = pct(x.a, x.t), col = st === "danger" ? "#ff4d6d" : st === "edge" ? "#ffb347" : "#2ee59d";
      rr(c, 60, y, W - 120, rowH - 18, 24); c.fillStyle = "rgba(255,255,255,.06)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.1)"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#fff"; c.font = F(600, 32); c.fillText(`${x.icon} ${x.name}`.slice(0, 26), 90, y + 44);
      c.fillStyle = "#9aa0c7"; c.font = F(500, 22);
      const sk = canSkip(x.a, x.t, p), ma = mustAttend(x.a, x.t, p);
      c.fillText(`${x.a}/${x.t}  ·  ${st === "danger" ? (isFinite(ma) ? `attend ${ma} more` : "out of reach") : `${sk} bunk${sk === 1 ? "" : "s"} left`}`, 90, y + 76);
      // bar
      const bx = 600, bw = 250; rr(c, bx, y + 38, bw, 18, 9); c.fillStyle = "rgba(255,255,255,.1)"; c.fill();
      rr(c, bx, y + 38, Math.max(18, bw * Math.min(1, r)), 18, 9); c.fillStyle = col; c.fill();
      c.fillStyle = "#fff"; c.fillRect(bx + bw * p - 1.5, y + 30, 3, 34);
      c.fillStyle = col; c.font = F(800, 32); c.textAlign = "right"; c.fillText(fmt(r) + "%", W - 90, y + 60); c.textAlign = "left";
      y += rowH;
    });
    c.fillStyle = "#9aa0c7"; c.font = F(500, 24); c.textAlign = "center";
    c.fillText("Made with BunkMeter · ashswin-git.github.io/daily-code", W / 2, H - 60);
    cv.toBlob((b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "attendance-report.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast("🖼️ Report card downloaded"); });
  }

  render();
})();
