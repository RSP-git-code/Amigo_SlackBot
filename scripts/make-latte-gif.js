// Draws "Take a break": a drip coffee maker on a dark midnight-blue background brewing into a clear mug that fills up,
// then steam, sparkles and a pop-in "You've earned it". Pure Node + the bundled ffmpeg (no downloads, nothing third-party).
// Run: node scripts/make-latte-gif.js   ->  assets/latte.gif   (optional: ONLY=48,72 to write preview PNGs of those frames)
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), { spawnSync } = require('child_process');
const ffmpeg = require('ffmpeg-static');
const D = 960, S = 720, OUT = 540, FPS = 20, FRAMES = 96, SCALE = D / S;
const A = path.join(__dirname, '..', 'assets');

// ---------- tiny PNG reader for the text sprites (8-bit RGBA / RGB, non-interlaced) ----------
function readPng(file) {
  const b = fs.readFileSync(file); let p = 8, w, h, ct; const idat = [];
  while (p < b.length) { const len = b.readUInt32BE(p), t = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } if (t === 'IDAT') idat.push(d); p += 12 + len; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(w * h * 4), stride = w * bpp; let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) { const a = i >= bpp ? line[i - bpp] : 0, u = prev[i], c = i >= bpp ? prev[i - bpp] : 0; let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1; else if (f === 4) { const pp = a + u - c, pa = Math.abs(pp - a), pb = Math.abs(pp - u), pc = Math.abs(pp - c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? u : c); }
      line[i] = v & 255; }
    for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; px[o] = line[x * bpp]; px[o + 1] = line[x * bpp + 1]; px[o + 2] = line[x * bpp + 2]; px[o + 3] = bpp === 4 ? line[x * bpp + 3] : 255; }
    prev = line;
  }
  return { w, h, px };
}
const SPR = { break: readPng(path.join(A, 'text-break.png')), earned: readPng(path.join(A, 'text-earned.png')) };
function sample(spr, u, v) { // bilinear RGBA, returns [r,g,b,a(0..1)]
  if (u < 0 || v < 0 || u >= spr.w - 1 || v >= spr.h - 1) return null;
  const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, g = (x, y, c) => spr.px[(y * spr.w + x) * 4 + c];
  const o = [0, 0, 0, 0]; for (let c = 0; c < 4; c++) o[c] = (g(x0, y0, c) * (1 - fx) + g(x0 + 1, y0, c) * fx) * (1 - fy) + (g(x0, y0 + 1, c) * (1 - fx) + g(x0 + 1, y0 + 1, c) * fx) * fy;
  o[3] /= 255; return o;
}

// ---------- helpers ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const easeOutBack = t => { t = clamp(t); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3), easeInOut = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const AA = 2.2; // anti-alias width in design units
// paint colour `col` over c with coverage from signed distance d (negative = inside)
function paint(c, col, d, alpha = 1, aa = AA) { const k = clamp(0.5 - d / aa) * alpha; if (k <= 0) return c; return [mix(c[0], col[0], k), mix(c[1], col[1], k), mix(c[2], col[2], k)]; }
const sdCircle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
const sdCapsule = (x, y, ax, ay, bx, by, r) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, h = clamp((px * dx + py * dy) / (dx * dx + dy * dy)); return Math.hypot(px - dx * h, py - dy * h) - r; };
const sdEllipse = (x, y, cx, cy, rx, ry) => (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
const sdRBox = (x, y, cx, cy, hw, hh, r) => { const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
const rot = (x, y, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c + dy * s, cy - dx * s + dy * c]; };


const COL = { bgA: hex('#1D2748'), bgB: hex('#0A0E1C'), table: hex('#323A5E'), tableD: hex('#1E2440'), bodyL: hex('#6A75B0'), bodyD: hex('#363E6E'), col: hex('#3B4470'), colL: hex('#59639A'), dark: hex('#2A3158'),
  glass: hex('#FFFFFF'), cof0: hex('#6B4529'), cof1: hex('#2F190D'), crema: hex('#A8703F'), water: hex('#4F86E0'), amber: hex('#FFB34D'), cream: hex('#FFF4E2'), ink: hex('#0A0E1C'), gold: hex('#FFD66B') };

const CX = 480, CY = 560, MX = 550, MTOP = 520, MBOT = 800, MHW = 110;
const BREW0 = 16, BREW1 = 72, FULL = 196;
const lvl = f => easeInOut((f - BREW0 - 4) / (BREW1 - BREW0 - 4));
const surfaceY = f => MBOT - 6 - FULL * lvl(f);
const rgb = c => c;

function renderPixel(X, Y, f) {
  const x = X * SCALE, y = Y * SCALE;
  const bd = Math.hypot(x - 480, y - 440) / 700; let c = [mix(COL.bgA[0], COL.bgB[0], bd * bd), mix(COL.bgA[1], COL.bgB[1], bd * bd), mix(COL.bgA[2], COL.bgB[2], bd * bd)];
  c = paint(c, [61, 82, 213], sdCircle(x, y, 120, 120, 170), 0.2, 80); c = paint(c, [255, 157, 77], sdCircle(x, y, 860, 880, 200), 0.1, 90);
  const s = easeOutBack(f / 11);
  if (s > 0.02) {
    const sx = CX + (x - CX) / s, sy = CY + (y - CY) / s;
    // warm glow once brewing
    c = paint(c, [255, 170, 90], sdCircle(sx, sy, MX, 640, 300), 0.22 * ss(BREW0, BREW0 + 20, f), 160);
    // table
    c = paint(c, COL.tableD, sdRBox(sx, sy + 10, 480, 826, 400, 26, 12), 0.5, 30);
    c = paint(c, COL.table, sdRBox(sx, sy, 480, 826, 400, 26, 12)); c = paint(c, [160, 180, 255], Math.abs(sdRBox(sx, sy, 480, 826, 400, 26, 12) + 0) - 1.5, 0.25, 3);
    c = paint(c, [0, 0, 0], sdEllipse(sx, sy, MX + 6, 802, 130, 12), 0.5, 18);
    // column + head
    const col = sdRBox(sx, sy, 250, 510, 50, 290, 16); c = paint(c, COL.col, col); c = paint(c, COL.colL, sdRBox(sx, sy, 218, 510, 4, 270, 3), 0.6, 3);
    const hd = sdRBox(sx, sy, 430, 300, 215, 80, 34); c = paint(c, [0, 0, 0], sdRBox(sx, sy + 12, 430, 300, 215, 80, 34), 0.35, 26);
    const g = clamp((sy - 220) / 160); c = paint(c, [mix(COL.bodyL[0], COL.bodyD[0], g), mix(COL.bodyL[1], COL.bodyD[1], g), mix(COL.bodyL[2], COL.bodyD[2], g)], hd);
    c = paint(c, [255, 255, 255], Math.abs(sdRBox(sx, sy, 430, 300, 215, 80, 34) + 3) - 1.5, 0.18, 3);
    // water window (drains as it brews)
    const wn = sdRBox(sx, sy, 320, 295, 70, 42, 12); c = paint(c, [10, 14, 28], wn, 0.6); c = paint(c, [255, 255, 255], Math.abs(wn + 2) - 2.2, 0.6, 2.5);
    const wtop = mix(262, 322, easeInOut((f - BREW0 - 4) / (BREW1 - BREW0 - 4)));
    if (sy > wtop && wn < -4) c = paint(c, COL.water, -2, 0.95, 2);
    // button + light
    c = paint(c, COL.dark, sdRBox(sx, sy, 480, 300, 48, 24, 24)); c = paint(c, [207, 214, 255], sdCircle(sx, sy, 480, 300, 7), 0.8, 2);
    const on = ss(14, 20, f); c = paint(c, on > 0 ? [255, 170, 70] : [91, 99, 144], sdCircle(sx, sy, 610, 262, 9) , 1, 2); c = paint(c, COL.amber, sdCircle(sx, sy, 610, 262, 9), on, 2); c = paint(c, [255, 170, 70], sdCircle(sx, sy, 610, 262, 24), 0.35 * on, 22);
    // nozzle
    c = paint(c, COL.dark, sdRBox(sx, sy, MX, 394, 28, 14, 9));
    // mug handle, glass body, coffee
    const hOut = sdRBox(sx, sy, 668, 650, 62, 74, 46), hIn = sdRBox(sx, sy, 672, 650, 30, 40, 24);
    c = paint(c, COL.glass, Math.max(hOut, -hIn, MX + MHW - 4 - sx), 0.92);
    const mug = sdRBox(sx, sy, MX, (MTOP + MBOT) / 2 + 20, MHW, (MBOT - MTOP) / 2 + 20, 44); // taller box, top clipped at MTOP
    const inMug = Math.max(mug, MTOP - sy), innerD = Math.max(mug + 7, MTOP - sy);
    c = paint(c, COL.glass, inMug, 0.16);
    const sY = surfaceY(f);
    if (lvl(f) > 0.001 && innerD < 0.5) { const k = ss(0, 1, (sy - sY) / (MBOT - sY)); const cc = [mix(COL.cof0[0], COL.cof1[0], k), mix(COL.cof0[1], COL.cof1[1], k), mix(COL.cof0[2], COL.cof1[2], k)];
      if (sy >= sY) c = paint(c, cc, innerD, 1, 2); const wob = Math.sin(f * 0.9) * 1.5; c = paint(c, COL.crema, sdEllipse(sx, sy, MX, sY + wob, MHW - 10, 8), 0.9, 2.5); }
    c = paint(c, COL.glass, Math.max(Math.abs(mug + 3.5) - 3.5, MTOP - sy), 0.95, 2.4);
    c = paint(c, [255, 255, 255], sdRBox(sx, sy, MX - 78, 640, 7, 90, 7), 0.5, 3);
    // stream from the nozzle into the mug
    if (f >= BREW0 && f < BREW1 + 6) {
      const bottom = mix(408, Math.min(sY, 780), easeOut((f - BREW0) / 4)), top = mix(408, bottom, easeOut((f - BREW1) / 5));
      if (bottom - top > 1) { const sw = Math.sin(f * 1.7 + sy * 0.03) * 0.8; c = paint(c, [58, 33, 19], sdCapsule(sx, sy, MX + sw, top, MX + sw, bottom, 6.5), 1, 2.2); c = paint(c, [120, 80, 48], sdCapsule(sx, sy, MX - 2 + sw, top, MX - 2 + sw, bottom, 2), 0.8, 2); }
    }
    // steam over the mug
    if (f >= 52) for (const [wx, ph] of [[500, 0], [550, 7], [600, 3]]) { const t = ((f - 52 + ph) % 24) / 24, a = Math.sin(Math.PI * t) * ss(52, 62, f); c = paint(c, [255, 255, 255], sdEllipse(sx, sy, wx + Math.sin((f + ph) * 0.4) * 8, 500 - t * 120, 12, 34), 0.5 * a, 36); }
    // glow pulse when finished
    if (f >= 74) { const pr = (f - 74) / 14; c = paint(c, [255, 214, 140], Math.abs(sdRBox(sx, sy, MX, 660, MHW + 12 + pr * 60 * easeOut(pr), 150 + pr * 40 * easeOut(pr), 50)) - 4, 0.4 * (1 - clamp(pr)), 8); }
  }
  c = sparkles(c, x, y, f);
  c = titles(c, x, y, f);
  return c;
}
function sparkles(c, x, y, f) {
  if (f < 66) return c; const pts = [[170, 250, 0], [790, 230, 1.7], [880, 520, 3.1], [90, 600, 4.4], [760, 880, 2.2], [300, 905, 0.9], [830, 700, 5.2]];
  for (const [sx, sy, ph] of pts) { const s = Math.max(0, Math.sin((f - 66) * 0.32 + ph)) * easeOut((f - 66) / 6); if (s < 0.05) continue; const r = 30 * s, ax = Math.abs(x - sx), ay = Math.abs(y - sy);
    const d = (Math.pow(ax / r, 0.55) + Math.pow(ay / r, 0.55) - 1) * r * 0.5; c = paint(c, COL.gold, d, 0.95, 3); c = paint(c, [255, 255, 255], d + 7, 0.9, 3); }
  return c;
}
// the text sprites are dark letters with a light outline; on the dark background they are recoloured to cream letters with a dark outline
function titles(c, x, y, f) {
  const tdo = (spr, t0, t1) => { const inn = easeOutBack((f - t0) / 8), out = t1 ? 1 - ss(t1, t1 + 5, f) : 1, s = inn * out; if (s <= 0.03) return null; const u = (x - 480) / s * 0.95 + spr.w / 2, v = (y - 112) / s * 0.95 + spr.h / 2; return sample(spr, u, v); };
  for (const o of [tdo(SPR.break, 10, 66), tdo(SPR.earned, 70, 0)]) if (o && o[3] > 0) {
    const lum = (o[0] * 0.3 + o[1] * 0.59 + o[2] * 0.11) / 255, t = ss(0.3, 0.8, lum), r = mix(COL.cream[0], COL.ink[0], t), g = mix(COL.cream[1], COL.ink[1], t), b = mix(COL.cream[2], COL.ink[2], t);
    c = [mix(c[0], r, o[3]), mix(c[1], g, o[3]), mix(c[2], b, o[3])];
  }
  return c;
}


// ---------- png writer + run ----------
function png(buf, w, h) {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) buf.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const k = Buffer.alloc(4); k.writeUInt32BE(zlib.crc32(td) >>> 0); return Buffer.concat([l, td, k]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 3 })), chunk('IEND', Buffer.alloc(0))]);
}
const only = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'latte-'));
for (let f = 0; f < FRAMES; f++) {
  if (only && !only.includes(f)) continue;
  const buf = Buffer.alloc(S * S * 3);
  for (let Y = 0; Y < S; Y++) for (let X = 0; X < S; X++) { const c = renderPixel(X, Y, f), i = (Y * S + X) * 3; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; }
  fs.writeFileSync(path.join(only ? os.tmpdir() : dir, only ? `latte-f${f}.png` : `f${String(f).padStart(3, '0')}.png`), png(buf, S, S));
  if (f % 16 === 0) process.stdout.write(`frame ${f}\n`);
}
if (only) { console.log('previews written to', os.tmpdir()); process.exit(0); }
const out = path.join(A, 'latte.gif');
const r = spawnSync(ffmpeg, ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, 'f%03d.png'), '-vf', `scale=${OUT}:${OUT}:flags=lanczos,split[a][b];[a]palettegen=max_colors=192:stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a`, '-loop', '0', out]);
if (r.status !== 0) { console.error(String(r.stderr)); process.exit(1); }
fs.rmSync(dir, { recursive: true, force: true });
console.log('wrote', out, (fs.statSync(out).size / 1048576).toFixed(2), 'MB');
