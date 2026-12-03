// @ts-check
(() => {
'use strict';

/** @typedef {{ name: string, code: string, hex: string, lum: number }} Swatch */
/** @typedef {{ year: number, colors: Swatch[] }} Year */
/**
 * One side of the card and the nodes paintFace() writes to.
 * @typedef {{
 *   el: HTMLDivElement, codes: HTMLElement[], fabs: HTMLElement[], lipB: HTMLElement, shade: HTMLElement, idx: number, tone: number
 * }} Face
 */
/** @typedef {{ k: number, c: number, vmax: number, amax: number }} Spring */

/** @type {Year[]} */
const DATA = /** @type {[number, [string, string, string][]][]} */ ([
  [2000, [['Cerulean', '15-4020', '#9BB7D4']]],
  [2001, [['Fuchsia Rose', '17-2031', '#C74375']]],
  [2002, [['True Red', '19-1664', '#BF1932']]],
  [2003, [['Aqua Sky', '14-4811', '#7BC4C4']]],
  [2004, [['Tigerlily', '17-1456', '#E2583E']]],
  [2005, [['Blue Turquoise', '15-5217', '#53B0AE']]],
  [2006, [['Sand Dollar', '13-1106', '#DECDBE']]],
  [2007, [['Chili Pepper', '19-1557', '#9B1B30']]],
  [2008, [['Blue Iris', '18-3943', '#5A5B9F']]],
  [2009, [['Mimosa', '14-0848', '#F0C05A']]],
  [2010, [['Turquoise', '15-5519', '#45B5AA']]],
  [2011, [['Honeysuckle', '18-2120', '#D94F70']]],
  [2012, [['Tangerine Tango', '17-1463', '#DD4124']]],
  [2013, [['Emerald', '17-5641', '#009473']]],
  [2014, [['Radiant Orchid', '18-3224', '#B163A3']]],
  [2015, [['Marsala', '18-1438', '#955251']]],
  [2016, [['Rose Quartz', '13-1520', '#F7CAC9'], ['Serenity', '15-3919', '#92A8D1']]],
  [2017, [['Greenery', '15-0343', '#88B04B']]],
  [2018, [['Ultra Violet', '18-3838', '#5F4B8B']]],
  [2019, [['Living Coral', '16-1546', '#FF6F61']]],
  [2020, [['Classic Blue', '19-4052', '#0F4C81']]],
  [2021, [['Ultimate Gray', '17-5104', '#939597'], ['Illuminating', '13-0647', '#F5DF4D']]],
  [2022, [['Very Peri', '17-3938', '#6667AB']]],
  [2023, [['Viva Magenta', '18-1750', '#BB2649']]],
  [2024, [['Peach Fuzz', '13-1023', '#FFBE98']]],
  [2025, [['Mocha Mousse', '17-1230', '#A47864']]],
  [2026, [['Cloud Dancer', '11-4201', '#F0EEE9']]],
  [2027, [['Aqua Splash', '14-4812', '#85CED1']]],
]).map(([year, colors]) => ({
  year,
  colors: colors.map(([name, code, hex]) => {
    const n = parseInt(hex.slice(1), 16);
    // sRGB -> linear, for relative luminance
    const lin = [n >> 16 & 255, n >> 8 & 255, n & 255].map(c => {
      const v = c / 255;
      return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
    });
    return { name, code, hex, lum: .2126 * lin[0] + .7152 * lin[1] + .0722 * lin[2] };
  }),
}));
const LAST = DATA.length - 1;
/** @param {Year} d */
const names = d => d.colors.map(c => c.name).join(' & ');
/** @param {Year} d */
const label = d => `${d.year}, ${d.colors.map(c => `${c.name}, PANTONE ${c.code} TCX`).join(' and ')}`;

/** @param {string} id */
const $ = id => /** @type {HTMLElement} */ (document.getElementById(id));
/** @param {number} v */
const clamp = v => Math.max(0, Math.min(LAST, v));
/** Seeded PRNG (mulberry32), so every visit draws the same cut, weave and grain. @param {number} a */
function rng(a) {
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const root = document.documentElement.style;

/* ---------- swatch outline: pinked sides, slightly uneven hand-cut bottom ---------- */
{
  // swatch box in card units ×10: 91% × 85.9% of a 30 × 39.78em card (see .swatch)
  const SW = 273, SH = 342, TEETH = 20, D = 5.6, R = rng(19);
  /** @param {number[]} p */
  const pt = ([x, y]) => `${(x / SW * 100).toFixed(2)}% ${(y / SH * 100).toFixed(2)}%`;
  const yEnd = SH - 5;
  /** @param {number} x0 @param {number} dir @param {boolean} down */
  const zig = (x0, dir, down) => {
    const out = [];
    for (let k = 0; k <= TEETH; k++) {
      const i = down ? k : TEETH - k, y = yEnd * i / TEETH;
      out.push([x0 + (R() - .5) * .2, y]);
      if (k < TEETH) out.push([x0 + dir * (D + (R() - .5) * .5), y + (down ? 1 : -1) * yEnd / TEETH / 2]);
    }
    return out;
  };
  // gentle slope plus small irregular wobble, like scissors on cloth
  const SEG = 16;
  /** @type {number[][]} */
  const bottom = [];
  for (let k = 0; k <= SEG; k++) {
    const x = SW - SW * k / SEG;
    bottom.push([x, Math.min(SH, SH - 1.2 - 2 * (x / SW) + (R() - .5) * 2.4)]);
  }
  const right = zig(SW, -1, true);
  const half = SW * .5;
  const a = [...right, ...bottom, ...zig(0, 1, false)];
  /** y of the bottom edge at x (bottom runs right to left). @param {number} x */
  const yAt = x => {
    for (let i = 1; i < bottom.length; i++) {
      if (bottom[i][0] > x) continue;
      const [x0, y0] = bottom[i - 1], [x1, y1] = bottom[i];
      return y0 + (y1 - y0) * (x0 - x) / (x0 - x1);
    }
    return SH;
  };
  const b = [...right, ...bottom.filter(([x]) => x > half + 2), [half, yAt(half)], ...zig(half, 1, false)];
  root.setProperty('--pink-a', `polygon(${a.map(pt).join(',')})`);
  root.setProperty('--pink-b', `polygon(${b.map(pt).join(',')})`);
}

/* ---------- card outline: die-cut stock, never a ruler-straight line ----------
   Units are px on a 300px-wide card; everything is emitted as % so it scales. */
{
  const CW = 300, CH = CW * 1591 / 1200, R = rng(5), TAU = Math.PI * 2, STEP = 7;
  const C = [[0, 0], [CW, 0], [CW, CH], [0, CH]];
  const rad = C.map(() => .6 + R() * 1.8);                 // each corner a little different
  const sides = C.map((c, i) => {
    const e = C[(i + 1) % 4], len = Math.hypot(e[0] - c[0], e[1] - c[1]);
    const d = [(e[0] - c[0]) / len, (e[1] - c[1]) / len], n = [-d[1], d[0]];
    const f1 = 1 + R() * 1.5, f2 = 4 + R() * 5, p1 = R() * TAU, p2 = R() * TAU, tilt = (R() - .5) * .9;
    const N = Math.ceil(len / STEP);
    // slow drift + a slight tilt + fine fibre noise, pinned to zero at the corners
    const off = Array.from({ length: N + 1 }, (_, k) => {
      const s = k / N;
      return Math.sin(Math.PI * s) * (.4 * Math.sin(f1 * s * TAU + p1) + .16 * Math.sin(f2 * s * TAU + p2) + tilt * (s - .5) + (R() - .5) * .22);
    });
    return { c, d, n, len, N, off };
  });
  /** @param {number[]} p */
  const pct = ([x, y]) => `${(x / CW * 100).toFixed(3)}% ${(y / CH * 100).toFixed(3)}%`;
  /** @param {number} inset */
  const outline = inset => {
    const b = inset + .8;
    /** @type {number[][]} */
    const pts = [];
    sides.forEach((s, i) => {
      const prev = sides[(i + 3) % 4], r = rad[i], r2 = rad[(i + 1) % 4];
      const cx = s.c[0] + (prev.n[0] + s.n[0]) * (b + r), cy = s.c[1] + (prev.n[1] + s.n[1]) * (b + r);
      for (let a = 0; a <= 4; a++) {
        const t = a / 4 * Math.PI / 2, ux = prev.n[0] * Math.cos(t) + s.n[0] * Math.sin(t), uy = prev.n[1] * Math.cos(t) + s.n[1] * Math.sin(t);
        pts.push([cx - ux * r, cy - uy * r]);
      }
      for (let k = 1; k < s.N; k++) {
        const t = k / s.N * s.len;
        if (t <= b + r || t >= s.len - b - r2) continue;
        const o = b + s.off[k];
        pts.push([s.c[0] + s.d[0] * t + s.n[0] * o, s.c[1] + s.d[1] * t + s.n[1] * o]);
      }
    });
    return `polygon(${pts.map(pct).join(',')})`;
  };
  root.setProperty('--cut', outline(0));
  root.setProperty('--cut-in', outline(.75));
  // the fold flap's free edge is cut by hand too
  const FLAP = .12;   // keep in step with --flap in index.html
  const FH = CH * FLAP, fl = ['0% 0%', '100% 0%'];
  for (let k = 0; k <= 24; k++) {
    const s = k / 24, y = FH - .35 - (.22 * Math.sin(s * 9.1 + 1.3) + .12 * Math.sin(s * 23 + .4) + (s - .5) * .35);
    fl.push(`${((1 - s) * 100).toFixed(2)}% ${(y / FH * 100).toFixed(3)}%`);
  }
  root.setProperty('--flap-cut', `polygon(${fl.join(',')})`);
}

/* ---------- procedural cotton weave + paper grain (generated once) ---------- */
const DPR = Math.min(2, devicePixelRatio || 1);
/** @param {HTMLCanvasElement} c @returns {Promise<string>} */
const toURL = c => new Promise((resolve, reject) => c.toBlob(b => b ? resolve(URL.createObjectURL(b)) : reject(new Error('toBlob failed'))));
/**
 * Two tileable alpha textures from one signed field: negative values darken, positive ones lighten.
 * @param {number} S tile size in px
 * @param {(put: (o: number, val: number, kd: number, kl: number) => void) => void} fill
 */
function alphaMaps(S, fill) {
  const dark = new ImageData(S, S), lite = new ImageData(S, S), dd = dark.data, ld = lite.data;
  fill((o, val, kd, kl) => {
    if (val < 0) dd[o + 3] = Math.min(255, -val * kd);
    else { ld[o] = ld[o + 1] = ld[o + 2] = 255; ld[o + 3] = Math.min(255, val * kl); }
  });
  return Promise.all([dark, lite].map(img => {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')).putImageData(img, 0, 0);
    return toURL(c);
  }));
}
async function buildWeave() {
  const S = Math.round(200 * DPR), R = rng(2027), TAU = Math.PI * 2;
  let T = Math.round(200 / 1.75); T += T & 1;
  const spacing = () => {
    const w = Array.from({ length: T }, () => .72 + R() * .56), total = w.reduce((a, b) => a + b);
    const idx = new Uint16Array(S), pos = new Float32Array(S);
    for (let x = 0, t = 0, edge = 0, next = w[0] / total * S; x < S; x++) {
      while (x + .5 > next && t < T - 1) { edge = next; next += w[++t] / total * S; }
      idx[x] = t; pos[x] = Math.abs((x + .5 - edge) / (next - edge) - .5) * 2;
    }
    return /** @type {const} */ ([idx, pos]);
  };
  const [ci, cu] = spacing(), [rj, rv] = spacing();
  const wid = () => Float32Array.from({ length: T }, () => .82 + R() * .16);
  /** @param {number} a */
  const tone = a => Float32Array.from({ length: T }, () => (R() - .5) * a);
  const warpW = wid(), weftW = wid(), warpB = tone(.06), weftB = tone(.1);
  /** @param {number} amp */
  const slubs = amp => {
    const out = new Float32Array(T * S);
    for (let j = 0; j < T; j++) {
      if (R() > .2) continue;
      const f = 9 + (R() * 18 | 0), ph = R() * TAU, a = amp * (.15 + R() * .15);
      for (let x = 0; x < S; x++) out[j * S + x] = a * Math.max(0, Math.sin(f * x / S * TAU + ph)) ** 10;
    }
    return out;
  };
  const sWeft = slubs(1), sWarp = slubs(.4);
  const height = new Float32Array(S * S);
  let sum = 0;
  for (let y = 0; y < S; y++) {
    const j = rj[y], dv = rv[y];
    for (let x = 0; x < S; x++) {
      const i = ci[x], du = cu[x], ww = warpW[i], fw = weftW[j];
      // round thread profiles; the thread on top of this plain-weave crossing sits higher
      const warpH = du < ww ? Math.sqrt(1 - (du / ww) ** 2) : -1;
      const weftH = dv < fw ? Math.sqrt(1 - (dv / fw) ** 2) : -1;
      const warpBase = warpB[i] + sWarp[i * S + y], weftBase = weftB[j] + sWeft[j * S + x];
      const warpOnTop = ((i + j) & 1) === 0;
      let h;
      if (warpOnTop) h = warpH >= 0 ? warpBase + .55 * warpH : weftH >= 0 ? weftBase + .3 * weftH - .05 : -.12;
      else h = weftH >= 0 ? weftBase + .55 * weftH : warpH >= 0 ? warpBase + .3 * warpH - .05 : -.12;
      h += (R() - .5) * .42;
      height[y * S + x] = h; sum += h;
    }
  }
  const mean = sum / height.length;
  const [d, l] = await alphaMaps(S, put => {
    for (let y = 0; y < S; y++) {
      const ym = (y + S - 1) % S * S, yp = (y + 1) % S * S, yr = y * S;
      for (let x = 0; x < S; x++) {
        const xm = (x + S - 1) % S, xp = (x + 1) % S;
        const relief = height[ym + xm] - height[yp + xp] + .5 * (height[yr + xm] - height[yr + xp]);
        put((yr + x) * 4, (height[yr + x] - mean) * .5 + relief * .22, 300, 165);
      }
    }
  });
  root.setProperty('--weave-d', `url(${d})`);
  root.setProperty('--weave-l', `url(${l})`);
}
async function buildGrain() {
  const S = Math.round(140 * DPR), R = rng(7);
  const n = Float32Array.from({ length: S * S }, () => R() - .5);
  const [d, l] = await alphaMaps(S, put => {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      put((y * S + x) * 4, (2 * n[y * S + x] + n[y * S + (x + 1) % S] + n[(y + 1) % S * S + x]) / 4, 34, 60);
    }
  });
  root.setProperty('--grain', `url(${l}), url(${d})`);
}

/* ---------- card faces ---------- */
const card = $('card'), card3d = $('card3d'), footprint = $('footprint'), castEl = $('cast');
const R0 = rng(31);
const OFFS = DATA.map(() => [R0() * 20, R0() * 20, R0() * 20, R0() * 20]);
/** @param {string} cls @returns {Face} */
function makeFace(cls) {
  const el = document.createElement('div');
  el.className = 'face ' + cls;
  el.innerHTML = `<i class="stock"></i><div class="swatch"><i class="lip"></i><i class="fabric"></i><i class="lip b"></i><i class="fabric b"></i></div>` +
    `<i class="flap-sh"></i><div class="flap"><span class="code"></span><span class="code"></span></div><div class="shade"></div>`;
  /** @param {string} sel */
  const all = sel => /** @type {HTMLElement[]} */ ([...el.querySelectorAll(sel)]);
  /** @param {string} sel */
  const one = sel => /** @type {HTMLElement} */ (el.querySelector(sel));
  return {
    el, codes: all('.code'), fabs: all('.fabric'),
    lipB: one('.lip.b'), shade: one('.shade'), idx: -1, tone: 0,
  };
}
const front = makeFace('front'), back = makeFace('back');
card3d.append(back.el, front.el);

/** @param {Face} f @param {number} idx */
function paintFace(f, idx) {
  if (f.idx === idx) return;
  f.idx = idx;
  const d = DATA[idx], o = OFFS[idx];
  f.lipB.hidden = !d.colors[1];
  for (let i = 0; i < 2; i++) {
    const c = d.colors[i], el = f.fabs[i];
    el.hidden = f.codes[i].hidden = !c;
    if (!c) continue;
    f.codes[i].textContent = c.code + ' TCX';
    // pale cloth shows dark speckle more, deep cloth shows highlights more
    el.style.cssText = `--c:${c.hex};--ox:-${o[i * 2].toFixed(2)}em;--oy:-${o[i * 2 + 1].toFixed(2)}em;` +
      `--td:${(1 - .62 * c.lum ** 1.25).toFixed(3)};--tl:${(.55 + .45 * (1 - c.lum)).toFixed(3)}`;
  }
}

/* ---------- timeline ---------- */
const ruler = $('ruler'), ticksEl = $('ticks'), playhead = $('playhead');
const capYear = $('capYear'), capName = $('capName'), endA = $('endA'), endB = $('endB');
const playBtn = $('play'), live = $('live');
const ticks = DATA.map((_, i) => {
  const t = document.createElement('div');
  t.className = 'tick' + (i % 5 === 0 || i === LAST ? ' major' : '');
  ticksEl.append(t);
  return t;
});
endA.addEventListener('click', () => goTo(0));
endB.addEventListener('click', () => goTo(LAST));

const reducedQ = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = reducedQ.matches;
reducedQ.addEventListener('change', e => { reduced = e.matches; });

/* Two springs. The timeline glides across the years; the card makes exactly
   one half-turn to whatever year the timeline is heading for, however far.
   Velocity survives retargeting on both, so nothing ever stalls. */
/** Spring from its response (seconds per undamped cycle) and damping ratio. @param {number} response @param {number} damping @returns {Spring} */
const spring = (response, damping) => {
  const k = (2 * Math.PI / response) ** 2;
  return { k, c: 2 * damping * Math.sqrt(k), vmax: Infinity, amax: Infinity };
};
// Uncapped, so its settle time doesn't depend on distance: 2027 -> 2000 takes as long as 2026 -> 2027.
const SPRING = spring(.4, .9);
// Flips the app starts settle without overshoot; only a flick of the card earns the bounce.
const FLIP_CALM = { k: 150, c: 2 * Math.sqrt(150), vmax: 1e3, amax: 1e5 };
const FLIP_FLUNG = { k: 150, c: 2 * .8 * Math.sqrt(150), vmax: 1e3, amax: 1e5 };
let flipSpring = FLIP_CALM;
const FOLLOW = { k: 650, c: 2 * Math.sqrt(650), vmax: 80, amax: 1e4 };
let position = 0, velocity = 0, target = 0, wheelMode = false;
let rot = 0, rotV = 0, rotTo = 0, cardIdx = -1;   // rot in half-turns; even = front face
let playing = false, holdUntil = 0, direction = 1, current = -1, drawnP = NaN, drawnR = NaN;
let keyNav = false;   // the next caption change came from the keyboard: swap it without the roll
let raf = 0, lastTime = 0, wheelTimer = 0;
/** @type {number | null} */
let wheelStart = null;
/**
 * @type {null | { id: number, el: HTMLElement, startX: number, startY: number, startPosition: number,
 *   lastX: number, lastTime: number, velocity: number, moved: boolean, axis: 'x' | 'y' | null,
 *   base: number, seen: number }}
 */
let drag = null;
const TRACK_INSET = 2;   // keeps the end ticks off the ruler's rounded corners
let trackWidth = 0, cardW = 300, cardH = 398;

/** Damped spring with speed and acceleration caps, sub-stepped at 240 Hz. @param {Spring} s @param {number} x @param {number} v @param {number} to @param {number} dt */
function integrate(s, x, v, to, dt) {
  for (let t = dt; t > 1e-6; t -= 1 / 240) {
    const h = Math.min(t, 1 / 240);
    const a = Math.max(-s.amax, Math.min(s.amax, s.k * (to - x) - s.c * v));
    v = Math.max(-s.vmax, Math.min(s.vmax, v + a * h));
    x += v * h;
  }
  return /** @type {const} */ ([x, v]);
}
/** Rubber-band resistance: follows at rate c at first, never past dim. @param {number} over @param {number} dim @param {number} c */
const rubberband = (over, dim, c) => over * dim * c / (dim + c * over);
/** @param {number} n */
const faceAt = n => (n & 1) ? back : front;
/* reduced motion: instead of turning, the outgoing face fades off the incoming one */
function crossfade() {
  card3d.querySelectorAll('.ghost').forEach(n => n.remove());
  const ghost = /** @type {HTMLElement} */ (faceAt(rot).el.cloneNode(true));
  ghost.className = faceAt(rotTo).el.className + ' ghost';
  ghost.setAttribute('aria-hidden', 'true');
  card3d.append(ghost);
  ghost.animate({ opacity: [1, 0] }, { duration: 150, easing: 'ease-out', fill: 'forwards' }).onfinish = () => ghost.remove();
}
/* Turn toward idx with a single half-turn. If the face that will land is still
   hidden it is simply repainted, so retargeting mid-flip never adds a flip. */
/** @param {number} idx */
function flipTo(idx) {
  cardIdx = idx;
  flipSpring = FLIP_CALM;
  const base = Math.round(rot), seen = faceAt(base).idx;
  if (idx === seen) { rotTo = base; return; }
  rotTo = base + (idx > seen ? 1 : -1);
  paintFace(faceAt(rotTo), idx);
}

function requestFrame() { if (!raf) raf = requestAnimationFrame(frame); }
/** @param {number} now */
function frame(now) {
  raf = 0;
  const dt = lastTime ? Math.min(.04, (now - lastTime) / 1000) : 1 / 60;
  lastTime = now;
  const cardDrag = drag && drag.el === card;
  const resting = position === target && velocity === 0 && rot === rotTo && rotV === 0;
  if (playing && resting) {
    if (!holdUntil) holdUntil = now + 700;
    else if (now >= holdUntil) {
      if (target + direction > LAST || target + direction < 0) direction = -direction;
      holdUntil = 0;
      target += direction;
    }
  }
  if (!cardDrag && Math.round(clamp(target)) !== cardIdx) flipTo(Math.round(clamp(target)));
  if (reduced) {
    if (!drag && rot !== rotTo && rot === Math.round(rot) && rotTo === Math.round(rotTo)) crossfade();
    position = target; velocity = 0; rot = rotTo; rotV = 0;
  } else {
    [position, velocity] = integrate(drag || wheelMode ? FOLLOW : SPRING, position, velocity, target, dt);
    [rot, rotV] = integrate(cardDrag ? FOLLOW : flipSpring, rot, rotV, rotTo, dt);
    if (!drag && Math.abs(target - position) < 3e-4 && Math.abs(velocity) < 3e-3) { position = target; velocity = 0; }
    if (!drag && Math.abs(rotTo - rot) < 5e-4 && Math.abs(rotV) < 5e-3) { rot = rotTo; rotV = 0; }
  }
  render();
  if (playing || position !== target || velocity || rot !== rotTo || rotV) requestFrame();
  else { lastTime = 0; settle(); }
}
/** @param {number} value @param {{ wheel?: boolean, instant?: boolean }} [opts] instant: the playhead jumps, no glide */
function goTo(value, { wheel = false, instant = false } = {}) {
  keyNav = false;
  if (!wheel) cancelWheel();
  setPlaying(false);
  wheelMode = wheel;
  target = clamp(value);
  if (instant) { position = target; velocity = 0; }
  requestFrame();
}

/* key light: upper left, slightly in front */
const LX = -.38, LZ = .925, LY = 2.4;   // LY: light height, sets the cast shadow's length
/** @param {Face} f @param {number} d facing toward the light, -1..1 */
function setShade(f, d) {
  // darker as the face turns away, a touch brighter as it faces the light
  const dark = d < LZ, o = dark ? Math.min(.48, ((LZ - d) / LZ) ** 1.25 * .4) : Math.min(.12, (d - LZ) * 1.6);
  if (f.tone !== (dark ? 1 : 2)) { f.tone = dark ? 1 : 2; f.shade.style.background = dark ? '#000' : '#fff'; }
  f.shade.style.opacity = o.toFixed(3);
}
function render() {
  if (rot !== drawnR) {
    drawnR = rot;
    const deg = -180 * rot, th = deg * Math.PI / 180, sn = Math.sin(th), cs = Math.cos(th);
    card3d.style.transform = `rotateY(${deg.toFixed(3)}deg)`;
    const dF = sn * LX + cs * LZ;
    setShade(front, dF);
    setShade(back, -dF);
    // the bottom edge on the floor runs along (cos, -sin) for rotateY(th)
    footprint.style.transform = `rotate(${(-deg).toFixed(3)}deg)`;
    const ex = cs * cardW / 100, ey = -sn * cardW / 100, sh = cardH / LY / 100;
    castEl.style.transform = `matrix(${ex.toFixed(4)},${ey.toFixed(4)},${(-LX * sh).toFixed(4)},${(-LZ * sh).toFixed(4)},${(-50 * ex).toFixed(2)},${(-50 * ey).toFixed(2)})`;
  }
  if (position !== drawnP) {
    drawnP = position;
    const markerX = TRACK_INSET + clamp(position) / LAST * trackWidth;
    playhead.style.transform = `translateX(${(markerX - 1).toFixed(2)}px)`;
    for (let i = 0; i < ticks.length; i++) {
      const x = TRACK_INSET + i / LAST * trackWidth, dist = (x - markerX) / (trackWidth / LAST * 1.6);
      const prox = Math.exp(-.5 * dist * dist), t = ticks[i].style;
      t.transform = `translateX(${(x - .75).toFixed(2)}px) scaleY(${((8 + prox * 28) / 36).toFixed(4)})`;
      t.opacity = (.45 + prox * .45).toFixed(3);
    }
  }
  if (cardIdx !== current) {
    const dir = current < 0 || keyNav ? 0 : Math.sign(cardIdx - current);
    keyNav = false;
    current = cardIdx;
    const d = DATA[current];
    setCaption(d, dir);
    endA.setAttribute('aria-pressed', String(current === 0));
    endB.setAttribute('aria-pressed', String(current === LAST));
    ruler.setAttribute('aria-valuenow', String(d.year));
    ruler.setAttribute('aria-valuetext', label(d));
    card.setAttribute('aria-label', 'Swatch card: ' + label(d));
  }
}
/* caption: only the digits that change roll (up when moving forward in time, down going back),
   blurring through the move; the name cross-fades through a blur in place */
const CAP_IN_MS = 260, CAP_OUT_MS = 190, CAP_EASE = 'cubic-bezier(.32, .72, 0, 1)';
/** @type {HTMLElement[]} */
const digitSlots = [];
/** @param {HTMLElement} el @param {number} y em offset @param {boolean} entering */
function blurMove(el, y, entering) {
  const off = { transform: `translateY(${y}em)`, opacity: 0, filter: 'blur(2px)' };
  const on = { transform: 'translateY(0)', opacity: 1, filter: 'blur(0)' };
  const a = el.animate(entering ? [off, on] : [on, off], { duration: entering ? CAP_IN_MS : CAP_OUT_MS, easing: CAP_EASE, fill: 'both' });
  if (!entering) a.onfinish = () => el.remove();
}
/**
 * Swap the live layer of a slot: the old one leaves (absolutely, so it overlaps), the new one arrives.
 * @param {HTMLElement} slot @param {string} text @param {number | null} y em to travel, null for no animation
 */
function swapLayer(slot, text, y) {
  const prev = /** @type {HTMLElement | null} */ (slot.querySelector('.cap-live'));
  if (prev && prev.textContent === text) return;
  slot.querySelectorAll('.cap-out').forEach(n => n.remove());
  const next = document.createElement('span');
  next.className = 'cap-live';
  next.textContent = text;
  slot.append(next);
  if (!prev) return;
  prev.className = 'cap-out';
  if (y === null) { prev.remove(); return; }
  blurMove(prev, -y, false);
  blurMove(next, y, true);
}
/** @param {Year} d @param {number} dir -1, 0 (no animation) or 1 */
function setCaption(d, dir) {
  const year = String(d.year);
  while (digitSlots.length < year.length) {
    const s = document.createElement('span');
    s.className = 'cap-slot';
    capYear.append(s);
    digitSlots.push(s);
  }
  const animate = dir !== 0 && !reduced;
  for (let i = 0; i < year.length; i++) swapLayer(digitSlots[i], year[i], animate ? .7 * dir : null);
  swapLayer(capName, names(d), animate ? 0 : null);
}

function settle() {
  wheelMode = false;
  if (playing || target !== Math.round(target)) return;
  const d = DATA[target];
  live.textContent = label(d);
  try { history.replaceState(null, '', '#' + d.year); } catch (_) {}
}

/** @param {boolean} on */
function setPlaying(on) {
  keyNav = false;
  if (on === playing) return;
  playing = on;
  holdUntil = 0;
  playBtn.setAttribute('aria-pressed', String(on));
  playBtn.setAttribute('aria-label', on ? 'Pause the timeline' : 'Play through the timeline from 2000 to 2027');
  if (on) { cancelWheel(); target = Math.round(target); requestFrame(); }
}
playBtn.addEventListener('click', () => setPlaying(!playing));
function cancelWheel() { clearTimeout(wheelTimer); wheelTimer = 0; wheelStart = null; }

/* pointer: the ruler scrubs absolutely, the card flips relative to its width */
/** @param {PointerEvent} e */
function pointerDown(e) {
  if (e.button !== 0 || !e.isPrimary) return;
  setPlaying(false);
  cancelWheel();
  const el = /** @type {HTMLElement} */ (e.currentTarget);
  const startPosition = el === ruler ? (e.clientX - ruler.getBoundingClientRect().left - TRACK_INSET) / trackWidth * LAST : position;
  const base = Math.round(rot);
  drag = { id: e.pointerId, el, startX: e.clientX, startY: e.clientY, startPosition,
    lastX: e.clientX, lastTime: performance.now(), velocity: 0, moved: false,
    axis: e.pointerType === 'touch' ? null : 'x',
    base, seen: faceAt(base).idx };   // base/seen are only read for card drags
  el.setPointerCapture(e.pointerId);
  el.classList.add('dragging');
  if (el === ruler && e.pointerType !== 'touch') {
    ruler.setAttribute('data-pointer-focus', '');
    ruler.focus({ preventScroll: true });
    target = clamp(startPosition);
    requestFrame();
  }
}
/** @param {PointerEvent} e */
function pointerMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
  if (drag.axis === null && Math.hypot(dx, dy) > 5) drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
  if (drag.axis !== 'x') return;
  if (Math.abs(dx) > 3) drag.moved = true;
  if (!drag.moved) return;
  if (drag.el === ruler) target = clamp(drag.startPosition + dx / trackWidth * LAST);
  else {
    // smoothed px/ms, for the fling on release
    const now = performance.now();
    drag.velocity += ((e.clientX - drag.lastX) / Math.max(8, now - drag.lastTime) - drag.velocity) * .45;
    drag.lastX = e.clientX; drag.lastTime = now;
    // the finger turns the card; never more than one half-turn, rubbery past the ends
    const span = cardW * .9;
    let p = -dx / span;
    const nb = drag.seen + Math.sign(p);
    // past either end: resistance that grows with the pull, topping out near 36°
    if (nb < 0 || nb > LAST) p = Math.sign(p) * rubberband(Math.abs(dx), span * .2, .2) / span;
    else if (p) paintFace(faceAt(drag.base + 1), nb);
    p = Math.max(-1, Math.min(1, p));
    rotTo = drag.base + p;
    target = clamp(drag.seen + p);
  }
  requestFrame();
}
/** @param {PointerEvent} e @param {boolean} canceled */
function endDrag(e, canceled) {
  if (!drag || e.pointerId !== drag.id) return;
  const st = drag;
  drag = null;
  st.el.classList.remove('dragging');
  if (st.el === card && (canceled || st.axis === 'y' || st.moved)) {
    let fling = 0;
    if (st.moved && !canceled && st.axis !== 'y') {
      // where the turn would end up if the finger's recent speed carried on for ~90 ms
      const recent = performance.now() - st.lastTime < 100;
      fling = rotTo - st.base - (recent ? st.velocity * 90 / (cardW * .9) : 0);
    }
    const dir = Math.abs(fling) > .5 ? Math.sign(fling) : 0, idx = st.seen + dir;
    const ok = dir && idx >= 0 && idx <= LAST;
    rotTo = st.base + (ok ? dir : 0);
    cardIdx = ok ? idx : st.seen;
    flipSpring = FLIP_FLUNG;
    goTo(cardIdx);
    return;
  }
  if (canceled || st.axis === 'y') { goTo(Math.round(target)); return; }
  if (st.moved) {
    goTo(Math.round(clamp(target)));
  } else if (st.el === ruler) {
    goTo(Math.round(clamp(st.startPosition)));
  } else {
    const n = Math.round(target) + (e.shiftKey ? -1 : 1);
    goTo(n > LAST ? 0 : n < 0 ? LAST : n);
  }
}
for (const el of [ruler, card]) {
  el.addEventListener('pointerdown', pointerDown);
  el.addEventListener('pointermove', pointerMove);
  el.addEventListener('pointerup', e => endDrag(e, false));
  el.addEventListener('pointercancel', e => endDrag(e, true));
  el.addEventListener('wheel', /** @param {WheelEvent} e */ e => {
    if (e.ctrlKey || e.metaKey || drag) return;
    const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const delta = raw * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    if (!delta || (target <= 0 && delta < 0) || (target >= LAST && delta > 0)) return;
    e.preventDefault();
    if (wheelStart === null) wheelStart = target;
    goTo(target + delta / 240, { wheel: true });
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      const from = wheelStart ?? target;
      const start = Math.round(from), travel = target - from;
      let end = Math.round(target);
      if (end === start && Math.abs(travel) > .02) end = start + Math.sign(travel);
      cancelWheel();
      goTo(end);
    }, 160);
  }, { passive: false });
}

document.addEventListener('keydown', e => {
  if (e.key === 'Tab') ruler.removeAttribute('data-pointer-focus');
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const horizontal = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
  if (!horizontal && e.target !== ruler && e.target !== document.body) return;
  /** @type {number | undefined} */
  let next;
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.round(target) + 1;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.round(target) - 1;
  if (e.key === 'Home') next = 0;
  if (e.key === 'End') next = LAST;
  if (next !== undefined) { e.preventDefault(); goTo(next, { instant: true }); keyNav = true; }
  if (e.key === ' ') { e.preventDefault(); setPlaying(!playing); }
});

function resize() {
  trackWidth = ruler.getBoundingClientRect().width - TRACK_INSET * 2;
  cardW = card.getBoundingClientRect().width || 300;
  cardH = cardW * 1591 / 1200;
  card3d.style.setProperty('--t', `${Math.max(1.5, cardW * .006).toFixed(2)}px`);
  drawnP = drawnR = NaN;
  render();
}
const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(ruler);
resizeObserver.observe(card);
document.addEventListener('visibilitychange', () => { if (document.hidden) { setPlaying(false); lastTime = 0; } });
addEventListener('hashchange', () => {
  const i = DATA.findIndex(d => '#' + d.year === location.hash);
  if (i >= 0 && i !== Math.round(target)) goTo(i);
});

/* boot: open on the linked year, otherwise on the newest color */
const linked = DATA.findIndex(d => '#' + d.year === location.hash);
position = target = linked >= 0 ? linked : LAST;
paintFace(front, target);
cardIdx = target;
resize();
// show the card once its textures exist; if they fail it still shows, just plainer
Promise.all([buildWeave(), buildGrain()]).catch(() => {}).then(() => requestAnimationFrame(() => {
  $('app').classList.add('ready');
}));
})();
