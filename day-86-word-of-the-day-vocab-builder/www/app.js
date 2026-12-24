/* WordSpark — Word of the Day vocab builder (plain JS, localStorage) */
(function () {
  "use strict";

  const BANK = window.WORD_BANK || [];
  const KEY = "wordspark.v1";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // ---------- dates ----------
  const dayKey = (d = new Date()) => {
    const x = new Date(d);
    return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  };
  const addDays = (key, n) => {
    const [y, m, d] = key.split("-").map(Number);
    return dayKey(new Date(y, m - 1, d + n));
  };
  const dayNumber = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  };
  const TODAY = dayKey();

  // Word of the day: deterministic per date, walking the bank with a stride coprime to its length
  function wordForDate(key) {
    const n = BANK.length;
    const idx = (((dayNumber(key) * 29) % n) + n) % n;
    return BANK[idx];
  }
  const findBank = (w) => BANK.find((b) => b.word.toLowerCase() === String(w).toLowerCase());

  // ---------- state ----------
  function seedState() {
    const vault = [];
    for (let i = 7; i >= 1; i--) {
      const date = addDays(TODAY, -i);
      const w = wordForDate(date);
      if (!vault.some((v) => v.word === w.word)) vault.push({ word: w.word, date, mastered: false, bookmarked: false, source: "daily" });
    }
    // 4 mastered, 2 bookmarked (one of them mastered too, so filters overlap naturally)
    [0, 2, 3, 5].forEach((i) => vault[i] && (vault[i].mastered = true));
    [1, 3].forEach((i) => vault[i] && (vault[i].bookmarked = true));
    const activity = {};
    for (let i = 5; i >= 1; i--) activity[addDays(TODAY, -i)] = true;
    return {
      theme: "dark",
      sound: true,
      xp: 320,
      streak: 5,
      lastActive: addDays(TODAY, -1),
      activity,
      vault,
      goals: {},
      quizHistory: [
        { date: addDays(TODAY, -2), mode: "meaning", correct: 6, total: 8, xp: 70 },
        { date: addDays(TODAY, -1), mode: "synonym", correct: 7, total: 8, xp: 90 },
      ],
      badges: [],
      custom: {},
      shared: false,
      looked: false,
      seededOn: TODAY,
    };
  }

  let state;
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? JSON.parse(raw) : null;
  } catch (e) {
    state = null;
  }
  const firstRun = !state || !Array.isArray(state.vault);
  if (firstRun) state = seedState();
  state.goals = state.goals || {};
  state.custom = state.custom || {};
  state.quizHistory = state.quizHistory || [];
  state.activity = state.activity || {};
  state.badges = state.badges || [];

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
  }

  // keep today's word in the vault
  function ensureToday() {
    const w = wordForDate(TODAY);
    if (!state.vault.some((v) => v.word === w.word)) {
      state.vault.push({ word: w.word, date: TODAY, mastered: false, bookmarked: false, source: "daily" });
    }
    // streak breaks if a whole day was missed
    if (state.lastActive && state.lastActive !== TODAY && state.lastActive !== addDays(TODAY, -1)) state.streak = 0;
    save();
  }
  ensureToday();

  function markActive() {
    if (state.lastActive === TODAY) return;
    state.streak = state.lastActive === addDays(TODAY, -1) ? (state.streak || 0) + 1 : 1;
    state.lastActive = TODAY;
    state.activity[TODAY] = true;
    const pill = $("#streakPill");
    pill.classList.remove("bump");
    void pill.offsetWidth;
    pill.classList.add("bump");
  }

  const goalsToday = () => (state.goals[TODAY] = state.goals[TODAY] || {});
  function completeGoal(g) {
    goalsToday()[g] = true;
    markActive();
  }

  // ---------- word lookup helpers ----------
  function entry(v) {
    // v: vault item or word string
    const word = typeof v === "string" ? v : v.word;
    return findBank(word) || state.custom[word.toLowerCase()] || {
      word, ipa: "", pos: "", meaning: "Looked-up word", hindi: "", examples: [], synonyms: [], antonyms: [], hook: "", category: "Lookup", difficulty: "",
    };
  }
  const vaultItem = (word) => state.vault.find((v) => v.word.toLowerCase() === String(word).toLowerCase());

  // ---------- audio ----------
  let audioCtx = null;
  function tone(freqs, dur = 0.18, type = "sine", gain = 0.12) {
    if (!state.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      freqs.forEach((f, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = type;
        o.frequency.value = f;
        const t = audioCtx.currentTime + i * dur * 0.8;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(audioCtx.destination);
        o.start(t);
        o.stop(t + dur + 0.02);
      });
    } catch (e) { /* audio unsupported */ }
  }
  const sfx = {
    ok: () => tone([660, 880], 0.16, "sine"),
    bad: () => tone([220, 180], 0.2, "triangle", 0.08),
    win: () => tone([523, 659, 784, 1046], 0.18, "triangle"),
    pop: () => tone([880], 0.1, "sine", 0.08),
  };

  // ---------- speech ----------
  let speakTimer = null;
  function speak(word, btn) {
    const buttons = btn ? [btn] : [];
    buttons.forEach((b) => b.classList.add("speaking"));
    clearTimeout(speakTimer);
    const stop = () => buttons.forEach((b) => b.classList.remove("speaking"));
    if (!("speechSynthesis" in window)) {
      toast("🔇 Pronunciation isn't supported in this browser");
      speakTimer = setTimeout(stop, 900);
      return;
    }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word);
      u.lang = "en-US";
      u.rate = 0.85;
      const voices = speechSynthesis.getVoices() || [];
      const v = voices.find((x) => /en-IN/i.test(x.lang)) || voices.find((x) => /^en/i.test(x.lang));
      if (v) u.voice = v;
      u.onend = stop;
      u.onerror = stop;
      speechSynthesis.speak(u);
      // fallback animation length (headless browsers may never fire events)
      speakTimer = setTimeout(stop, Math.max(1200, word.length * 110));
    } catch (e) {
      stop();
    }
  }

  // ---------- toast ----------
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  }

  function xpFloat(amount, el) {
    const r = (el || document.body).getBoundingClientRect();
    const f = document.createElement("div");
    f.className = "xp-float";
    f.textContent = "+" + amount + " XP";
    f.style.left = r.left + r.width / 2 - 20 + "px";
    f.style.top = r.top - 6 + "px";
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1300);
  }

  // ---------- confetti ----------
  const confettiCanvas = $("#confetti");
  let confettiParts = [];
  let confettiRAF = null;
  function confetti(count = 140) {
    const ctx = confettiCanvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = innerWidth * dpr;
    confettiCanvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ["#7c3aed", "#a78bfa", "#f59e0b", "#fcd34d", "#34d399", "#f472b6", "#ffffff"];
    for (let i = 0; i < count; i++) {
      confettiParts.push({
        x: innerWidth / 2 + (Math.random() - 0.5) * innerWidth * 0.5,
        y: innerHeight * 0.35 + (Math.random() - 0.5) * 80,
        vx: (Math.random() - 0.5) * 14,
        vy: -Math.random() * 14 - 4,
        s: Math.random() * 8 + 4,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        c: colors[i % colors.length],
        life: 0,
        shape: Math.random() > 0.5 ? "rect" : "circle",
      });
    }
    if (!confettiRAF) confettiRAF = requestAnimationFrame(stepConfetti);
  }
  function stepConfetti() {
    const ctx = confettiCanvas.getContext("2d");
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    confettiParts = confettiParts.filter((p) => p.life < 160 && p.y < innerHeight + 30);
    confettiParts.forEach((p) => {
      p.life++;
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.life / 160);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      if (p.shape === "rect") ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      else { ctx.beginPath(); ctx.arc(0, 0, p.s / 2.4, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });
    if (confettiParts.length) confettiRAF = requestAnimationFrame(stepConfetti);
    else { confettiRAF = null; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  // ---------- levels & badges ----------
  const LEVELS = [
    { min: 0, name: "Novice", ico: "🌱" },
    { min: 150, name: "Apprentice", ico: "📘" },
    { min: 300, name: "Wordsmith", ico: "✒️" },
    { min: 700, name: "Lexicon Master", ico: "👑" },
    { min: 1200, name: "Word Wizard", ico: "🧙" },
  ];
  function levelInfo() {
    let i = 0;
    LEVELS.forEach((l, k) => { if (state.xp >= l.min) i = k; });
    const cur = LEVELS[i];
    const next = LEVELS[i + 1];
    const pct = next ? Math.round(((state.xp - cur.min) / (next.min - cur.min)) * 100) : 100;
    return { cur, next, pct, index: i };
  }

  const masteredCount = () => state.vault.filter((v) => v.mastered).length;
  const bookmarkedCount = () => state.vault.filter((v) => v.bookmarked).length;
  const quizTotals = () => state.quizHistory.reduce((a, q) => ({ c: a.c + q.correct, t: a.t + q.total }), { c: 0, t: 0 });

  const BADGES = [
    { id: "first", ico: "✨", name: "First Spark", desc: "Open your first Word of the Day", test: () => true },
    { id: "master5", ico: "🏅", name: "Word Collector", desc: "Master 5 words", test: () => masteredCount() >= 5 },
    { id: "book3", ico: "🔖", name: "Bookmarker", desc: "Bookmark 3 words", test: () => bookmarkedCount() >= 3 },
    { id: "streak5", ico: "🔥", name: "On Fire", desc: "Reach a 5-day streak", test: () => state.streak >= 5 },
    { id: "quiz1", ico: "🎯", name: "Quiz Rookie", desc: "Finish your first quiz", test: () => state.quizHistory.length >= 1 },
    { id: "perfect", ico: "💯", name: "Perfect Score", desc: "Score 100% in a quiz", test: () => state.quizHistory.some((q) => q.total && q.correct === q.total) },
    { id: "lookup", ico: "🔎", name: "Word Hunter", desc: "Look up and save a word", test: () => state.vault.some((v) => v.source === "lookup") },
    { id: "share", ico: "📸", name: "Show Off", desc: "Share a Word Card", test: () => !!state.shared },
  ];
  function checkBadges(announce = true) {
    BADGES.forEach((b) => {
      if (!state.badges.includes(b.id) && b.test()) {
        state.badges.push(b.id);
        if (announce) setTimeout(() => { toast("🏆 Badge unlocked: " + b.name); sfx.pop(); }, 700);
      }
    });
    save();
  }

  // ---------- theme ----------
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    $("#themeBtn").textContent = state.theme === "dark" ? "☀️" : "🌙";
    $("#soundBtn").textContent = state.sound ? "🔊" : "🔇";
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", state.theme === "dark" ? "#0b0d1f" : "#f5f3ff");
  }
  $("#themeBtn").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    applyTheme();
    save();
  });
  $("#soundBtn").addEventListener("click", () => {
    state.sound = !state.sound;
    applyTheme();
    save();
    toast(state.sound ? "🔊 Sound on" : "🔇 Sound muted");
  });

  // ---------- greeting ----------
  (function greeting() {
    const h = new Date().getHours();
    $("#greeting").textContent = (h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening") + " ✨";
    $("#todayDate").textContent = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  })();

  // ================= TODAY =================
  let shownWord = wordForDate(TODAY).word;
  let explorerPool = [];

  function renderToday() {
    const e = entry(shownWord);
    const v = vaultItem(shownWord) || { mastered: false, bookmarked: false };
    const isToday = shownWord === wordForDate(TODAY).word;
    $("#todayTitle").textContent = isToday ? "Word of the Day" : "Exploring the bank";
    $("#backTodayBtn").hidden = isToday;
    $("#fCat").textContent = e.category || "Lookup";
    $("#bCat").textContent = e.category || "Lookup";
    $("#fDiff").textContent = e.difficulty ? cap(e.difficulty) : "Custom";
    const st = $("#fStatus");
    st.textContent = v.mastered ? "✓ Mastered" : v.bookmarked ? "🔖 Bookmarked" : "Learning";
    st.classList.toggle("mastered", !!v.mastered);
    $("#fWord").textContent = e.word;
    $("#bWord").textContent = e.word;
    $("#fPos").textContent = e.pos || "";
    $("#fIpa").textContent = e.ipa || "";
    $("#fMeaning").textContent = e.meaning;
    $("#fHindiFront").textContent = e.hindi || "—";
    $("#fClueFront").style.display = e.hindi ? "" : "none";
    $("#bEx1").textContent = (e.examples && e.examples[0]) || "No example available.";
    $("#bEx2").textContent = (e.examples && e.examples[1]) || (e.examples && e.examples[0]) || "No example available.";
    const tags = (arr) => (arr && arr.length ? arr.map((s) => "<span>" + esc(s) + "</span>").join("") : '<span class="none">none listed</span>');
    $("#bSyn").innerHTML = tags(e.synonyms);
    $("#bAnt").innerHTML = tags(e.antonyms);
    $("#bHindi").textContent = e.hindi || "—";
    $("#bHook").textContent = e.hook || "Say the word aloud in three sentences of your own today.";

    const mb = $("#masterBtn");
    mb.classList.toggle("done", !!v.mastered);
    mb.innerHTML = v.mastered ? "🏅 Mastered" : "✅ Mark Mastered";
    const bb = $("#bookmarkBtn");
    bb.classList.toggle("on", !!v.bookmarked);
    bb.innerHTML = v.bookmarked ? "🔖 Bookmarked" : "🔖 Bookmark";
    renderSide();
  }

  function renderSide() {
    const g = goalsToday();
    const done = ["flip", "learn", "quiz"].filter((k) => g[k]).length;
    const pct = Math.round((done / 3) * 100);
    const C = 2 * Math.PI * 50;
    $("#goalRing").style.strokeDashoffset = String(C * (1 - done / 3));
    $("#goalPct").textContent = pct + "%";
    $$("#goalList li").forEach((li) => {
      const ok = !!g[li.dataset.goal];
      li.classList.toggle("done", ok);
      li.querySelector(".tick").textContent = ok ? "✔" : "○";
    });

    // 7-day dots ending today
    const names = ["S", "M", "T", "W", "T", "F", "S"];
    let html = "";
    let count = 0;
    for (let i = 6; i >= 0; i--) {
      const k = addDays(TODAY, -i);
      const on = !!state.activity[k];
      if (on) count++;
      const [y, m, d] = k.split("-").map(Number);
      html += '<div class="day-dot' + (on ? " on" : "") + (i === 0 ? " today" : "") + '"><i>' + (on ? "🔥" : "") + "</i><span>" + names[new Date(y, m - 1, d).getDay()] + "</span></div>";
    }
    $("#weekDots").innerHTML = html;
    $("#weekCount").textContent = count + "/7 days";
    $("#streakCount").textContent = state.streak;

    const lv = levelInfo();
    $("#lvlNameMini").textContent = lv.cur.ico + " " + lv.cur.name;
    $("#xpMini").textContent = state.xp + " XP" + (lv.next ? " · next " + lv.next.min : "");
    $("#xpBarMini").style.width = lv.pct + "%";
  }

  // flip
  const flipCard = $("#flipCard");
  function setFlip(on) {
    flipCard.classList.toggle("flipped", on);
    if (on && shownWord === wordForDate(TODAY).word) {
      completeGoal("flip");
      save();
      renderSide();
    }
  }
  flipCard.addEventListener("click", (ev) => {
    if (ev.target.closest(".speak-btn")) return;
    setFlip(!flipCard.classList.contains("flipped"));
  });
  flipCard.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      setFlip(!flipCard.classList.contains("flipped"));
    }
  });
  $("#speakBtn").addEventListener("click", (ev) => {
    ev.stopPropagation();
    speak(shownWord, $("#speakBtn"));
  });

  function ensureInVault(word, source) {
    let v = vaultItem(word);
    if (!v) {
      v = { word, date: TODAY, mastered: false, bookmarked: false, source: source || "explore" };
      state.vault.push(v);
    }
    return v;
  }

  $("#masterBtn").addEventListener("click", (ev) => {
    const v = ensureInVault(shownWord);
    if (v.mastered) {
      v.mastered = false;
      toast("Moved back to Learning");
    } else {
      v.mastered = true;
      state.xp += 20;
      confetti(150);
      sfx.win();
      xpFloat(20, ev.currentTarget);
      toast("🏅 Mastered “" + shownWord + "” · +20 XP");
      if (shownWord === wordForDate(TODAY).word) completeGoal("learn");
      else markActive();
    }
    save();
    checkBadges();
    renderToday();
  });

  $("#bookmarkBtn").addEventListener("click", () => {
    const v = ensureInVault(shownWord);
    v.bookmarked = !v.bookmarked;
    if (v.bookmarked) {
      sfx.pop();
      toast("🔖 Bookmarked “" + shownWord + "”");
      if (shownWord === wordForDate(TODAY).word) completeGoal("learn");
    } else toast("Removed bookmark");
    save();
    checkBadges();
    renderToday();
  });

  $("#nextBtn").addEventListener("click", () => {
    if (!explorerPool.length) {
      explorerPool = BANK.map((b) => b.word).filter((w) => w !== shownWord);
      for (let i = explorerPool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [explorerPool[i], explorerPool[j]] = [explorerPool[j], explorerPool[i]];
      }
    }
    shownWord = explorerPool.pop();
    flipCard.classList.remove("flipped");
    renderToday();
    const bw = $("#fWord");
    bw.style.animation = "none";
    void bw.offsetWidth;
    bw.style.animation = "";
  });
  $("#backTodayBtn").addEventListener("click", () => {
    shownWord = wordForDate(TODAY).word;
    flipCard.classList.remove("flipped");
    renderToday();
  });

  // ---------- share card ----------
  function wrapText(ctx, text, x, y, maxW, lh, maxLines = 4) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = "";
    words.forEach((w) => {
      const t = line ? line + " " + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, x, y + i * lh));
    return y + Math.min(lines.length, maxLines) * lh;
  }

  function drawSparkle(ctx, cx, cy, r, fill) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? r : r * 0.28;
      ctx[i ? "lineTo" : "moveTo"](cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  async function renderShareCard(word) {
    const e = entry(word);
    const c = $("#shareCanvas");
    const ctx = c.getContext("2d");
    try {
      await Promise.all([
        document.fonts.load('700 120px "Playfair Display"'),
        document.fonts.load('600 40px "Plus Jakarta Sans"'),
        document.fonts.load('italic 600 40px "Playfair Display"'),
      ]);
    } catch (err) { /* fall back to system fonts */ }
    const W = 1080, H = 1350;
    // background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0b0d1f");
    bg.addColorStop(0.55, "#1a1240");
    bg.addColorStop(1, "#0b0d1f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const glow = (x, y, r, col) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    };
    glow(120, 120, 620, "rgba(124,58,237,0.55)");
    glow(980, 1180, 640, "rgba(245,158,11,0.38)");
    glow(900, 300, 380, "rgba(168,85,247,0.25)");
    // stars
    for (let i = 0; i < 40; i++) {
      const x = (i * 211) % W, y = (i * 397) % H;
      ctx.fillStyle = "rgba(255,255,255," + (0.08 + ((i * 7) % 10) / 40) + ")";
      ctx.beginPath();
      ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    drawSparkle(ctx, 930, 150, 46, "rgba(252,211,77,0.9)");
    drawSparkle(ctx, 1000, 215, 20, "rgba(255,255,255,0.7)");
    drawSparkle(ctx, 120, 1220, 26, "rgba(167,139,250,0.8)");

    // header
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("Word", 80, 130);
    const ww = ctx.measureText("Word").width;
    const tg = ctx.createLinearGradient(80 + ww, 0, 80 + ww + 140, 0);
    tg.addColorStop(0, "#c4b5fd");
    tg.addColorStop(1, "#fbbf24");
    ctx.fillStyle = tg;
    ctx.fillText("Spark", 80 + ww, 130);
    ctx.fillStyle = "#fbbf24";
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText("WORD OF THE DAY", W - 80, 124);
    ctx.textAlign = "left";

    // glass panel
    roundRect(ctx, 60, 180, W - 120, 1010, 48);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.lineWidth = 2;
    const bs = ctx.createLinearGradient(60, 180, W - 60, 1190);
    bs.addColorStop(0, "rgba(167,139,250,0.8)");
    bs.addColorStop(1, "rgba(245,158,11,0.7)");
    ctx.strokeStyle = bs;
    ctx.stroke();

    // category pill
    const cat = (e.category || "Lookup").toUpperCase();
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    const cw = ctx.measureText(cat).width + 44;
    roundRect(ctx, 110, 230, cw, 54, 27);
    ctx.fillStyle = "rgba(124,58,237,0.45)";
    ctx.fill();
    ctx.fillStyle = "#ede9fe";
    ctx.fillText(cat, 132, 267);
    if (e.difficulty) {
      const df = cap(e.difficulty).toUpperCase();
      const dw = ctx.measureText(df).width + 44;
      roundRect(ctx, 124 + cw, 230, dw, 54, 27);
      ctx.fillStyle = "rgba(245,158,11,0.25)";
      ctx.fill();
      ctx.fillStyle = "#fde68a";
      ctx.fillText(df, 146 + cw, 267);
    }
    const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(dateStr, W - 110, 267);
    ctx.textAlign = "left";

    // word
    let size = 132;
    ctx.font = '700 ' + size + 'px "Playfair Display", serif';
    while (ctx.measureText(e.word).width > W - 220 && size > 60) {
      size -= 6;
      ctx.font = '700 ' + size + 'px "Playfair Display", serif';
    }
    const wg = ctx.createLinearGradient(110, 0, 110 + ctx.measureText(e.word).width, 0);
    wg.addColorStop(0, "#ffffff");
    wg.addColorStop(0.6, "#e9d5ff");
    wg.addColorStop(1, "#fcd34d");
    ctx.fillStyle = wg;
    ctx.fillText(e.word, 110, 440);

    ctx.font = 'italic 600 40px "Playfair Display", serif';
    ctx.fillStyle = "#c4b5fd";
    ctx.fillText(e.pos || "", 110, 505);
    const pw = ctx.measureText(e.pos || "").width;
    ctx.font = '500 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillText(e.ipa || "", 130 + pw, 503);

    // divider
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(110, 545);
    ctx.lineTo(W - 110, 545);
    ctx.stroke();

    let y = 610;
    ctx.fillStyle = "#fbbf24";
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("MEANING", 110, y);
    y += 56;
    ctx.fillStyle = "#ffffff";
    ctx.font = '600 42px "Plus Jakarta Sans", sans-serif';
    y = wrapText(ctx, e.meaning, 110, y, W - 220, 56, 3) + 30;

    if (e.examples && e.examples[0]) {
      ctx.fillStyle = "#fbbf24";
      ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("EXAMPLE", 110, y);
      y += 52;
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = 'italic 600 38px "Playfair Display", serif';
      y = wrapText(ctx, "“" + e.examples[0] + "”", 110, y, W - 220, 50, 3) + 30;
    }

    if (e.hindi) {
      ctx.fillStyle = "#fbbf24";
      ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("HINDI CLUE", 110, y);
      y += 50;
      ctx.fillStyle = "#fde68a";
      ctx.font = '600 36px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
      y = wrapText(ctx, e.hindi, 110, y, W - 220, 48, 2) + 24;
    }

    if (e.hook) {
      const hy = Math.max(y, 1000);
      roundRect(ctx, 100, hy - 10, W - 200, 130, 28);
      ctx.fillStyle = "rgba(245,158,11,0.12)";
      ctx.fill();
      ctx.strokeStyle = "rgba(245,158,11,0.4)";
      ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("🧠  MEMORY HOOK", 130, hy + 30);
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.font = '500 30px "Plus Jakarta Sans", sans-serif';
      wrapText(ctx, e.hook, 130, hy + 74, W - 260, 38, 2);
    }

    // footer
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("One word a day. A sharper you.", 80, 1268);
    ctx.textAlign = "right";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("🔥 " + state.streak + "-day streak", W - 80, 1268);
    ctx.textAlign = "left";
    return c;
  }

  $("#shareBtn").addEventListener("click", async () => {
    const btn = $("#shareBtn");
    btn.disabled = true;
    try {
      const c = await renderShareCard(shownWord);
      const blob = await new Promise((res) => c.toBlob(res, "image/png"));
      if (!blob) throw new Error("canvas export failed");
      const fileName = "wordspark-" + shownWord.toLowerCase() + ".png";
      const file = typeof File !== "undefined" ? new File([blob], fileName, { type: "image/png" }) : null;
      let shared = false;
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share && matchMedia("(pointer: coarse)").matches) {
        try {
          await navigator.share({ files: [file], title: "WordSpark · " + shownWord });
          shared = true;
        } catch (err) { /* cancelled: fall through to download */ }
      }
      if (!shared) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      state.shared = true;
      window.__lastShare = { name: fileName, size: blob.size, type: blob.type };
      toast("📸 Word Card saved as PNG");
      sfx.pop();
      save();
      checkBadges();
    } catch (err) {
      toast("Couldn't create the card. Please try again.");
    } finally {
      btn.disabled = false;
    }
  });

  // ================= VAULT =================
  let vaultFilter = "all";
  let vaultQuery = "";
  const openCards = new Set();

  function fmtDate(k) {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }

  function renderVault() {
    const all = state.vault.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    $("#vaultCount").textContent = all.length + " words";
    $("#vaultStats").innerHTML = [
      [all.length, "In vault"],
      [masteredCount(), "Mastered"],
      [all.length - masteredCount(), "Learning"],
      [bookmarkedCount(), "Bookmarked"],
    ].map(([n, l]) => '<div class="vstat glass"><b>' + n + "</b><span>" + l + "</span></div>").join("");

    const q = vaultQuery.trim().toLowerCase();
    const items = all.filter((v) => {
      if (vaultFilter === "learning" && v.mastered) return false;
      if (vaultFilter === "mastered" && !v.mastered) return false;
      if (vaultFilter === "bookmarked" && !v.bookmarked) return false;
      if (!q) return true;
      const e = entry(v);
      return [v.word, e.meaning, e.hindi, (e.synonyms || []).join(" ")].join(" ").toLowerCase().includes(q);
    });

    if (!items.length) {
      $("#vaultList").innerHTML = '<div class="empty glass"><b>🕸️</b>No words match. Try another search or filter.</div>';
      return;
    }
    $("#vaultList").innerHTML = items.map((v, i) => {
      const e = entry(v);
      const open = openCards.has(v.word);
      const tags = (arr, cls) => (arr && arr.length ? arr.map((s) => "<span>" + esc(s) + "</span>").join("") : '<span class="none">none listed</span>');
      return (
        '<article class="vcard glass' + (open ? " open" : "") + '" data-word="' + esc(v.word) + '" style="animation-delay:' + Math.min(i, 10) * 30 + 'ms">' +
        '<button class="vhead" aria-expanded="' + open + '">' +
        '<span class="vavatar' + (v.mastered ? " mastered" : "") + '">' + esc(v.word.charAt(0).toUpperCase()) + "</span>" +
        '<span class="vinfo"><span class="vword">' + esc(e.word) + (v.bookmarked ? " 🔖" : "") + '</span><span class="vmean">' + esc(e.meaning) + "</span></span>" +
        '<span class="vmeta"><span>' + (v.date === TODAY ? "Today" : fmtDate(v.date)) + "</span><span>" + (v.mastered ? "✅ Mastered" : "Learning") + '</span></span>' +
        '<span class="chev">▾</span></button>' +
        '<div class="vbody"><div><div class="vinner">' +
        '<p class="mini">' + esc(e.pos || "") + " " + esc(e.ipa || "") + " · " + esc(e.category || "") + "</p>" +
        (e.examples || []).slice(0, 2).map((x, k) => '<p class="example"><span class="ex-tag">' + (k ? "💼" : "🎓") + "</span><span>" + esc(x) + "</span></p>").join("") +
        '<div class="syn-grid"><div><p class="lbl">Synonyms</p><div class="tags">' + tags(e.synonyms) + '</div></div><div><p class="lbl">Antonyms</p><div class="tags ant">' + tags(e.antonyms) + "</div></div></div>" +
        (e.hindi ? '<p class="clue"><span>हिं</span> <span>' + esc(e.hindi) + "</span></p>" : "") +
        (e.hook ? '<div class="hook"><span class="hook-ico">🧠</span><div><p class="lbl">Memory hook</p><p>' + esc(e.hook) + "</p></div></div>" : "") +
        '<div class="vactions">' +
        '<button class="btn" data-act="speak">🔊 Pronounce</button>' +
        '<button class="btn' + (v.mastered ? " done" : "") + '" data-act="master">' + (v.mastered ? "🏅 Mastered" : "✅ Mark Mastered") + "</button>" +
        '<button class="btn' + (v.bookmarked ? " on" : "") + '" data-act="bookmark">' + (v.bookmarked ? "🔖 Saved" : "🔖 Bookmark") + "</button>" +
        '<button class="btn" data-act="show">✨ Open in Today</button>' +
        "</div></div></div></div></article>"
      );
    }).join("");
  }

  $("#vaultSearch").addEventListener("input", (e) => { vaultQuery = e.target.value; renderVault(); });
  $("#vaultChips").addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    vaultFilter = b.dataset.filter;
    $$("#vaultChips .chip").forEach((c) => c.classList.toggle("active", c === b));
    renderVault();
  });
  $("#vaultList").addEventListener("click", (e) => {
    const card = e.target.closest(".vcard");
    if (!card) return;
    const word = card.dataset.word;
    const act = e.target.closest("[data-act]");
    if (act) {
      const v = vaultItem(word);
      if (act.dataset.act === "speak") speak(word, null);
      if (act.dataset.act === "master") {
        v.mastered = !v.mastered;
        if (v.mastered) { state.xp += 15; confetti(90); sfx.win(); toast("🏅 Mastered “" + word + "” · +15 XP"); markActive(); }
        save(); checkBadges(); renderVault(); renderSide();
        if (word === shownWord) renderToday();
      }
      if (act.dataset.act === "bookmark") {
        v.bookmarked = !v.bookmarked;
        sfx.pop();
        save(); checkBadges(); renderVault();
        if (word === shownWord) renderToday();
      }
      if (act.dataset.act === "show") {
        shownWord = word;
        flipCard.classList.remove("flipped");
        renderToday();
        switchTab("today");
      }
      return;
    }
    if (e.target.closest(".vhead")) {
      if (openCards.has(word)) openCards.delete(word); else openCards.add(word);
      card.classList.toggle("open");
    }
  });

  // ================= QUIZ =================
  const MODES = {
    meaning: { ico: "🧩", name: "Meaning Match", desc: "See a past word, pick the correct meaning." },
    blank: { ico: "✍️", name: "Fill-in-the-Blank", desc: "Complete an example sentence with the right past word." },
    synonym: { ico: "⚡", name: "Synonym Blitz", desc: "Race to pick the closest synonym." },
  };
  let quiz = null;
  const shuffle = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

  function quizPool() {
    return state.vault.map((v) => entry(v)).filter((e) => e.meaning);
  }

  function buildQuestions(mode) {
    const pool = quizPool();
    const past = state.vault.filter((v) => v.date !== TODAY).map((v) => entry(v));
    let source = past.length >= 4 ? past : pool;
    if (mode === "synonym") source = source.filter((e) => e.synonyms && e.synonyms.length);
    if (mode === "blank") source = source.filter((e) => e.examples && e.examples.length);
    const picked = shuffle(source).slice(0, Math.min(8, source.length));
    return picked.map((e) => {
      let prompt, sub = "", answer, options, explain;
      if (mode === "meaning") {
        prompt = e.word;
        sub = (e.pos ? e.pos + " · " : "") + (e.ipa || "");
        answer = e.meaning;
        const others = shuffle(pool.filter((p) => p.word !== e.word && p.meaning !== e.meaning)).slice(0, 3).map((p) => p.meaning);
        options = shuffle([answer, ...others]);
        explain = e.word + ": " + e.meaning + (e.hindi ? " (" + e.hindi + ")" : "");
      } else if (mode === "blank") {
        const ex = e.examples.find((x) => new RegExp("\\b" + e.word + "\\w*", "i").test(x)) || e.examples[0];
        prompt = ex.replace(new RegExp("\\b" + e.word + "\\w*", "i"), "_____");
        if (!prompt.includes("_____")) prompt = ex + "  ( _____ )";
        sub = "Meaning: " + e.meaning;
        answer = e.word;
        const others = shuffle(pool.filter((p) => p.word !== e.word)).slice(0, 3).map((p) => p.word);
        options = shuffle([answer, ...others]);
        explain = "“" + e.word + "” means " + e.meaning.charAt(0).toLowerCase() + e.meaning.slice(1);
      } else {
        prompt = e.word;
        sub = e.meaning;
        answer = e.synonyms[0];
        const bad = new Set([e.word.toLowerCase(), ...e.synonyms.map((s) => s.toLowerCase())]);
        const cand = shuffle(pool.flatMap((p) => (p.word !== e.word ? [p.word.toLowerCase(), ...(p.antonyms || [])] : [])).filter((s) => !bad.has(s.toLowerCase())));
        const others = [];
        cand.forEach((s) => { if (others.length < 3 && !others.includes(s)) others.push(s); });
        options = shuffle([answer, ...others]);
        explain = "Synonyms of " + e.word + ": " + e.synonyms.join(", ") + ".";
      }
      return { word: e.word, prompt, sub, answer, options, explain };
    });
  }

  function renderQuizHome() {
    quiz = null;
    const pool = quizPool();
    const best = {};
    state.quizHistory.forEach((q) => { const p = Math.round((q.correct / q.total) * 100); best[q.mode] = Math.max(best[q.mode] || 0, p); });
    const modes = Object.keys(MODES).map((k) => {
      const m = MODES[k];
      return '<button class="mode glass" data-mode="' + k + '"><span class="m-ico">' + m.ico + "</span><b>" + m.name + "</b><p>" + m.desc + '</p><span class="best">' + (best[k] != null ? "Best: " + best[k] + "%" : "Not played yet") + "</span></button>";
    }).join("");
    const hist = state.quizHistory.slice(-5).reverse().map((q) => {
      const p = Math.round((q.correct / q.total) * 100);
      const m = MODES[q.mode] || { ico: "🎯", name: "Quiz" };
      return '<div class="hist-row glass"><span class="h-ico">' + m.ico + '</span><span class="h-main"><b>' + m.name + "</b><span>" + fmtDate(q.date) + " · " + q.correct + "/" + q.total + " correct · +" + q.xp + ' XP</span></span><span class="hist-score' + (p >= 80 ? " good" : "") + '">' + p + "%</span></div>";
    }).join("");
    $("#quizRoot").innerHTML =
      '<div class="quiz-hero glass"><span class="qh-ico">📚</span><div><b>' + pool.length + " unlocked words ready to revise</b><p>Every question comes from words in your Vault, so you practise what you have actually learned.</p></div></div>" +
      (pool.length < 4 ? '<div class="empty glass"><b>🔒</b>Unlock at least 4 words to start a quiz.</div>' : '<div class="mode-grid">' + modes + "</div>") +
      '<div class="history"><p class="lbl">Recent quizzes</p>' + (hist || '<p class="mini" style="margin-top:8px">No quizzes yet. Pick a mode above!</p>') + "</div>";
  }

  function startQuiz(mode) {
    const qs = buildQuestions(mode);
    if (!qs.length) { toast("Not enough words for this mode yet"); return; }
    quiz = { mode, qs, i: 0, correct: 0, combo: 0, bestCombo: 0, xp: 0, answered: false };
    renderQuestion();
  }

  function renderQuestion() {
    quiz.answered = false;
    const q = quiz.qs[quiz.i];
    const m = MODES[quiz.mode];
    const total = quiz.qs.length;
    const sentence = quiz.mode === "blank";
    const promptHtml = sentence
      ? '<p class="q-prompt sentence">' + esc(q.prompt).replace("_____", '<span class="blank">_____</span>') + "</p>"
      : '<div class="q-prompt-row"><p class="q-prompt">' + esc(q.prompt) + '</p><button class="speak-btn" id="qSpeak" aria-label="Pronounce"><span class="spk-ico">🔊</span><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></button></div>';
    $("#quizRoot").innerHTML =
      '<div class="quiz-top"><button class="icon-btn" id="qQuit" aria-label="Quit quiz">✕</button><span class="q-count">' + (quiz.i + 1) + " / " + total + '</span><div class="progress"><i style="width:' + (quiz.i / total) * 100 + '%"></i></div><span class="combo" id="comboPill">🔥 x' + Math.max(1, quiz.combo) + "</span></div>" +
      '<div class="q-card glass"><p class="q-type">' + m.ico + " " + m.name + "</p>" + promptHtml + (q.sub ? '<p class="q-sub">' + esc(q.sub) + "</p>" : "") + "</div>" +
      '<div class="options">' + q.options.map((o, k) => '<button class="opt" data-opt="' + esc(o) + '" style="animation-delay:' + k * 60 + 'ms"><span class="k">' + "ABCD"[k] + "</span><span>" + esc(o) + "</span></button>").join("") + "</div>" +
      '<div class="feedback" id="qFeedback"></div>' +
      '<div class="quiz-actions"><button class="btn primary" id="qNext" hidden>' + (quiz.i + 1 === total ? "See results 🏁" : "Next question →") + "</button></div>";
    const sp = $("#qSpeak");
    if (sp) sp.addEventListener("click", () => speak(q.word, sp));
    $("#qQuit").addEventListener("click", renderQuizHome);
  }

  $("#quizRoot").addEventListener("click", (e) => {
    const modeBtn = e.target.closest("[data-mode]");
    if (modeBtn) { startQuiz(modeBtn.dataset.mode); return; }
    const again = e.target.closest("[data-again]");
    if (again) { startQuiz(again.dataset.again); return; }
    if (e.target.closest("[data-home]")) { renderQuizHome(); return; }
    const opt = e.target.closest(".opt");
    if (opt && quiz && !quiz.answered) answerQuestion(opt);
    if (e.target.closest("#qNext") && quiz) {
      quiz.i++;
      if (quiz.i >= quiz.qs.length) finishQuiz(); else renderQuestion();
    }
  });

  function answerQuestion(opt) {
    quiz.answered = true;
    const q = quiz.qs[quiz.i];
    const chosen = opt.dataset.opt;
    const right = chosen === q.answer;
    $$("#quizRoot .opt").forEach((o) => {
      o.disabled = true;
      if (o.dataset.opt === q.answer) o.classList.add("correct");
    });
    if (right) {
      quiz.correct++;
      quiz.combo++;
      quiz.bestCombo = Math.max(quiz.bestCombo, quiz.combo);
      const mult = Math.min(quiz.combo, 4);
      const gain = 10 * mult;
      quiz.xp += gain;
      sfx.ok();
      xpFloat(gain, opt);
    } else {
      quiz.combo = 0;
      opt.classList.add("wrong");
      sfx.bad();
    }
    const pill = $("#comboPill");
    pill.textContent = "🔥 x" + Math.max(1, Math.min(quiz.combo, 4));
    pill.classList.remove("pop"); void pill.offsetWidth; pill.classList.add("pop");
    $(".progress i").style.width = ((quiz.i + 1) / quiz.qs.length) * 100 + "%";
    const fb = $("#qFeedback");
    fb.className = "feedback show " + (right ? "ok" : "bad");
    fb.innerHTML = "<b>" + (right ? "✅ Correct!" + (quiz.combo >= 2 ? " Combo x" + Math.min(quiz.combo, 4) + " 🔥" : "") : "❌ Not quite. Answer: " + esc(q.answer)) + "</b><p>" + esc(q.explain) + "</p>";
    $("#qNext").hidden = false;
    setTimeout(() => $("#qNext").scrollIntoView({ behavior: "smooth", block: "center" }), 120);
    quiz.answered = true;
  }

  function finishQuiz() {
    const total = quiz.qs.length;
    const pct = Math.round((quiz.correct / total) * 100);
    const bonus = pct === 100 ? 30 : pct >= 80 ? 15 : 0;
    const gained = quiz.xp + bonus;
    state.xp += gained;
    state.quizHistory.push({ date: TODAY, mode: quiz.mode, correct: quiz.correct, total, xp: gained });
    completeGoal("quiz");
    save();
    checkBadges();
    renderSide();
    if (pct >= 80) { confetti(200); sfx.win(); }
    const title = pct === 100 ? "Flawless! 🏆" : pct >= 80 ? "Brilliant! 🎉" : pct >= 50 ? "Good effort 💪" : "Keep practising 📖";
    const C = 2 * Math.PI * 50;
    $("#quizRoot").innerHTML =
      '<div class="score-card glass"><div class="score-ring"><svg class="ring" viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="50"/><circle class="ring-fg" id="scoreRing" cx="60" cy="60" r="50"/></svg><div class="ring-label"><b>' + pct + '%</b><small>score</small></div></div>' +
      '<h3 class="score-title">' + title + "</h3><p class=\"mini\">" + MODES[quiz.mode].name + " · past words revision</p>" +
      '<div class="score-stats"><div class="vstat glass"><b>' + quiz.correct + "/" + total + '</b><span>Correct</span></div><div class="vstat glass"><b>x' + Math.max(1, Math.min(quiz.bestCombo, 4)) + '</b><span>Best combo</span></div><div class="vstat glass"><b>+' + gained + '</b><span>XP earned</span></div></div>' +
      '<div class="quiz-actions" style="justify-content:center"><button class="btn" data-home>Choose mode</button><button class="btn primary" data-again="' + quiz.mode + '">Play again ↻</button></div></div>';
    requestAnimationFrame(() => requestAnimationFrame(() => { const r = $("#scoreRing"); if (r) r.style.strokeDashoffset = String(C * (1 - pct / 100)); }));
    quiz = null;
  }

  // ================= STATS =================
  function renderStats() {
    const lv = levelInfo();
    const total = state.vault.length;
    const mastered = masteredCount();
    const mpct = total ? Math.round((mastered / total) * 100) : 0;
    const qt = quizTotals();
    const acc = qt.t ? Math.round((qt.c / qt.t) * 100) : 0;
    const C = 2 * Math.PI * 50;
    const recent = state.quizHistory.slice(-7);
    const chart = recent.length
      ? recent.map((q) => { const p = Math.round((q.correct / q.total) * 100); return '<div class="acc-col"><span>' + p + '%</span><div class="acol" data-h="' + p + '"></div><small>' + fmtDate(q.date).split(" ")[0] + "</small></div>"; }).join("")
      : '<p class="mini">Play a quiz to see your accuracy trend.</p>';
    const badges = BADGES.map((b) => {
      const u = state.badges.includes(b.id);
      return '<div class="badge-card glass' + (u ? " unlocked" : "") + '">' + (u ? "" : '<span class="lock">🔒</span>') + '<span class="b-ico">' + b.ico + "</span><b>" + b.name + "</b><span>" + b.desc + "</span></div>";
    }).join("");
    const activeDays = Object.keys(state.activity).length;
    $("#statsRoot").innerHTML =
      '<div class="stats-grid">' +
      '<div class="glass panel level-card"><div class="level-badge">' + lv.cur.ico + '</div><div style="flex:1"><p class="lbl">Level ' + (lv.index + 1) + '</p><p class="level-name">' + lv.cur.name + '</p><div class="bar"><i data-w="' + lv.pct + '"></i></div><p class="mini" style="margin-top:6px">' + state.xp + " XP" + (lv.next ? " · " + (lv.next.min - state.xp) + " XP to " + lv.next.name : " · max level") + "</p></div></div>" +
      '<div class="glass panel mastery-wrap"><div class="goal-ring-wrap"><svg class="ring" viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="50"/><circle class="ring-fg" id="masteryRing" cx="60" cy="60" r="50"/></svg><div class="ring-label"><b>' + mpct + '%</b><small>mastered</small></div></div><div class="m-legend"><p class="lbl">Mastery</p><p><b>' + mastered + "</b> of <b>" + total + '</b> vault words mastered</p><p><b>' + bookmarkedCount() + '</b> bookmarked for revision</p><p><b>' + (BANK.length) + "</b> words in the curated bank</p></div></div>" +
      '<div class="glass panel span-2"><div class="stat-tiles">' +
      [["🔥", state.streak, "Day streak"], ["📅", activeDays, "Active days"], ["🎯", state.quizHistory.length, "Quizzes played"], ["✅", acc + "%", "Quiz accuracy"]].map(([i, n, l]) => '<div class="vstat glass"><b>' + i + " " + n + "</b><span>" + l + "</span></div>").join("") +
      "</div></div>" +
      '<div class="glass panel span-2"><div class="panel-head"><p class="lbl">Quiz accuracy · last ' + recent.length + ' quizzes</p><span class="mini">Overall ' + acc + '%</span></div><div class="acc-chart">' + chart + "</div></div>" +
      '<div class="glass panel span-2"><div class="panel-head"><p class="lbl">Achievement badges</p><span class="mini">' + state.badges.length + " / " + BADGES.length + ' unlocked</span></div><div class="badges">' + badges + "</div></div>" +
      "</div>";
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const r = $("#masteryRing");
      if (r) r.style.strokeDashoffset = String(C * (1 - mpct / 100));
      $$("#statsRoot .acol").forEach((a) => { a.style.height = Math.max(3, Number(a.dataset.h)) * 0.78 + "%"; });
      $$("#statsRoot .bar i").forEach((b) => { b.style.width = b.dataset.w + "%"; });
    }));
  }

  // ================= LOOKUP =================
  const overlay = $("#lookupOverlay");
  function openLookup() {
    overlay.hidden = false;
    $("#lookupResult").innerHTML = '<p class="lookup-hint">Search the free dictionary for meanings, phonetics and examples, then save the word to your Vault.</p>';
    setTimeout(() => $("#lookupInput").focus(), 150);
  }
  function closeLookup() { overlay.hidden = true; }
  $("#lookupOpenBtn").addEventListener("click", openLookup);
  $("#lookupClose").addEventListener("click", closeLookup);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeLookup(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) closeLookup(); });

  const SUGGEST = ["Eloquent", "Serendipity", "Resilient", "Petrichor", "Sonder"];
  $("#lookupSuggest").innerHTML = SUGGEST.map((w) => '<button class="chip" data-s="' + w + '">' + w + "</button>").join("");
  $("#lookupSuggest").addEventListener("click", (e) => {
    const b = e.target.closest("[data-s]");
    if (!b) return;
    $("#lookupInput").value = b.dataset.s;
    doLookup(b.dataset.s);
  });
  $("#lookupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    doLookup($("#lookupInput").value);
  });

  let lookupData = null;
  function normalizeApi(data, word) {
    const d = data[0] || {};
    const ipa = d.phonetic || ((d.phonetics || []).find((p) => p.text) || {}).text || "";
    const meanings = d.meanings || [];
    const m0 = meanings[0] || {};
    const defs = meanings.flatMap((m) => (m.definitions || []).map((x) => ({ ...x, pos: m.partOfSpeech })));
    const examples = defs.map((x) => x.example).filter(Boolean).slice(0, 2);
    const syn = Array.from(new Set(meanings.flatMap((m) => [...(m.synonyms || []), ...(m.definitions || []).flatMap((x) => x.synonyms || [])]))).slice(0, 4);
    const ant = Array.from(new Set(meanings.flatMap((m) => [...(m.antonyms || []), ...(m.definitions || []).flatMap((x) => x.antonyms || [])]))).slice(0, 4);
    return {
      word: cap(d.word || word),
      ipa,
      pos: m0.partOfSpeech || "",
      meaning: (defs[0] && defs[0].definition) || "No definition found.",
      more: defs.slice(1, 3).map((x) => x.definition),
      hindi: "",
      examples,
      synonyms: syn,
      antonyms: ant,
      hook: "",
      category: "Lookup",
      difficulty: "",
      audio: ((d.phonetics || []).find((p) => p.audio) || {}).audio || "",
    };
  }

  async function doLookup(raw) {
    const word = String(raw || "").trim().toLowerCase();
    const box = $("#lookupResult");
    if (!/^[a-z][a-z\- ]{0,40}$/.test(word)) { box.innerHTML = '<p class="lookup-hint">Please type an English word using letters only.</p>'; return; }
    box.innerHTML = '<div class="loader"><i></i><i></i><i></i></div>';
    lookupData = null;
    const local = findBank(word);
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(word), { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.status === 404) {
        if (local) return showLookup(local, true);
        box.innerHTML = '<p class="lookup-hint">😕 No definition found for “' + esc(word) + '”. Check the spelling and try again.</p>';
        return;
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const e = normalizeApi(data, word);
      if (local) { e.hindi = local.hindi; e.hook = local.hook; e.category = local.category; e.difficulty = local.difficulty; if (!e.examples.length) e.examples = local.examples; }
      showLookup(e, false);
    } catch (err) {
      if (local) { showLookup(local, true); return; }
      box.innerHTML = '<p class="lookup-hint">📡 Couldn\'t reach the dictionary. You seem to be offline or the service is busy. Words already in your bank still work offline.</p>';
    }
  }

  function showLookup(e, offline) {
    lookupData = e;
    state.looked = true;
    const inVault = !!vaultItem(e.word);
    const tags = (arr) => (arr && arr.length ? arr.map((s) => "<span>" + esc(s) + "</span>").join("") : '<span class="none">none listed</span>');
    $("#lookupResult").innerHTML =
      '<div class="lk-card glass">' +
      (offline ? '<p class="mini">📴 Offline mode: showing the built-in WordSpark entry.</p>' : "") +
      '<div class="phon-row"><h4 class="lk-word">' + esc(e.word) + '</h4><button class="speak-btn" id="lkSpeak" aria-label="Pronounce"><span class="spk-ico">🔊</span><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></button></div>' +
      '<p class="mini">' + esc(e.pos || "") + " " + esc(e.ipa || "") + "</p>" +
      '<p class="meaning" style="margin-top:6px;font-size:17px">' + esc(e.meaning) + "</p>" +
      (e.more || []).map((m) => '<p class="mini">• ' + esc(m) + "</p>").join("") +
      (e.examples || []).map((x, k) => '<p class="example"><span class="ex-tag">' + (k ? "💼" : "🎓") + "</span><span>" + esc(x) + "</span></p>").join("") +
      '<div class="syn-grid"><div><p class="lbl">Synonyms</p><div class="tags">' + tags(e.synonyms) + '</div></div><div><p class="lbl">Antonyms</p><div class="tags ant">' + tags(e.antonyms) + "</div></div></div>" +
      (e.hindi ? '<p class="clue"><span>हिं</span> <span>' + esc(e.hindi) + "</span></p>" : "") +
      '<button class="btn ' + (inVault ? "done" : "primary") + '" id="lkAdd" ' + (inVault ? "disabled" : "") + ">" + (inVault ? "✓ Already in Vault" : "＋ Add to Vault") + "</button>" +
      "</div>";
    $("#lkSpeak").addEventListener("click", () => speak(e.word, $("#lkSpeak")));
    const add = $("#lkAdd");
    if (!inVault) add.addEventListener("click", () => {
      if (!findBank(e.word)) state.custom[e.word.toLowerCase()] = e;
      state.vault.push({ word: e.word, date: TODAY, mastered: false, bookmarked: false, source: "lookup" });
      state.xp += 5;
      save();
      checkBadges();
      add.disabled = true;
      add.className = "btn done";
      add.textContent = "✓ Added to Vault";
      toast("📚 “" + e.word + "” added to your Vault · +5 XP");
      renderSide();
    });
  }

  // ================= TABS =================
  function switchTab(name) {
    $$(".view").forEach((v) => {
      const on = v.dataset.view === name;
      v.hidden = !on;
      v.classList.toggle("active", on);
    });
    $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
    if (name === "vault") renderVault();
    if (name === "quiz" && !quiz) renderQuizHome();
    if (name === "stats") renderStats();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  $$(".tab").forEach((t) => t.addEventListener("click", () => switchTab(t.dataset.tab)));

  // ================= INIT =================
  applyTheme();
  checkBadges(false);
  renderToday();
  if (firstRun) save();
  window.WordSpark = { getState: () => state, renderShareCard, switchTab };
})();
