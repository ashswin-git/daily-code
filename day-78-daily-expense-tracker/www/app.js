/* Expense Tracker · plain JS, no build step, data in localStorage */
(() => {
  "use strict";

  const KEY = "expense-tracker-v1";
  const CATS = [
    { id: "food", name: "Food", emoji: "🍔", color: "#f97316" },
    { id: "groceries", name: "Groceries", emoji: "🛒", color: "#22c55e" },
    { id: "transport", name: "Transport", emoji: "🚕", color: "#eab308" },
    { id: "shopping", name: "Shopping", emoji: "🛍️", color: "#ec4899" },
    { id: "bills", name: "Bills", emoji: "💡", color: "#3b82f6" },
    { id: "fun", name: "Fun", emoji: "🎬", color: "#a855f7" },
    { id: "health", name: "Health", emoji: "💊", color: "#14b8a6" },
    { id: "education", name: "Study", emoji: "📚", color: "#6366f1" },
    { id: "travel", name: "Travel", emoji: "✈️", color: "#06b6d4" },
    { id: "other", name: "Other", emoji: "📦", color: "#94a3b8" },
  ];
  const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));

  const ROASTS = [
    "₹{over} over budget. Your wallet just filed a missing person report. 🕵️",
    "{top} ate ₹{topAmt} this month. Even {top} is asking you to calm down. 😭",
    "Budget said 'bye'. You said 'one more order'. Iconic. 🍔",
    "Your savings account called. It wants to see other people. 💔",
    "At this pace, Maggi is about to become fine dining. 🍜",
    "₹{over} over? Bhai, the budget was a suggestion, not a challenge. 🫠",
    "Your bank balance is doing cardio. Running away from you. 🏃",
    "Somewhere a calculator just fainted. ₹{spent} spent on a ₹{budget} budget. 🧮",
  ];
  const WARNS = [
    "You've used {pct}% of the budget and the month isn't over. Easy on the 🛍️ button.",
    "On pace for ₹{pace}. Your budget is sweating a little. 😅",
    "Only ₹{left} left. Time to discover the joy of home-cooked food. 🍳",
  ];
  const PRAISES = [
    "₹{left} still in the bank. Budget boss energy! 💪",
    "Under budget by ₹{left}. Your future self says thank you. 🙏",
    "Only {pct}% used. Financial glow-up unlocked. ✨",
    "Spending ₹{avg}/day like a pro. Keep it up, legend. 🏆",
  ];

  // ---------- state ----------
  const today = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const todayIso = iso(today);
  const defaults = { expenses: [], budget: 20000, theme: "dark", roast: true, confetti: true, sample: false };
  let S = load();
  let view = { y: today.getFullYear(), m: today.getMonth() };
  let filter = "all";
  let editId = null;
  let selCat = "food";

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && Array.isArray(raw.expenses)) return { ...defaults, ...raw };
    } catch (e) { /* ignore */ }
    return { ...defaults };
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

  // ---------- helpers ----------
  const $ = (s) => document.querySelector(s);
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const fmt = (n) => inr.format(Math.round(n));
  const num = (n) => new Intl.NumberFormat("en-IN").format(Math.round(n));
  const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
  const monthKey = (y, m) => `${y}-${String(m + 1).padStart(2, "0")}`;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const fill = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => (o[k] ?? ""));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function monthExpenses(y = view.y, m = view.m) {
    const k = monthKey(y, m);
    return S.expenses.filter((e) => e.date.startsWith(k));
  }

  function metrics() {
    const list = monthExpenses();
    const spent = list.reduce((a, e) => a + e.amount, 0);
    const dim = daysIn(view.y, view.m);
    const isCurrent = view.y === today.getFullYear() && view.m === today.getMonth();
    const isPast = new Date(view.y, view.m + 1, 0) < new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const elapsed = isCurrent ? today.getDate() : isPast ? dim : 0;
    const daysLeft = isCurrent ? dim - today.getDate() + 1 : isPast ? 0 : dim;
    const left = S.budget - spent;
    const avg = elapsed ? spent / elapsed : 0;
    const pace = isCurrent ? avg * dim : spent;
    const perDay = daysLeft ? Math.max(0, left) / daysLeft : 0;
    const byCat = {};
    list.forEach((e) => (byCat[e.cat] = (byCat[e.cat] || 0) + e.amount));
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const ratio = S.budget ? spent / S.budget : 0;
    let health = "ok";
    if (ratio >= 1) health = "bad";
    else if (ratio >= 0.8 || pace > S.budget * 1.05) health = "warn";
    return { list, spent, dim, isCurrent, elapsed, daysLeft, left, avg, pace, perDay, cats, ratio, health };
  }

  // ---------- count-up animation ----------
  const counters = new WeakMap();
  function countTo(el, value) {
    const from = counters.get(el) ?? 0;
    counters.set(el, value);
    const start = performance.now();
    const dur = 900;
    const step = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (value - from) * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- render ----------
  function render() {
    document.documentElement.dataset.theme = S.theme;
    $("#themeBtn").textContent = S.theme === "dark" ? "🌙" : "☀️";
    document.querySelector('meta[name="theme-color"]').content = S.theme === "dark" ? "#0b0b1a" : "#f4f2fb";

    const h = today.getHours();
    $("#hello").textContent = h < 12 ? "Good morning ☀️" : h < 17 ? "Good afternoon 🌤️" : "Good evening 🌙";
    const label = new Date(view.y, view.m, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    const ml = $("#monthLabel");
    if (ml.textContent !== label) { ml.textContent = label; ml.classList.remove("swap"); void ml.offsetWidth; ml.classList.add("swap"); }

    const hasAny = S.expenses.length > 0;
    $("#empty").classList.toggle("hidden", hasAny);
    $("#dash").classList.toggle("hidden", !hasAny);
    $("#sampleBanner").classList.toggle("hidden", !S.sample);
    if (!hasAny) return;

    const M = metrics();
    renderHero(M);
    renderStats(M);
    renderDonut(M);
    renderBars(M);
    renderFilters(M);
    renderList(M);
    $("#footCount").textContent = `${S.expenses.length} expense${S.expenses.length === 1 ? "" : "s"} saved`;
  }

  function renderHero(M) {
    const C = 2 * Math.PI * 82;
    const bar = $("#ringBar");
    bar.style.strokeDasharray = C;
    const p = Math.min(1, M.ratio);
    requestAnimationFrame(() => (bar.style.strokeDashoffset = C * (1 - p)));
    const grads = { ok: ["#34d399", "#22d3ee", "rgba(52,211,153,.6)"], warn: ["#fbbf24", "#f97316", "rgba(251,191,36,.6)"], bad: ["#f43f5e", "#ec4899", "rgba(244,63,94,.7)"] };
    const g = grads[M.health];
    $("#rg1").setAttribute("stop-color", g[0]);
    $("#rg2").setAttribute("stop-color", g[1]);
    bar.style.setProperty("--ring-glow", g[2]);
    $("#ringWrap").classList.toggle("over", M.health === "bad");

    countTo($("#spentVal"), M.spent);
    $("#ofBudget").textContent = `of ${fmt(S.budget)} · ${Math.round(M.ratio * 100)}%`;
    const pill = $("#healthPill");
    pill.className = "health-pill" + (M.health === "warn" ? " warn" : M.health === "bad" ? " bad" : "");
    pill.textContent = M.health === "ok" ? "💚 Healthy" : M.health === "warn" ? "⚠️ Careful" : "🔥 Over budget";
    const leftEl = $("#leftVal");
    if (M.left >= 0) countTo(leftEl, M.left);
    else { counters.set(leftEl, 0); leftEl.textContent = "−" + fmt(-M.left); }
    leftEl.style.color = M.left < 0 ? "var(--bad)" : "";
    countTo($("#perDay"), M.perDay);
    countTo($("#paceVal"), M.pace);
    $("#paceVal").style.color = M.pace > S.budget ? "var(--warn)" : "";
  }

  function renderStats(M) {
    const t = monthExpenses(today.getFullYear(), today.getMonth()).filter((e) => e.date === todayIso).reduce((a, e) => a + e.amount, 0);
    const wk = new Date(today); wk.setDate(wk.getDate() - 6);
    const wkIso = iso(wk);
    const w = S.expenses.filter((e) => e.date >= wkIso && e.date <= todayIso).reduce((a, e) => a + e.amount, 0);
    countTo($("#todayVal"), t);
    countTo($("#weekVal"), w);
    countTo($("#avgVal"), M.avg);
  }

  function renderDonut(M) {
    const svg = $("#donut");
    const r = 60, C = 2 * Math.PI * r;
    const total = M.spent || 1;
    let html = `<circle class="track" cx="80" cy="80" r="${r}"></circle>`;
    let off = 0;
    const gap = M.cats.length > 1 ? 3 : 0;
    const segs = M.cats.map(([id, amt]) => {
      const len = (amt / total) * C;
      const s = { id, len: Math.max(0, len - gap), off };
      off += len;
      return s;
    });
    segs.forEach((s) => {
      html += `<circle data-cat="${s.id}" cx="80" cy="80" r="${r}" stroke="${CAT[s.id].color}" stroke-dasharray="0 ${C}" stroke-dashoffset="${-s.off}" stroke-linecap="butt"></circle>`;
    });
    svg.innerHTML = html;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      segs.forEach((s) => {
        const el = svg.querySelector(`[data-cat="${s.id}"]`);
        if (el) el.style.strokeDasharray = `${s.len} ${C - s.len}`;
      });
      highlightCat(filter);
    }));
    const top = M.cats[0];
    $("#donutEmoji").textContent = top ? CAT[top[0]].emoji : "🧾";
    $("#donutText").textContent = top ? `${CAT[top[0]].name} leads` : "nothing yet";
    $("#catCount").textContent = `${M.list.length} item${M.list.length === 1 ? "" : "s"}`;

    const lg = $("#legend");
    if (!M.cats.length) { lg.innerHTML = `<li class="none" style="opacity:1;transform:none">No spending this month 🎈</li>`; return; }
    lg.innerHTML = M.cats.slice(0, 6).map(([id, amt], i) => {
      const c = CAT[id];
      const pct = Math.round((amt / total) * 100);
      return `<li data-cat="${id}" class="${filter === id ? "active" : ""}" style="animation-delay:${0.07 * i}s"><i class="sw" style="background:${c.color}26">${c.emoji}</i><span class="tx2"><span class="nm">${c.name} <span class="pc">· ${pct}%</span></span><span class="am">${fmt(amt)}</span><span class="meter"><i style="--w:${Math.max(4, pct)}%;background:${c.color}"></i></span></span></li>`;
    }).join("") + (M.cats.length > 6 ? `<li class="none" style="opacity:1;transform:none"><span class="muted">+${M.cats.length - 6} more categories</span></li>` : "");
  }

  function highlightCat(id) {
    document.querySelectorAll("#donut circle[data-cat]").forEach((c) => {
      c.classList.toggle("dim", id !== "all" && c.dataset.cat !== id);
      c.classList.toggle("hl", c.dataset.cat === id);
    });
  }

  function renderBars(M) {
    const dim = M.dim;
    const per = new Array(dim).fill(0);
    M.list.forEach((e) => (per[+e.date.slice(8, 10) - 1] += e.amount));
    const dailyLimit = S.budget / dim;
    const max = Math.max(dailyLimit * 1.15, ...per, 1);
    const wrap = $("#bars");
    wrap.innerHTML = per.map((v, i) => {
      const d = i + 1;
      const future = M.isCurrent ? d > today.getDate() : false;
      const isToday = M.isCurrent && d === today.getDate();
      const cls = future ? "future" : isToday ? "today" : v > dailyLimit ? "over" : "";
      return `<div class="bar ${cls}" data-h="${future ? 0 : (v / max) * 100}" data-tip="${d} · ${fmt(v)}"></div>`;
    }).join("");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      wrap.querySelectorAll(".bar").forEach((b, i) => {
        b.style.transitionDelay = `${i * 18}ms`;
        b.style.height = b.dataset.h + "%";
      });
    }));
    $("#limitLine").style.bottom = `${(dailyLimit / max) * 100}%`;
  }

  function renderFilters(M) {
    const present = new Set(M.list.map((e) => e.cat));
    if (filter !== "all" && !present.has(filter)) filter = "all";
    const chips = [`<button class="filter ${filter === "all" ? "active" : ""}" data-f="all">All</button>`]
      .concat(CATS.filter((c) => present.has(c.id)).map((c) => `<button class="filter ${filter === c.id ? "active" : ""}" data-f="${c.id}">${c.emoji} ${c.name}</button>`));
    $("#filters").innerHTML = chips.join("");
  }

  function renderList(M) {
    const items = M.list.filter((e) => filter === "all" || e.cat === filter).sort((a, b) => (b.date + b.ts).localeCompare(a.date + a.ts));
    const box = $("#list");
    if (!items.length) { box.innerHTML = `<div class="list-empty">Nothing here yet. Tap ＋ to add an expense 💸</div>`; return; }
    const groups = {};
    items.forEach((e) => (groups[e.date] = groups[e.date] || []).push(e));
    let i = 0;
    box.innerHTML = Object.entries(groups).map(([d, arr]) => {
      const dt = new Date(d + "T00:00:00");
      const lbl = d === todayIso ? "Today" : d === iso(new Date(today.getTime() - 864e5)) ? "Yesterday" : dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
      const sum = arr.reduce((a, e) => a + e.amount, 0);
      return `<div class="day-head"><span>${lbl}</span><span>${fmt(sum)}</span></div>` + arr.map((e) => {
        const c = CAT[e.cat] || CAT.other;
        return `<div class="tx" data-id="${e.id}" style="animation-delay:${Math.min(i++, 12) * 0.03}s"><div class="tx-ic" style="background:${c.color}22">${c.emoji}</div><div class="tx-main"><b>${esc(e.note || c.name)}</b><small>${c.name}</small></div><div class="tx-amt">−${fmt(e.amount)}</div></div>`;
      }).join("");
    }).join("");
  }

  // ---------- sheets & modals ----------
  function openSheet(id) { $("#backdrop").classList.add("show"); $(id).classList.add("show"); }
  function closeAll() {
    document.querySelectorAll(".sheet.show, .modal.show").forEach((el) => el.classList.remove("show"));
    $("#backdrop").classList.remove("show");
  }
  function buildCatGrid() {
    $("#catGrid").innerHTML = CATS.map((c) => `<button type="button" class="cat" data-cat="${c.id}" style="--c:${c.color}"><em>${c.emoji}</em>${c.name}</button>`).join("");
  }
  function setCat(id) {
    selCat = id;
    document.querySelectorAll(".cat").forEach((b) => b.classList.toggle("sel", b.dataset.cat === id));
  }
  function openAdd(exp) {
    editId = exp ? exp.id : null;
    $("#addTitle").textContent = exp ? "Edit expense" : "New expense";
    $("#saveBtn").textContent = exp ? "Save changes" : "Add expense";
    $("#delBtn").classList.toggle("hidden", !exp);
    $("#amtInput").value = exp ? exp.amount : "";
    $("#noteInput").value = exp ? exp.note : "";
    const inView = view.y === today.getFullYear() && view.m === today.getMonth();
    $("#dateInput").value = exp ? exp.date : inView ? todayIso : iso(new Date(view.y, view.m, 1));
    setCat(exp ? exp.cat : selCat);
    openSheet("#addSheet");
    setTimeout(() => !exp && $("#amtInput").focus(), 350);
  }

  function submitExpense(ev) {
    ev.preventDefault();
    const amount = Math.round(parseFloat($("#amtInput").value) * 100) / 100;
    if (!(amount > 0)) { const b = $(".amount-box"); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); return; }
    const date = $("#dateInput").value || todayIso;
    const note = $("#noteInput").value.trim();
    const before = metrics();
    if (editId) {
      const e = S.expenses.find((x) => x.id === editId);
      Object.assign(e, { amount, date, note, cat: selCat });
    } else {
      S.expenses.push({ id: uid(), amount, cat: selCat, note, date, ts: Date.now().toString(36) });
    }
    save();
    closeAll();
    const [y, m] = date.split("-").map(Number);
    view = { y, m: m - 1 };
    render();
    const after = metrics();
    if (!editId && before.spent <= S.budget && after.spent > S.budget && S.roast) {
      setTimeout(() => showVerdict("roast"), 700);
    } else {
      toast(editId ? "✏️ Updated" : after.left >= 0 ? `✅ Added · ${fmt(after.left)} left this month` : `💸 Added · ${fmt(-after.left)} over budget`);
    }
    editId = null;
  }

  function deleteExpense() {
    if (!editId) return;
    const removed = S.expenses.find((x) => x.id === editId);
    S.expenses = S.expenses.filter((x) => x.id !== editId);
    editId = null;
    save(); closeAll(); render();
    toast(`🗑️ Deleted ${fmt(removed.amount)}`);
  }

  // ---------- verdict: confetti / roast ----------
  let lastVerdict = "praise";
  function verdictText(kind) {
    const M = metrics();
    const top = M.cats[0];
    const o = {
      over: num(-M.left), left: num(Math.max(0, M.left)), spent: num(M.spent), budget: num(S.budget),
      pct: Math.round(M.ratio * 100), pace: num(M.pace), avg: num(M.avg),
      top: top ? CAT[top[0]].name : "Food", topAmt: top ? num(top[1]) : "0",
    };
    return fill(pick(kind === "roast" ? ROASTS : kind === "warn" ? WARNS : PRAISES), o);
  }
  function showVerdict(kind) {
    lastVerdict = kind;
    const card = $("#verdict .verdict-card");
    card.className = "verdict-card glass " + (kind === "roast" ? "roast" : kind === "praise" ? "praise" : "");
    $("#vEmoji").textContent = kind === "roast" ? "🔥" : kind === "warn" ? "😬" : "🥳";
    $("#vTitle").textContent = kind === "roast" ? "Roast mode: ON" : kind === "warn" ? "Careful there" : "You're under budget!";
    $("#vText").textContent = verdictText(kind);
    $("#verdict").classList.add("show");
    if (kind === "praise" && S.confetti) confetti();
    if (kind === "roast") emojiRain(["🔥", "💸", "😭", "🫠"]);
  }
  function healthCheck() {
    const M = metrics();
    if (M.health === "bad") {
      if (S.roast) showVerdict("roast");
      else toast(`🔥 ${fmt(-M.left)} over budget`);
    } else if (M.health === "warn") showVerdict("warn");
    else showVerdict("praise");
  }

  // ---------- confetti engine ----------
  const cv = $("#confetti");
  const cx = cv.getContext("2d");
  let parts = [], raf = 0;
  function sizeCanvas() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
  function loop() {
    cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.y < innerHeight + 40 && p.life-- > 0);
    parts.forEach((p) => {
      p.vy += p.g; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r);
      if (p.emoji) { cx.font = `${p.s}px serif`; cx.fillText(p.emoji, -p.s / 2, p.s / 2); }
      else { cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      cx.restore();
    });
    if (parts.length) raf = requestAnimationFrame(loop);
    else { cx.clearRect(0, 0, innerWidth, innerHeight); raf = 0; }
  }
  function confetti() {
    sizeCanvas();
    const colors = ["#8b5cf6", "#ec4899", "#f97316", "#22d3ee", "#34d399", "#fbbf24"];
    for (let i = 0; i < 160; i++) {
      const fromLeft = i % 2 === 0;
      parts.push({ x: fromLeft ? -10 : innerWidth + 10, y: innerHeight * 0.65, vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 8), vy: -(9 + Math.random() * 9), g: 0.28, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, s: 6 + Math.random() * 7, c: colors[i % colors.length], life: 260 });
    }
    if (!raf) loop();
  }
  function emojiRain(list) {
    sizeCanvas();
    for (let i = 0; i < 26; i++) {
      parts.push({ x: Math.random() * innerWidth, y: -30 - Math.random() * 300, vx: (Math.random() - 0.5) * 1.5, vy: 2 + Math.random() * 3, g: 0.06, r: 0, vr: (Math.random() - 0.5) * 0.05, s: 22 + Math.random() * 14, emoji: pick(list), life: 400 });
    }
    if (!raf) loop();
  }

  // ---------- toast ----------
  let tt;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove("show"), 2400);
  }

  // ---------- sample data ----------
  function sampleData() {
    const rows = [
      ["food", 180, "Chai & samosa with friends"], ["groceries", 1240, "Weekly groceries"], ["transport", 220, "Auto to college"],
      ["bills", 799, "Mobile recharge"], ["fun", 450, "Movie night 🍿"], ["food", 349, "Biryani order"],
      ["shopping", 1499, "New sneakers"], ["transport", 160, "Metro card top-up"], ["health", 320, "Pharmacy"],
      ["education", 599, "Online course"], ["food", 120, "Maggi + cold coffee"], ["bills", 1100, "Electricity bill"],
      ["groceries", 860, "Fruits & milk"], ["food", 260, "Canteen lunch"], ["fun", 299, "Gaming top-up"],
      ["transport", 340, "Cab to station"], ["shopping", 699, "T-shirt"], ["food", 410, "Pizza Friday 🍕"],
      ["other", 250, "Gift wrap"], ["food", 90, "Momos"], ["groceries", 540, "Snacks stock-up"],
      ["bills", 499, "Wi-Fi"], ["health", 600, "Gym day pass"], ["food", 220, "Dosa breakfast"], ["travel", 1350, "Weekend bus ticket"],
    ];
    const out = [];
    const make = (y, m, upto, scale) => {
      rows.forEach((r, i) => {
        const day = Math.max(1, Math.min(upto, Math.round(((i + 1) / rows.length) * upto)));
        out.push({ id: uid() + i, amount: Math.round(r[1] * scale), cat: r[0], note: r[2], date: iso(new Date(y, m, day)), ts: (1000 + i).toString(36) });
      });
    };
    make(today.getFullYear(), today.getMonth(), today.getDate(), Math.min(1, (today.getDate() / daysIn(today.getFullYear(), today.getMonth())) * 1.15));
    const pm = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    make(pm.getFullYear(), pm.getMonth(), daysIn(pm.getFullYear(), pm.getMonth()), 1.12);
    return out;
  }
  function loadSample() {
    S.expenses = sampleData();
    S.budget = 20000;
    S.sample = true;
    view = { y: today.getFullYear(), m: today.getMonth() };
    save(); closeAll(); render();
    toast("✨ Sample data loaded");
  }

  // ---------- share card (canvas -> PNG) ----------
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  async function makeCard() {
    try { await document.fonts.ready; } catch (e) { /* ignore */ }
    const M = metrics();
    const W = 1080, H = 1350;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#140f2e"); bg.addColorStop(0.55, "#1c0f2b"); bg.addColorStop(1, "#0b0b1a");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    [["#7c3aed", 160, 140, 420], ["#db2777", 960, 520, 380], ["#0891b2", 260, 1250, 380]].forEach(([col, x, y, r]) => {
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, col + "aa"); rg.addColorStop(1, col + "00");
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
    });
    g.fillStyle = "rgba(255,255,255,0.06)"; g.strokeStyle = "rgba(255,255,255,0.14)"; g.lineWidth = 2;
    roundRect(g, 60, 60, W - 120, H - 120, 56); g.fill(); g.stroke();

    const F = (w, s) => `${w} ${s}px Poppins, "Noto Color Emoji", sans-serif`;
    const label = new Date(view.y, view.m, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    g.fillStyle = "#a3a1c2"; g.font = F(500, 34); g.fillText("💸 MY MONTH IN MONEY", 120, 160);
    g.fillStyle = "#fff"; g.font = F(700, 72); g.fillText(label, 120, 245);

    // ring
    const cxr = 300, cyr = 520, R = 165;
    g.lineCap = "round"; g.lineWidth = 34;
    g.strokeStyle = "rgba(255,255,255,0.1)"; g.beginPath(); g.arc(cxr, cyr, R, 0, Math.PI * 2); g.stroke();
    const cols = M.health === "ok" ? ["#34d399", "#22d3ee"] : M.health === "warn" ? ["#fbbf24", "#f97316"] : ["#f43f5e", "#ec4899"];
    const rgd = g.createLinearGradient(cxr - R, cyr - R, cxr + R, cyr + R);
    rgd.addColorStop(0, cols[0]); rgd.addColorStop(1, cols[1]);
    g.strokeStyle = rgd; g.shadowColor = cols[0]; g.shadowBlur = 30;
    g.beginPath(); g.arc(cxr, cyr, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, Math.max(0.001, M.ratio))); g.stroke();
    g.shadowBlur = 0;
    g.textAlign = "center";
    g.fillStyle = "#fff"; g.font = F(700, 64); g.fillText(`${Math.round(M.ratio * 100)}%`, cxr, cyr + 10);
    g.fillStyle = "#a3a1c2"; g.font = F(500, 28); g.fillText("of budget used", cxr, cyr + 55);
    g.textAlign = "left";

    // numbers
    const nx = 560;
    const stat = (y, k, v, col) => { g.fillStyle = "#a3a1c2"; g.font = F(500, 30); g.fillText(k, nx, y); g.fillStyle = col || "#fff"; g.font = F(700, 56); g.fillText(v, nx, y + 62); };
    stat(400, "Spent", fmt(M.spent));
    stat(530, "Budget", fmt(S.budget));
    stat(660, M.left >= 0 ? "Saved" : "Over by", fmt(Math.abs(M.left)), M.left >= 0 ? "#34d399" : "#fb7185");

    // top categories
    g.fillStyle = "#fff"; g.font = F(600, 40); g.fillText("Top categories", 120, 805);
    const top = M.cats.slice(0, 4);
    const maxAmt = top.length ? top[0][1] : 1;
    top.forEach(([id, amt], i) => {
      const y = 840 + i * 68, c0 = CAT[id];
      g.font = F(500, 34); g.fillStyle = "#fff"; g.fillText(`${c0.emoji}  ${c0.name}`, 120, y + 36);
      g.fillStyle = "rgba(255,255,255,0.08)"; roundRect(g, 470, y + 8, 330, 34, 17); g.fill();
      g.fillStyle = c0.color; roundRect(g, 470, y + 8, Math.max(34, 330 * (amt / maxAmt)), 34, 17); g.fill();
      g.fillStyle = "#fff"; g.font = F(600, 34); g.textAlign = "right"; g.fillText(fmt(amt), 960, y + 36); g.textAlign = "left";
    });
    if (!top.length) { g.fillStyle = "#a3a1c2"; g.font = F(500, 34); g.fillText("No spending yet 🎈", 120, 880); }

    // verdict
    const verdict = M.health === "ok" ? "🏆 Budget boss this month" : M.health === "warn" ? "😬 Living on the edge" : "🔥 Budget got roasted";
    const vg = g.createLinearGradient(120, 0, 960, 0);
    vg.addColorStop(0, "#8b5cf6"); vg.addColorStop(0.55, "#ec4899"); vg.addColorStop(1, "#f97316");
    g.fillStyle = vg; roundRect(g, 120, 1128, W - 240, 92, 46); g.fill();
    g.fillStyle = "#fff"; g.font = F(600, 38); g.textAlign = "center"; g.fillText(verdict, W / 2, 1188);
    g.fillStyle = "rgba(255,255,255,0.45)"; g.font = F(500, 24); g.fillText("Expense Tracker · daily-code day 78", W / 2, 1262);
    g.textAlign = "left";
    return c;
  }
  async function share() {
    const c = await makeCard();
    const url = c.toDataURL("image/png");
    $("#shareImg").src = url;
    const a = $("#downloadPng");
    a.href = url;
    a.download = `expense-summary-${monthKey(view.y, view.m)}.png`;
    const ns = $("#nativeShare");
    ns.classList.add("hidden");
    c.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], a.download, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        ns.classList.remove("hidden");
        ns.onclick = () => navigator.share({ files: [file], title: "My month in money" }).catch(() => {});
      }
    });
    $("#shareHint").textContent = "Your monthly summary card is ready ✨ (long-press to save on mobile)";
    $("#shareModal").classList.add("show");
  }

  function exportCsv() {
    const rows = [["date", "category", "note", "amount_inr"]].concat(
      [...S.expenses].sort((a, b) => a.date.localeCompare(b.date)).map((e) => [e.date, CAT[e.cat]?.name || e.cat, `"${(e.note || "").replace(/"/g, '""')}"`, e.amount])
    );
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "expenses.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast("⬇️ CSV exported");
  }

  // ---------- events ----------
  function bind() {
    buildCatGrid();
    $("#themeBtn").onclick = () => { S.theme = S.theme === "dark" ? "light" : "dark"; save(); render(); };
    $("#settingsBtn").onclick = () => {
      $("#budgetInput").value = S.budget;
      $("#roastToggle").checked = S.roast;
      $("#confettiToggle").checked = S.confetti;
      openSheet("#settingsSheet");
    };
    $("#prevM").onclick = () => { view = view.m === 0 ? { y: view.y - 1, m: 11 } : { y: view.y, m: view.m - 1 }; render(); };
    $("#nextM").onclick = () => { view = view.m === 11 ? { y: view.y + 1, m: 0 } : { y: view.y, m: view.m + 1 }; render(); };
    $("#addBtn").onclick = () => openAdd();
    $("#emptyAdd").onclick = () => openAdd();
    $("#emptySample").onclick = loadSample;
    $("#sampleBtn").onclick = loadSample;
    $("#clearSample").onclick = () => { S.expenses = []; S.sample = false; save(); render(); toast("🧼 Fresh start. Add your first expense!"); };
    $("#backdrop").onclick = closeAll;
    document.querySelectorAll("[data-close]").forEach((b) => (b.onclick = closeAll));
    document.querySelectorAll(".modal").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) closeAll(); }));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAll();
      if (e.key === "n" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && !document.querySelector(".sheet.show")) { e.preventDefault(); openAdd(); }
    });
    $("#addForm").onsubmit = submitExpense;
    $("#delBtn").onclick = deleteExpense;
    $("#catGrid").onclick = (e) => { const b = e.target.closest(".cat"); if (b) setCat(b.dataset.cat); };
    $("#quick").onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const inp = $("#amtInput");
      inp.value = (parseFloat(inp.value) || 0) + +b.dataset.q;
    };
    $("#list").onclick = (e) => { const t = e.target.closest(".tx"); if (t) openAdd(S.expenses.find((x) => x.id === t.dataset.id)); };
    $("#filters").onclick = (e) => { const b = e.target.closest(".filter"); if (!b) return; filter = b.dataset.f; render(); };
    $("#legend").onclick = (e) => { const li = e.target.closest("li[data-cat]"); if (!li) return; filter = filter === li.dataset.cat ? "all" : li.dataset.cat; render(); };
    $("#donut").onclick = (e) => { const c = e.target.closest("circle[data-cat]"); if (!c) return; filter = filter === c.dataset.cat ? "all" : c.dataset.cat; render(); };
    $("#ringWrap").onclick = healthCheck;
    $("#checkBtn").onclick = healthCheck;
    $("#vAgain").onclick = () => { $("#vText").textContent = verdictText(lastVerdict); if (lastVerdict === "praise" && S.confetti) confetti(); };
    $("#shareBtn").onclick = share;
    $("#csvBtn").onclick = exportCsv;
    $("#resetBtn").onclick = () => {
      if (!confirm("Delete all expenses and settings?")) return;
      S = { ...defaults }; save(); closeAll(); render(); toast("🧹 All clear");
    };
    $("#budgetInput").onchange = (e) => {
      const v = Math.round(+e.target.value);
      if (v >= 100) { S.budget = v; save(); render(); toast(`🎯 Budget set to ${fmt(v)}`); }
    };
    $("#roastToggle").onchange = (e) => { S.roast = e.target.checked; save(); toast(S.roast ? "🔥 Roast mode on. Brace yourself." : "😇 Roast mode off"); };
    $("#confettiToggle").onchange = (e) => { S.confetti = e.target.checked; save(); };
    addEventListener("resize", () => raf && sizeCanvas());
  }

  bind();
  render();
  window.__expenseTracker = { loadSample, healthCheck, share, showVerdict, state: () => S };
})();
