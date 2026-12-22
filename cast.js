'use strict';
/* Elenco: bonecos de caixas (cores, volumes, adereços), poses e retratos. Porte do cast5.py. */

const SKIN_L = [226, 174, 134], SKIN_M = [190, 134, 98], SKIN_D = [141, 96, 66], SKIN_DD = [104, 70, 50], SKIN_Y = [236, 196, 150];
const GLASS = [10, 14, 24];

const BASE = {
  k: 1.0, hs: 1.0, skin: SKIN_L, body: [40, 92, 205], body_d: [30, 70, 160], arm: null, glove: [205, 158, 100], glove_d: [160, 116, 70],
  boot: [58, 42, 36], head: 'bare', hair: [60, 40, 30], hatc: [240, 200, 40], helm: [74, 80, 94], band: [240, 120, 30], bulk: [1, 1, 1],
  legs: 'legs', lw: 1.0, aw: 1.0, mustache: null, beard: null, eyes: [20, 20, 30], brow: [80, 46, 26], apron: null, name: '', shades: false,
  extra: null, ponytail: false, cap: [200, 40, 40]
};
function look(kw) { return Object.assign({}, BASE, kw); }

const LOOK = {
  M: look({ name: 'mestre', head: 'mask', mustache: [88, 52, 30], apron: [205, 158, 100] }),
  Z: look({ name: 'zeca', k: .76, hs: 1.32, head: 'cap', body: [70, 170, 95], body_d: [52, 110, 150], cap: [210, 50, 50], glove: [230, 200, 70], glove_d: [200, 170, 50], hair: [40, 28, 22] }),
  A: look({ name: 'arbitro', head: 'cap', cap: [30, 30, 36], skin: SKIN_D, body: [240, 240, 244], body_d: [34, 34, 40], glove: [240, 240, 244], glove_d: [200, 200, 204], extra: 'arbitro', boot: [24, 24, 28], mustache: [30, 24, 20] }),
  EL: look({ name: 'eletrodo', head: 'hat', hatc: [246, 206, 40], body: [214, 74, 40], body_d: [150, 50, 30], glove: [40, 40, 46], glove_d: [30, 30, 34], beard: [184, 184, 190], mustache: [184, 184, 190], bulk: [1.12, 1.02, 1.1], extra: 'eletrodo', skin: SKIN_M, boot: [40, 34, 30] }),
  MI: look({ name: 'mig', head: 'mask', helm: [236, 240, 246], band: [40, 190, 240], body: [52, 168, 226], body_d: [34, 108, 170], glove: [230, 230, 236], glove_d: [180, 184, 192], bulk: [.96, 1, .95], extra: 'mig', skin: SKIN_Y, boot: [210, 214, 222] }),
  MA: look({ name: 'mag', head: 'mask', helm: [40, 74, 52], band: [255, 210, 60], body: [50, 150, 74], body_d: [30, 96, 50], glove: [90, 90, 96], glove_d: [60, 60, 66], bulk: [1.1, 1.02, 1.12], extra: 'mag', skin: SKIN_M, boot: [40, 40, 44] }),
  TI: look({ name: 'tig', head: 'mask', helm: [246, 246, 250], band: [232, 192, 62], body: [238, 238, 242], body_d: [206, 206, 214], glove: [232, 192, 62], glove_d: [190, 150, 40], bulk: [.9, 1, .92], extra: 'tig', ponytail: true, hair: [30, 22, 26], skin: SKIN_L, boot: [232, 192, 62], lw: .86 }),
  TU: look({ name: 'tubular', head: 'hat', hatc: [30, 30, 34], body: [244, 154, 30], body_d: [40, 40, 46], glove: [30, 30, 34], glove_d: [20, 20, 24], bulk: [1.32, 1.08, 1.22], extra: 'tubular', k: 1.06, skin: SKIN_DD, boot: [40, 36, 32], lw: 1.2, aw: 1.25 }),
  SU: look({ name: 'submerso', head: 'tank', k: 1.32, body: [112, 124, 142], body_d: [70, 78, 92], arm: [94, 104, 120], glove: [240, 200, 40], glove_d: [200, 160, 30], legs: 'tracks', bulk: [1.35, 1.0, 1.3], extra: 'submerso', aw: 1.6 }),
  VO: look({ name: 'oxigas', k: .93, head: 'old', body: [150, 108, 64], body_d: [96, 82, 70], glove: [120, 90, 60], glove_d: [90, 66, 44], hair: [240, 240, 240], extra: 'oxigas', skin: SKIN_L, boot: [60, 44, 36], bulk: [.95, 1, .95], mustache: [240, 240, 240] }),
  PO: look({ name: 'ponto', head: 'robot', skin: [210, 218, 228], body: [236, 242, 248], body_d: [40, 112, 214], glove: [190, 112, 62], glove_d: [150, 84, 44], extra: 'ponto', boot: [60, 70, 84], bulk: [1.0, 1.02, 1.0], legs: 'legs', aw: 1.1 }),
  J1: look({ name: 'juiz1', head: 'bare', shades: true, hair: [30, 24, 24], skin: SKIN_L, body: [34, 34, 44], body_d: [24, 24, 32], glove: SKIN_L, glove_d: SKIN_L, extra: 'judge', boot: [20, 20, 24] }),
  J2: look({ name: 'juiz2', head: 'bare', shades: true, hair: [210, 210, 214], skin: SKIN_D, body: [40, 40, 56], body_d: [26, 26, 36], glove: SKIN_D, glove_d: SKIN_D, extra: 'judge', boot: [20, 20, 24], ponytail: true }),
  J3: look({ name: 'juiz3', head: 'bare', shades: true, hair: [150, 70, 40], skin: SKIN_M, body: [52, 40, 60], body_d: [30, 24, 38], glove: SKIN_M, glove_d: SKIN_M, extra: 'judge', boot: [20, 20, 24] }),
  IN: look({ name: 'inspetor', head: 'hat', hatc: [244, 244, 248], body: [60, 66, 80], body_d: [46, 50, 62], glove: [220, 220, 224], glove_d: [180, 180, 184], extra: 'inspetor', skin: SKIN_M, mustache: [60, 40, 30], boot: [50, 44, 40] }),
  CH: look({ name: 'chefe', head: 'hat', hatc: [250, 250, 250], body: [236, 236, 240], body_d: [70, 76, 96], glove: SKIN_L, glove_d: SKIN_L, extra: 'chefe', skin: SKIN_L, mustache: [110, 80, 60], boot: [40, 36, 36], bulk: [1.08, 1, 1.12] })
};

function _welder(name, body, body_d, helm, band, glove, skin, kw) {
  return look(Object.assign({ name, head: 'mask', body, body_d, helm, band, glove, glove_d: shade(glove, .78), skin: skin || SKIN_L }, kw || {}));
}
Object.assign(LOOK, {
  BR: _welder('br', [40, 150, 70], [28, 100, 50], [250, 214, 40], [40, 110, 200], [250, 214, 40], SKIN_M, { mustache: [60, 40, 30] }),
  JP: _welder('jp', [240, 240, 244], [190, 194, 206], [240, 240, 244], [220, 40, 50], [220, 40, 50], SKIN_Y),
  CA: _welder('ca', [210, 40, 50], [150, 30, 40], [240, 240, 244], [210, 40, 50], [240, 240, 244], SKIN_L, { mustache: [110, 70, 40] }),
  DE: _welder('de', [36, 36, 42], [24, 24, 30], [36, 36, 42], [230, 190, 40], [220, 40, 40], SKIN_L, { mustache: [160, 110, 60] }),
  US: _welder('us', [40, 64, 140], [28, 44, 100], [240, 240, 244], [210, 40, 50], [230, 230, 236], SKIN_D),
  AU: _welder('au', [22, 112, 70], [14, 76, 50], [240, 196, 30], [22, 112, 70], [240, 196, 30], SKIN_M)
});

/* desenha o boneco; devolve { tip, hands, head, U } */
function actor(S, root, p, L) {
  const k = L.k, hs = L.hs, bw = L.bulk[0], bh = L.bulk[1], bd = L.bulk[2], lw = L.lw, aw = L.aw;
  const flash = p.flash || 0;
  const old = S.dl; S.dl = p.layer === undefined ? 3 : p.layer;
  const C = c => flash <= 0 ? c : [(c[0] + (255 - c[0]) * flash) | 0, (c[1] + (255 - c[1]) * flash) | 0, (c[2] + (255 - c[2]) * flash) | 0];
  const bx = (M, off, size, c, emi) => S.box(mm(M, T(off[0] * k, off[1] * k, off[2] * k)), [size[0] * k, size[1] * k, size[2] * k], C(c), !!emi);
  try {
    const bob = p.bob || 0, lean = p.lean || 0;
    const skin = L.skin, armc = L.arm || L.body;
    if (L.legs === 'tracks') {
      for (const sx of [-1, 1]) {
        bx(root, [sx * .36 * bw, .26, 0], [.36, .52, 1.05], L.body_d);
        bx(root, [sx * .36 * bw, .13, 0], [.42, .26, 1.12], [40, 42, 48]);
        for (const zz of [-.4, 0, .4]) bx(root, [sx * .36 * bw + sx * .2, .16, zz], [.04, .22, .22], [150, 156, 168]);
      }
    } else {
      for (const pr of [[1, 'lgA'], [-1, 'lgB']]) {
        const sx = pr[0], key = pr[1];
        const hip = mm(root, T(sx * .14 * bw * k, .71 * k, 0), RX(p[key] || 0));
        bx(hip, [0, -.31, 0], [.2 * lw, .62, .22 * lw], L.body_d);
        bx(hip, [0, -.64, .05], [.24 * lw, .14, .36], L.boot);
      }
    }
    const U = mm(root, T(0, .78 * k, 0), RX(lean), T(0, -.78 * k, 0));
    const by = 1.14 + bob;
    bx(U, [0, .82 + bob, 0], [.52 * bw, .24, .3 * bd], L.body_d);
    bx(U, [0, by, 0], [.56 * bw, .5 * bh, .32 * bd], L.body);
    if (L.apron) bx(U, [0, 1.06 + bob, .17 * bd], [.44 * bw, .44, .04], L.apron);
    bx(U, [0, 1.5 + bob, 0], [.16, .1, .16], skin);
    const sw = .28 * bw + .09 * aw;
    const hands = {};
    for (const pr of [['A', 1], ['B', -1]]) {
      const key = pr[0], sx = pr[1];
      const a = p['a' + key] || 0, b = p['b' + key] || 0, e = p['e' + key] || 0, y = p['y' + key] || 0;
      const sh = mm(U, T(sx * sw * k, (1.36 + bob) * k, 0), RY(-sx * y), RZ(sx * b), RX(a));
      bx(sh, [0, -.15, 0], [.16 * aw, .34, .16 * aw], armc);
      const el = mm(sh, T(0, -.3 * k, 0), RX(e));
      bx(el, [0, -.14, 0], [.15 * aw, .3, .15 * aw], armc);
      const hand = mm(el, T(0, -.3 * k, 0));
      bx(hand, [0, 0, 0], [.2 * aw, .12, .2 * aw], L.glove);
      bx(hand, [0, -.1, 0], [.17 * aw, .16, .17 * aw], L.glove_d);
      hands[key] = hand;
    }
    /* cabeça */
    const hd = mm(U, T(0, (1.72 + bob) * k, 0), RX(p.head || 0));
    const ht = L.head, hsz = hs;
    if (ht === 'tank') {
      bx(hd, [0, .02, 0], [.62, .34, .5], [96, 106, 124]);
      bx(hd, [0, .02, .26], [.46, .06, .02], [255, 80, 40], true);
      frustum(S, mm(hd, T(0, .42 * k, 0)), .62 * k, .3 * k, .5 * k, C([236, 196, 40]), C([250, 222, 110]));
      bx(hd, [0, .12, -.1], [.1, .5, .1], [80, 86, 100]);
    } else if (ht === 'robot') {
      bx(hd, [0, 0, 0], [.42, .4, .38], skin);
      bx(hd, [0, .05, .2], [.32, .08, .02], [90, 210, 255], true);
      const mh = .015 + .06 * (p.mouth || 0);
      bx(hd, [0, -.1 - mh / 2, .195], [.2, mh, .02], [30, 36, 50]);
      bx(hd, [.14, .27, 0], [.03, .14, .03], [200, 70, 70]); bx(hd, [.14, .36, 0], [.06, .06, .06], [255, 220, 80], true);
    } else {
      bx(hd, [0, 0, 0], [.4 * hsz, .4 * hsz, .38 * hsz], skin);
      const blink = p.blink || 0;
      if (L.shades) {
        bx(hd, [0, .05 * hsz, .2 * hsz], [.36 * hsz, .09 * hsz, .02], [12, 12, 18]);
      } else {
        for (const sx of [-1, 1]) {
          bx(hd, [sx * .09 * hsz, .05 * hsz, .195 * hsz], [.07 * hsz, (blink ? .015 : .07) * hsz, .02], L.eyes);
          bx(hd, [sx * .09 * hsz, .13 * hsz, .195 * hsz], [.1 * hsz, .025 * hsz, .02], L.brow);
        }
      }
      bx(hd, [0, -.02 * hsz, .21 * hsz], [.05 * hsz, .07 * hsz, .05 * hsz], shade(skin, .93));
      if (L.mustache) bx(hd, [0, -.075 * hsz, .2 * hsz], [.19 * hsz, .035 * hsz, .03], L.mustache);
      const mh = (.015 + .075 * (p.mouth || 0)) * hsz;
      bx(hd, [0, -.115 * hsz - mh / 2, .195 * hsz], [.13 * hsz, mh, .02], [70, 16, 24]);
      if (L.beard) bx(hd, [0, -.2 * hsz, .1 * hsz], [.38 * hsz, .24 * hsz, .24 * hsz], L.beard);
      if (ht === 'mask') {
        bx(hd, [0, .06, -.06], [.5, .5, .4], L.helm);
        bx(hd, [0, .22, .02], [.14, .05, .42], L.band);
        if (L.ponytail) { bx(hd, [0, -.02, -.3], [.1, .3, .1], L.hair); bx(hd, [0, -.22, -.3], [.07, .16, .07], L.hair); }
        const v = p.visor === undefined ? 1.0 : p.visor;
        const vis = mm(hd, T(0, .27 * k, .17 * k), RX(-2.3 * v));
        bx(vis, [0, -.19, .03], [.48, .38, .05], L.helm);
        bx(vis, [0, -.13, .06], [.32, .12, .03], GLASS);
      } else if (ht === 'hat') {
        bx(hd, [0, .23 * hsz, 0], [.44 * hsz, .13 * hsz, .42 * hsz], L.hatc);
        bx(hd, [0, .19 * hsz, .17 * hsz], [.44 * hsz, .03, .26 * hsz], L.hatc);
        bx(hd, [0, .31 * hsz, 0], [.12 * hsz, .05, .36 * hsz], shade(L.hatc, .8));
      } else if (ht === 'cap') {
        bx(hd, [0, .22 * hsz, 0], [.43 * hsz, .1 * hsz, .41 * hsz], L.cap);
        bx(hd, [0, .18 * hsz, .23 * hsz], [.4 * hsz, .025, .22 * hsz], shade(L.cap, .8));
        bx(hd, [0, .02, -.2 * hsz], [.42 * hsz, .3 * hsz, .06], L.hair);
      } else if (ht === 'old') {
        bx(hd, [0, .2 * hsz, -.04], [.2 * hsz, .04, .3 * hsz], skin);
        for (const sx of [-1, 1]) bx(hd, [sx * .22 * hsz, .06 * hsz, -.02], [.06, .26 * hsz, .3 * hsz], L.hair);
        bx(hd, [0, .02, -.2 * hsz], [.4 * hsz, .3 * hsz, .06], L.hair);
        for (const sx of [-1, 1]) bx(hd, [sx * .09, .28 * hsz, .15], [.1, .1, .06], [30, 30, 36]);
        bx(hd, [0, .28 * hsz, .15], [.26, .03, .05], [150, 150, 160]);
      } else {
        bx(hd, [0, .2 * hsz, -.02 * hsz], [.42 * hsz, .1 * hsz, .4 * hsz], L.hair);
        bx(hd, [0, .04, -.17 * hsz], [.42 * hsz, .36 * hsz, .08], L.hair);
        if (L.ponytail) bx(hd, [0, -.04, -.26], [.1, .3, .1], L.hair);
      }
    }
    let tip = null;
    const tool = p.tool;
    const hA = hands.A, hB = hands.B;
    if (tool === 'stick') {
      bx(hA, [0, -.12, 0], [.05, .2, .05], [30, 30, 34]); bx(hA, [0, -.37, 0], [.018, .3, .018], [200, 200, 210]);
      tip = xf(hA, 0, -.52 * k, 0);
    } else if (tool === 'mig') {
      bx(hA, [0, -.1, 0], [.055, .16, .055], [36, 38, 44]); bx(hA, [0, -.27, 0], [.035, .2, .035], [70, 74, 84]);
      bx(hA, [0, -.4, 0], [.07, .08, .07], [190, 150, 80]); bx(hA, [0, -.47, 0], [.012, .07, .012], [220, 220, 230]);
      tip = xf(hA, 0, -.505 * k, 0);
    } else if (tool === 'tig') {
      bx(hA, [0, -.1, 0], [.055, .16, .055], [30, 32, 38]); bx(hA, [0, -.26, 0], [.045, .16, .045], [44, 46, 54]);
      bx(hA, [0, -.38, .03], [.07, .07, .07], [44, 46, 54]); bx(hA, [0, -.45, .05], [.078, .09, .078], [226, 214, 190]);
      bx(hA, [0, -.52, .06], [.012, .07, .012], [200, 200, 210]);
      tip = xf(hA, 0, -.55 * k, .06 * k);
    } else if (tool === 'torch') {
      bx(hA, [0, -.1, 0], [.05, .18, .05], [60, 60, 64]); bx(hA, [0, -.34, 0], [.03, .3, .03], [200, 170, 60]);
      tip = xf(hA, 0, -.52 * k, 0);
      const fl = p.flame === undefined ? 1.0 : p.flame;
      if (fl > 0) {
        bx(hA, [0, -.54 - .06 * fl, 0], [.05, .12 * fl + .04, .05], [255, 214, 110], true);
        bx(hA, [0, -.52 - .02 * fl, 0], [.025, .08 * fl + .03, .025], [140, 190, 255], true);
      }
    } else if (tool === 'hammer') {
      bx(hA, [0, -.2, 0], [.04, .32, .04], [120, 80, 40]); bx(hA, [0, -.38, 0], [.05, .05, .2], [80, 86, 96]);
      tip = xf(hA, 0, -.38 * k, .1 * k);
    }
    const ex = L.extra;
    if (ex) tip = _extras(S, ex, bx, root, U, hd, hands, p, L, k, bw, bd, C, tip);
    return { tip, hands, head: hd, U };
  } finally {
    S.dl = old;
  }
}

function _extras(S, ex, bx, root, U, hd, hands, p, L, k, bw, bd, C, tip) {
  const hA = hands.A, hB = hands.B;
  if (ex === 'eletrodo') {
    bx(U, [.3 * bw, .8, 0], [.04, .28, .04], [120, 80, 40]); bx(U, [.3 * bw, .97, 0], [.14, .07, .07], [90, 94, 104]);
    bx(U, [0, .92, 0], [.58 * bw, .05, .34 * bd], [60, 40, 30]);
  } else if (ex === 'mig') {
    prism(S, mm(U, T(0, 1.1 * k, -.3 * k)), .11 * k, .8 * k, C([60, 100, 214]), C([210, 214, 224]));
    prism(S, mm(U, T(.34 * bw * k, .74 * k, 0), RZ(PI / 2)), .15 * k, .1 * k, C([70, 74, 84]), C([230, 150, 40]));
    bx(U, [0, .92, 0], [.58 * bw, .05, .34 * bd], [40, 120, 180]);
  } else if (ex === 'mag') {
    prism(S, mm(U, T(0, 1.05 * k, -.32 * k)), .14 * k, .85 * k, C([150, 152, 158]), C([60, 176, 84]));
    prism(S, mm(U, T(.36 * bw * k, .74 * k, 0), RZ(PI / 2)), .16 * k, .12 * k, C([70, 74, 84]), C([230, 150, 40]));
    for (const dx of [-.14, 0, .14]) bx(hd, [dx, .36, -.04], [.05, .14, .05], [200, 200, 70]);
    bx(U, [0, .92, 0], [.6 * bw, .06, .36 * bd], [20, 60, 30]);
  } else if (ex === 'tig') {
    prism(S, mm(U, T(0, 1.1 * k, -.28 * k)), .09 * k, .7 * k, C([246, 246, 250]), C([232, 192, 62]));
    bx(U, [0, .9, 0], [.5 * bw, .06, .3 * bd], [232, 192, 62]);
    bx(U, [0, 1.14, .165 * bd], [.1, .5, .01], [232, 192, 62]);
  } else if (ex === 'tubular') {
    prism(S, mm(U, T(0, 1.15 * k, -.36 * k), RZ(PI / 2)), .36 * k, .22 * k, C([66, 66, 72]), C([244, 154, 30]));
    prism(S, mm(U, T(0, 1.15 * k, -.36 * k), RZ(PI / 2)), .27 * k, .26 * k, C([244, 154, 30]), C([190, 190, 200]));
    for (const dx of [-.22, -.07, .07, .22]) bx(U, [dx * bw, 1.14, .165 * bd], [.06, .5, .01], [40, 40, 46]);
  } else if (ex === 'submerso') {
    bx(U, [0, 1.14, .17 * bd], [.5 * bw, .3, .04], [230, 190, 50]);
    for (const dx of [-.35, .35]) bx(U, [dx * bw, 1.42, 0], [.3, .12, .5], [80, 86, 100]);
    bx(U, [0, 1.14, -.2], [.6 * bw, .5, .1], [70, 76, 90]);
    if (tip === null) tip = xf(hA, 0, -.4 * k, 0);
    bx(hA, [0, -.3, 0], [.08, .3, .08], [60, 64, 76]);
  } else if (ex === 'oxigas') {
    bx(root, [0, .06, -.62], [.74, .08, .34], [70, 60, 50]);
    prism(S, mm(root, T(-.16 * k, .5 * k, -.62 * k)), .1 * k, .8 * k, C([196, 44, 44]), C([220, 220, 224]));
    prism(S, mm(root, T(.16 * k, .5 * k, -.62 * k)), .1 * k, .8 * k, C([36, 56, 130]), C([220, 220, 224]));
    for (const sx of [-1, 1]) bx(root, [sx * .38, .04, -.62], [.06, .16, .16], [30, 30, 34]);
    bx(hB, [0, -.2, 0], [.04, .5, .04], [110, 70, 40]); bx(hB, [0, .06, .04], [.05, .05, .12], [110, 70, 40]);
    bx(U, [0, 1.14, .165 * bd], [.5, .06, .01], [90, 60, 40]);
    for (const sx of [-1, 1]) bx(U, [sx * .16, 1.2, .17 * bd], [.05, .45, .01], [80, 50, 36]);
  } else if (ex === 'ponto') {
    const j = p.jaw === undefined ? .6 : p.jaw;
    bx(hA, [0, -.14, 0], [.1, .16, .1], [150, 156, 168]);
    bx(hA, [0, -.24, .1 + .07 * j], [.07, .07, .32], [200, 118, 66]); bx(hA, [0, -.34, .1 + .07 * j], [.05, .05, .1], [230, 150, 90]);
    bx(hA, [0, -.24, -.1 - .07 * j], [.07, .07, .32], [200, 118, 66]); bx(hA, [0, -.34, -.1 - .07 * j], [.05, .05, .1], [230, 150, 90]);
    bx(U, [0, 1.14, .165], [.34, .26, .01], [40, 112, 214]); bx(U, [0, 1.14, .17], [.14, .14, .01], [255, 220, 80], true);
    tip = xf(hA, 0, -.38 * k, 0);
  } else if (ex === 'arbitro') {
    for (const dx of [-.21, -.105, 0, .105, .21]) bx(U, [dx * bw, 1.14, .165 * bd], [.045, .5, .01], [24, 24, 28]);
    bx(hd, [.05, -.12, .22], [.05, .035, .05], [200, 204, 212]); bx(hd, [.12, -.14, .2], [.012, .1, .01], [200, 204, 212]);
    if (p.card) bx(hB, [0, -.22, .02], [.16, .24, .02], p.card === 'y' ? [240, 200, 40] : [210, 40, 40]);
  } else if (ex === 'judge') {
    bx(U, [0, 1.14, .165 * bd], [.12, .5, .01], [246, 246, 250]); bx(U, [0, 1.22, .172 * bd], [.05, .32, .01], [180, 30, 40]);
    if (p.card !== undefined && p.card !== null) {
      const hp = [hA[3], hA[7], hA[11]];
      const Mc = T(hp[0], hp[1] + .34, hp[2] + .06);
      S.box(Mc, [.5, .38, .03], [250, 250, 244]);
      S.box(T(hp[0], hp[1] + .12, hp[2] + .04), [.03, .26, .03], [60, 50, 40]);
    }
  } else if (ex === 'inspetor') {
    bx(U, [0, 1.14, .17 * bd], [.58 * bw, .5, .02], [240, 220, 40]);
    for (const dx of [-.17, .17]) bx(U, [dx, 1.14, .182 * bd], [.07, .5, .01], [230, 230, 236]);
    bx(U, [0, 1.0, .182 * bd], [.56 * bw, .06, .01], [230, 230, 236]);
    bx(hB, [0, -.18, .1], [.3, .38, .03], [150, 110, 64]); bx(hB, [0, -.18, .12], [.26, .33, .02], [244, 244, 244]);
    bx(hA, [0, -.14, 0], [.03, .22, .03], [60, 60, 66]);
    bx(hA, [0, -.3, 0], [.14, .14, .03], [180, 210, 230]);
  } else if (ex === 'chefe') {
    bx(U, [0, 1.16, .17 * bd], [.06, .34, .01], [180, 30, 30]);
  }
  return tip;
}

/* ---------- poses ---------- */
function lerpPose(a, b, u) {
  const out = Object.assign({}, a);
  for (const kx in b) {
    const vb = b[kx], va = a[kx] === undefined ? 0 : a[kx];
    out[kx] = (typeof vb === 'number' && typeof va === 'number') ? va + (vb - va) * u : vb;
  }
  return out;
}
function poseIdle(t, ph) {
  ph = ph || 0; const s = Math.sin(t * 2.4 + ph);
  return { bob: .012 * s, aA: -.1 + .05 * s, aB: -.1 - .05 * s, bA: .12, bB: .12, eA: -.2, eB: -.2, blink: ((t * 0.9 + ph) % 3.1) < .08 ? 1 : 0 };
}
function poseGuard(t, ph) {
  ph = ph || 0; const s = Math.sin(t * 5.0 + ph);
  return { bob: .02 * s, lean: .08, aA: -.95, eA: -1.9, bA: .25, aB: -1.05, eB: -1.85, bB: .25, lgA: -.22, lgB: .28, head: .05 };
}
function poseWalk(t, ph, sp) {
  ph = ph || 0; sp = sp || 6.0; const s = Math.sin(t * sp + ph);
  return { bob: .02 * Math.abs(s), lgA: .55 * s, lgB: -.55 * s, aA: -.55 * s, aB: .55 * s, eA: -.25, eB: -.25, bA: .1, bB: .1 };
}
function poseCheer(t, ph) {
  ph = ph || 0; const s = Math.sin(t * 7 + ph);
  return { bob: .05 * Math.abs(s), aA: -2.7 + .25 * s, aB: -2.7 - .25 * s, bA: .3, bB: .3, eA: -.2, eB: -.2, head: -.15 };
}
function posePunch(u, side) {
  const k = Math.sin(clamp(u) * PI);
  const ps = poseGuard(0, 0);
  const kk = side === 'B' ? 'B' : 'A';
  ps['a' + kk] = -.95 - .62 * k; ps['e' + kk] = -1.9 + 1.75 * k;
  ps.lean = .08 + .3 * k; ps.lgA = -.22 - .25 * k; ps.lgB = .28 + .2 * k;
  return ps;
}
function poseKick(u) {
  const k = Math.sin(clamp(u) * PI);
  const ps = poseGuard(0, 0);
  ps.lgA = -.22 - 1.25 * k; ps.lean = .08 - .22 * k; ps.lgB = .28 + .1 * k;
  ps.aA = -.95 + .5 * k; ps.aB = -1.05 + .5 * k; ps.head = .05 - .1 * k;
  return ps;
}
function poseBlock(t, ph) {
  ph = ph || 0; const s = Math.sin(t * 6 + ph);
  return { bob: .01 * s, lean: .12, aA: -1.5, eA: -2.35, bA: .55, aB: -1.5, eB: -2.35, bB: .55, lgA: -.2, lgB: .3, head: .15 };
}
function poseHurt(u) {
  const k = Math.sin(clamp(u) * PI);
  return { lean: -.35 * k, head: -.35 * k, aA: -.3 - .6 * k, aB: -.3 - .6 * k, bA: .4 + .6 * k, bB: .4 + .6 * k, eA: -.3, eB: -.3, lgA: .2 * k, lgB: -.2 * k, flash: u < 1 ? .6 * (1 - u) : 0 };
}
function posePoint(t, ph) { const d = poseIdle(t, ph); d.aA = -1.55; d.eA = -.1; d.bA = .05; return d; }
function poseTalk(t, ph, mouth) {
  ph = ph || 0; const d = poseIdle(t, ph); d.mouth = mouth || 0;
  const s = Math.sin(t * 3.1 + ph);
  d.aA = -.5 + .35 * s; d.eA = -1.0 - .3 * s;
  return d;
}
function poseWeld(t, ph, tool) {
  ph = ph || 0; const s = Math.sin(t * 2.0 + ph);
  return { tool: tool || 'mig', visor: 0.0, bob: .01 * s, aA: -1.0, eA: -.75, bA: .18, aB: -.45, eB: -.9, bB: .2, lean: .14, head: .28, lgA: -.12, lgB: .12 };
}
function poseDown() { return { head: -.3, aA: -.3, aB: -.3, bA: .5, bB: .5, eA: -.2, eB: -.2 }; }

/* ---------- figurantes ---------- */
function crowdMember(S, x, y, z, c1, c2, up, skin) {
  S.dl = 1.8;
  S.box(T(x, y + .45, z), [.36, .5, .24], c1);
  S.box(T(x, y + .86, z), [.26, .26, .24], skin);
  S.box(T(x, y + .99, z), [.28, .08, .26], c2);
  for (const sx of [-1, 1]) {
    if (up > 0) S.box(T(x + sx * .22, y + .72 + .22 * up, z), [.08, .36, .08], c1);
    else S.box(T(x + sx * .21, y + .46, z), [.08, .34, .08], c1);
  }
}

/* ---------- retratos (caixa de diálogo) ---------- */
const _PORT = {};
function portrait(key, mouth, size, bg) {
  size = size || 56; bg = bg || [24, 34, 84];
  const mq = Math.round(clamp(mouth || 0) * 2);
  const ck = key + '|' + mq + '|' + size;
  if (_PORT[ck]) return _PORT[ck];
  const L = LOOK[key], k = L.k;
  const S = new S3();
  actor(S, Mid(), { mouth: mq / 2, visor: 1.0, layer: 3 }, L);
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, size);
  gr.addColorStop(0, 'rgb(' + bg.join(',') + ')');
  gr.addColorStop(1, 'rgb(' + bg.map(v => (v * .55 + 20) | 0).join(',') + ')');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const hy = 1.70 * k + (key === 'SU' ? .18 : 0);
  S.render(g, [0, hy + .10 * k, 1.78 * k * (key === 'SU' ? 1.18 : 1.0)], [0, hy + .06 * k, 0], { fov: 40, vw: size, vh: size, amb: .62 });
  _PORT[ck] = cv;
  return cv;
}

/* coloca um personagem na cena: raiz em (x, y, z), olhando para 'face' (rad, +x = PI/2) */
const TOOL_OF = { EL: 'stick', MI: 'mig', MA: 'mig', TI: 'tig', TU: 'mig', VO: 'torch' };
function put(S, key, x, y, z, face, pose, rx) {
  const p = Object.assign({}, pose || {});
  if (p.tool === undefined && TOOL_OF[key] && !p.notool) p.tool = TOOL_OF[key];
  const root = mm(T(x, y, z), RY(face || 0), RX(rx || 0));
  return actor(S, root, p, LOOK[key]);
}
