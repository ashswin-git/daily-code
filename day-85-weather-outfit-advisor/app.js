/* Weather & Outfit Advisor — app logic (vanilla JS, no build step) */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const body = document.body;

  /* ---------------- Storage (chrome.storage.local with localStorage fallback) ---------------- */
  const hasChromeStorage = typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
  const store = {
    async get(keys) {
      if (hasChromeStorage) return chrome.storage.local.get(keys);
      const out = {};
      keys.forEach((k) => {
        try { const v = localStorage.getItem("woa_" + k); if (v !== null) out[k] = JSON.parse(v); } catch (_) {}
      });
      return out;
    },
    async set(obj) {
      if (hasChromeStorage) return chrome.storage.local.set(obj);
      Object.entries(obj).forEach(([k, v]) => { try { localStorage.setItem("woa_" + k, JSON.stringify(v)); } catch (_) {} });
    },
  };

  /* ---------------- Presets & demo data ---------------- */
  const PRESETS = [
    { name: "New Delhi", country: "India", lat: 28.6139, lon: 77.209 },
    { name: "Mumbai", country: "India", lat: 19.076, lon: 72.8777 },
    { name: "Bengaluru", country: "India", lat: 12.9716, lon: 77.5946 },
    { name: "Jaipur", country: "India", lat: 26.9124, lon: 75.7873 },
    { name: "Kolkata", country: "India", lat: 22.5726, lon: 88.3639 },
    { name: "London", country: "United Kingdom", lat: 51.5072, lon: -0.1276 },
    { name: "Tokyo", country: "Japan", lat: 35.6762, lon: 139.6503 },
  ];

  function demoWeather(place) {
    const hours = [];
    const base = new Date(); base.setMinutes(0, 0, 0);
    const codes = [1, 2, 2, 3, 2, 1];
    const pops = [10, 15, 20, 25, 20, 15];
    for (let i = 1; i <= 6; i++) {
      const t = new Date(base.getTime() + i * 3600e3);
      const hh = String(t.getHours()).padStart(2, "0");
      hours.push({ time: "0000-00-00T" + hh + ":00", temp: 29 + Math.sin(i / 2) * 2, code: codes[i - 1], pop: pops[i - 1], isDay: t.getHours() >= 6 && t.getHours() < 18 ? 1 : 0 });
    }
    const now = new Date();
    return {
      demo: true, place,
      temp: 29.4, feels: 32.1, humidity: 58, wind: 11.2, uv: 6.4, code: 1, isDay: now.getHours() >= 6 && now.getHours() < 18 ? 1 : 0, precip: 0,
      pop: 15, hi: 33.2, lo: 22.8, hours, time: "",
    };
  }

  /* ---------------- State ---------------- */
  const state = {
    unit: "C",
    theme: "light",
    vibe: "college",
    roast: false,
    place: PRESETS[0],
    favourite: null,
    weather: null,
    checked: {},
  };

  /* ---------------- Weather code helpers ---------------- */
  const WMO = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Rime fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
    56: "Freezing drizzle", 57: "Freezing drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
    66: "Freezing rain", 67: "Freezing rain", 71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
    80: "Light showers", 81: "Showers", 82: "Violent showers", 85: "Snow showers", 86: "Heavy snow showers",
    95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with heavy hail",
  };
  const codeText = (c) => WMO[c] || "Unknown";
  const isRain = (c) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82);
  const isSnow = (c) => (c >= 71 && c <= 77) || c === 85 || c === 86;
  const isStorm = (c) => c >= 95;
  const isFog = (c) => c === 45 || c === 48;

  function themeFor(code, isDay) {
    if (isStorm(code)) return "stormy";
    if (isSnow(code)) return "snowy";
    if (isRain(code)) return "rainy";
    if (!isDay) return "night";
    if (code === 0 || code === 1) return "sunny";
    return "cloudy";
  }

  /* ---------------- Animated SVG weather icons ---------------- */
  const SUN_GRAD = '<radialGradient id="sg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff4b0"/><stop offset=".55" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff9f1c"/></radialGradient>';
  const CLOUD_GRAD = '<linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfdcf2"/></linearGradient>';
  const CLOUD_DARK = '<linearGradient id="cd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8e0ee"/><stop offset="1" stop-color="#8c9bb8"/></linearGradient>';
  const MOON_GRAD = '<radialGradient id="mg" cx="35%" cy="35%" r="75%"><stop offset="0" stop-color="#fffbe6"/><stop offset="1" stop-color="#e8d48b"/></radialGradient>';

  function sun(cx, cy, r, rays = true) {
    let out = "";
    if (rays) {
      out += '<g class="sun-rays" style="transform-origin:' + cx + 'px ' + cy + 'px">';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const x1 = cx + Math.cos(a) * (r + 5), y1 = cy + Math.sin(a) * (r + 5);
        const x2 = cx + Math.cos(a) * (r + 12), y2 = cy + Math.sin(a) * (r + 12);
        out += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#ffcf3f" stroke-width="3.4" stroke-linecap="round"/>';
      }
      out += "</g>";
    }
    out += '<circle class="sun-core" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#sg)" style="transform-origin:' + cx + 'px ' + cy + 'px"/>';
    return out;
  }
  function moon(cx, cy, r) {
    return '<g class="moon" style="transform-origin:' + cx + 'px ' + cy + 'px"><path d="M' + (cx + r * 0.35) + ' ' + (cy - r) + ' A' + r + ' ' + r + ' 0 1 0 ' + (cx + r * 0.95) + ' ' + (cy + r * 0.45) + ' A' + (r * 0.8) + ' ' + (r * 0.8) + ' 0 0 1 ' + (cx + r * 0.35) + ' ' + (cy - r) + 'Z" fill="url(#mg)"/></g>';
  }
  function stars(list) {
    return list.map(([x, y, s], i) => '<path class="star s' + ((i % 3) + 1) + '" d="M' + x + ' ' + (y - s) + ' L' + (x + s * 0.28) + ' ' + (y - s * 0.28) + ' L' + (x + s) + ' ' + y + ' L' + (x + s * 0.28) + ' ' + (y + s * 0.28) + ' L' + x + ' ' + (y + s) + ' L' + (x - s * 0.28) + ' ' + (y + s * 0.28) + ' L' + (x - s) + ' ' + y + ' L' + (x - s * 0.28) + ' ' + (y - s * 0.28) + 'Z" fill="#fff7cc"/>').join("");
  }
  function cloud(dx, dy, scale, cls, fill) {
    return '<g class="' + cls + '" transform="translate(' + dx + ' ' + dy + ') scale(' + scale + ')"><path d="M25 62 Q12 62 12 50 Q12 39 23 38 Q25 24 40 24 Q53 24 57 35 Q60 32 66 32 Q80 32 80 45 Q90 46 90 54 Q90 62 80 62 Z" fill="' + fill + '"/></g>';
  }
  function drops(xs, y, color = "#6fc3ff") {
    return xs.map((x, i) => '<line class="drop d' + ((i % 5) + 1) + '" x1="' + x + '" y1="' + y + '" x2="' + (x - 3) + '" y2="' + (y + 8) + '" stroke="' + color + '" stroke-width="3" stroke-linecap="round"/>').join("");
  }
  function flakes(list, y) {
    return list.map((x, i) => '<g class="flake f' + ((i % 5) + 1) + '"><circle cx="' + x + '" cy="' + y + '" r="2.6" fill="#fff"/><circle cx="' + x + '" cy="' + y + '" r="4.4" fill="#fff" opacity=".25"/></g>').join("");
  }

  function weatherSVG(code, isDay) {
    const defs = "<defs>" + SUN_GRAD + CLOUD_GRAD + CLOUD_DARK + MOON_GRAD + "</defs>";
    let art = "";
    const night = !isDay;
    if (isStorm(code)) {
      art = cloud(6, -6, 1, "cloud-b", "url(#cd)") + cloud(0, 2, 1.05, "cloud-a", "url(#cd)") +
        '<path class="bolt" d="M52 58 L42 76 L51 76 L46 92 L64 70 L54 70 L60 58 Z" fill="#ffe066" stroke="#ffb703" stroke-width="1.2" stroke-linejoin="round"/>' +
        drops([30, 76], 66);
    } else if (isSnow(code)) {
      art = (night ? moon(70, 26, 13) : "") + cloud(0, -6, 1.05, "cloud-a", "url(#cg)") + flakes([30, 44, 58, 72, 50], 66);
    } else if (isRain(code)) {
      art = night ? moon(72, 24, 12) : sun(30, 26, 12, false);
      art += cloud(4, -8, 1, "cloud-b", "url(#cg)") + cloud(-2, 0, 1.04, "cloud-a", "url(#cg)") + drops([28, 40, 52, 64, 76], 66);
    } else if (isFog(code)) {
      art = (night ? moon(70, 24, 12) : sun(32, 24, 12)) + cloud(0, -10, 1.02, "cloud-a", "url(#cg)") +
        [70, 79, 88].map((y, i) => '<line class="fog-line" x1="' + (18 + i * 4) + '" y1="' + y + '" x2="' + (86 - i * 5) + '" y2="' + y + '" stroke="#e9eef8" stroke-width="4" stroke-linecap="round" opacity=".85"/>').join("");
    } else if (code === 3) {
      art = cloud(8, -14, 0.9, "cloud-b", "url(#cd)") + cloud(-4, -2, 1.08, "cloud-a", "url(#cg)");
    } else if (code === 2) {
      art = night ? moon(36, 32, 18) + stars([[70, 14, 4], [84, 34, 3]]) : sun(38, 34, 18);
      art += cloud(10, 4, 0.95, "cloud-a", "url(#cg)");
    } else if (night) {
      art = stars([[22, 22, 5], [78, 18, 4], [84, 62, 3.5], [18, 70, 3]]) + moon(52, 46, 24);
      if (code === 1) art += cloud(14, 18, 0.75, "cloud-a", "url(#cg)");
    } else {
      art = sun(50, 46, 22);
      if (code === 1) art += cloud(16, 20, 0.72, "cloud-a", "url(#cg)");
    }
    return '<svg viewBox="0 0 100 92" xmlns="http://www.w3.org/2000/svg">' + defs + art + "</svg>";
  }

  /* ---------------- Units ---------------- */
  const toUnit = (c) => (state.unit === "F" ? c * 9 / 5 + 32 : c);
  const tShort = (c) => Math.round(toUnit(c)) + "°";

  /* ---------------- Animated numbers ---------------- */
  let tempAnim = null, shownTemp = null;
  function countUp(el, from, to, fmt, ms = 900) {
    const start = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    function frame(now) {
      const p = Math.min(1, (now - start) / ms);
      el.textContent = fmt(from + (to - from) * ease(p));
      if (p < 1) tempAnim = requestAnimationFrame(frame);
    }
    if (tempAnim) cancelAnimationFrame(tempAnim);
    tempAnim = requestAnimationFrame(frame);
    setTimeout(() => { el.textContent = fmt(to); }, ms + 120);
  }

  function setRing(circle, r, pct) {
    const c = 2 * Math.PI * r;
    circle.style.strokeDasharray = String(c);
    circle.style.strokeDashoffset = String(c * (1 - Math.max(0, Math.min(1, pct))));
  }

  /* ---------------- Comfort score ---------------- */
  function comfortScore(w) {
    let s = 100;
    const f = w.feels;
    if (f > 24) s -= (f - 24) * 3.2; else if (f < 18) s -= (18 - f) * 3.4;
    if (w.humidity > 70) s -= (w.humidity - 70) * 0.35;
    if (w.wind > 25) s -= (w.wind - 25) * 0.8;
    s -= w.pop * 0.3;
    if (isStorm(w.code)) s -= 15;
    if (w.uv >= 8 && w.isDay) s -= 6;
    return Math.round(Math.max(5, Math.min(100, s)));
  }

  /* ---------------- Outfit advisor ---------------- */
  const OUTFITS = {
    college: {
      hot:  { top: "Cotton oversized tee", bottom: "Light chinos / joggers", shoes: "Breathable sneakers", layer: "None, stay breezy" },
      warm: { top: "Graphic tee / polo", bottom: "Jeans or chinos", shoes: "Canvas sneakers", layer: "Skip the layer" },
      mild: { top: "Full-sleeve tee / shirt", bottom: "Jeans", shoes: "Sneakers", layer: "Light hoodie in bag" },
      cool: { top: "Hoodie over a tee", bottom: "Jeans", shoes: "Sneakers", layer: "Denim / bomber jacket" },
      cold: { top: "Sweatshirt + thermal", bottom: "Warm jeans", shoes: "Closed sneakers", layer: "Puffer jacket + beanie" },
    },
    formal: {
      hot:  { top: "Linen / light cotton shirt", bottom: "Light formal trousers", shoes: "Leather loafers", layer: "No blazer needed" },
      warm: { top: "Oxford cotton shirt", bottom: "Tailored chinos", shoes: "Loafers / derby shoes", layer: "Optional light blazer" },
      mild: { top: "Formal shirt", bottom: "Formal trousers", shoes: "Oxford shoes", layer: "Blazer" },
      cool: { top: "Shirt + fine-knit sweater", bottom: "Wool-blend trousers", shoes: "Leather shoes", layer: "Wool blazer / overcoat" },
      cold: { top: "Shirt + turtleneck", bottom: "Wool trousers", shoes: "Leather boots", layer: "Long wool overcoat + scarf" },
    },
    sporty: {
      hot:  { top: "Dry-fit tank / tee", bottom: "Running shorts", shoes: "Mesh running shoes", layer: "None" },
      warm: { top: "Moisture-wicking tee", bottom: "Track pants / shorts", shoes: "Training shoes", layer: "None" },
      mild: { top: "Performance tee", bottom: "Joggers", shoes: "Running shoes", layer: "Light zip-up" },
      cool: { top: "Long-sleeve base layer", bottom: "Track pants", shoes: "Running shoes", layer: "Windbreaker" },
      cold: { top: "Thermal + fleece", bottom: "Fleece joggers", shoes: "Cushioned trainers", layer: "Insulated running jacket" },
    },
  };

  function band(feels) {
    if (feels >= 30) return "hot";
    if (feels >= 24) return "warm";
    if (feels >= 17) return "mild";
    if (feels >= 9) return "cool";
    return "cold";
  }

  function outfitFor(w, vibe) {
    const b = band(w.feels);
    const o = { ...OUTFITS[vibe][b] };
    const wet = isRain(w.code) || isStorm(w.code) || w.pop >= 50;
    const snow = isSnow(w.code);
    const notes = [];
    if (snow) {
      o.shoes = vibe === "formal" ? "Waterproof leather boots" : "Insulated waterproof boots";
      o.layer = "Heavy insulated coat";
      notes.push("Snow on the ground: waterproof, grippy footwear is a must.");
    } else if (wet) {
      o.shoes = vibe === "formal" ? "Water-resistant leather shoes" : "Water-resistant sneakers";
      if (b === "hot" || b === "warm") o.layer = vibe === "sporty" ? "Packable rain shell" : "Light raincoat / poncho";
      else o.layer = "Waterproof jacket with hood";
      notes.push(Math.round(w.pop) + "% rain chance: quick-dry fabrics and covered shoes.");
    }
    if (w.wind >= 28 && !wet) {
      o.layer = b === "hot" || b === "warm" ? "Light windcheater" : "Windproof jacket";
      notes.push("Windy at " + Math.round(w.wind) + " km/h: pick a fitted outer layer.");
    }
    if (w.uv >= 6 && w.isDay && (b === "hot" || b === "warm")) {
      notes.push("UV " + w.uv.toFixed(1) + ": light colours and a cap help.");
    }
    if (!notes.length) {
      notes.push({
        hot: "Hot day: go breathable, loose and light-coloured.",
        warm: "Pleasant and warm: easy, relaxed layers.",
        mild: "Mild weather: comfy all day, keep a light layer handy.",
        cool: "Cool air: layer up, especially for evenings.",
        cold: "Cold out: trap warmth with layers and cover extremities.",
      }[b]);
    }
    return { items: o, band: b, note: notes.join(" ") };
  }

  const O_ICONS = {
    top: '<svg viewBox="0 0 24 24"><path d="M8.5 3.5 4 5.5 2.5 9.5l3 1.2V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-9.3l3-1.2L20 5.5l-4.5-2a3.5 3.5 0 0 1-7 0Z" fill="#7cc4ff" stroke="#2b5fa8" stroke-width="1.2" stroke-linejoin="round"/></svg>',
    bottom: '<svg viewBox="0 0 24 24"><path d="M6.5 3h11l.8 18h-4.6L12 11l-1.7 10H5.7Z" fill="#5b6fb5" stroke="#2d3a6e" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.5 6h11" stroke="#ffd166" stroke-width="1.2"/></svg>',
    shoes: '<svg viewBox="0 0 24 24"><path d="M2.5 15.5c0-1 .5-3.5 1.3-5.3.3-.7 1.2-.7 1.6-.1l1.3 1.8c.8 1 2 1.2 3.1.6l1.4-.8 2.6 2.2c1.3 1 3 1.6 4.7 1.8l2.3.3c1 .1 1.7 1 1.7 2V19a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1Z" fill="#ff8f6b" stroke="#a8432a" stroke-width="1.2" stroke-linejoin="round"/><path d="m9 14 1.8 1.2M11 12.6l1.8 1.2" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></svg>',
    layer: '<svg viewBox="0 0 24 24"><path d="M8 3.5 3.5 6 2.5 12l2.5.5V21h14v-8.5l2.5-.5L20.5 6 16 3.5c-.6 1.6-2.2 2.5-4 2.5S8.6 5.1 8 3.5Z" fill="#9b7bff" stroke="#4d3599" stroke-width="1.2" stroke-linejoin="round"/><path d="M12 6v15" stroke="#e6dcff" stroke-width="1.3"/></svg>',
  };

  /* ---------------- Carry checklist ---------------- */
  function carryFor(w) {
    const items = [{ id: "phone", icon: "📱", name: "Phone & charger" }];
    const wet = isRain(w.code) || isStorm(w.code) || w.pop >= 40;
    if (wet) items.push({ id: "umbrella", icon: "☂️", name: "Umbrella" });
    if (w.isDay && w.uv >= 3) items.push({ id: "sunscreen", icon: "🧴", name: "Sunscreen" });
    if (w.isDay && (w.uv >= 3 || w.code <= 1)) items.push({ id: "sunglasses", icon: "🕶️", name: "Sunglasses" });
    if (w.uv >= 6 && w.isDay) items.push({ id: "cap", icon: "🧢", name: "Cap / hat" });
    items.push({ id: "water", icon: "🚰", name: "Water bottle" });
    if (w.feels < 20 || w.wind >= 25 || (!w.isDay && w.feels < 23)) items.push({ id: "jacket", icon: "🧥", name: w.feels < 10 ? "Warm jacket" : "Light jacket" });
    if (w.feels < 12) items.push({ id: "lipbalm", icon: "💄", name: "Lip balm" });
    if (w.feels < 8) items.push({ id: "gloves", icon: "🧤", name: "Gloves" });
    if (w.humidity >= 75 && w.temp >= 26) items.push({ id: "hanky", icon: "🧻", name: "Handkerchief" });
    if (isFog(w.code)) items.push({ id: "mask", icon: "😷", name: "Face mask" });
    if (isSnow(w.code)) items.push({ id: "ziplock", icon: "🛍️", name: "Waterproof bag" });
    if (!w.isDay) items.push({ id: "reflect", icon: "🔦", name: "Reflective band" });
    items.push({ id: "id", icon: "🪪", name: "ID card" });
    return items;
  }

  /* ---------------- Tips & roasts ---------------- */
  function tipKey(w) {
    if (isStorm(w.code)) return "storm";
    if (isSnow(w.code)) return "snow";
    if (isRain(w.code) || w.pop >= 50) return "rain";
    if (isFog(w.code)) return "fog";
    if (w.feels >= 35) return "scorch";
    if (w.feels >= 29) return "hot";
    if (w.feels <= 8) return "cold";
    if (w.feels <= 16) return "cool";
    if (!w.isDay) return "night";
    return "nice";
  }
  const PRO_TIPS = {
    storm: "Thunderstorms nearby: stay indoors if you can, avoid open fields and keep your phone charged.",
    snow: "Snow means slippery paths. Wear insulated, grippy boots and keep your hands warm.",
    rain: "Rain is likely. Carry an umbrella, wear quick-dry clothes and protect your bag and phone.",
    fog: "Low visibility from fog. Wear light or reflective colours and leave a little earlier.",
    scorch: "Extreme heat: drink water often, wear loose cotton and avoid direct sun from noon to 3 PM.",
    hot: "Warm day ahead. Choose breathable fabrics, carry water and apply sunscreen before stepping out.",
    cold: "It's cold. Dress in layers, cover your ears and hands, and keep a warm drink in mind.",
    cool: "Cool and crisp. A light jacket or hoodie will keep you comfortable through the day.",
    night: "Evening is here. Check the hourly strip for temperature drops before you head out.",
    nice: "Great weather today. Dress comfortably and enjoy being outside.",
  };
  function roastFor(w) {
    const t = Math.round(w.temp);
    const feels = Math.round(w.feels);
    const R = {
      storm: ["Bijli chamak rahi hai ⚡ Ghar pe raho, hero banne ki zarurat nahi.", "Thunderstorm mode on. Nature ka DJ set chal raha hai, andar raho."],
      snow: ["Snow aa gayi! Ab Olaf banna hai ya bas thand se kaampna hai? ☃️", t + "°C aur snow. Aaj blanket se breakup possible nahi hai."],
      rain: ["Baarish aa rahi hai ☔ Chhata le jao, warna free mein shower ho jayega.", "Rain chance " + Math.round(w.pop) + "%. Umbrella bhool gaye toh aaj 'washed out' look literal ho jayega."],
      fog: ["Itna fog hai ki attendance bhi present nahi dikhegi 🌫️", "Fog itna hai ki aage wala banda bhi cliffhanger lag raha hai."],
      scorch: [t + "°C hai bhai, sunscreen lagao warna tandoori ban jaoge 🔥", "Feels like " + feels + "°C! Bahar mat jao, warna momo ki tarah steam ho jaoge."],
      hot: [t + "°C! AC dhoondo, warna pasine se hi shower ho jayega 🥵", "Garmi mein black hoodie? Bhai, fashion ke liye jaan doge kya?"],
      cold: [t + "°C hai, sweater nikaalo. Thand mein attitude nahi chalta 🥶", "Itni thand mein shorts pehen ke nikle toh log tumhe cool nahi, confused bolenge."],
      cool: [t + "°C, halki thand. Hoodie ka season officially shuru 😎", "Mausam thoda cool hai, bilkul tumhare Monday morning jaisa."],
      night: ["Raat ho gayi, " + t + "°C. Ab Netflix aur blanket, bahar ka plan cancel 🌙", "Night mode on. Outfit bhi dark, mood bhi dark."],
      nice: [t + "°C, perfect mausam! Aaj toh assignment bhi outdoor kar lo 😌", "Mausam ekdum mast hai. Bahana dhoondna band karo aur bahar niklo."],
    };
    const arr = R[tipKey(w)];
    const seed = Math.floor(w.temp) + Math.round(w.humidity) + new Date().getDate();
    return arr[Math.abs(seed) % arr.length];
  }

  /* ---------------- API ---------------- */
  async function fetchJSON(url, ms = 9000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally { clearTimeout(t); }
  }

  async function fetchWeather(place) {
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + place.lat + "&longitude=" + place.lon +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,uv_index" +
      "&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
      "&forecast_days=2&timezone=auto";
    const d = await fetchJSON(url);
    const c = d.current;
    const times = d.hourly.time;
    let idx = times.findIndex((t) => t >= c.time.slice(0, 13) + ":00");
    if (idx < 0) idx = 0;
    const hours = [];
    for (let i = idx; i < Math.min(times.length, idx + 7); i++) {
      hours.push({ time: times[i], temp: d.hourly.temperature_2m[i], code: d.hourly.weather_code[i], pop: d.hourly.precipitation_probability[i] ?? 0, isDay: d.hourly.is_day[i] });
    }
    const nextPops = hours.slice(0, 4).map((h) => h.pop);
    return {
      demo: false, place,
      temp: c.temperature_2m, feels: c.apparent_temperature, humidity: c.relative_humidity_2m,
      wind: c.wind_speed_10m, uv: c.uv_index ?? 0, code: c.weather_code, isDay: c.is_day, precip: c.precipitation,
      pop: Math.max(0, ...nextPops),
      hi: d.daily.temperature_2m_max[0], lo: d.daily.temperature_2m_min[0],
      hours: hours.slice(1, 7), time: c.time,
    };
  }

  async function geocode(q) {
    const d = await fetchJSON("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(q) + "&count=6&language=en&format=json");
    return (d.results || []).map((r) => ({ name: r.name, country: r.country || "", admin: r.admin1 || "", lat: r.latitude, lon: r.longitude }));
  }

  /* ---------------- Rendering ---------------- */
  let lastTheme = "";
  function applyWeatherTheme(theme) {
    if (theme === lastTheme) return;
    lastTheme = theme;
    body.dataset.weather = theme;
    startParticles(theme);
  }

  function renderChips() {
    const box = $("chips");
    box.innerHTML = "";
    PRESETS.forEach((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (state.place.name === p.name ? " active" : "");
      b.textContent = p.name;
      b.dataset.city = p.name;
      b.addEventListener("click", () => loadPlace(p));
      box.appendChild(b);
    });
  }

  function setStatus(msg) {
    const s = $("status");
    s.hidden = !msg;
    s.textContent = msg || "";
  }

  function render() {
    const w = state.weather;
    if (!w) return;
    const p = w.place;
    $("placeName").textContent = p.country && p.country !== "India" ? p.name + ", " + p.country : p.name;
    $("favBtn").classList.toggle("on", !!state.favourite && state.favourite.name === p.name && Math.abs(state.favourite.lat - p.lat) < 0.01);

    applyWeatherTheme(themeFor(w.code, w.isDay));

    const target = toUnit(w.temp);
    countUp($("tempVal"), shownTemp === null ? 0 : shownTemp, target, (v) => String(Math.round(v)));
    shownTemp = target;
    $("condText").textContent = codeText(w.code) + (w.isDay ? "" : " · Night");
    $("feelsLike").textContent = "Feels " + tShort(w.feels);
    $("hiLo").textContent = "H " + tShort(w.hi) + "  L " + tShort(w.lo);
    $("weatherIcon").innerHTML = weatherSVG(w.code, w.isDay);

    const cs = comfortScore(w);
    $("comfortVal").textContent = cs;
    setRing($("comfortArc"), 27, cs / 100);
    $("comfortArc").style.stroke = cs >= 75 ? "#6ef0b0" : cs >= 50 ? "#ffd166" : "#ff7a7a";

    $("humidity").textContent = Math.round(w.humidity) + "%";
    $("wind").textContent = String(Math.round(w.wind));
    $("uv").textContent = String(Math.round(w.uv * 10) / 10);
    $("rain").textContent = Math.round(w.pop) + "%";

    const hb = $("hourly");
    hb.innerHTML = "";
    w.hours.forEach((h) => {
      const el = document.createElement("div");
      el.className = "hour";
      const hh = parseInt(h.time.slice(11, 13), 10);
      const label = ((hh + 11) % 12) + 1 + (hh < 12 ? "am" : "pm");
      el.innerHTML = '<span class="h">' + label + '</span><span class="ico">' + weatherSVG(h.code, h.isDay) + '</span><span class="t">' + tShort(h.temp) + '</span><span class="p">' + (h.pop >= 10 ? "💧" + Math.round(h.pop) + "%" : "") + "</span>";
      hb.appendChild(el);
    });
    $("updatedAt").textContent = w.demo ? "demo data" : (w.time ? "updated " + w.time.slice(11, 16) : "");

    renderOutfit();
    renderCarry();
    renderTip();
    renderChips();
  }

  let currentOutfit = null;
  function renderOutfit() {
    const w = state.weather;
    if (!w) return;
    const { items, note } = outfitFor(w, state.vibe);
    currentOutfit = items;
    const labels = { top: "Top", bottom: "Bottom", shoes: "Footwear", layer: "Layer" };
    $("outfit").innerHTML = ["top", "bottom", "shoes", "layer"].map((k, i) =>
      '<div class="o-item" style="animation-delay:' + (i * 0.05) + 's"><span class="o-ico">' + O_ICONS[k] + '</span><span class="o-txt"><small>' + labels[k] + "</small><b>" + items[k] + "</b></span></div>").join("");
    $("outfitNote").textContent = note;
    const names = { college: "College / Casual", formal: "Formal / Office", sporty: "Sporty / Gym" };
    $("outfitHint").textContent = names[state.vibe];
  }

  let carryItems = [];
  function renderCarry() {
    carryItems = carryFor(state.weather);
    const ul = $("carry");
    ul.innerHTML = "";
    carryItems.forEach((it, i) => {
      const li = document.createElement("li");
      li.className = "c-item" + (state.checked[it.id] ? " done" : "");
      li.dataset.id = it.id;
      li.style.animationDelay = (i * 0.03) + "s";
      li.setAttribute("role", "checkbox");
      li.setAttribute("aria-checked", state.checked[it.id] ? "true" : "false");
      li.innerHTML = '<span class="c-box"><svg viewBox="0 0 16 16"><path d="M3 8.5 6.5 12 13 4.5"/></svg></span><span class="c-ico">' + it.icon + '</span><span class="c-name">' + it.name + "</span>";
      li.addEventListener("click", () => {
        state.checked[it.id] = !state.checked[it.id];
        li.classList.toggle("done", !!state.checked[it.id]);
        li.setAttribute("aria-checked", state.checked[it.id] ? "true" : "false");
        updateReady();
        store.set({ checked: state.checked });
      });
      ul.appendChild(li);
    });
    updateReady();
  }
  function updateReady() {
    const total = carryItems.length;
    const done = carryItems.filter((i) => state.checked[i.id]).length;
    $("readyTxt").textContent = done + "/" + total;
    setRing($("readyArc"), 16, total ? done / total : 0);
    const badge = $("readyBadge");
    const full = total > 0 && done === total;
    badge.classList.toggle("full", full);
    badge.textContent = full ? "✅ All packed! You're ready to go." : done === 0 ? "🎒 Tap items as you pack them" : (total - done) + " more to pack…";
  }

  function renderTip() {
    const w = state.weather;
    if (!w) return;
    $("tipTitle").textContent = state.roast ? "Desi roast" : "Pro tip";
    const el = $("tipText");
    el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
    el.textContent = state.roast ? roastFor(w) : PRO_TIPS[tipKey(w)];
    el.closest(".tip-card").classList.toggle("roast", state.roast);
  }

  /* ---------------- Loading ---------------- */
  let loadSeq = 0;
  async function loadPlace(place) {
    const seq = ++loadSeq;
    state.place = place;
    $("results").hidden = true;
    body.classList.add("loading");
    renderChips();
    try {
      const w = await fetchWeather(place);
      if (seq !== loadSeq) return;
      state.weather = w;
      setStatus("");
    } catch (e) {
      if (seq !== loadSeq) return;
      state.weather = demoWeather(place);
      setStatus("⚠️ Couldn't reach Open-Meteo. Showing demo weather.");
    }
    body.classList.remove("loading");
    shownTemp = null;
    render();
    store.set({ lastPlace: place });
  }

  /* ---------------- Search ---------------- */
  let searchTimer = null, searchResults = [], activeIdx = -1;
  const escapeHTML = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  function showResults(list, noneMsg) {
    const ul = $("results");
    ul.innerHTML = "";
    searchResults = list; activeIdx = -1;
    if (!list.length) {
      const li = document.createElement("li");
      li.className = "none"; li.textContent = noneMsg || "No cities found";
      ul.appendChild(li);
    }
    list.forEach((r) => {
      const li = document.createElement("li");
      const sub = [r.admin, r.country].filter(Boolean).join(", ");
      li.innerHTML = "<span>" + escapeHTML(r.name) + "</span><small>" + escapeHTML(sub) + "</small>";
      li.addEventListener("click", () => { $("searchInput").value = ""; ul.hidden = true; loadPlace(r); });
      ul.appendChild(li);
    });
    ul.hidden = false;
  }

  $("searchInput").addEventListener("input", (e) => {
    const q = e.target.value.trim();
    clearTimeout(searchTimer);
    if (q.length < 2) { $("results").hidden = true; return; }
    searchTimer = setTimeout(async () => {
      try { showResults(await geocode(q)); }
      catch (_) { showResults([], "Search unavailable offline"); }
    }, 280);
  });
  $("searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (searchResults.length) { const r = searchResults[Math.max(0, activeIdx)]; $("searchInput").value = ""; $("results").hidden = true; loadPlace(r); }
  });
  $("searchInput").addEventListener("keydown", (e) => {
    if ($("results").hidden || !searchResults.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx = (activeIdx + (e.key === "ArrowDown" ? 1 : -1) + searchResults.length) % searchResults.length;
      [...$("results").children].forEach((li, i) => li.classList.toggle("active", i === activeIdx));
    }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".search-wrap")) $("results").hidden = true; });

  /* ---------------- Location ---------------- */
  $("locBtn").addEventListener("click", () => {
    const btn = $("locBtn");
    if (!navigator.geolocation) { setStatus("Location isn't supported here. Pick a city instead."); return; }
    btn.classList.add("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        btn.classList.remove("loading");
        loadPlace({ name: "My Location", country: "", lat: +pos.coords.latitude.toFixed(4), lon: +pos.coords.longitude.toFixed(4) });
      },
      () => {
        btn.classList.remove("loading");
        setStatus("📍 Location unavailable or denied. Showing your current city instead.");
      },
      { timeout: 8000, maximumAge: 600000 }
    );
  });

  /* ---------------- Favourite ---------------- */
  $("favBtn").addEventListener("click", () => {
    const p = state.place;
    const isFav = state.favourite && state.favourite.name === p.name && Math.abs(state.favourite.lat - p.lat) < 0.01;
    state.favourite = isFav ? null : { ...p };
    store.set({ favourite: state.favourite });
    $("favBtn").classList.add("pop");
    setTimeout(() => $("favBtn").classList.remove("pop"), 500);
    render();
  });

  /* ---------------- Toggles ---------------- */
  function setUnit(u) {
    state.unit = u;
    $("unitC").classList.toggle("active", u === "C");
    $("unitF").classList.toggle("active", u === "F");
    store.set({ unit: u });
    render();
  }
  $("unitC").addEventListener("click", () => setUnit("C"));
  $("unitF").addEventListener("click", () => setUnit("F"));

  function setTheme(t) { state.theme = t; body.dataset.theme = t; store.set({ theme: t }); }
  $("themeBtn").addEventListener("click", () => setTheme(state.theme === "dark" ? "light" : "dark"));

  document.querySelectorAll(".vibe-seg .seg-btn").forEach((b) => {
    b.addEventListener("click", () => {
      state.vibe = b.dataset.vibe;
      document.querySelectorAll(".vibe-seg .seg-btn").forEach((x) => x.classList.toggle("active", x === b));
      store.set({ vibe: state.vibe });
      renderOutfit();
    });
  });

  $("roastToggle").addEventListener("change", (e) => { state.roast = e.target.checked; store.set({ roast: state.roast }); renderTip(); });

  /* ---------------- Particles ---------------- */
  const canvas = $("particles");
  const ctx = canvas.getContext("2d");
  let particles = [], pTheme = "sunny", rafId = null;
  function resizeCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, window.innerWidth) * dpr; canvas.height = Math.max(1, window.innerHeight) * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resizeCanvas);
  function startParticles(theme) {
    pTheme = theme;
    resizeCanvas();
    const W = window.innerWidth || 400, H = window.innerHeight || 600;
    const n = theme === "rainy" || theme === "stormy" ? 70 : theme === "snowy" ? 55 : theme === "night" ? 60 : 26;
    particles = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2 + 0.6,
      vy: Math.random() * 1 + 0.3, a: Math.random() * 0.6 + 0.2, ph: Math.random() * Math.PI * 2,
      len: Math.random() * 10 + 8,
    }));
    if (!rafId) tick();
  }
  let flash = 0;
  function tick() {
    rafId = requestAnimationFrame(tick);
    const W = window.innerWidth, H = window.innerHeight;
    ctx.clearRect(0, 0, W, H);
    const t = performance.now() / 1000;
    if (pTheme === "stormy" && Math.random() < 0.006) flash = 0.3;
    if (flash > 0) { ctx.fillStyle = "rgba(220,220,255," + flash + ")"; ctx.fillRect(0, 0, W, H); flash -= 0.03; }
    particles.forEach((p) => {
      if (pTheme === "rainy" || pTheme === "stormy") {
        p.y += p.len * 0.55 + 4; p.x -= 1.2;
        ctx.strokeStyle = "rgba(190,225,255," + (p.a * 0.7) + ")"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 2.5, p.y + p.len); ctx.stroke();
        if (p.y > H) { p.y = -20; p.x = Math.random() * (W + 40); }
      } else if (pTheme === "snowy") {
        p.y += p.vy * 0.9; p.x += Math.sin(t + p.ph) * 0.4;
        ctx.fillStyle = "rgba(255,255,255," + (p.a * 0.6 + 0.35) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 0.8, 0, Math.PI * 2); ctx.fill();
        if (p.y > H) { p.y = -5; p.x = Math.random() * W; }
      } else if (pTheme === "night") {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + p.ph));
        ctx.fillStyle = "rgba(255,250,220," + (tw * 0.9) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.8, 0, Math.PI * 2); ctx.fill();
      } else {
        p.y -= p.vy * 0.35; p.x += Math.sin(t * 0.6 + p.ph) * 0.25;
        const col = pTheme === "sunny" ? "255,236,170" : "255,255,255";
        ctx.fillStyle = "rgba(" + col + "," + (p.a * 0.55) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.4, 0, Math.PI * 2); ctx.fill();
        if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
      }
    });
  }

  /* ---------------- Share card (Canvas PNG) ---------------- */
  const CARD_BG = {
    sunny: ["#1e6fe0", "#45b6f0", "#ffb15c"], cloudy: ["#4b6584", "#6f86a6", "#a9b8cc"], rainy: ["#1b2a4e", "#2f4f7c", "#4a7ba7"],
    stormy: ["#14132b", "#2b2552", "#4a3f7a"], snowy: ["#5f8fc4", "#8fb5dd", "#d6e6f7"], night: ["#070b24", "#141a45", "#2c2a6b"],
  };

  function svgToImage(svg) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function wrapText(c, text, x, y, maxW, lh, maxLines = 3) {
    const words = text.split(" "); let line = ""; const lines = [];
    words.forEach((wd) => { const test = line ? line + " " + wd : wd; if (c.measureText(test).width > maxW && line) { lines.push(line); line = wd; } else line = test; });
    if (line) lines.push(line);
    lines.slice(0, maxLines).forEach((l, i) => c.fillText(l, x, y + i * lh));
    return Math.min(lines.length, maxLines);
  }

  async function buildCard() {
    const w = state.weather;
    const cv = $("cardCanvas");
    const c = cv.getContext("2d");
    const W = cv.width, H = cv.height;
    const theme = themeFor(w.code, w.isDay);
    const [a, b, d] = CARD_BG[theme];
    const g = c.createLinearGradient(0, 0, W * 0.6, H);
    g.addColorStop(0, a); g.addColorStop(0.55, b); g.addColorStop(1, d);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(255,255,255,0.08)";
    c.beginPath(); c.arc(W - 80, 120, 260, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(60, H - 60, 220, 0, Math.PI * 2); c.fill();
    if (theme === "night") { c.fillStyle = "rgba(255,250,220,.8)"; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc((i * 97) % W, (i * 53) % 500, (i % 3) + 1.5, 0, Math.PI * 2); c.fill(); } }

    const F = (wt, s) => wt + " " + s + "px Poppins, system-ui, sans-serif";
    try { await document.fonts.load(F(700, 40)); } catch (_) {}
    c.textAlign = "left";

    const logo = new Image(); logo.src = "icons/icon128.png";
    await new Promise((r) => { logo.onload = r; logo.onerror = r; });
    try { c.drawImage(logo, 70, 64, 84, 84); } catch (_) {}
    c.fillStyle = "#fff"; c.font = F(700, 40);
    c.fillText("Weather & Outfit Advisor", 174, 104);
    c.font = F(500, 26); c.fillStyle = "rgba(255,255,255,.8)";
    c.fillText(new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }), 174, 142);

    c.fillStyle = "rgba(255,255,255,0.16)"; roundRect(c, 60, 190, W - 120, 330, 44); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.3)"; c.lineWidth = 2; c.stroke();
    const p = w.place;
    c.fillStyle = "#fff"; c.font = F(600, 44);
    c.fillText(p.country && p.country !== "India" ? p.name + ", " + p.country : p.name, 110, 270);
    c.font = F(700, 170); c.fillText(Math.round(toUnit(w.temp)) + "°" + state.unit, 104, 440);
    c.font = F(600, 36); c.fillText(codeText(w.code), 110, 492);
    c.font = F(500, 28); c.fillStyle = "rgba(255,255,255,.85)";
    c.fillText("Feels " + tShort(w.feels) + "   ·   Rain " + Math.round(w.pop) + "%   ·   UV " + Math.round(w.uv), 430, 492);

    const icon = await svgToImage(weatherSVG(w.code, w.isDay));
    c.fillStyle = "rgba(255,255,255,0.18)"; c.beginPath(); c.arc(850, 350, 135, 0, Math.PI * 2); c.fill();
    if (icon) c.drawImage(icon, 715, 215, 270, 250);

    c.fillStyle = "rgba(255,255,255,0.14)"; roundRect(c, 60, 550, W - 120, 360, 44); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.28)"; c.stroke();
    const vibeName = { college: "College / Casual", formal: "Formal / Office", sporty: "Sporty / Gym" }[state.vibe];
    c.fillStyle = "#fff"; c.font = F(700, 40); c.fillText("Today's outfit", 110, 620);
    c.font = F(600, 26); const vw = c.measureText(vibeName).width + 40;
    c.fillStyle = "#ffd166"; roundRect(c, W - 110 - vw, 586, vw, 46, 23); c.fill();
    c.fillStyle = "#1b2240"; c.fillText(vibeName, W - 110 - vw + 20, 618);
    const o = currentOutfit || outfitFor(w, state.vibe).items;
    const rows = [["👕", "Top", o.top], ["👖", "Bottom", o.bottom], ["👟", "Footwear", o.shoes], ["🧥", "Layer", o.layer]];
    rows.forEach((r, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 110 + col * 440, y = 690 + row * 110;
      c.font = F(500, 52); c.fillText(r[0], x, y + 14);
      c.fillStyle = "rgba(255,255,255,.75)"; c.font = F(600, 24); c.fillText(r[1].toUpperCase(), x + 76, y - 18);
      c.fillStyle = "#fff"; c.font = F(600, 31);
      wrapText(c, r[2], x + 76, y + 20, 350, 36, 2);
    });

    c.fillStyle = "rgba(255,255,255,0.14)"; roundRect(c, 60, 940, W - 120, 190, 44); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.28)"; c.stroke();
    c.fillStyle = "#fff"; c.font = F(700, 38); c.fillText("🎒 What to carry", 110, 1000);
    c.font = F(500, 29);
    wrapText(c, carryItems.map((i) => (i.icon + " " + i.name).replace(/ /g, "\u00a0")).join("    "), 110, 1054, W - 220, 42, 2);

    c.fillStyle = state.roast ? "rgba(255, 122, 80, 0.32)" : "rgba(255,255,255,0.14)";
    roundRect(c, 60, 1160, W - 120, 120, 36); c.fill();
    c.fillStyle = "#fff"; c.font = F(500, 29);
    wrapText(c, (state.roast ? "🔥 " : "💡 ") + (state.roast ? roastFor(w) : PRO_TIPS[tipKey(w)]), 100, 1210, W - 200, 38, 2);

    c.font = F(500, 22); c.fillStyle = "rgba(255,255,255,.7)"; c.textAlign = "center";
    c.fillText("Live weather by Open-Meteo · Day 85 of #100DaysOfCode", W / 2, 1322);
    c.textAlign = "left";
    return cv.toDataURL("image/png");
  }

  $("shareBtn").addEventListener("click", async () => {
    if (!state.weather) return;
    const url = await buildCard();
    $("cardPreview").src = url;
    $("downloadLink").href = url;
    $("downloadLink").download = "outfit-card-" + state.weather.place.name.toLowerCase().replace(/\s+/g, "-") + ".png";
    $("shareModal").hidden = false;
  });
  $("closeModal").addEventListener("click", () => { $("shareModal").hidden = true; });
  $("shareModal").addEventListener("click", (e) => { if (e.target === $("shareModal")) $("shareModal").hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("shareModal").hidden = true; });

  window.__woa = { state, buildCard, themeFor, outfitFor, carryFor, loadPlace };

  /* ---------------- Init ---------------- */
  (async function init() {
    const saved = await store.get(["unit", "theme", "vibe", "roast", "favourite", "lastPlace", "checked"]);
    if (saved.unit) state.unit = saved.unit;
    state.theme = saved.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    if (saved.vibe) state.vibe = saved.vibe;
    state.roast = !!saved.roast;
    state.favourite = saved.favourite || null;
    state.checked = saved.checked || {};
    body.dataset.theme = state.theme;
    $("unitC").classList.toggle("active", state.unit === "C");
    $("unitF").classList.toggle("active", state.unit === "F");
    $("roastToggle").checked = state.roast;
    document.querySelectorAll(".vibe-seg .seg-btn").forEach((x) => x.classList.toggle("active", x.dataset.vibe === state.vibe));
    startParticles("sunny");
    const start = state.favourite || saved.lastPlace || PRESETS[0];
    loadPlace(start);
  })();
})();
