/* Shared constants and helpers for the popup and the service worker. */
(function (root) {
  const DEFAULTS = {
    settings: {
      focus: 25,
      short: 5,
      long: 15,
      longEvery: 4,
      dailyGoal: 6,
      sound: true,
      autoStart: false,
      notify: true
    },
    timer: {
      mode: 'focus',
      status: 'idle',
      endAt: 0,
      remainingMs: 25 * 60000,
      totalMs: 25 * 60000,
      cycle: 0
    },
    stats: {
      totalSessions: 0,
      totalMinutes: 0,
      streak: 0,
      bestStreak: 0,
      lastFocusDate: null,
      plantSessions: 0,
      plantHue: 330,
      garden: [],
      history: {},
      badges: {},
      lastCompleted: null
    }
  };

  // Sessions needed to take a seed to full bloom.
  const STAGES = 6;
  const STAGE_NAMES = ['Seed', 'Sprout', 'Seedling', 'Sapling', 'Young plant', 'Budding', 'Full bloom'];

  const MODES = {
    focus: { label: 'Focus', verb: 'Deep focus' },
    short: { label: 'Short break', verb: 'Breathe' },
    long: { label: 'Long break', verb: 'Recharge' }
  };

  const BADGES = [
    { id: 'first', icon: '🌱', name: 'First Sprout', hint: 'Finish your first focus session', test: (s) => s.totalSessions >= 1 },
    { id: 'hattrick', icon: '🎯', name: 'Hat-trick', hint: '3 sessions in one day', test: (s, c) => c.todayCount >= 3 },
    { id: 'goal', icon: '🏆', name: 'Goal Crusher', hint: 'Hit your daily goal', test: (s, c) => c.todayCount >= c.dailyGoal },
    { id: 'streak3', icon: '🔥', name: 'On Fire', hint: '3-day streak', test: (s) => s.streak >= 3 },
    { id: 'streak7', icon: '⚡', name: 'Week Warrior', hint: '7-day streak', test: (s) => s.streak >= 7 },
    { id: 'bloom', icon: '🌸', name: 'Full Bloom', hint: 'Grow your first plant', test: (s) => s.garden.length >= 1 },
    { id: 'gardener', icon: '🌳', name: 'Gardener', hint: 'Grow 5 plants', test: (s) => s.garden.length >= 5 },
    { id: 'deep', icon: '🧠', name: 'Deep Diver', hint: '10 hours of focus', test: (s) => s.totalMinutes >= 600 },
    { id: 'early', icon: '🐦', name: 'Early Bird', hint: 'Finish a session before 7 AM', test: (s, c) => c.hour < 7 },
    { id: 'night', icon: '🦉', name: 'Night Owl', hint: 'Finish a session after 10 PM', test: (s, c) => c.hour >= 22 },
    { id: 'fifty', icon: '🚀', name: 'Fifty Club', hint: '50 focus sessions', test: (s) => s.totalSessions >= 50 },
    { id: 'monk', icon: '🧘', name: 'Monk Mode', hint: '30-day streak', test: (s) => s.streak >= 30 }
  ];

  function dayKey(d) {
    const x = d instanceof Date ? d : new Date(d);
    const m = String(x.getMonth() + 1).padStart(2, '0');
    const day = String(x.getDate()).padStart(2, '0');
    return `${x.getFullYear()}-${m}-${day}`;
  }

  function addDays(d, n) {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
  }

  // Streak that is still alive today (0 if the last focus day was before yesterday).
  function liveStreak(stats, now = new Date()) {
    if (!stats.lastFocusDate) return 0;
    const t = dayKey(now);
    const y = dayKey(addDays(now, -1));
    return stats.lastFocusDate === t || stats.lastFocusDate === y ? stats.streak : 0;
  }

  function merge(defaults, value) {
    const out = { ...defaults, ...(value || {}) };
    return out;
  }

  function withDefaults(data) {
    return {
      settings: merge(DEFAULTS.settings, data.settings),
      timer: merge(DEFAULTS.timer, data.timer),
      stats: merge(DEFAULTS.stats, data.stats)
    };
  }

  root.FG = { DEFAULTS, STAGES, STAGE_NAMES, MODES, BADGES, dayKey, addDays, liveStreak, withDefaults };
})(typeof self !== 'undefined' ? self : window);
