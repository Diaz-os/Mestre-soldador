'use strict';
/* Oficina: o Mestre, o Inspetor, o Chefe, a bancada e o portão da arena. O jogador anda com o Zeca. */

function makeCam(eye, tgt, fov, vw, vh) {
  const fwd = norm3([tgt[0] - eye[0], tgt[1] - eye[1], tgt[2] - eye[2]]);
  const right = norm3(cross3(fwd, [0, 1, 0]));
  const up = cross3(right, fwd);
  const foc = (vh / 2) / Math.tan(fov * PI / 360);
  return new Cam(eye, fwd, right, up, foc, vw, vh);
}

/* sombra redonda no chão */
function blob(g, cam, x, y, z, r, a) {
  const c = cam.project([x, y, z]), e = cam.project([x + r, y, z]);
  const rx = Math.abs(e[0] - c[0]), ry = rx * .38;
  g.fillStyle = 'rgba(0,0,0,' + (a === undefined ? .32 : a) + ')';
  g.beginPath(); g.ellipse(c[0], c[1], rx, ry, 0, 0, 2 * PI); g.fill();
}

/* bolha "A" sobre o alvo */
function pressBubble(g, x, y, t) {
  const b = Math.sin(t * 7) * 1.5;
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(x + 1, y + b + 1, 9, 0, 2 * PI); g.fill();
  g.fillStyle = rgb(GOLD); g.beginPath(); g.arc(x, y + b, 9, 0, 2 * PI); g.fill();
  g.strokeStyle = 'rgb(120,70,0)'; g.lineWidth = 1; g.stroke();
  g.beginPath(); g.moveTo(x - 3, y + b + 8); g.lineTo(x + 3, y + b + 8); g.lineTo(x, y + b + 13); g.closePath(); g.fillStyle = rgb(GOLD); g.fill(); g.stroke();
  ctext(g, x, y + b - 6, '!', F13, [90, 40, 0], null);
}

const WS = {
  cam: { eye: [0.4, 3.9, 8.4], tgt: [0.4, 0.9, -0.6], fov: 44 },
  bench: { x: -0.6, z: -1.55, w: 2.4 },
  npc: { M: { x: -2.6, z: -1.1, face: 1.1 }, IN: { x: 2.7, z: -1.5, face: -.7 }, CH: { x: -5.1, z: -1.7, face: .7 } },
  gate: { x: 5.4, z: -2.1 },
  bounds: { x0: -6.3, x1: 6.3, z0: -2.3, z1: 3.5 }
};

/* a bancada é desenhada junto com os personagens para a ordem de profundidade ficar certa */
function benchDyn(S, x, z, w) {
  const L = 2;
  S.box(T(x, .93, z), [w, .12, .95], [140, 100, 62], false, L);
  S.box(T(x, 1.0, z), [w - .3, .03, .7], [150, 156, 168], false, L);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.box(T(x + sx * (w / 2 - .1), .45, z + sz * .38), [.1, .9, .1], [60, 64, 76], false, L);
  S.box(T(x, .5, z), [w - .3, .08, .8], [96, 70, 44], false, L);
  S.box(T(x - .55, 1.08, z), [.6, .12, .4], [110, 116, 130], false, L);
  S.box(T(x + .1, 1.08, z), [.6, .12, .4], [118, 124, 138], false, L);
  S.box(T(x + .8, 1.1, z + .05), [.34, .16, .26], [200, 70, 50], false, L);                      // caixa de eletrodos
  S.box(T(x - .95, 1.12, z + .1), [.2, .2, .2], [70, 74, 86], false, L);                         // máscara de reserva
}

const WORKSHOP = {
  p: { x: 1.4, z: 2.0, face: 0, moving: false, t: 0 },
  near: null, pending: null, hint: 0,

  enter(arg) {
    if (arg.fromBench) { this.p.x = -0.4; this.p.z = -0.1; }
    else if (arg.fromGate) { this.p.x = 4.6; this.p.z = 0.6; }
    else { this.p.x = 1.4; this.p.z = 2.0; }
    this.t = 0; this.near = null;
    Snd.music('calm');
    if (!Game.introDone) {
      this.p.x = 1.4; this.p.z = 2.0; this.p.face = 0;
      setTimeout(() => { if (Scenes.name === 'workshop' && !Game.introDone) Dialog.say(['w_1', 'w_2', 'w_3', 'w_4'], () => { Game.introDone = true; Save.set({ intro: 1 }); }); }, 450);
    } else if (Game.returnLoss) {
      Game.returnLoss = false;
      setTimeout(() => { if (Scenes.name === 'workshop') Dialog.say(['l_m']); }, 450);
    }
  },

  targets() {
    const n = WS.npc;
    return [
      { id: 'bench', x: WS.bench.x, z: -0.35, r: 1.25, y: 1.95, ay: 1.75 },
      { id: 'M', x: n.M.x, z: n.M.z, r: 1.55, y: 2.45, ay: 2.5 },
      { id: 'IN', x: n.IN.x, z: n.IN.z, r: 1.45, y: 2.45 },
      { id: 'CH', x: n.CH.x, z: n.CH.z, r: 1.45, y: 2.45 },
      { id: 'gate', x: WS.gate.x, z: WS.gate.z + .2, r: 1.6, y: 2.5, ay: 2.7 }
    ];
  },

  act(id) {
    if (id === 'bench') {
      if (!Game.weld) Dialog.say(['w_5', 'w_6', 'w_7'], () => Scenes.go('weld', { first: true }));
      else Ask.open('Soldar de novo?', ['Sim, treinar', 'Agora não'], i => { if (i === 0) Scenes.go('weld', { first: false }); });
    } else if (id === 'M') {
      Dialog.say(Game.weld ? ['w_8'] : ['w_4']);
    } else if (id === 'IN') Dialog.say(['in_tip']);
    else if (id === 'CH') Dialog.say(['ch_tip']);
    else if (id === 'gate') {
      if (!Game.weld) Dialog.say(['gate_no']);
      else { Snd.sfx('whoosh'); Scenes.go('roster'); }
    }
  },

  update(dt) {
    this.t += dt;
    const p = this.p;
    if (Dialog.active) { Dialog.update(dt); p.moving = false; return; }
    if (Ask.active) { Ask.update(dt); p.moving = false; return; }
    let dx = Input.axisX(), dz = Input.axisY();
    const l = Math.hypot(dx, dz);
    p.moving = l > 0;
    if (l > 0) {
      dx /= l; dz /= l;
      p.x += dx * 3.1 * dt; p.z += dz * 3.1 * dt;
      const ta = Math.atan2(dx, dz);
      let d = ta - p.face; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI;
      p.face += d * Math.min(1, dt * 14);
      p.t += dt;
    }
    // limites e colisões
    const B = WS.bounds;
    p.x = clamp(p.x, B.x0, B.x1); p.z = clamp(p.z, B.z0, B.z1);
    const bx0 = WS.bench.x - WS.bench.w / 2 - .25, bx1 = WS.bench.x + WS.bench.w / 2 + .25, bz0 = -2.4, bz1 = WS.bench.z + .75;
    if (p.x > bx0 && p.x < bx1 && p.z < bz1 && p.z > bz0) {
      const pl = p.x - bx0, pr = bx1 - p.x, pb = bz1 - p.z;
      const m = Math.min(pl, pr, pb);
      if (m === pb) p.z = bz1; else if (m === pl) p.x = bx0; else p.x = bx1;
    }
    for (const k of ['M', 'IN', 'CH']) {
      const n = WS.npc[k]; const ddx = p.x - n.x, ddz = p.z - n.z, d = Math.hypot(ddx, ddz);
      if (d < .62) { const s = (.62 - d) / (d || 1); p.x += ddx * s; p.z += ddz * s; }
    }
    // alvo mais próximo
    let best = null, bd = 1e9;
    for (const t of this.targets()) {
      const d = Math.hypot(p.x - t.x, p.z - t.z);
      if (d < t.r && d < bd) { bd = d; best = t; }
    }
    this.near = best;
    if (best && Input.hit('a')) { Snd.sfx('select'); this.act(best.id); }
    // NPCs viram para o jogador
    for (const k of ['M', 'IN', 'CH']) {
      const n = WS.npc[k];
      const want = Math.atan2(p.x - n.x, p.z - n.z);
      const fx = (best && best.id === k) ? want : n.face0 === undefined ? (n.face0 = n.face) : n.face0;
      let d = fx - n.face; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI;
      n.face += d * Math.min(1, dt * 5);
    }
  },

  objective() {
    if (!Game.introDone) return null;
    if (!Game.weld) return { id: 'bench', text: 'Vá até a bancada e solde as duas chapas.' };
    return { id: 'gate', text: 'Boa! Agora vá até o portão da arena. Ou treine mais na bancada.' };
  },

  draw(g) {
    const C = WS.cam, vh = VH;
    g.drawImage(staticBG('workshop', C, vh, workshopWorld, [[30, 36, 56], [30, 36, 56]]), 0, 0);
    const cam0 = makeCam(C.eye, C.tgt, C.fov, W, vh);
    const S = new S3();
    const t = Game.t, p = this.p;
    blob(g, cam0, p.x, .01, p.z, .5);
    for (const k of ['M', 'IN', 'CH']) blob(g, cam0, WS.npc[k].x, .01, WS.npc[k].z, .5);
    benchDyn(S, WS.bench.x, WS.bench.z, WS.bench.w);
    const talking = Dialog.active ? Dialog.key : null;
    const mouth = Dialog.active && Snd.voiceId() === Dialog.id ? Snd.mouth() : 0;
    const L2 = { layer: 2 };
    for (const k of ['M', 'IN', 'CH']) {
      const n = WS.npc[k];
      const ps = talking === k ? poseTalk(t, k.length, mouth) : (k === 'M' && !Game.weld && Game.introDone ? posePoint(t, 1) : poseIdle(t, k.length * 1.3));
      put(S, k, n.x, 0, n.z, n.face, Object.assign(ps, L2, { notool: true }));
    }
    const pz = this.p.moving ? poseWalk(p.t, 0, 9.5) : (talking === 'Z' ? poseTalk(t, 2, mouth) : poseIdle(t, 0));
    put(S, 'Z', p.x, 0, p.z, p.face, Object.assign(pz, L2, { notool: true }));
    dynRender(g, S, C, vh, .7);

    // alvos
    const obj = this.objective();
    if (obj && !Dialog.active && !Ask.active) {
      const tg = this.targets().find(q => q.id === obj.id);
      const s = cam0.project([tg.x, tg.ay || tg.y + .3, tg.id === 'bench' ? WS.bench.z : tg.z]);
      arrowDown(g, s[0], s[1] - 20, t);
    }
    if (this.near && !Dialog.active && !Ask.active) {
      const tg = this.near;
      const s = cam0.project([tg.x, tg.y, tg.id === 'bench' ? WS.bench.z : tg.z]);
      pressBubble(g, s[0], s[1] - 4, t);
    }
    // rótulos dos personagens
    for (const k of ['M', 'IN', 'CH']) {
      if (!(this.t < 7 || (this.near && this.near.id === k))) continue;
      const n = WS.npc[k], s = cam0.project([n.x, 2.15, n.z]);
      ctext(g, s[0], s[1] - 8, SPK_NAME[k], F9, [255, 240, 200]);
    }
    if (this.t < 4) { const sz = cam0.project([p.x, 2.15, p.z]); ctext(g, sz[0], sz[1] - 8, 'ZECA', F9, [160, 240, 190]); }
    const gt = cam0.project([WS.gate.x, 3.9, -3.2]);
    ctext(g, gt[0], gt[1] - 6, 'ARENA', F11, [60, 40, 0], null);

    // rodapé
    if (Dialog.active) Dialog.draw(g, 286);
    else if (Ask.active) { objectiveBar(g, 276, 'OFICINA', Game.weld ? 'O que vai fazer?' : '...', ''); Ask.draw(g, 286); }
    else {
      const ob = this.objective();
      objectiveBar(g, 276, 'OBJETIVO', ob ? ob.text : 'Fale com o Mestre!', ctlHint('SETAS: andar  ·  ENTER: falar/usar', ''));
    }
  }
};
Scenes.add('workshop', WORKSHOP);
