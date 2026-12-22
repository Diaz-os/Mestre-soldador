'use strict';
/* Desenho 2D estilo PS2: texto com sombra, painéis, barras, estrelas de impacto, faíscas, nuvens de poeira. */

const FM = '"DVM","DejaVu Sans Mono",Consolas,Menlo,"Courier New",monospace';
const FS = '"DVS","DejaVu Sans",Verdana,Arial,sans-serif';
const F9 = 'bold 9px ' + FM, F10 = 'bold 10px ' + FM, F11 = 'bold 11px ' + FM, F13 = 'bold 13px ' + FM;
const F16 = 'bold 16px ' + FS, F20 = 'bold 20px ' + FS, F26 = 'bold 26px ' + FS, F34 = 'bold 34px ' + FS, F46 = 'bold 46px ' + FS, F64 = 'bold 64px ' + FS;
const GOLD = [255, 214, 90], WHITE = [245, 248, 255], RED = [235, 64, 54], GREEN = [90, 225, 130], CYAN = [96, 214, 255], ORANGE = [255, 150, 50];
const PAL = [[200, 60, 60], [60, 120, 200], [230, 190, 60], [80, 180, 100], [170, 90, 200], [230, 120, 60], [220, 220, 230], [90, 200, 200]];
const SKS = [SKIN_L, SKIN_M, SKIN_D, SKIN_DD, SKIN_Y];

function rgb(c, a) { return a === undefined ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')' : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
function mix(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }

const TOPY = 0;   // ajuste fino do alinhamento vertical do texto
function tlen(g, s, font) { g.font = font; return g.measureText(s).width; }

function txt(g, x, y, s, font, fill, sh) {
  g.font = font || F13; g.textBaseline = 'top'; g.textAlign = 'left';
  if (sh !== null) { g.fillStyle = rgb(sh || [0, 0, 0]); g.fillText(s, x + 1, y + 1 + TOPY); }
  g.fillStyle = rgb(fill || WHITE); g.fillText(s, x, y + TOPY);
}
function ltext(g, x, y, s, font, fill, sh, o) {
  o = o === undefined ? 1 : o; g.font = font || F13; g.textBaseline = 'top'; g.textAlign = 'left';
  if (sh !== null) { g.fillStyle = rgb(sh || [0, 0, 0]); for (const d of [[o, o], [0, o], [o, 0]]) g.fillText(s, x + d[0], y + d[1] + TOPY); }
  g.fillStyle = rgb(fill || WHITE); g.fillText(s, x, y + TOPY);
}
function ctext(g, cx, y, s, font, fill, sh, o) {
  o = o === undefined ? 1 : o; g.font = font || F13; g.textBaseline = 'top'; g.textAlign = 'center';
  if (sh !== null) { g.fillStyle = rgb(sh || [0, 0, 0]); for (const d of [[o, o], [-o, o], [o, -o], [-o, -o], [0, o], [o, 0]]) g.fillText(s, cx + d[0], y + d[1] + TOPY); }
  g.fillStyle = rgb(fill || WHITE); g.fillText(s, cx, y + TOPY);
  g.textAlign = 'left';
}
function rtext(g, rx, y, s, font, fill, sh) {
  g.font = font || F13; g.textBaseline = 'top'; g.textAlign = 'right';
  if (sh !== null) { g.fillStyle = rgb(sh || [0, 0, 0]); g.fillText(s, rx + 1, y + 1 + TOPY); }
  g.fillStyle = rgb(fill || WHITE); g.fillText(s, rx, y + TOPY);
  g.textAlign = 'left';
}

/* quebra de linha pela largura real em pixels */
function wrapText(g, s, font, maxw) {
  g.font = font; const words = s.split(' '); const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (g.measureText(t).width > maxw && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function panel(g, x0, y0, x1, y1, c0, c1, border) {
  c0 = c0 || [20, 40, 120]; c1 = c1 || [6, 12, 50]; border = border || [225, 232, 255];
  const gr = g.createLinearGradient(0, y0, 0, y1 + 1); gr.addColorStop(0, rgb(c0)); gr.addColorStop(1, rgb(c1));
  g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  g.lineWidth = 1;
  g.strokeStyle = rgb(border); g.strokeRect(x0 + .5, y0 + .5, x1 - x0, y1 - y0);
  g.strokeStyle = 'rgb(110,130,200)'; g.strokeRect(x0 + 2.5, y0 + 2.5, x1 - x0 - 4, y1 - y0 - 4);
  g.fillStyle = '#000';
  for (const c of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) g.fillRect(c[0], c[1], 1, 1);
}

function dim(c, k) { return [c[0] * k | 0, c[1] * k | 0, c[2] * k | 0]; }
function nameTab(g, x, y, text, col) {
  col = col || [150, 70, 10];
  const w = (tlen(g, text, F11) | 0) + 16;
  panel(g, x, y, x + w, y + 16, col, dim(col, .6), [255, 225, 150]);
  ltext(g, x + 8, y + 3, text, F11, [255, 240, 200]);
  return w;
}

function hpColor(f) { return f > .5 ? [80, 220, 90] : f > .25 ? [240, 200, 50] : [240, 70, 50]; }
function hbar(g, x0, y0, x1, y1, f, col, rev) {
  f = clamp(f);
  g.fillStyle = '#000'; g.fillRect(x0 - 2, y0 - 2, x1 - x0 + 5, y1 - y0 + 5);
  g.strokeStyle = 'rgb(225,232,255)'; g.lineWidth = 1; g.strokeRect(x0 - 1.5, y0 - 1.5, x1 - x0 + 4, y1 - y0 + 4);
  g.fillStyle = 'rgb(60,18,22)'; g.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  const w = Math.round((x1 - x0) * f); const c = col || hpColor(f);
  if (w > 0) {
    const hi = c.map(v => Math.min(255, v + 70));
    if (rev) { g.fillStyle = rgb(c); g.fillRect(x1 - w, y0, w + 1, y1 - y0 + 1); g.fillStyle = rgb(hi); g.fillRect(x1 - w, y0 + 1, w + 1, 1); }
    else { g.fillStyle = rgb(c); g.fillRect(x0, y0, w + 1, y1 - y0 + 1); g.fillStyle = rgb(hi); g.fillRect(x0, y0 + 1, w + 1, 1); }
  }
}

function darken(g, k, box) {
  box = box || [0, 0, W, H];
  g.fillStyle = 'rgba(0,0,0,' + (1 - k) + ')'; g.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
}

function burst(g, x, y, u, col, n, r0, r1) {
  if (!(u >= 0 && u <= 1)) return;
  n = n || 10; r0 = r0 === undefined ? 8 : r0; r1 = r1 === undefined ? 34 : r1;
  const r = r0 + (r1 - r0) * Math.sqrt(u);
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = i * PI / n + u * .6, rr = i % 2 === 0 ? r : r * .45;
    const px = x + rr * Math.cos(a), py = y + rr * Math.sin(a);
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fillStyle = u < .7 ? 'rgb(255,' + ((236 * (1 - u * .4)) | 0) + ',' + ((120 + 100 * u) | 0) + ')' : '#fff';
  g.fill(); g.strokeStyle = 'rgb(255,120,30)'; g.lineWidth = 1; g.stroke();
}

function starsFx(g, x, y, t, n, r) {
  n = n || 3; r = r || 14;
  for (let i = 0; i < n; i++) {
    const a = t * 5 + i * 2 * PI / n, sx = x + r * Math.cos(a), sy = y + (r * .4) * Math.sin(a);
    g.fillStyle = 'rgb(255,230,90)'; g.beginPath();
    g.moveTo(sx, sy - 4); g.lineTo(sx + 1.5, sy - 1.5); g.lineTo(sx + 4, sy); g.lineTo(sx + 1.5, sy + 1.5);
    g.lineTo(sx, sy + 4); g.lineTo(sx - 1.5, sy + 1.5); g.lineTo(sx - 4, sy); g.lineTo(sx - 1.5, sy - 1.5);
    g.closePath(); g.fill();
  }
}

/* brilho aditivo (arco de solda, faíscas grandes) */
function glow(g, x, y, r, col, k) {
  k = k === undefined ? 1 : k;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 6; i >= 1; i--) {
    const rr = r * i / 6, f = Math.pow(1 - i / 6, 1.4) * .55 * k + .05 * k;
    g.fillStyle = rgb(col.map(v => Math.min(255, v * f)));
    g.beginPath(); g.arc(x, y, rr, 0, 2 * PI); g.fill();
  }
  g.restore();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, Math.max(.8, r * .16), 0, 2 * PI); g.fill();
}

/* faíscas de solda: partículas determinísticas em função do tempo */
const SP = (function () {
  const r = rng(7), o = { az: [], el: [], v: [], life: [], ph: [] };
  for (let i = 0; i < 120; i++) { o.az.push(r.uni(0, 6.283)); o.el.push(r.uni(.15, 1.2)); o.v.push(r.uni(.6, 2.2)); o.life.push(r.uni(.25, .7)); o.ph.push(r.uni(0, 1)); }
  return o;
})();
function sparks3d(g, cam, origin, t, n, up, spread) {
  n = n || 60; up = up === undefined ? 1 : up; spread = spread === undefined ? 1 : spread;
  for (let i = 0; i < n; i++) {
    const age = (t + SP.ph[i] * 3) % SP.life[i], v = SP.v[i] * spread;
    const vx = v * Math.cos(SP.az[i]) * Math.cos(SP.el[i]), vz = v * Math.sin(SP.az[i]) * Math.cos(SP.el[i]), vy = v * Math.sin(SP.el[i]) * up;
    const p = cam.project([origin[0] + vx * age, origin[1] + vy * age - 2.2 * age * age, origin[2] + vz * age]);
    const f = 1 - age / SP.life[i];
    g.fillStyle = 'rgb(255,' + ((150 + 100 * f) | 0) + ',' + ((40 + 150 * f * f) | 0) + ')';
    g.fillRect(p[0], p[1], 2, f > .5 ? 3 : 2);
  }
}

/* nuvem de poeira de desenho animado */
function puffs(g, t, cx, cy, spread, n, alpha, seed, rmin, rmax) {
  spread = spread || 70; n = n || 9; alpha = alpha === undefined ? .66 : alpha; rmin = rmin || 16; rmax = rmax || 34;
  const rs = rng(seed || 5);
  for (let i = 0; i < n; i++) {
    const ph = rs.uni(0, 6.28), sp = rs.uni(2.0, 4.0), rr = rs.uni(rmin, rmax);
    const x = cx + spread * Math.sin(t * sp * .5 + ph) * rs.uni(.4, 1.0), y = cy + spread * .45 * Math.cos(t * sp * .6 + ph * 1.3) * rs.uni(.4, 1.0);
    const wob = 1 + .12 * Math.sin(t * 9 + i);
    g.beginPath(); g.ellipse(x, y, rr * wob, rr * .8 * wob, 0, 0, 2 * PI);
    g.fillStyle = 'rgba(232,234,242,' + alpha + ')'; g.fill();
    g.strokeStyle = 'rgba(150,154,172,' + Math.min(1, alpha + .2) + ')'; g.stroke();
  }
}

function confetti(g, t, n, vh) {
  n = n || 90; vh = vh || H; const rs = rng(11);
  for (let i = 0; i < n; i++) {
    const x0 = rs.uni(0, W), sp = rs.uni(40, 120), ph = rs.uni(0, 8), sw = rs.uni(8, 30);
    const y = ((t * sp + ph * 50) % (vh + 40)) - 20, x = x0 + sw * Math.sin(t * 2 + ph);
    g.fillStyle = rgb(PAL[i % PAL.length]); g.fillRect(x, y, 3, 2 + (i % 3));
  }
}

function skyGrad(g, c0, c1, h) {
  const gr = g.createLinearGradient(0, 0, 0, h || H); gr.addColorStop(0, rgb(c0)); gr.addColorStop(1, rgb(c1));
  g.fillStyle = gr; g.fillRect(0, 0, W, h || H);
}

function beams(g, t, n, alpha, vh) {
  n = n || 3; alpha = alpha === undefined ? .09 : alpha; vh = vh || H;
  const cols = [[255, 240, 180], [150, 220, 255], [255, 170, 210]];
  for (let i = 0; i < n; i++) {
    const ph = t * .8 + i * 2.1, x0 = 70 + i * (340 / Math.max(1, n - 1)) + 20 * Math.sin(ph * .7), x1 = 240 + 150 * Math.sin(ph + i);
    g.fillStyle = rgb(cols[i % 3], alpha);
    g.beginPath(); g.moveTo(x0 - 5, 0); g.lineTo(x0 + 5, 0); g.lineTo(x1 + 44, vh - 40); g.lineTo(x1 - 44, vh - 40); g.closePath(); g.fill();
  }
}

/* holofote: escurece tudo menos uma elipse */
function spot(g, cx, cy, rx, ry, dimk, vh) {
  dimk = dimk === undefined ? .5 : dimk; vh = vh || H;
  g.save();
  g.fillStyle = 'rgba(0,0,0,' + (1 - dimk) + ')';
  g.beginPath(); g.rect(0, 0, W, vh); g.ellipse(cx, cy, rx, ry, 0, 0, 2 * PI, true); g.fill('evenodd');
  g.restore();
}

function bigBanner(g, text, y, u, font, col, sh) {
  const k = clamp(u === undefined ? 1 : u); const s = 1 + (1 - ease(Math.min(1, k * 4))) * 1.2;
  font = font || F46;
  const m = /(\d+)px/.exec(font), px = m ? parseInt(m[1], 10) : 46;
  const f = font.replace(/\d+px/, Math.round(px * s) + 'px');
  ctext(g, 240, y - Math.round((px * s - px) / 2), text, f, col || GOLD, sh || [150, 50, 10], 3);
}
