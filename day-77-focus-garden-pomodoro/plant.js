/* SVG plant that grows through 7 stages (seed to full bloom). */
(function (root) {
  const STEM_PCT = [0, 16, 36, 56, 76, 100, 100];
  const LEAVES = [
    { s: 1, x: 59, y: 98, k: 0.55 },
    { s: 2, x: 61, y: 84, k: 0.8 },
    { s: 3, x: 61, y: 70, k: 0.95 },
    { s: 4, x: 59.5, y: 52, k: 0.8 }
  ];
  let uid = 0;

  function leafPair(l) {
    const leaf = 'M0 0 C 6 -11, 20 -13, 27 -7 C 19 2, 7 4, 0 0Z';
    const vein = 'M1 -1 C 9 -5, 16 -7, 23 -7';
    return `
      <g class="leaf" data-s="${l.s}" transform="translate(${l.x} ${l.y})">
        <g class="grow" style="--k:${l.k}"><path d="${leaf}" fill="url(#lf${uid})"/><path d="${vein}" class="vein"/></g>
        <g transform="scale(-1 1)"><g class="grow g2" style="--k:${l.k}"><path d="${leaf}" fill="url(#lf${uid})" transform="rotate(8)"/><path d="${vein}" class="vein" transform="rotate(8)"/></g></g>
      </g>`;
  }

  function petals(hue) {
    let out = '';
    for (let i = 0; i < 8; i++) {
      out += `<ellipse cx="0" cy="-10" rx="5.2" ry="10.5" transform="rotate(${i * 45})" fill="url(#pt${uid})"/>`;
    }
    return out;
  }

  function svg(stage, hue = 330, opts = {}) {
    uid += 1;
    const cls = opts.mini ? 'plant mini' : 'plant';
    return `
<svg class="${cls}" viewBox="0 0 120 150" data-stage="${stage}" aria-label="Plant stage ${stage}">
  <defs>
    <linearGradient id="pot${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#a78bfa"/><stop offset="100%" stop-color="#6d28d9"/>
    </linearGradient>
    <linearGradient id="rim${uid}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#c4b5fd"/><stop offset="100%" stop-color="#8b5cf6"/>
    </linearGradient>
    <linearGradient id="lf${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6ee7b7"/><stop offset="100%" stop-color="#059669"/>
    </linearGradient>
    <radialGradient id="pt${uid}" cx="50%" cy="80%" r="80%">
      <stop offset="0%" stop-color="hsl(${hue} 95% 85%)"/><stop offset="100%" stop-color="hsl(${hue} 85% 58%)"/>
    </radialGradient>
  </defs>
  <ellipse cx="60" cy="147" rx="30" ry="3" class="shadow"/>
  <g class="sway">
    <path class="stem" pathLength="100" d="M60 108 C 57 92, 64 78, 60 64 S 57 44, 60 30"/>
    ${LEAVES.map(leafPair).join('')}
    <g class="bud" data-s="5" transform="translate(60 30)"><g class="grow" style="--k:1">
      <ellipse cx="0" cy="-6" rx="6" ry="9" fill="url(#pt${uid})"/>
      <path d="M-6 -2 C -4 4, 4 4, 6 -2 C 3 1, -3 1, -6 -2Z" fill="url(#lf${uid})"/>
    </g></g>
    <g class="flower" data-s="6" transform="translate(60 30)"><g class="grow spin" style="--k:1">
      ${petals(hue)}
      <circle r="6.5" fill="#fde68a"/><circle r="3.2" fill="#f59e0b"/>
    </g></g>
  </g>
  <rect x="28" y="103" width="64" height="11" rx="4" fill="url(#rim${uid})"/>
  <ellipse cx="60" cy="105.5" rx="27" ry="3.2" fill="#3b2a1f"/>
  <g class="seed" data-s0="1"><ellipse cx="60" cy="104.5" rx="4.5" ry="3" fill="#a16207"/><ellipse cx="58.8" cy="103.6" rx="1.3" ry=".8" fill="#fde68a" opacity=".7"/></g>
  <path d="M33 114 H87 L81 143 Q80 146 77 146 H43 Q40 146 39 143 Z" fill="url(#pot${uid})"/>
  <path d="M40 118 L44 140" stroke="#ffffff" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/>
  <g class="sparkles" data-s="6">
    <path d="M22 40 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z"/>
    <path d="M96 22 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5z"/>
    <path d="M100 70 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2z"/>
  </g>
</svg>`;
  }

  // Show the parts for a stage. `partial` (0..1) stretches the stem toward the next stage
  // while a focus session is running, so the plant visibly grows as you work.
  function setGrowth(el, stage, partial = 0) {
    if (!el) return;
    el.dataset.stage = stage;
    el.querySelectorAll('[data-s]').forEach((n) => {
      const s = Number(n.dataset.s);
      const on = s === 5 ? stage === 5 : stage >= s;
      n.classList.toggle('on', on);
    });
    const seed = el.querySelector('.seed');
    if (seed) seed.classList.toggle('on', stage === 0);
    const a = STEM_PCT[stage];
    const b = STEM_PCT[Math.min(stage + 1, STEM_PCT.length - 1)];
    const pct = a + (b - a) * Math.max(0, Math.min(1, partial));
    const stem = el.querySelector('.stem');
    if (stem) stem.style.strokeDashoffset = String(100 - pct);
  }

  root.FGPlant = { svg, setGrowth };
})(window);
