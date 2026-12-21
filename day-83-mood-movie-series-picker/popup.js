/* MoodReel popup logic. Plain JS, no build step. */
(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const ITEM_H = 66;
  const GENRE_EMOJI = {
    Comedy: "😂", Drama: "🎭", Action: "💥", "Sci-Fi": "🚀", Horror: "👻", Romance: "💖",
    Thriller: "🔪", Mystery: "🕵️", Animation: "🧸", Family: "🏡", Fantasy: "🐉", Crime: "💼",
    Sport: "🏆", Musical: "🎤", Documentary: "🌍", Adventure: "🗺️", Music: "🥁",
  };
  const POSTER_GRADS = [
    ["#f43f5e", "#7c3aed"], ["#0ea5e9", "#6366f1"], ["#f59e0b", "#ef4444"], ["#10b981", "#0ea5e9"],
    ["#ec4899", "#f97316"], ["#8b5cf6", "#06b6d4"], ["#84cc16", "#14b8a6"], ["#e11d48", "#9333ea"],
  ];
  const SAMPLE_TITLES = ["Panchayat", "Interstellar", "3 Idiots"];

  const idOf = (x) => x.t + "|" + x.y;
  const findById = (id) => TITLES.find((x) => idOf(x) === id);
  const findByTitle = (t) => TITLES.find((x) => x.t === t);
  const moodOf = (id) => MOODS.find((m) => m.id === id);
  const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const gradOf = (x) => POSTER_GRADS[hash(x.t) % POSTER_GRADS.length];
  const GENRE_ICON = { Comedy: "smile", Drama: "masks", Action: "bolt", "Sci-Fi": "rocket", Horror: "ghost", Romance: "heart", Thriller: "eye", Mystery: "search", Animation: "star", Family: "home", Fantasy: "sparkle", Crime: "case", Sport: "trophy", Musical: "music", Documentary: "globe", Adventure: "compass", Music: "music" };
  const ICON = {
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>',
    masks: '<path d="M4 5c3 1 5 1 8 0v6c0 4-2 6-4 6s-4-2-4-6z"/><path d="M12 8c3 1 5 1 8 0v6c0 4-2 6-4 6-1.2 0-2.2-.6-2.9-1.6"/><path d="M6.5 9h.01M9.5 9h.01M15 12h.01M18 12h.01"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    rocket: '<path d="M5 15c-1 2-1 5-1 5s3 0 5-1"/><path d="M14 4c3 1 5 3 6 6-3 5-7 8-11 9l-4-4c1-4 4-8 9-11z"/><circle cx="14.5" cy="9.5" r="1.5"/>',
    ghost: '<path d="M5 21V11a7 7 0 0 1 14 0v10l-2.3-1.6L14.3 21 12 19.4 9.7 21l-2.4-1.6z"/><path d="M9 10h.01M15 10h.01"/>',
    heart: '<path d="M12 21s-8-4.9-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.1-8 11-8 11z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    home: '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/><circle cx="12" cy="12" r="2"/>',
    case: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6v4H9z"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  };
  const emojiOf = (x) => GENRE_EMOJI[x.g[0]] || "🎬";
  const genreIcon = (x) => '<svg class="gi" viewBox="0 0 24 24">' + (ICON[GENRE_ICON[x.g[0]]] || ICON.star) + "</svg>";
  const kindLabel = (x) => (x.k === "movie" ? "Movie" : "Series");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = (arr) => arr[(Math.random() * arr.length) | 0];

  /* ---------- storage: chrome.storage.local inside the extension, localStorage as a fallback ---------- */
  const hasChrome = typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
  const store = {
    async get(key, fallback) {
      if (hasChrome) { const r = await chrome.storage.local.get(key); return r[key] ?? fallback; }
      try { const v = localStorage.getItem("moodreel:" + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
    },
    async set(key, value) {
      if (hasChrome) return chrome.storage.local.set({ [key]: value });
      try { localStorage.setItem("moodreel:" + key, JSON.stringify(value)); } catch {}
    },
  };

  const state = {
    mood: null,
    type: "all",
    current: null,
    recent: [],
    spinning: false,
    watchlist: [],
    watchFilter: "all",
    tab: "pick",
  };

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 1900);
  }

  /* ---------- confetti ---------- */
  const confetti = (() => {
    const canvas = $("#confetti");
    const ctx = canvas.getContext("2d");
    let parts = [], raf = null;
    function resize() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener("resize", resize); resize();
    const colors = ["#fb7185", "#c084fc", "#fbbf24", "#34d399", "#60a5fa", "#f472b6", "#ffffff"];
    function burst(x = innerWidth / 2, y = innerHeight * 0.45, n = 90) {
      if (reduceMotion) return;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 7;
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, g: 0.18 + Math.random() * 0.1,
          w: 5 + Math.random() * 5, h: 3 + Math.random() * 4, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
          c: rnd(colors), life: 1, shape: Math.random() < 0.3 ? "circle" : "rect" });
      }
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function tick() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 20);
      for (const p of parts) {
        p.vy += p.g; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 0.011;
        ctx.save(); ctx.globalAlpha = Math.max(0, p.life); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        if (p.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (parts.length) raf = requestAnimationFrame(tick);
      else { raf = null; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    }
    return { burst };
  })();

  /* ---------- moods ---------- */
  function renderMoods() {
    $("#moodGrid").innerHTML = MOODS.map((m) => {
      const on = state.mood === m.id;
      return '<button class="mood' + (on ? " active" : "") + '" data-mood="' + m.id + '" role="radio" aria-checked="' + on + '" title="' + esc(m.line) + '">' +
        '<span class="e">' + m.emoji + '</span><span class="l">' + m.label + "</span></button>";
    }).join("");
  }

  function pool() {
    return TITLES.filter((x) => x.m.includes(state.mood) && (state.type === "all" || x.k === state.type));
  }

  function selectMood(id) {
    if (state.spinning) return;
    state.mood = id;
    state.recent = [];
    renderMoods();
    const m = moodOf(id);
    $("#tagline").textContent = m.emoji + " " + m.line;
    if (!state.spinning) {
      $("#spinLabel").textContent = state.current ? "Spin again" : "Spin the Mood Reel";
      $("#spinBtn").disabled = false;
      $("#spinBtn").classList.add("ready");
    }
    if (!state.current) showIdleReel();
    store.set("lastMood", id);
  }

  /* ---------- reel ---------- */
  const strip = $("#reelStrip");
  function reelItem(x, mode) {
    if (mode === "empty") return '<div class="reel-item idle"><div class="rt">🍿</div><div class="rm">Pick a mood, then spin</div></div>';
    if (mode === "idle") {
      const m = moodOf(state.mood);
      return '<div class="reel-item idle"><div class="rt">' + m.emoji + '</div><div class="rm">' + m.label + " · " + pool().length + " picks ready. Hit spin!</div></div>";
    }
    return '<div class="reel-item"><div class="rt">' + esc(x.t) + '</div><div class="rm">' + kindLabel(x) + " · " + x.y + " · ⭐ " + x.r.toFixed(1) + "</div></div>";
  }
  function setStrip(items, modes = []) {
    strip.style.transition = "none";
    strip.style.transform = "translateY(0)";
    strip.innerHTML = items.map((x, i) => reelItem(x, modes[i])).join("");
  }
  function showIdleReel() {
    if (state.mood) setStrip([null], ["idle"]); else setStrip([null], ["empty"]);
  }

  function pickFrom(list) {
    let choices = list.filter((x) => !state.recent.includes(idOf(x)));
    if (!choices.length) {
      state.recent = state.current ? [idOf(state.current)] : [];
      choices = list.filter((x) => !state.recent.includes(idOf(x)));
    }
    if (!choices.length) choices = list;
    const pick = rnd(choices);
    state.recent.push(idOf(pick));
    if (state.recent.length > Math.max(1, Math.floor(list.length * 0.6))) state.recent.shift();
    return pick;
  }

  function shakeMoods() {
    $("#moodGrid").animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }],
      { duration: 300 });
  }

  function spin() {
    if (state.spinning) return;
    if (!state.mood) { toast("Pick a mood first 👆"); shakeMoods(); return; }
    const list = pool();
    if (!list.length) { toast("No titles for this filter. Try All."); return; }
    const winner = pickFrom(list);
    state.spinning = true;
    $("#spinBtn").disabled = true;
    $("#spinLabel").textContent = "Spinning…";
    const reel = $("#reel");
    reel.classList.add("spinning");
    reel.classList.remove("landed");
    $("#pickCard").hidden = true;

    // Long strip of random titles that decelerates onto the winner
    const source = list.length > 2 ? list : TITLES;
    const steps = reduceMotion ? 2 : 26 + ((Math.random() * 8) | 0);
    const items = [];
    for (let i = 0; i < steps; i++) {
      let r;
      do { r = rnd(source); } while (items.length && r === items[items.length - 1]);
      items.push(r);
    }
    items.push(winner);
    items.push(rnd(source));
    setStrip(items);

    const distance = steps * ITEM_H;
    const duration = reduceMotion ? 300 : 2600;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      strip.style.transition = "transform " + duration + "ms cubic-bezier(0.12, 0.72, 0.08, 1)";
      strip.style.transform = "translateY(-" + distance + "px)";
    }));

    setTimeout(() => {
      state.spinning = false;
      reel.classList.remove("spinning");
      reel.classList.add("landed");
      $("#spinBtn").disabled = false;
      $("#spinLabel").textContent = "Spin again";
      state.current = winner;
      showPick(winner);
      const rect = reel.getBoundingClientRect();
      confetti.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 70);
      store.set("lastPick", idOf(winner));
    }, duration + 60);
  }

  /* ---------- pick card ---------- */
  function isSaved(id) { return state.watchlist.some((w) => w.id === id); }

  function showPick(x, { animate = true } = {}) {
    const card = $("#pickCard");
    const [g1, g2] = gradOf(x);
    const saved = isSaved(idOf(x));
    const m = state.mood && x.m.includes(state.mood) ? moodOf(state.mood) : moodOf(x.m[0]);
    card.innerHTML =
      '<div class="poster" style="background: linear-gradient(135deg, ' + g1 + ", " + g2 + ')">' +
        '<div class="film"></div><div class="big-emoji">' + genreIcon(x) + "</div>" +
        '<span class="kind">' + (x.k === "movie" ? "🎬 Movie" : "📺 Series") + " · " + esc(x.o) + "</span></div>" +
      '<div class="card-body"><div class="kindline">' + kindLabel(x) + " · " + esc(x.o) + '</div><div class="card-title"><h2>' + esc(x.t) + '</h2><span class="rating">⭐ ' + x.r.toFixed(1) + "</span></div>" +
        '<div class="meta"><span class="chip">' + x.y + '</span><span class="chip">' + esc(x.l) + "</span>" +
          x.g.map((g) => '<span class="chip">' + esc(g) + "</span>").join("") +
          '<span class="chip match">' + m.emoji + " " + m.label + " match</span></div>" +
        '<p class="desc">' + esc(x.d) + "</p>" +
        '<div class="card-actions">' +
          '<button class="btn ' + (saved ? "saved" : "primary") + '" id="saveBtn">' + (saved ? "✓ In watchlist" : "+ Watchlist") + "</button>" +
          '<button class="btn" id="againBtn">🎲 Next</button>' +
          '<button class="btn icon" id="shareBtn" title="Share as a card" aria-label="Share as a card"><svg class="ic" viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6"/></svg></button>' +
        "</div></div>";
    card.hidden = false;
    card.style.animation = animate ? "" : "none";
    $("#emptyState").hidden = true;
    $("#saveBtn").onclick = () => toggleSave(x);
    $("#againBtn").onclick = () => spin();
    $("#shareBtn").onclick = () => openShare(x);
  }

  /* ---------- watchlist ---------- */
  async function saveWatchlist() {
    await store.set("watchlist", state.watchlist);
    updateCounts();
  }
  function updateCounts() {
    const n = state.watchlist.length;
    $("#watchCount").textContent = n;
    $("#tabBadge").textContent = n;
  }
  function bump() { const p = $("#watchlistTabBtn"); p.classList.remove("bump"); void p.offsetWidth; p.classList.add("bump"); }

  async function toggleSave(x) {
    const id = idOf(x);
    if (isSaved(id)) {
      state.watchlist = state.watchlist.filter((w) => w.id !== id);
      toast('Removed "' + x.t + '"');
    } else {
      state.watchlist.unshift({ id, added: Date.now(), seen: false });
      toast('Added "' + x.t + '" to watchlist');
      bump();
      const btn = $("#saveBtn");
      if (btn && !btn.closest("[hidden]")) { const r = btn.getBoundingClientRect(); confetti.burst(r.left + r.width / 2, r.top, 40); }
    }
    await saveWatchlist();
    if (state.current) showPick(state.current, { animate: false });
    if (!state.current) renderSamples("#samples");
    renderWatchlist();
  }

  function renderSamples(target) {
    const items = SAMPLE_TITLES.map(findByTitle).filter(Boolean);
    $(target).innerHTML = items.map((x) => {
      const saved = isSaved(idOf(x));
      return '<button class="sample" data-id="' + esc(idOf(x)) + '"><span class="se">' + genreIcon(x) + "</span>" +
        '<span class="st"><b>' + esc(x.t) + "</b><span>" + kindLabel(x) + " · " + x.y + " · ⭐ " + x.r.toFixed(1) + " · " + esc(x.g.join(", ")) + "</span></span>" +
        '<span class="sa">' + (saved ? "✓ Saved" : "+ Add") + "</span></button>";
    }).join("");
    $(target).querySelectorAll(".sample").forEach((b) => (b.onclick = () => toggleSave(findById(b.dataset.id))));
  }

  function renderWatchlist() {
    const list = $("#watchList");
    const all = state.watchlist.map((w) => ({ ...w, x: findById(w.id) })).filter((w) => w.x);
    const seen = all.filter((w) => w.seen).length;
    const empty = all.length === 0;
    $("#watchEmpty").hidden = !empty;
    $("#watchProgress").hidden = empty;
    $("#clearSeen").hidden = empty;
    if (empty) renderSamples("#watchSamples");
    if (!empty) {
      $("#progressText").textContent = seen + " of " + all.length + " watched";
      const pct = Math.round((seen / all.length) * 100);
      $("#progressPct").textContent = pct + "%";
      $("#progressBar").style.width = pct + "%";
    }
    const shown = all.filter((w) => state.watchFilter === "all" || (state.watchFilter === "seen" ? w.seen : !w.seen));
    list.innerHTML = shown.map((w, i) => {
      const [g1, g2] = gradOf(w.x);
      const mood = moodOf(w.x.m[0]);
      return '<div class="w-item glass' + (w.seen ? " seen" : "") + '" data-id="' + esc(w.id) + '" style="animation-delay:' + i * 35 + 'ms">' +
        '<div class="thumb" style="background: linear-gradient(135deg, ' + g1 + ", " + g2 + ')">' + genreIcon(w.x) + "</div>" +
        '<div class="info"><b>' + esc(w.x.t) + "</b><span>" + kindLabel(w.x) + " · " + w.x.y + " · ⭐ " + w.x.r.toFixed(1) + " · " + mood.emoji + "</span></div>" +
        '<button class="w-btn share" title="Share card" aria-label="Share card"><svg class="ic" viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6"/></svg></button>' +
        '<button class="w-btn check' + (w.seen ? " on" : "") + '" title="' + (w.seen ? "Mark as not watched" : "Mark as watched") + '" aria-label="Toggle watched">' + (w.seen ? "✓" : "○") + "</button>" +
        '<button class="w-btn del" title="Remove" aria-label="Remove"><svg class="ic" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>';
    }).join("");
    if (!empty && !shown.length) {
      list.innerHTML = '<div class="empty glass"><p style="margin:0">' + (state.watchFilter === "seen" ? "Nothing marked watched yet. Tap ○ when you finish one." : "All caught up! Everything here is watched 🎉") + "</p></div>";
    }
    list.querySelectorAll(".w-item").forEach((el) => {
      const id = el.dataset.id;
      el.querySelector(".check").onclick = async () => {
        const w = state.watchlist.find((w) => w.id === id);
        w.seen = !w.seen;
        await saveWatchlist();
        renderWatchlist();
        if (w.seen) { const r = el.getBoundingClientRect(); confetti.burst(r.left + 30, r.top + 15, 35); toast("Watched! 🍿"); }
      };
      el.querySelector(".del").onclick = () => {
        el.classList.add("removing");
        setTimeout(async () => {
          state.watchlist = state.watchlist.filter((w) => w.id !== id);
          await saveWatchlist();
          renderWatchlist();
          if (state.current) showPick(state.current, { animate: false });
          else renderSamples("#samples");
        }, 220);
        toast("Removed from watchlist");
      };
      el.querySelector(".share").onclick = () => openShare(findById(id));
    });
  }

  /* ---------- tabs ---------- */
  function setTab(tab) {
    state.tab = tab;
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
    $("#view-pick").classList.toggle("active", tab === "pick");
    $("#view-watch").classList.toggle("active", tab === "watch");
    $(".tabs").dataset.active = tab;
    if (tab === "watch") renderWatchlist();
  }

  /* ---------- share card (canvas PNG) ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrapText(ctx, text, x, y, maxW, lh, maxLines = 4) {
    const words = text.split(" ");
    let line = "", lines = [];
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].replace(/\W+$/, "") + "…"; }
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
    return lines.length;
  }

  async function makeCard(x) {
    try { await document.fonts.load("700 64px Poppins"); await document.fonts.load("500 30px Poppins"); } catch {}
    const W = 1080, H = 1350;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    const [g1, g2] = gradOf(x);
    const m = state.mood && x.m.includes(state.mood) ? moodOf(state.mood) : moodOf(x.m[0]);
    const F = (w, s) => w + " " + s + "px Poppins, Inter, sans-serif";

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#1d0f33"); bg.addColorStop(0.55, "#120a22"); bg.addColorStop(1, "#07060f");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const glow = (cx, cy, r, col) => { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
    glow(120, 200, 520, g1 + "88"); glow(980, 1150, 560, g2 + "88");

    const tx = 80, ty = 90, tw = W - 160, th = H - 180;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 60; ctx.shadowOffsetY = 24;
    roundRect(ctx, tx, ty, tw, th, 48); ctx.fillStyle = "#16102a"; ctx.fill();
    ctx.restore();

    ctx.save(); roundRect(ctx, tx, ty, tw, th, 48); ctx.clip();

    const posterH = 540;
    const pg = ctx.createLinearGradient(tx, ty, tx + tw, ty + posterH);
    pg.addColorStop(0, g1); pg.addColorStop(1, g2);
    ctx.fillStyle = pg; ctx.fillRect(tx, ty, tw, posterH);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    for (let px = tx + 24; px < tx + tw - 24; px += 56) {
      roundRect(ctx, px, ty + 18, 30, 22, 6); ctx.fill();
      roundRect(ctx, px, ty + posterH - 40, 30, 22, 6); ctx.fill();
    }
    ctx.font = '250px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(emojiOf(x), tx + tw / 2, ty + posterH / 2 + 6);

    ctx.fillStyle = "#16102a"; ctx.fillRect(tx, ty + posterH, tw, th - posterH);

    const py = ty + posterH;
    ctx.fillStyle = "#130c24";
    ctx.beginPath(); ctx.arc(tx, py, 34, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + tw, py, 34, 0, Math.PI * 2); ctx.fill();
    ctx.setLineDash([16, 16]); ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(tx + 50, py); ctx.lineTo(tx + tw - 50, py); ctx.stroke(); ctx.setLineDash([]);

    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    const pill = m.emoji + "   " + m.label.toUpperCase() + " MOOD PICK";
    ctx.font = F(600, 30);
    const pw = ctx.measureText(pill).width + 56;
    roundRect(ctx, tx + 60, py + 50, pw, 64, 32);
    const pillGrad = ctx.createLinearGradient(tx + 60, 0, tx + 60 + pw, 0); pillGrad.addColorStop(0, "#f43f5e"); pillGrad.addColorStop(1, "#8b5cf6");
    ctx.fillStyle = pillGrad; ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(pill, tx + 88, py + 93);

    ctx.fillStyle = "#ffffff"; ctx.font = F(700, x.t.length > 26 ? 58 : 72);
    const used = wrapText(ctx, x.t, tx + 60, py + 200, tw - 120, 80, 2);
    const baseY = py + 200 + used * 80;

    ctx.font = F(500, 32); ctx.fillStyle = "#c4bfe6";
    ctx.fillText(kindLabel(x) + "   ·   " + x.y + "   ·   " + x.l + "   ·   " + x.o, tx + 60, baseY - 10);
    ctx.fillStyle = "#fcd34d"; ctx.font = F(600, 34);
    const star = "★ " + x.r.toFixed(1) + " / 10";
    ctx.fillText(star, tx + 60, baseY + 46);
    const sw = ctx.measureText(star).width;
    ctx.fillStyle = "#a9a4cf"; ctx.font = F(500, 32);
    ctx.fillText(x.g.join("   ·   "), tx + 60 + sw + 40, baseY + 46);

    ctx.fillStyle = "#d9d6f0"; ctx.font = F(400, 32);
    wrapText(ctx, x.d, tx + 60, baseY + 120, tw - 120, 48, 4);

    ctx.fillStyle = "rgba(255,255,255,0.1)"; ctx.fillRect(tx + 60, ty + th - 110, tw - 120, 2);
    ctx.font = F(700, 34);
    const fg = ctx.createLinearGradient(tx + 60, 0, tx + 300, 0); fg.addColorStop(0, "#fb7185"); fg.addColorStop(1, "#c084fc");
    ctx.fillStyle = fg; ctx.fillText("MoodReel", tx + 60, ty + th - 52);
    ctx.font = F(400, 28); ctx.fillStyle = "#9d98c4"; ctx.textAlign = "right";
    ctx.fillText("Pick a mood. Spin the reel. 🍿", tx + tw - 60, ty + th - 52);
    ctx.restore();

    roundRect(ctx, tx, ty, tw, th, 48); ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 3; ctx.stroke();
    return c;
  }

  let shareBlob = null, shareName = "moodreel-pick.png";
  async function openShare(x) {
    const canvas = await makeCard(x);
    shareBlob = await new Promise((res) => canvas.toBlob(res, "image/png"));
    shareName = "moodreel-" + x.t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".png";
    $("#shareImg").src = canvas.toDataURL("image/png");
    $("#shareModal").hidden = false;
  }
  $("#downloadCard").onclick = () => {
    if (!shareBlob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(shareBlob); a.download = shareName; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast("Card downloaded");
  };
  $("#copyCard").onclick = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": shareBlob })]);
      toast("Card copied to clipboard 📋");
    } catch { toast("Copy not allowed here. Use Download."); }
  };
  $("#closeShare").onclick = () => ($("#shareModal").hidden = true);
  $("#shareModal").onclick = (e) => { if (e.target === $("#shareModal")) $("#shareModal").hidden = true; };

  /* ---------- events ---------- */
  $("#moodGrid").addEventListener("click", (e) => { const b = e.target.closest(".mood"); if (b) selectMood(b.dataset.mood); });
  $("#spinBtn").addEventListener("click", () => spin());
  $("#typeSeg").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    state.type = b.dataset.type;
    $("#typeSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
    state.recent = [];
    if (state.mood && !state.current) showIdleReel();
    store.set("lastType", state.type);
  });
  document.querySelectorAll(".tab").forEach((t) => (t.onclick = () => setTab(t.dataset.tab)));
  $("#watchlistTabBtn").onclick = () => setTab(state.tab === "watch" ? "pick" : "watch");
  $("#watchFilter").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    state.watchFilter = b.dataset.f;
    $("#watchFilter").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
    renderWatchlist();
  });
  $("#clearSeen").onclick = async () => {
    const n = state.watchlist.filter((w) => w.seen).length;
    if (!n) { toast("No watched titles to clear"); return; }
    state.watchlist = state.watchlist.filter((w) => !w.seen);
    await saveWatchlist(); renderWatchlist();
    if (state.current) showPick(state.current, { animate: false });
    toast("Cleared " + n + " watched");
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") $("#shareModal").hidden = true;
    if (e.code === "Space" && state.tab === "pick" && !e.target.closest("button, input")) { e.preventDefault(); spin(); }
  });

  /* ---------- init ---------- */
  (async function init() {
    state.watchlist = (await store.get("watchlist", [])) || [];
    const lastType = await store.get("lastType", "all");
    if (["all", "movie", "series"].includes(lastType)) {
      state.type = lastType;
      $("#typeSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x.dataset.type === lastType));
    }
    renderMoods();
    updateCounts();
    renderSamples("#samples");
    setStrip([null], ["empty"]);
    $("#spinBtn").disabled = true;
    renderWatchlist();

    // Demo mode used for screenshots and previews: ?demo=mood,Title&watch=1&tab=watch&share=1
    const q = new URLSearchParams(location.search);
    if (q.has("demo")) {
      const [mood, title] = (q.get("demo") || "").split(",");
      if (mood && moodOf(mood)) selectMood(mood);
      if (q.get("watch") === "1" && !state.watchlist.length) {
        const demo = [["Panchayat", false], ["Interstellar", true], ["Heartstopper", false], ["Scam 1992", false], ["Dangal", true], ["Dark", false]];
        state.watchlist = demo.map(([t, seen], i) => ({ id: idOf(findByTitle(t)), added: Date.now() - i * 1000, seen }));
        updateCounts();
      }
      if (title) {
        const x = findByTitle(title);
        if (x) {
          state.current = x;
          setStrip([x]);
          $("#spinLabel").textContent = "Spin again";
          $("#reel").classList.add("landed");
          showPick(x, { animate: false });
        }
      }
      if (q.get("tab") === "watch") setTab("watch");
      if (q.get("share") === "1" && state.current) openShare(state.current);
    }
  })();

  window.__moodreel = { state, spin };
})();
