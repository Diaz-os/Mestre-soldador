'use strict';
/* Mini motor 3D estilo PS2: caixas e quadrados achatados, algoritmo do pintor, iluminação plana e névoa.
   É o mesmo motor que gerou os vídeos, passado do Python para JavaScript. */

const W = 480, H = 360;
const PI = Math.PI;

function clamp(x, a = 0, b = 1) { return Math.max(a, Math.min(b, x)); }
function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
function lerp(a, b, u) { return a + (b - a) * u; }

/* ---- matrizes 4x4, uma linha depois da outra ---- */
function Mid() { return new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
function T(x, y, z) { const m = Mid(); m[3] = x; m[7] = y; m[11] = z; return m; }
function RX(a) { const c = Math.cos(a), s = Math.sin(a), m = Mid(); m[5] = c; m[6] = -s; m[9] = s; m[10] = c; return m; }
function RY(a) { const c = Math.cos(a), s = Math.sin(a), m = Mid(); m[0] = c; m[2] = s; m[8] = -s; m[10] = c; return m; }
function RZ(a) { const c = Math.cos(a), s = Math.sin(a), m = Mid(); m[0] = c; m[1] = -s; m[4] = s; m[5] = c; return m; }
function mul(a, b) {
  const o = new Float64Array(16);
  for (let r = 0; r < 4; r++) {
    const a0 = a[r * 4], a1 = a[r * 4 + 1], a2 = a[r * 4 + 2], a3 = a[r * 4 + 3];
    for (let c = 0; c < 4; c++) o[r * 4 + c] = a0 * b[c] + a1 * b[4 + c] + a2 * b[8 + c] + a3 * b[12 + c];
  }
  return o;
}
function mm() { let r = arguments[0]; for (let i = 1; i < arguments.length; i++) r = mul(r, arguments[i]); return r; }
function xf(M, x, y, z) {
  return [M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]];
}

/* ---- gerador de números aleatórios com semente (a multidão sempre sai igual) ---- */
function rng(seed) {
  let a = seed >>> 0;
  const f = function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.uni = (lo, hi) => lo + (hi - lo) * f();
  f.int = n => Math.floor(f() * n);
  return f;
}

const CUBE = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(v => v.map(x => x * 0.5));
const FACES = [[[4, 5, 6, 7], [0, 0, 1]], [[1, 0, 3, 2], [0, 0, -1]], [[0, 4, 7, 3], [-1, 0, 0]],
  [[5, 1, 2, 6], [1, 0, 0]], [[3, 7, 6, 2], [0, 1, 0]], [[0, 1, 5, 4], [0, -1, 0]]];

class Cam {
  constructor(eye, fwd, right, up, foc, vw, vh) { this.eye = eye; this.fwd = fwd; this.right = right; this.up = up; this.foc = foc; this.vw = vw; this.vh = vh; }
  project(p) {
    const rx = p[0] - this.eye[0], ry = p[1] - this.eye[1], rz = p[2] - this.eye[2];
    let z = rx * this.fwd[0] + ry * this.fwd[1] + rz * this.fwd[2];
    if (Math.abs(z) < 1e-3) z = 1e-3;
    const x = rx * this.right[0] + ry * this.right[1] + rz * this.right[2];
    const y = rx * this.up[0] + ry * this.up[1] + rz * this.up[2];
    return [this.vw / 2 + this.foc * x / z, this.vh / 2 - this.foc * y / z, z];
  }
}

function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

class S3 {
  constructor() { this.f = []; this.dl = 2; }
  box(M, size, col, emi = false, layer = null) {
    if (layer === null || layer === undefined) layer = this.dl;
    const v = new Array(8);
    for (let i = 0; i < 8; i++) v[i] = xf(M, CUBE[i][0] * size[0], CUBE[i][1] * size[1], CUBE[i][2] * size[2]);
    for (let q = 0; q < 6; q++) {
      const idx = FACES[q][0], nr = FACES[q][1];
      const n = [M[0] * nr[0] + M[1] * nr[1] + M[2] * nr[2], M[4] * nr[0] + M[5] * nr[1] + M[6] * nr[2], M[8] * nr[0] + M[9] * nr[1] + M[10] * nr[2]];
      this.f.push({ p: [v[idx[0]], v[idx[1]], v[idx[2]], v[idx[3]]], n, col, emi, two: false, layer });
    }
  }
  quad(pts, col, emi = false, layer = null, two = true) {
    if (layer === null || layer === undefined) layer = this.dl;
    const a = pts[0], b = pts[1], c = pts[2];
    const n = norm3(cross3([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    this.f.push({ p: pts, n, col, emi, two, layer });
  }
  /* desenha tudo em ctx; devolve a câmera (para projetar pontos 3D em tela) */
  render(ctx, eye, tgt, o) {
    o = o || {};
    const fov = o.fov === undefined ? 45 : o.fov, amb = o.amb === undefined ? 0.52 : o.amb;
    const Ln = norm3(o.L || [0.35, 0.8, 0.55]);
    const fogc = o.fogc || [30, 36, 52], fog0 = o.fog0 === undefined ? 7 : o.fog0, fog1 = o.fog1 === undefined ? 16 : o.fog1;
    const vw = o.vw || W, vh = o.vh || H;
    const fwd = norm3([tgt[0] - eye[0], tgt[1] - eye[1], tgt[2] - eye[2]]);
    const right = norm3(cross3(fwd, [0, 1, 0]));
    const up = cross3(right, fwd);
    const foc = (vh / 2) / Math.tan(fov * PI / 360);
    const cam = new Cam(eye, fwd, right, up, foc, vw, vh);
    const list = [];
    const F = this.f;
    for (let i = 0; i < F.length; i++) {
      const f = F[i], p = f.p;
      let zs = 0, zmin = 1e9;
      const X = [0, 0, 0, 0], Y = [0, 0, 0, 0], Z = [0, 0, 0, 0];
      let cx = 0, cy = 0, cz = 0;
      for (let k = 0; k < 4; k++) {
        const rx = p[k][0] - eye[0], ry = p[k][1] - eye[1], rz = p[k][2] - eye[2];
        cx += rx; cy += ry; cz += rz;
        X[k] = rx * right[0] + ry * right[1] + rz * right[2];
        Y[k] = rx * up[0] + ry * up[1] + rz * up[2];
        const z = rx * fwd[0] + ry * fwd[1] + rz * fwd[2];
        Z[k] = z; zs += z; if (z < zmin) zmin = z;
      }
      if (zmin <= 0.2) continue;
      const n = f.n;
      if (!f.two && (cx * n[0] + cy * n[1] + cz * n[2]) >= 0) continue;
      let dif = n[0] * Ln[0] + n[1] * Ln[1] + n[2] * Ln[2];
      dif = f.two ? Math.abs(dif) : Math.max(0, Math.min(1, dif));
      const sh = f.emi ? 1 : amb + (1 - amb) * dif;
      const dep = zs / 4;
      const fg = f.emi ? 0 : Math.max(0, Math.min(1, (dep - fog0) / (fog1 - fog0)));
      const c = f.col;
      const r = Math.max(0, Math.min(255, (c[0] * sh * (1 - fg) + fogc[0] * fg) | 0));
      const g = Math.max(0, Math.min(255, (c[1] * sh * (1 - fg) + fogc[1] * fg) | 0));
      const b = Math.max(0, Math.min(255, (c[2] * sh * (1 - fg) + fogc[2] * fg) | 0));
      list.push({ layer: f.layer, dep, r, g, b, X, Y, Z });
    }
    list.sort((a, b) => (a.layer - b.layer) || (b.dep - a.dep));
    ctx.lineWidth = 1; ctx.lineJoin = 'round';
    const cx0 = vw / 2, cy0 = vh / 2;
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const sx = cx0 + foc * d.X[k] / d.Z[k], sy = cy0 - foc * d.Y[k] / d.Z[k];
        if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      const col = 'rgb(' + d.r + ',' + d.g + ',' + d.b + ')';
      ctx.fillStyle = col; ctx.fill();
      ctx.strokeStyle = d.layer < 1.5 ? col : 'rgb(' + ((d.r * 0.55) | 0) + ',' + ((d.g * 0.55) | 0) + ',' + ((d.b * 0.6) | 0) + ')';
      ctx.stroke();
    }
    return cam;
  }
}

/* ---- sólidos extras ---- */
function prism(S, M, r, h, col, cap, n, emi) {
  n = n || 8; cap = cap || col;
  const xs = [], zs = [];
  for (let i = 0; i < n; i++) { const a = i * 2 * PI / n + PI / n; xs.push(r * Math.cos(a)); zs.push(r * Math.sin(a)); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    S.quad([xf(M, xs[i], -h / 2, zs[i]), xf(M, xs[j], -h / 2, zs[j]), xf(M, xs[j], h / 2, zs[j]), xf(M, xs[i], h / 2, zs[i])], col, !!emi, null, true);
  }
  for (const s of [-1, 1]) {
    const V = xs.map((x, i) => xf(M, x, s * h / 2, zs[i]));
    for (const q of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 3, 4, 7]]) S.quad(q.map(i => V[i]), cap, false, null, true);
  }
}

function frustum(S, M, w0, w1, h, col, colTop, emiTop) {
  const a = w0 / 2, b = w1 / 2;
  const top = [[-a, h / 2, -a], [a, h / 2, -a], [a, h / 2, a], [-a, h / 2, a]].map(v => xf(M, v[0], v[1], v[2]));
  const bot = [[-b, -h / 2, -b], [b, -h / 2, -b], [b, -h / 2, b], [-b, -h / 2, b]].map(v => xf(M, v[0], v[1], v[2]));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; S.quad([bot[i], bot[j], top[j], top[i]], col, false, null, true); }
  S.quad(top, colTop || col, !!emiTop, null, true);
}

/* cor com brilho de impacto (flash 0..1) */
function shade(c, f) { return [Math.max(0, Math.min(255, c[0] * f)) | 0, Math.max(0, Math.min(255, c[1] * f)) | 0, Math.max(0, Math.min(255, c[2] * f)) | 0]; }
