(() => {
  "use strict";

  /* =========================
     DATA: PASSAGES & BADGES
     ========================= */
  const PASSAGES = {
    code: [
      {
        title: "Python • Binary Search",
        text: "def binary_search(arr, target): low, high = 0, len(arr) - 1; while low <= high: mid = (low + high) // 2; if arr[mid] == target: return mid; return -1",
      },
      {
        title: "C++ • Fast I/O & Vector Sort",
        text: "ios::sync_with_stdio(false); cin.tie(nullptr); vector<int> nums = {9, 3, 7, 1, 5}; sort(nums.begin(), nums.end()); cout << nums.front() << endl;",
      },
      {
        title: "JavaScript • Async Fetch Pipeline",
        text: "const loadData = async (url) => { const res = await fetch(url); if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); };",
      },
      {
        title: "SQL • Top CSE Performers",
        text: "SELECT student_name, sgpa FROM semester_results WHERE branch = 'CSE' AND sgpa >= 8.5 ORDER BY sgpa DESC LIMIT 10;",
      },
      {
        title: "DSA • Sliding Window Max Sum",
        text: "let winSum = 0, best = 0; for (let i = 0; i < arr.length; i++) { winSum += arr[i]; if (i >= k) winSum -= arr[i - k]; best = Math.max(best, winSum); }",
      },
    ],
    tech: [
      {
        title: "AI • Transformer Attention",
        text: "Self-attention lets neural networks weigh every token against every other token in parallel, unlocking fast context understanding across massive codebases.",
      },
      {
        title: "Systems • Cache Locality",
        text: "Sequential memory access patterns keep the CPU L1 cache hot and minimize pipeline stalls, making contiguous arrays dramatically faster than linked lists.",
      },
      {
        title: "Web • Browser Rendering",
        text: "Modern browsers parse HTML into the DOM, build the CSSOM, compute layout geometry, and composite GPU layers at sixty frames per second for smooth motion.",
      },
      {
        title: "Cloud • Container Orchestration",
        text: "Immutable container images package runtime dependencies together so code behaves identically from a student laptop to a production cluster.",
      },
    ],
    quotes: [
      {
        title: "Builder Mindset",
        text: "Small daily commits compound into extraordinary portfolios. Ship something real today, polish the details, and let consistency outrun talent.",
      },
      {
        title: "Debugging Wisdom",
        text: "First make it work, then make it clean, then make it fast. Every tough bug you solve today becomes intuition you carry into every future system.",
      },
      {
        title: "Deep Focus",
        text: "Distraction is the enemy of mastery. Close the extra tabs, pick one hard problem, and stay in the flow until the tests turn green.",
      },
      {
        title: "Campus Hustle",
        text: "Between lectures, lab submissions, and late-night code sprints, the best engineers are built one keyboard shortcut and one side project at a time.",
      },
    ],
  };

  const BADGES = [
    { id: "first_finish", icon: "🏁", name: "Checkered Flag", desc: "Complete your first race" },
    { id: "speed_60", icon: "🚀", name: "Turbo Coder", desc: "Reach 60+ WPM in a race" },
    { id: "speed_90", icon: "⚡", name: "10x Dev Speed", desc: "Hit 90+ WPM on any track" },
    { id: "accuracy_98", icon: "🎯", name: "Sharpshooter", desc: "Finish with 98%+ accuracy" },
    { id: "streak_50", icon: "🔥", name: "Unstoppable", desc: "Build a 50+ char streak" },
    { id: "code_ninja", icon: "💻", name: "Code Ninja", desc: "Beat CSE Pro on CSE & Code" },
  ];

  const DEFAULT_LEADERBOARD = [
    { racer: "Aarav_CSE", wpm: 88, acc: 98, mode: "Race • Code", rank: "🔥 Turbo Coder", isUser: false },
    { racer: "Priya.py", wpm: 76, acc: 97, mode: "30s • Tech", rank: "🔥 Turbo Coder", isUser: false },
    { racer: "ByteRunner", wpm: 68, acc: 95, mode: "Race • Quotes", rank: "🚀 Fast Compiler", isUser: false },
    { racer: "You (Sample)", wpm: 62, acc: 96, mode: "Race • Code", rank: "🚀 Fast Compiler", isUser: true },
    { racer: "Nikhil_DSA", wpm: 54, acc: 94, mode: "60s • Code", rank: "💻 Campus Sprinter", isUser: false },
  ];

  const BOTS = [
    { id: "bot1", name: "Campus Rookie", baseWpm: 40, phase: 0.4, progress: 0 },
    { id: "bot2", name: "CSE Pro", baseWpm: 65, phase: 1.7, progress: 0 },
    { id: "bot3", name: "10x Dev", baseWpm: 95, phase: 3.1, progress: 0 },
  ];

  const STORAGE_KEYS = {
    theme: "typeturbo_theme_v1",
    sound: "typeturbo_sound_v1",
    pb: "typeturbo_pb_v1",
    leaderboard: "typeturbo_lb_v1",
    badges: "typeturbo_badges_v1",
  };

  /* =========================
     STATE
     ========================= */
  const state = {
    mode: "race", // "race" | "sprint30" | "sprint60"
    category: "code", // "code" | "tech" | "quotes"
    passageIdx: 0,
    passage: PASSAGES.code[0],
    typed: "",
    status: "idle", // "idle" | "racing" | "finished"
    startTime: 0,
    elapsedSec: 0,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    currentStreak: 0,
    maxStreak: 0,
    wpm: 0,
    accuracy: 100,
    wpmHistory: [],
    lastSampleSec: -1,
    rafId: null,
    soundEnabled: true,
    personalBest: 62,
    leaderboard: [],
    unlockedBadges: ["first_finish"],
    lastResult: null,
  };

  /* =========================
     DOM ELEMENTS
     ========================= */
  const $ = (id) => document.getElementById(id);
  const el = {
    typingBox: $("typing-box"),
    hiddenInput: $("hidden-input"),
    passageDisplay: $("passage-display"),
    snippetTitle: $("snippet-title"),
    statWpm: $("stat-wpm"),
    statAcc: $("stat-acc"),
    statAccWrap: $("stat-acc-wrap"),
    statStreak: $("stat-streak"),
    statStreakWrap: $("stat-streak-wrap"),
    statTime: $("stat-time"),
    statTimeLabel: $("stat-time-label"),
    statProgress: $("stat-progress"),
    liveDot: $("live-dot"),
    raceStatusText: $("race-status-text"),
    pbWpmLabel: $("pb-wpm-label"),
    liveRankLabel: $("live-rank-label"),
    carPlayer: $("car-player"),
    fillPlayer: $("fill-player"),
    wpmLanePlayer: $("wpm-lane-player"),
    pbGhostMarker: $("pb-ghost-marker"),
    leaderboardBody: $("leaderboard-body"),
    badgesGrid: $("badges-grid"),
    badgeCounter: $("badge-counter"),
    soundToggle: $("sound-toggle"),
    soundIcon: $("sound-icon"),
    themeToggle: $("theme-toggle"),
    themeIcon: $("theme-icon"),
    btnRestart: $("btn-restart"),
    btnNext: $("btn-next"),
    btnClearLb: $("btn-clear-lb"),
    resultModal: $("result-modal"),
    btnCloseModal: $("btn-close-modal"),
    resultPlaceBadge: $("result-place-badge"),
    pbNewBadge: $("pb-new-badge"),
    resultTitle: $("result-title"),
    resultSubtitle: $("result-subtitle"),
    resWpm: $("res-wpm"),
    resAcc: $("res-acc"),
    resStreak: $("res-streak"),
    resTime: $("res-time"),
    resPeakWpm: $("res-peak-wpm"),
    wpmSparkline: $("wpm-sparkline"),
    btnDownloadCard: $("btn-download-card"),
    btnModalAgain: $("btn-modal-again"),
    btnModalNext: $("btn-modal-next"),
    confettiCanvas: $("confetti-canvas"),
  };

  /* =========================
     AUDIO ENGINE (WEB AUDIO)
     ========================= */
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playKeySound(isCorrect) {
    if (!state.soundEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isCorrect ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(isCorrect ? 520 + Math.random() * 80 : 160, now);
      osc.frequency.exponentialRampToValueAtTime(isCorrect ? 180 : 90, now + 0.035);
      gain.gain.setValueAtTime(isCorrect ? 0.055 : 0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch (_) {}
  }

  function playVictoryChime() {
    if (!state.soundEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const now = ctx.currentTime + i * 0.085;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);
      });
    } catch (_) {}
  }

  /* =========================
     STORAGE HELPERS
     ========================= */
  function loadStorage() {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
      if (savedTheme === "light" || savedTheme === "dark") {
        applyTheme(savedTheme);
      }
      const savedSound = localStorage.getItem(STORAGE_KEYS.sound);
      if (savedSound !== null) {
        state.soundEnabled = savedSound === "true";
        el.soundIcon.textContent = state.soundEnabled ? "🔊" : "🔇";
      }
      const savedPb = Number(localStorage.getItem(STORAGE_KEYS.pb));
      if (!Number.isNaN(savedPb) && savedPb > 0) {
        state.personalBest = savedPb;
      }
      const savedLb = JSON.parse(localStorage.getItem(STORAGE_KEYS.leaderboard) || "null");
      if (Array.isArray(savedLb) && savedLb.length > 0) {
        state.leaderboard = savedLb;
      } else {
        state.leaderboard = structuredClone(DEFAULT_LEADERBOARD);
        localStorage.setItem(STORAGE_KEYS.leaderboard, JSON.stringify(state.leaderboard));
      }
      const savedBadges = JSON.parse(localStorage.getItem(STORAGE_KEYS.badges) || "null");
      if (Array.isArray(savedBadges)) {
        state.unlockedBadges = savedBadges;
      }
    } catch (_) {
      state.leaderboard = structuredClone(DEFAULT_LEADERBOARD);
    }
    el.pbWpmLabel.textContent = String(state.personalBest);
  }

  function saveStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.pb, String(state.personalBest));
      localStorage.setItem(STORAGE_KEYS.leaderboard, JSON.stringify(state.leaderboard));
      localStorage.setItem(STORAGE_KEYS.badges, JSON.stringify(state.unlockedBadges));
    } catch (_) {}
  }

  /* =========================
     RANKING & FORMATTING
     ========================= */
  function getRankBadge(wpm) {
    if (wpm >= 95) return "⚡ 10x Keyboard Ninja";
    if (wpm >= 75) return "🔥 Turbo Coder";
    if (wpm >= 55) return "🚀 Fast Compiler";
    if (wpm >= 35) return "💻 Campus Sprinter";
    return "⌨️ Warm-up Mode";
  }

  function ordinal(n) {
    if (n === 1) return "1st";
    if (n === 2) return "2nd";
    if (n === 3) return "3rd";
    return n + "th";
  }

  function modeLabel() {
    if (state.mode === "sprint30") return "30s Sprint";
    if (state.mode === "sprint60") return "60s Sprint";
    return "Race Mode";
  }

  function catLabel() {
    if (state.category === "code") return "CSE & Code";
    if (state.category === "tech") return "Tech & AI";
    return "Quotes";
  }

  function getSprintLimit() {
    if (state.mode === "sprint30") return 30;
    if (state.mode === "sprint60") return 60;
    return null;
  }

  /* =========================
     RENDERING
     ========================= */
  function renderPassage() {
    const text = state.passage.text;
    el.snippetTitle.textContent = state.passage.title;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < text.length; i++) {
      const span = document.createElement("span");
      span.className = "char" + (i === 0 ? " current" : "");
      span.textContent = text[i];
      frag.appendChild(span);
    }
    el.passageDisplay.innerHTML = "";
    el.passageDisplay.appendChild(frag);
  }

  function updatePassageHighlights() {
    const spans = el.passageDisplay.children;
    const text = state.passage.text;
    const typed = state.typed;
    for (let i = 0; i < spans.length; i++) {
      const sp = spans[i];
      if (i < typed.length) {
        sp.className = typed[i] === text[i] ? "char correct" : "char incorrect";
      } else if (i === typed.length) {
        sp.className = "char current";
      } else {
        sp.className = "char";
      }
    }
  }

  function setCarPosition(carEl, fillEl, pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    // Leave ~56px room on right so the car stops cleanly at the finish flag
    carEl.style.left = `calc(${clamped}% - ${(clamped / 100) * 56}px)`;
    fillEl.style.width = clamped + "%";
  }

  function renderLeaderboard() {
    const sorted = [...state.leaderboard].sort((a, b) => b.wpm - a.wpm).slice(0, 6);
    el.leaderboardBody.innerHTML = sorted
      .map(
        (row, idx) => `
        <tr class="${row.isUser ? "lb-row-you" : ""}">
          <td>${idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : idx + 1}</td>
          <td><strong>${escapeHtml(row.racer)}</strong></td>
          <td class="lb-wpm">${row.wpm}</td>
          <td>${row.acc}%</td>
          <td>${escapeHtml(row.mode)}</td>
          <td><span class="rank-pill">${escapeHtml(row.rank)}</span></td>
        </tr>`
      )
      .join("");
  }

  function renderBadges() {
    const unlockedSet = new Set(state.unlockedBadges);
    el.badgeCounter.textContent = `${unlockedSet.size} / ${BADGES.length} Unlocked`;
    el.badgesGrid.innerHTML = BADGES.map((b) => {
      const unlocked = unlockedSet.has(b.id);
      return `
        <div class="badge-item ${unlocked ? "unlocked" : ""}">
          <div class="badge-ico">${b.icon}</div>
          <div>
            <div class="badge-name">${b.name}</div>
            <div class="badge-desc">${b.desc}</div>
          </div>
        </div>`;
    }).join("");
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* =========================
     RACE ENGINE
     ========================= */
  function resetRace(nextPassage = false) {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    const pool = PASSAGES[state.category];
    if (nextPassage) {
      state.passageIdx = (state.passageIdx + 1) % pool.length;
    } else if (state.passageIdx >= pool.length) {
      state.passageIdx = 0;
    }
    state.passage = pool[state.passageIdx];
    state.typed = "";
    state.status = "idle";
    state.startTime = 0;
    state.elapsedSec = 0;
    state.totalKeystrokes = 0;
    state.correctKeystrokes = 0;
    state.currentStreak = 0;
    state.maxStreak = 0;
    state.wpm = 0;
    state.accuracy = 100;
    state.wpmHistory = [];
    state.lastSampleSec = -1;

    BOTS.forEach((b) => {
      b.progress = 0;
      setCarPosition($("car-" + b.id), $("fill-" + b.id), 0);
      $("wpm-lane-" + b.id).textContent = b.baseWpm + " WPM";
    });
    setCarPosition(el.carPlayer, el.fillPlayer, 0);
    el.carPlayer.classList.remove("boosting");
    el.pbGhostMarker.style.left = "0%";
    el.wpmLanePlayer.textContent = "0 WPM";

    el.hiddenInput.value = "";
    el.typingBox.classList.remove("racing");
    el.liveDot.classList.remove("racing");
    el.raceStatusText.textContent = "Ready on the Grid — Start typing to launch!";
    el.liveRankLabel.textContent = "1st";

    const limit = getSprintLimit();
    el.statTimeLabel.textContent = limit ? "LEFT" : "TIME";
    el.statTime.textContent = limit ? limit.toFixed(1) : "0.0";
    el.statWpm.textContent = "0";
    el.statAcc.textContent = "100";
    el.statAccWrap.className = "hud-val acc-good";
    el.statStreak.textContent = "0";
    el.statStreakWrap.classList.remove("streak-hot");
    el.statProgress.textContent = "0";

    el.resultModal.classList.add("hidden");
    renderPassage();
  }

  function startRace() {
    state.status = "racing";
    state.startTime = performance.now();
    el.typingBox.classList.add("racing");
    el.liveDot.classList.add("racing");
    el.raceStatusText.textContent =
      state.mode === "race" ? "LIVE RACE — Beat the AI bots to the finish flag!" : `TIMED SPRINT — Type fast before time expires!`;
    state.rafId = requestAnimationFrame(tickRace);
  }

  function computePlayerProgress() {
    const text = state.passage.text;
    let correctPrefix = 0;
    for (let i = 0; i < state.typed.length && i < text.length; i++) {
      if (state.typed[i] === text[i]) correctPrefix++;
    }
    return Math.min(100, (correctPrefix / text.length) * 100);
  }

  function tickRace(now) {
    if (state.status !== "racing") return;
    const elapsedSec = Math.max(0.05, (now - state.startTime) / 1000);
    state.elapsedSec = elapsedSec;

    const limit = getSprintLimit();
    const textLen = state.passage.text.length;

    // Live WPM & Accuracy
    const minutes = elapsedSec / 60;
    const correctChars = countCorrectChars();
    state.wpm = Math.round(correctChars / 5 / minutes);
    state.accuracy =
      state.totalKeystrokes > 0 ? Math.round((state.correctKeystrokes / state.totalKeystrokes) * 100) : 100;

    // Sample WPM every second for sparkline
    const wholeSec = Math.floor(elapsedSec);
    if (wholeSec > state.lastSampleSec) {
      state.lastSampleSec = wholeSec;
      state.wpmHistory.push(state.wpm);
    }

    // Player car
    const playerPct = computePlayerProgress();
    setCarPosition(el.carPlayer, el.fillPlayer, playerPct);
    el.wpmLanePlayer.textContent = state.wpm + " WPM";
    el.carPlayer.classList.toggle("boosting", state.wpm >= 50);

    // Personal Best Ghost marker
    const pbCharsPerSec = (state.personalBest * 5) / 60;
    const pbPct = Math.min(100, ((pbCharsPerSec * elapsedSec) / textLen) * 100);
    el.pbGhostMarker.style.left = `calc(${pbPct}% - ${(pbPct / 100) * 24}px)`;

    // Bots with smooth natural speed wave
    BOTS.forEach((b) => {
      const wave = 1 + 0.08 * Math.sin(elapsedSec * 1.4 + b.phase);
      const effWpm = b.baseWpm * wave;
      const charsPerSec = (effWpm * 5) / 60;
      b.progress = Math.min(100, ((charsPerSec * elapsedSec) / textLen) * 100);
      setCarPosition($("car-" + b.id), $("fill-" + b.id), b.progress);
      $("wpm-lane-" + b.id).textContent = Math.round(effWpm) + " WPM";
    });

    // Live position
    const allPct = [playerPct, ...BOTS.map((b) => b.progress)];
    const rank = allPct.filter((p) => p > playerPct).length + 1;
    el.liveRankLabel.textContent = ordinal(rank);

    // HUD updates
    el.statWpm.textContent = String(state.wpm);
    el.statAcc.textContent = String(state.accuracy);
    el.statAccWrap.className =
      "hud-val " + (state.accuracy >= 95 ? "acc-good" : state.accuracy >= 85 ? "acc-warn" : "acc-bad");
    el.statStreak.textContent = String(state.currentStreak);
    el.statStreakWrap.classList.toggle("streak-hot", state.currentStreak >= 15);
    el.statProgress.textContent = String(Math.round(playerPct));

    if (limit) {
      const left = Math.max(0, limit - elapsedSec);
      el.statTime.textContent = left.toFixed(1);
      if (left <= 0) {
        finishRace();
        return;
      }
    } else {
      el.statTime.textContent = elapsedSec.toFixed(1);
    }

    state.rafId = requestAnimationFrame(tickRace);
  }

  function countCorrectChars() {
    const text = state.passage.text;
    let c = 0;
    for (let i = 0; i < state.typed.length && i < text.length; i++) {
      if (state.typed[i] === text[i]) c++;
    }
    return c;
  }

  function handleTypingInput() {
    if (state.status === "finished") return;
    const newVal = el.hiddenInput.value;
    const prevLen = state.typed.length;

    if (state.status === "idle" && newVal.length > 0) {
      startRace();
    }

    const text = state.passage.text;
    const clamped = newVal.slice(0, text.length);
    if (clamped !== newVal) {
      el.hiddenInput.value = clamped;
    }

    if (clamped.length > prevLen) {
      const added = clamped.slice(prevLen);
      for (let i = 0; i < added.length; i++) {
        const idx = prevLen + i;
        state.totalKeystrokes++;
        if (added[i] === text[idx]) {
          state.correctKeystrokes++;
          state.currentStreak++;
          if (state.currentStreak > state.maxStreak) state.maxStreak = state.currentStreak;
          playKeySound(true);
        } else {
          state.currentStreak = 0;
          playKeySound(false);
        }
      }
    }

    state.typed = clamped;
    updatePassageHighlights();

    if (state.typed.length >= text.length) {
      finishRace();
    }
  }

  function finishRace() {
    if (state.status === "finished") return;
    state.status = "finished";
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }

    const elapsedSec = Math.max(0.2, (performance.now() - state.startTime) / 1000);
    state.elapsedSec = elapsedSec;
    const correctChars = countCorrectChars();
    const finalWpm = Math.round(correctChars / 5 / (elapsedSec / 60));
    const finalAcc =
      state.totalKeystrokes > 0 ? Math.round((state.correctKeystrokes / state.totalKeystrokes) * 100) : 100;
    state.wpm = finalWpm;
    state.accuracy = finalAcc;
    state.wpmHistory.push(finalWpm);

    const playerPct = computePlayerProgress();
    setCarPosition(el.carPlayer, el.fillPlayer, playerPct);
    el.wpmLanePlayer.textContent = finalWpm + " WPM";
    el.statWpm.textContent = String(finalWpm);
    el.statAcc.textContent = String(finalAcc);
    el.statProgress.textContent = String(Math.round(playerPct));
    el.liveDot.classList.remove("racing");

    const allPct = [playerPct, ...BOTS.map((b) => b.progress)];
    const place = allPct.filter((p) => p > playerPct).length + 1;
    const rankTitle = getRankBadge(finalWpm);

    // Personal best check
    const isNewPb = finalWpm > state.personalBest;
    if (isNewPb) {
      state.personalBest = finalWpm;
      el.pbWpmLabel.textContent = String(state.personalBest);
    }

    // Unlock achievements
    const badgeSet = new Set(state.unlockedBadges);
    badgeSet.add("first_finish");
    if (finalWpm >= 60) badgeSet.add("speed_60");
    if (finalWpm >= 90) badgeSet.add("speed_90");
    if (finalAcc >= 98) badgeSet.add("accuracy_98");
    if (state.maxStreak >= 50) badgeSet.add("streak_50");
    if (state.category === "code" && finalWpm >= 65) badgeSet.add("code_ninja");
    state.unlockedBadges = Array.from(badgeSet);

    // Save to leaderboard
    state.leaderboard.push({
      racer: "You",
      wpm: finalWpm,
      acc: finalAcc,
      mode: (state.mode === "race" ? "Race" : state.mode === "sprint30" ? "30s" : "60s") + " • " + catLabel().split(" ")[0],
      rank: rankTitle,
      isUser: true,
    });
    state.leaderboard.sort((a, b) => b.wpm - a.wpm);
    state.leaderboard = state.leaderboard.slice(0, 10);

    saveStorage();
    renderLeaderboard();
    renderBadges();

    state.lastResult = {
      wpm: finalWpm,
      acc: finalAcc,
      maxStreak: state.maxStreak,
      timeSec: elapsedSec,
      place,
      rankTitle,
      isNewPb,
      mode: modeLabel(),
      category: catLabel(),
      wpmHistory: [...state.wpmHistory],
      dateStr: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    };

    showResultModal(state.lastResult);
    playVictoryChime();
    launchConfetti();
  }

  /* =========================
     RESULTS MODAL & SPARKLINE
     ========================= */
  function showResultModal(res) {
    const placeEmoji = res.place === 1 ? "🏆" : res.place === 2 ? "🥈" : res.place === 3 ? "🥉" : "🏁";
    el.resultPlaceBadge.textContent = `${placeEmoji} ${ordinal(res.place)} Place!`;
    el.pbNewBadge.classList.toggle("hidden", !res.isNewPb);
    el.resultTitle.textContent = res.rankTitle;
    el.resultSubtitle.textContent = `${res.category} • ${res.mode} • ${state.passage.title}`;
    el.resWpm.textContent = String(res.wpm);
    el.resAcc.textContent = res.acc + "%";
    el.resStreak.textContent = res.maxStreak + " 🔥";
    el.resTime.textContent = res.timeSec.toFixed(1) + "s";

    renderSparkline(res.wpmHistory);
    el.resultModal.classList.remove("hidden");
  }

  function renderSparkline(points) {
    const data = points.length >= 2 ? points : [Math.max(0, (points[0] || 0) - 8), points[0] || 0];
    const peak = Math.max(...data, 1);
    el.resPeakWpm.textContent = `Peak: ${peak} WPM`;

    const W = 420;
    const H = 90;
    const padX = 12;
    const padY = 12;
    const coords = data.map((v, i) => {
      const x = padX + (i / (data.length - 1)) * (W - padX * 2);
      const y = H - padY - (v / peak) * (H - padY * 2);
      return { x, y, v };
    });

    const linePath = coords.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(" ");
    const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${H - 2} L ${coords[0].x} ${H - 2} Z`;
    const peakPt = coords.reduce((best, p) => (p.v > best.v ? p : best), coords[0]);

    el.wpmSparkline.innerHTML = `
      <defs>
        <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#a855f7" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#sparkGrad)" />
      <path d="${linePath}" fill="none" stroke="#00f0ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="${peakPt.x}" cy="${peakPt.y}" r="4.5" fill="#f59e0b" stroke="#070b14" stroke-width="2" />
    `;
  }

  /* =========================
     SHAREABLE PNG RESULT CARD
     ========================= */
  function generateResultCardPng(res) {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");

    // Dark neon gradient background
    const bg = ctx.createLinearGradient(0, 0, 1200, 630);
    bg.addColorStop(0, "#050914");
    bg.addColorStop(0.55, "#0d162e");
    bg.addColorStop(1, "#160d2b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 630);

    // Ambient radial glows
    const g1 = ctx.createRadialGradient(180, 120, 20, 180, 120, 340);
    g1.addColorStop(0, "rgba(0, 240, 255, 0.24)");
    g1.addColorStop(1, "rgba(0, 240, 255, 0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, 1200, 630);

    const g2 = ctx.createRadialGradient(1040, 520, 20, 1040, 520, 360);
    g2.addColorStop(0, "rgba(168, 85, 247, 0.28)");
    g2.addColorStop(1, "rgba(168, 85, 247, 0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, 1200, 630);

    // Outer glass card frame
    roundRect(ctx, 46, 42, 1108, 546, 28);
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(0, 240, 255, 0.32)";
    ctx.stroke();

    // Header branding
    ctx.fillStyle = "#00f0ff";
    ctx.font = "800 38px Poppins, system-ui, sans-serif";
    ctx.fillText("⚡ TypeTurbo", 90, 118);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 20px Poppins, system-ui, sans-serif";
    ctx.fillText("TYPING SPEED RACER • RESULT CARD", 90, 152);

    // Date & Mode pill on right
    ctx.textAlign = "right";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 20px 'JetBrains Mono', monospace";
    ctx.fillText(`${res.mode.toUpperCase()}  |  ${res.category.toUpperCase()}`, 1110, 112);
    ctx.fillStyle = "#64748b";
    ctx.font = "500 18px 'JetBrains Mono', monospace";
    ctx.fillText(res.dateStr, 1110, 145);
    ctx.textAlign = "left";

    // Giant WPM Hero
    ctx.fillStyle = "#00f0ff";
    ctx.font = "800 132px 'JetBrains Mono', monospace";
    ctx.fillText(String(res.wpm), 90, 325);
    const wpmWidth = ctx.measureText(String(res.wpm)).width;
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 36px Poppins, system-ui, sans-serif";
    ctx.fillText("WPM", 108 + wpmWidth, 325);

    // Rank title & Place pill
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 34px Poppins, system-ui, sans-serif";
    ctx.fillText(res.rankTitle, 90, 390);

    ctx.fillStyle = "#f59e0b";
    ctx.font = "700 24px Poppins, system-ui, sans-serif";
    ctx.fillText(`Finished ${ordinal(res.place)} Place${res.isNewPb ? "  •  ✨ NEW PERSONAL BEST" : ""}`, 90, 434);

    // Mini stats boxes on right
    const boxes = [
      { label: "ACCURACY", value: res.acc + "%", color: "#10b981" },
      { label: "MAX STREAK", value: res.maxStreak + " 🔥", color: "#f59e0b" },
      { label: "TIME", value: res.timeSec.toFixed(1) + "s", color: "#a855f7" },
    ];
    boxes.forEach((b, i) => {
      const bx = 660 + i * 155;
      roundRect(ctx, bx, 200, 140, 112, 16);
      ctx.fillStyle = "rgba(7, 11, 20, 0.72)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
      ctx.stroke();

      ctx.fillStyle = "#64748b";
      ctx.font = "700 13px Poppins, system-ui, sans-serif";
      ctx.fillText(b.label, bx + 16, 232);

      ctx.fillStyle = b.color;
      ctx.font = "700 30px 'JetBrains Mono', monospace";
      ctx.fillText(b.value, bx + 16, 282);
    });

    // Draw WPM sparkline on right bottom
    roundRect(ctx, 660, 338, 450, 150, 16);
    ctx.fillStyle = "rgba(7, 11, 20, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 14px Poppins, system-ui, sans-serif";
    ctx.fillText("WPM TELEMETRY", 680, 366);

    const pts = res.wpmHistory.length >= 2 ? res.wpmHistory : [Math.max(0, res.wpm - 10), res.wpm];
    const peak = Math.max(...pts, 1);
    ctx.beginPath();
    pts.forEach((v, i) => {
      const x = 682 + (i / (pts.length - 1)) * 406;
      const y = 468 - (v / peak) * 82;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    // Footer bar
    ctx.fillStyle = "#64748b";
    ctx.font = "500 17px 'JetBrains Mono', monospace";
    ctx.fillText("ashswin-git.github.io/daily-code/day-81-typing-speed-racer/", 90, 548);

    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "typing-speed-racer-result.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    return dataUrl;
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

  /* =========================
     CONFETTI BURST
     ========================= */
  function launchConfetti() {
    const canvas = el.confettiCanvas;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#00f0ff", "#a855f7", "#f59e0b", "#10b981", "#fb7185", "#ffffff"];
    const pieces = Array.from({ length: 85 }, () => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 260,
      y: canvas.height * 0.35,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 11 - 3,
      size: Math.random() * 7 + 4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
    }));

    let frame = 0;
    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.32;
        p.rot += p.vrot;
        p.alpha = Math.max(0, 1 - frame / 95);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });
      frame++;
      if (frame < 95) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(step);
  }

  /* =========================
     THEME & EVENTS
     ========================= */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    el.themeIcon.textContent = theme === "dark" ? "🌙" : "☀️";
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch (_) {}
  }

  function bindEvents() {
    el.typingBox.addEventListener("click", () => {
      el.hiddenInput.focus();
      el.typingBox.classList.add("focused");
    });

    el.hiddenInput.addEventListener("focus", () => el.typingBox.classList.add("focused"));
    el.hiddenInput.addEventListener("blur", () => el.typingBox.classList.remove("focused"));
    el.hiddenInput.addEventListener("input", handleTypingInput);

    // Auto-focus typing input when user starts typing anywhere on the page
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        el.resultModal.classList.add("hidden");
        return;
      }
      if (e.key === "Tab" && el.resultModal.classList.contains("hidden")) {
        e.preventDefault();
        resetRace(false);
        el.hiddenInput.focus();
        return;
      }
      if (!el.resultModal.classList.contains("hidden")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length === 1 && document.activeElement !== el.hiddenInput) {
        el.hiddenInput.focus();
      }
    });

    // Mode buttons
    document.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-mode]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.mode = btn.dataset.mode;
        resetRace(false);
        el.hiddenInput.focus();
      });
    });

    // Category buttons
    document.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-cat]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.category = btn.dataset.cat;
        state.passageIdx = 0;
        resetRace(false);
        el.hiddenInput.focus();
      });
    });

    el.soundToggle.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      el.soundIcon.textContent = state.soundEnabled ? "🔊" : "🔇";
      try {
        localStorage.setItem(STORAGE_KEYS.sound, String(state.soundEnabled));
      } catch (_) {}
    });

    el.themeToggle.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "dark";
      applyTheme(cur === "dark" ? "light" : "dark");
    });

    el.btnRestart.addEventListener("click", () => {
      resetRace(false);
      el.hiddenInput.focus();
    });

    el.btnNext.addEventListener("click", () => {
      resetRace(true);
      el.hiddenInput.focus();
    });

    el.btnClearLb.addEventListener("click", () => {
      state.leaderboard = structuredClone(DEFAULT_LEADERBOARD);
      saveStorage();
      renderLeaderboard();
    });

    el.btnCloseModal.addEventListener("click", () => el.resultModal.classList.add("hidden"));
    el.btnModalAgain.addEventListener("click", () => {
      resetRace(false);
      el.hiddenInput.focus();
    });
    el.btnModalNext.addEventListener("click", () => {
      resetRace(true);
      el.hiddenInput.focus();
    });

    el.btnDownloadCard.addEventListener("click", () => {
      if (state.lastResult) generateResultCardPng(state.lastResult);
    });
  }

  /* =========================
     INIT
     ========================= */
  loadStorage();
  renderLeaderboard();
  renderBadges();
  resetRace(false);
  bindEvents();
  // Expose tiny hook for automated verification if needed
  window.__typeTurbo = { state, generateResultCardPng };
})();
