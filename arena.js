'use strict';
/* Cenários: arena (ringue + torcida) e oficina. Fundos estáticos são desenhados uma vez e guardados. */

const VH = 284;        // altura da área 3D quando há caixa de diálogo embaixo
const GY = .35;        // altura do piso do ringue

function arenaWorld(S, up, seed, ring) {
  const rs = rng(seed || 3);
  S.quad([[-16, 0, -7.4], [16, 0, -7.4], [16, 0, 14], [-16, 0, 14]], [28, 30, 52], false, 1);
  S.quad([[-16, 0, -7.5], [16, 0, -7.5], [16, 10, -7.5], [-16, 10, -7.5]], [22, 26, 60], false, 0);
  for (const pr of [[4.4, [255, 70, 60]], [4.85, [70, 210, 255]], [5.3, [255, 210, 70]]]) {
    const y = pr[0];
    S.quad([[-16, y, -7.4], [16, y, -7.4], [16, y + .14, -7.4], [-16, y + .14, -7.4]], pr[1], true, .5);
  }
  for (let x = -12; x <= 12.1; x += 3) S.box(T(x, 5.9, -3.2), [.5, .32, .5], [255, 250, 220], true, 1.2);
  S.box(T(0, 6.1, -3.2), [30, .14, .14], [60, 64, 84], false, 1.2);
  for (let r = 0; r < 3; r++) {
    const zc = -3.7 - 1.15 * r, yy = .45 + .55 * r;
    S.box(T(0, yy / 2, zc), [20, yy, 1.1], [46 + 8 * r, 48 + 8 * r, 74 + 8 * r], false, 1.5);
    for (let x = -9.4; x < 9.5; x += .62) {
      crowdMember(S, x + rs.uni(-.1, .1), yy, zc + .1, PAL[rs.int(PAL.length)], PAL[rs.int(PAL.length)], rs() < .5 * up ? 1.0 : 0.0, SKS[rs.int(SKS.length)]);
    }
  }
  if (ring) {
    S.box(T(0, .175, 0), [7.6, .35, 3.9], [74, 80, 112], false, 2);
    S.quad([[-3.7, GY + .001, -1.85], [3.7, GY + .001, -1.85], [3.7, GY + .001, 1.85], [-3.7, GY + .001, 1.85]], [156, 40, 50], false, 2.1);
    for (const e of [[-3.4, -1.6, 3.4, -1.6], [-3.4, 1.6, 3.4, 1.6], [-3.4, -1.6, -3.4, 1.6], [3.4, -1.6, 3.4, 1.6]]) {
      const xa = e[0], za = e[1], xb = e[2], zb = e[3];
      S.quad([[xa, GY + .002, za - .03], [xb, GY + .002, zb - .03], [xb, GY + .002, zb + .03], [xa, GY + .002, za + .03]], [240, 240, 246], false, 2.2);
    }
    S.quad([[-3.7, 0, 1.951], [3.7, 0, 1.951], [3.7, GY, 1.951], [-3.7, GY, 1.951]], [36, 40, 72], false, 2.2);
    S.quad([[-3.5, .07, 1.955], [3.5, .07, 1.955], [3.5, .28, 1.955], [-3.5, .28, 1.955]], [28, 32, 60], false, 2.25);
    for (const sx of [-1, 1]) S.box(T(sx * 3.6, GY + .65, -1.8), [.14, 1.3, .14], [180, 184, 198], false, 2.3);
    for (const pr of [[.62, [230, 50, 50]], [.95, [244, 244, 248]], [1.28, [60, 100, 232]]]) {
      const hy = pr[0], col = pr[1];
      S.box(T(0, GY + hy, -1.8), [7.2, .05, .05], col, false, 2.3);
      for (const sx of [-1, 1]) S.box(T(sx * 3.6, GY + hy, 0), [.05, .05, 3.6], col, false, 2.3);
    }
  }
}

const _BGC = {};
function bgImage(cam, o) {
  o = o || {};
  const up = o.up || 0, vh = o.vh || VH, ring = o.ring !== false, seed = o.seed || 3, fog = o.fog || [7, 17];
  const key = JSON.stringify([cam.eye, cam.tgt, cam.fov, up, vh, ring, seed, fog]);
  if (!_BGC[key]) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    skyGrad(g, [10, 12, 30], [26, 30, 66], H);
    const S = new S3(); arenaWorld(S, up, seed, ring);
    S.render(g, cam.eye, cam.tgt, { fov: cam.fov, vw: W, vh, amb: .56, fogc: [14, 16, 34], fog0: fog[0], fog1: fog[1] });
    _BGC[key] = cv;
  }
  return _BGC[key];
}

function dynRender(g, S, cam, vh, amb) {
  return S.render(g, cam.eye, cam.tgt, { fov: cam.fov, vw: W, vh: vh || VH, amb: amb === undefined ? .66 : amb, fogc: [14, 16, 34], fog0: 14, fog1: 30 });
}

/* ---------- oficina ---------- */
function workshopWorld(S) {
  const x0 = -7, x1 = 7;
  // parede de fundo
  S.quad([[x0, 0, -3.2], [x1, 0, -3.2], [x1, 4.4, -3.2], [x0, 4.4, -3.2]], [84, 96, 122], false, 0);
  S.quad([[x0, 0, -3.2], [x0, 0, 5], [x0, 4.4, 5], [x0, 4.4, -3.2]], [70, 80, 104], false, 0);
  S.quad([[x1, 0, -3.2], [x1, 0, 5], [x1, 4.4, 5], [x1, 4.4, -3.2]], [70, 80, 104], false, 0);
  // faixa de perigo
  for (let k = 0; k < Math.floor((x1 - x0) / .6); k++) {
    const xa = x0 + k * .6;
    S.quad([[xa, 0, -3.19], [xa + .3, 0, -3.19], [xa + .3, .22, -3.19], [xa, .22, -3.19]], [235, 190, 30], false, .5);
    S.quad([[xa + .3, 0, -3.19], [xa + .6, 0, -3.19], [xa + .6, .22, -3.19], [xa + .3, .22, -3.19]], [30, 30, 34], false, .5);
  }
  // janelas
  for (const wx of [-5.4, -3.6, -1.7]) {
    S.quad([[wx, 2.0, -3.19], [wx + 1.3, 2.0, -3.19], [wx + 1.3, 3.4, -3.19], [wx, 3.4, -3.19]], [150, 190, 230], true, .5);
    S.quad([[wx + .64, 2.0, -3.18], [wx + .68, 2.0, -3.18], [wx + .68, 3.4, -3.18], [wx + .64, 3.4, -3.18]], [60, 70, 90], false, .6);
    S.quad([[wx, 2.66, -3.18], [wx + 1.3, 2.66, -3.18], [wx + 1.3, 2.7, -3.18], [wx, 2.7, -3.18]], [60, 70, 90], false, .6);
  }
  // cartaz de segurança
  S.quad([[0.6, 1.7, -3.19], [2.4, 1.7, -3.19], [2.4, 3.2, -3.19], [0.6, 3.2, -3.19]], [200, 60, 40], false, .5);
  S.quad([[0.78, 2.5, -3.18], [2.22, 2.5, -3.18], [2.22, 3.0, -3.18], [0.78, 3.0, -3.18]], [250, 230, 120], false, .6);
  S.quad([[0.78, 1.9, -3.18], [2.22, 1.9, -3.18], [2.22, 2.38, -3.18], [0.78, 2.38, -3.18]], [250, 240, 220], false, .6);
  // portão da arena (direita)
  S.quad([[4.2, 0, -3.19], [6.6, 0, -3.19], [6.6, 3.2, -3.19], [4.2, 3.2, -3.19]], [60, 66, 86], false, .5);
  for (let i = 0; i < 8; i++) S.quad([[4.2, .4 * i, -3.18], [6.6, .4 * i, -3.18], [6.6, .4 * i + .06, -3.18], [4.2, .4 * i + .06, -3.18]], [38, 42, 58], false, .6);
  S.quad([[4.1, 3.2, -3.19], [6.7, 3.2, -3.19], [6.7, 3.75, -3.19], [4.1, 3.75, -3.19]], [255, 200, 60], true, .6);
  // piso quadriculado
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 9; j++) {
      const xa = x0 + i, za = -3.2 + j;
      const c = (i + j) % 2 ? [92, 98, 110] : [70, 76, 88];
      S.quad([[xa, 0, za], [xa + 1, 0, za], [xa + 1, 0, za + 1], [xa, 0, za + 1]], c, false, 1);
    }
  }
  // prateleira com ferramentas, na parede do fundo
  S.box(T(-6.2, 1.2, -3.0), [1.4, .08, .4], [140, 100, 62], false, 1.6);
  S.box(T(-6.2, 2.0, -3.0), [1.4, .08, .4], [140, 100, 62], false, 1.6);
  for (let i = 0; i < 4; i++) S.box(T(-6.7 + i * .38, 1.42, -3.0), [.24, .36, .24], [200 - 20 * i, 90 + 30 * i, 60 + 20 * i], false, 1.7);
  for (let i = 0; i < 3; i++) S.box(T(-6.6 + i * .5, 2.2, -3.0), [.14, .36, .14], [70, 120 + 30 * i, 180], false, 1.7);
}

/* bancada de solda */
function benchObj(S, x, z, w) {
  w = w || 2.4;
  S.box(T(x, .93, z), [w, .12, .95], [140, 100, 62], false, 2);
  S.box(T(x, 1.0, z), [w - .3, .03, .7], [150, 156, 168], false, 2.05);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.box(T(x + sx * (w / 2 - .1), .45, z + sz * .38), [.1, .9, .1], [60, 64, 76], false, 2);
  S.box(T(x - .5, 1.08, z), [.6, .12, .4], [110, 116, 130], false, 2.1);    // chapa 1
  S.box(T(x + .15, 1.08, z), [.6, .12, .4], [118, 124, 138], false, 2.1);   // chapa 2
}
function cylinderObj(S, x, z, h, col, cap) { prism(S, T(x, h / 2, z), .22, h, col, cap, 8); }
function crateObj(S, x, z, s) { S.box(T(x, s / 2, z), [s, s, s], [150, 112, 70], false, 2); S.box(T(x, s + .02, z), [s * .9, .04, s * .9], [170, 130, 84], false, 2.05); }
