/* Focus Garden service worker: owns the timer so it keeps running with the popup closed. */
importScripts('shared.js');

const { DEFAULTS, STAGES, MODES, BADGES, dayKey, addDays, withDefaults } = self.FG;
const END_ALARM = 'fg-end';
const TICK_ALARM = 'fg-tick';

let queue = Promise.resolve();
// Run state changes one at a time so quick clicks never race each other.
function serial(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

async function load() {
  const data = await chrome.storage.local.get(['settings', 'timer', 'stats']);
  return withDefaults(data);
}

async function save(state) {
  await chrome.storage.local.set(state);
  await updateBadge(state.timer);
  return state;
}

function lengthMs(settings, mode) {
  return Math.max(1, Number(settings[mode]) || DEFAULTS.settings[mode]) * 60000;
}

async function updateBadge(timer) {
  const color = timer.mode === 'focus' ? '#8b5cf6' : '#10b981';
  await chrome.action.setBadgeBackgroundColor({ color });
  if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: '#ffffff' });
  let text = '';
  if (timer.status === 'running') {
    const mins = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 60000));
    text = `${mins}m`;
  } else if (timer.status === 'paused') {
    text = '||';
  }
  await chrome.action.setBadgeText({ text });
}

async function start(state) {
  const { timer, settings, stats } = state;
  if (timer.status === 'running') return state;
  if (timer.status === 'idle') {
    timer.totalMs = lengthMs(settings, timer.mode);
    timer.remainingMs = timer.totalMs;
  }
  // A fully bloomed plant moves to the garden, and a fresh seed goes in the pot.
  if (timer.mode === 'focus' && stats.plantSessions >= STAGES) {
    stats.plantSessions = 0;
    stats.plantHue = Math.floor(Math.random() * 360);
  }
  timer.endAt = Date.now() + timer.remainingMs;
  timer.status = 'running';
  await chrome.alarms.create(END_ALARM, { when: timer.endAt });
  await chrome.alarms.create(TICK_ALARM, { periodInMinutes: 0.5 });
  return save(state);
}

async function pause(state) {
  const { timer } = state;
  if (timer.status !== 'running') return state;
  timer.remainingMs = Math.max(0, timer.endAt - Date.now());
  timer.status = 'paused';
  await clearAlarms();
  return save(state);
}

async function reset(state, mode) {
  const { timer, settings } = state;
  if (mode && MODES[mode]) timer.mode = mode;
  timer.status = 'idle';
  timer.totalMs = lengthMs(settings, timer.mode);
  timer.remainingMs = timer.totalMs;
  timer.endAt = 0;
  await clearAlarms();
  return save(state);
}

async function clearAlarms() {
  await chrome.alarms.clear(END_ALARM);
  await chrome.alarms.clear(TICK_ALARM);
}

function nextMode(timer, settings) {
  if (timer.mode !== 'focus') return 'focus';
  return timer.cycle % Math.max(1, settings.longEvery) === 0 ? 'long' : 'short';
}

function creditFocus(state, now) {
  const { stats, timer, settings } = state;
  const today = dayKey(now);
  const yesterday = dayKey(addDays(now, -1));

  stats.totalSessions += 1;
  stats.totalMinutes += Math.round(timer.totalMs / 60000);
  stats.history[today] = (stats.history[today] || 0) + 1;

  if (stats.lastFocusDate !== today) {
    stats.streak = stats.lastFocusDate === yesterday ? stats.streak + 1 : 1;
    stats.lastFocusDate = today;
  }
  stats.bestStreak = Math.max(stats.bestStreak, stats.streak);

  let bloomed = false;
  if (stats.plantSessions < STAGES) stats.plantSessions += 1;
  if (stats.plantSessions >= STAGES) {
    bloomed = true;
    stats.garden.push({ date: today, hue: stats.plantHue });
  }

  // Keep the last 90 days of history only.
  const cutoff = dayKey(addDays(now, -90));
  for (const k of Object.keys(stats.history)) if (k < cutoff) delete stats.history[k];

  const ctx = { todayCount: stats.history[today], dailyGoal: settings.dailyGoal, hour: now.getHours() };
  const newBadges = [];
  for (const b of BADGES) {
    if (!stats.badges[b.id] && b.test(stats, ctx)) {
      stats.badges[b.id] = today;
      newBadges.push(b.id);
    }
  }
  return { bloomed, newBadges, todayCount: ctx.todayCount };
}

async function complete(state, { credit = true } = {}) {
  const { timer, settings, stats } = state;
  const now = new Date();
  const finished = timer.mode;
  let info = { bloomed: false, newBadges: [], todayCount: 0 };

  if (finished === 'focus') {
    timer.cycle += 1;
    if (credit) info = creditFocus(state, now);
  }
  if (credit) {
    stats.lastCompleted = { at: now.getTime(), mode: finished, ...info };
  }

  timer.mode = nextMode({ ...timer, mode: finished }, settings);
  timer.status = 'idle';
  timer.totalMs = lengthMs(settings, timer.mode);
  timer.remainingMs = timer.totalMs;
  timer.endAt = 0;
  await clearAlarms();
  await save(state);

  if (credit) {
    await notify(state, finished, info);
    if (settings.sound) await chime(finished);
  }
  if (settings.autoStart) await start(state);
  return state;
}

async function notify(state, finished, info) {
  if (!state.settings.notify) return;
  const { stats, settings, timer } = state;
  let title;
  let message;
  if (finished === 'focus') {
    title = info.bloomed ? '🌸 Your plant is in full bloom!' : '🌱 Focus session done';
    const left = Math.max(0, STAGES - stats.plantSessions);
    message = info.bloomed
      ? `It's now in your garden. ${info.todayCount}/${settings.dailyGoal} sessions today.`
      : `Your plant grew. ${left} more to bloom. ${info.todayCount}/${settings.dailyGoal} today, 🔥 ${stats.streak}-day streak.`;
    if (info.newBadges.length) {
      const names = info.newBadges.map((id) => BADGES.find((b) => b.id === id)).map((b) => `${b.icon} ${b.name}`);
      message += ` Badge unlocked: ${names.join(', ')}`;
    }
  } else {
    title = '⏰ Break is over';
    message = 'Back to it. Your plant is waiting for the next session.';
  }
  const nextLabel = MODES[timer.mode].label;
  try {
    await chrome.notifications.create(`fg-${Date.now()}`, {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title,
      message,
      priority: 2,
      buttons: [{ title: `Start ${nextLabel.toLowerCase()}` }]
    });
  } catch (e) {
    console.warn('Notification failed', e);
  }
}

// Sound plays from an offscreen page so it works even when the popup is closed.
async function chime(kind) {
  try {
    if (!chrome.offscreen) return;
    const has = chrome.runtime.getContexts
      ? (await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length > 0
      : false;
    if (!has) {
      await chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['AUDIO_PLAYBACK'],
        justification: 'Play a soft chime when a focus session or break ends'
      });
    }
    await chrome.runtime.sendMessage({ target: 'offscreen', type: 'chime', kind });
  } catch (e) {
    console.warn('Chime failed', e);
  }
}

// If the browser slept through the end time, finish the session now.
async function syncOverdue() {
  const state = await load();
  if (state.timer.status === 'running' && state.timer.endAt <= Date.now()) {
    return complete(state);
  }
  await updateBadge(state.timer);
  return state;
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === END_ALARM) {
    serial(async () => {
      const state = await load();
      if (state.timer.status === 'running') return complete(state);
      return state;
    });
  } else if (alarm.name === TICK_ALARM) {
    serial(syncOverdue);
  }
});

chrome.notifications.onButtonClicked.addListener((id) => {
  serial(async () => start(await load()));
  chrome.notifications.clear(id);
});

chrome.notifications.onClicked.addListener((id) => chrome.notifications.clear(id));

chrome.runtime.onInstalled.addListener(() => {
  serial(async () => {
    const state = await load();
    return save(state);
  });
});

chrome.runtime.onStartup.addListener(() => serial(syncOverdue));

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.target === 'offscreen') return false;
  serial(async () => {
    let state = await load();
    switch (msg.type) {
      case 'start': return start(state);
      case 'pause': return pause(state);
      case 'toggle': return state.timer.status === 'running' ? pause(state) : start(state);
      case 'reset': return reset(state);
      case 'mode': return reset(state, msg.mode);
      case 'skip': return complete(state, { credit: false });
      case 'sync': return syncOverdue();
      case 'settings': {
        state.settings = { ...state.settings, ...msg.settings };
        if (state.timer.status === 'idle') return reset(state);
        return save(state);
      }
      case 'wipe': {
        await chrome.storage.local.clear();
        state = withDefaults({});
        return reset(state);
      }
      default: return state;
    }
  }).then((state) => sendResponse({ ok: true, state }), (err) => sendResponse({ ok: false, error: String(err) }));
  return true;
});
