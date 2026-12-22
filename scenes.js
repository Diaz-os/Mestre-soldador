'use strict';
/* Título, escolha do lutador e tela de campeão. */

/* ---------- TÍTULO ---------- */
const TCAM = { eye: [0, 2.3, 8.9], tgt: [0, 1.55, 0], fov: 44 };
const TITLE = {
  sel: 0, opts: [], t: 0,
  enter() {
    this.t = 0; this.sel = 0;
    const sv = Save.get();
    this.opts = sv.intro ? [{ t: 'CONTINUAR', a: 'cont' }, { t: 'NOVO JOGO', a: 'new' }] : [{ t: 'JOGAR', a: 'new' }];
    Snd.music('hero');
    if (!this.voiced) { this.voiced = true; Snd.voice('t_title'); }
  },
  update(dt) {
    this.t += dt;
    if (this.opts.length > 1) {
      if (Input.hit('up') || Input.hit('left')) { this.sel = (this.sel + this.opts.length - 1) % this.opts.length; Snd.sfx('select'); }
      if (Input.hit('down') || Input.hit('right')) { this.sel = (this.sel + 1) % this.opts.length; Snd.sfx('select'); }
    }
    if (Input.hit('a') && this.t > .5) {
      const a = this.opts[this.sel].a;
      Snd.sfx('bell', { vol: .7 });
      if (a === 'new') { Game.weld = null; Game.introDone = false; Game.fighter = null; Game.stage = 0; Save.set({ intro: 0, weld: null }); }
      else { const sv = Save.get(); Game.weld = sv.weld || null; Game.introDone = true; }
      Scenes.go('workshop');
    }
  },
  draw(g) {
    const t = Game.t;
    g.drawImage(bgImage(TCAM, { up: 0, vh: H, ring: true, seed: 3 }), 0, 0);
    const cam0 = makeCam(TCAM.eye, TCAM.tgt, TCAM.fov, W, H);
    const S = new S3();
    const xs = [-4.1, -3.0, -1.9, -.9, 1.0, 2.0, 3.1, 4.2];
    for (let i = 0; i < 8; i++) {
      const k = ORDER[i], x = xs[i], z = -.4 - (i % 2) * .3;
      blob(g, cam0, x, FY + .01, z, .5, .3);
      const ps = ((Math.floor(t * 1.3 + i) % 4) === 0) ? poseCheer(t + i, i) : poseGuard(t + i * .7, i);
      put(S, k, x, FY, z, x < 0 ? .5 : -.5, ps);
    }
    blob(g, cam0, -.3, FY + .01, 1.3, .5, .3); blob(g, cam0, .7, FY + .01, 1.3, .5, .3);
    put(S, 'M', -.3, FY, 1.3, .25, Object.assign(posePoint(t, 1), { notool: true }));
    put(S, 'Z', .7, FY, 1.3, -.25, Object.assign(poseCheer(t * .8, 2), { notool: true }));
    dynRender(g, S, TCAM, H, .74);
    beams(g, t, 3, .07, H);
    // título
    const bob = Math.sin(t * 2) * 2;
    ctext(g, 240, 14 + bob, 'MESTRE', F46, GOLD, [120, 40, 0], 3);
    ctext(g, 240, 56 + bob, 'SOLDADOR', F46, GOLD, [120, 40, 0], 3);
    ctext(g, 240, 104 + bob, 'A GRANDE LUTA', F20, [255, 160, 70], [70, 20, 0], 2);
    // menu
    const y0 = 262;
    if (this.opts.length > 1) {
      for (let i = 0; i < this.opts.length; i++) {
        const on = i === this.sel;
        ctext(g, 240, y0 + i * 22, (on ? '▶ ' : '') + this.opts[i].t + (on ? ' ◀' : ''), F16, on ? WHITE : [150, 164, 210], [20, 10, 40], 2);
      }
    } else if (((t * 1.8) % 1) < .65) ctext(g, 240, y0 + 8, ctlHint('PRESSIONE ENTER', 'TOQUE EM OK'), F16, WHITE, [20, 10, 40], 2);
    ctext(g, 240, 338, ctlHint('SETAS / WASD: mover  ·  ENTER ou J: OK  ·  K: voltar  ·  ESC: pausa', 'D-PAD: mover  ·  OK / VOLTAR  ·  botão II: pausa'), F9, [180, 196, 240]);
  }
};
Scenes.add('title', TITLE);

/* ---------- ESCOLHA DO LUTADOR ---------- */
const RCAM = { eye: [0, 2.05, 9.8], tgt: [0, 1.0, 0], fov: 40 };
const ROSTER = {
  sel: 0, t: 0, ph: 0,
  enter() {
    this.t = 0; Game.stage = 0; Game.opps = []; Game.fighter = null;
    const k = Game.lastPick || 'EL'; this.sel = Math.max(0, ORDER.indexOf(k));
    Snd.music('hero');
    this.said = false;
    Snd.voice('ro_intro');
    this.introT = Game.t;
  },
  update(dt) {
    this.t += dt;
    let d = 0;
    if (Input.hit('left')) d = -1; else if (Input.hit('right')) d = 1;
    if (d) { this.sel = (this.sel + d + 8) % 8; Snd.sfx('select'); Snd.voice('ro_' + ORDER[this.sel]); this.t0 = Game.t; }
    if (Input.hit('b')) { Snd.sfx('blip'); Scenes.go('workshop', { fromGate: true }); return; }
    if (Input.hit('a') && this.t > .3) {
      const k = ORDER[this.sel];
      Game.fighter = k; Game.lastPick = k; Game.stage = 0;
      const others = ORDER.filter(x => x !== k);
      for (let i = others.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const tmp = others[i]; others[i] = others[j]; others[j] = tmp; }
      Game.opps = others.slice(0, 3);
      Snd.sfx('bell', { vol: .7 });
      Scenes.go('fight', { p1: k, p2: Game.opps[0] });
    }
  },
  draw(g) {
    const t = Game.t;
    g.drawImage(bgImage(RCAM, { up: 0, vh: H, ring: false, seed: 5, fog: [9, 20] }), 0, 0);
    const cam0 = makeCam(RCAM.eye, RCAM.tgt, RCAM.fov, W, H);
    const S = new S3();
    for (let i = 0; i < 8; i++) {
      const k = ORDER[i], on = i === this.sel, x = (i - 3.5) * 1.12 * (on ? .8 : 1);
      const z = on ? 1.1 : 0, ph = i * 1.1;
      blob(g, cam0, x, 0, z, .5, .35);
      const ps = on ? poseGuard(t * 1.2, ph) : poseIdle(t, ph);
      put(S, k, x, 0, z, on ? 0 : (x < 0 ? .22 : -.22), ps);
    }
    dynRender(g, S, RCAM, H, .74);
    const sel = ORDER[this.sel], F = FIGHTERS[sel];
    { const sp = cam0.project([(this.sel - 3.5) * 1.12 * .8, 1.0, 1.1]); spot(g, sp[0], sp[1], 78, 190, .62, 270); }
    // holofote e seta
    const top = cam0.project([(this.sel - 3.5) * 1.12 * .8, 2.45, 1.1]);
    arrowDown(g, top[0], top[1] - 14, t, GOLD);
    // título
    ctext(g, 240, 8, 'ESCOLHA O SEU LUTADOR', F16, GOLD, [90, 30, 0], 2);
    // painel de informações
    panel(g, 6, 274, 473, 355, [26, 44, 128], [8, 14, 58]);
    nameTab(g, 14, 266, F.name, [F.col[0] * .7, F.col[1] * .7, F.col[2] * .7]);
    const lines = wrapText(g, F.desc, F11, 220);
    for (let i = 0; i < Math.min(2, lines.length); i++) ltext(g, 14, 286 + i * 13, lines[i], F11, WHITE);
    ltext(g, 14, 316, 'ESPECIAL', F9, GOLD);
    ltext(g, 70, 314, F.sp.name, F11, [255, 236, 170]);
    ltext(g, 14, 331, 'custa ' + F.sp.cost + ' de energia', F9, [170, 186, 230]);
    const lab = [['VELOCIDADE', F.spd], ['FORÇA', F.pow], ['RESISTÊNCIA', F.def], ['TÉCNICA', F.tec]];
    for (let i = 0; i < 4; i++) {
      const y = 282 + i * 13;
      ltext(g, 252, y, lab[i][0], F9, [190, 204, 250]);
      for (let j = 0; j < 5; j++) { g.fillStyle = j < lab[i][1] ? rgb(GOLD) : 'rgb(40,50,100)'; g.fillRect(338 + j * 14, y + 1, 12, 8); }
    }
    if (Game.weld) {
      const b = Game.weld.total / 100;
      ltext(g, 252, 336, 'SOLDA ' + Game.weld.grade + ': +' + Math.round(b * 20) + '% vida · +' + Math.round(b * 15) + '% dano', F9, GREEN);
    } else ltext(g, 252, 336, 'Sem solda: bônus pequeno', F9, ORANGE);
    ctext(g, 240, 344, '', F9, WHITE);
    ctext(g, 240, 258, ctlHint('← →: escolher  ·  ENTER: lutar  ·  K: voltar', '← →: escolher  ·  OK: lutar  ·  VOLTAR: oficina'), F9, [200, 214, 250]);
  }
};
Scenes.add('roster', ROSTER);

/* ---------- CAMPEÃO ---------- */
const CCAM = { eye: [0, 1.9, 8.2], tgt: [0, 1.55, 0], fov: 44 };
const CHAMP = {
  t: 0, sel: 0, stage: 'talk', opts: [],
  enter() {
    this.t = 0; this.stage = 'wait'; this.sel = 0;
    Snd.music('credits'); Snd.sfx('cheer'); Snd.sfx('jingle');
    this.opts = [{ t: 'Jogar de novo', a: 'again' }, { t: 'Voltar à oficina', a: 'shop' }];
    setTimeout(() => { if (Scenes.name === 'champion') Dialog.say(['e_champ', 'e_m', 'e_z'], () => { this.stage = 'menu'; }); }, 900);
    Save.set({ champ: 1 });
  },
  exit() { Dialog.active = false; Snd.stopVoice(); },
  update(dt) {
    this.t += dt;
    if (Dialog.active) { Dialog.update(dt); return; }
    if (this.stage === 'menu') {
      if (Input.hit('up') || Input.hit('down')) { this.sel = 1 - this.sel; Snd.sfx('select'); }
      if (Input.hit('a')) {
        Snd.sfx('ok');
        if (this.opts[this.sel].a === 'again') Scenes.go('roster'); else Scenes.go('workshop', { fromGate: true });
      }
    }
  },
  draw(g) {
    const t = Game.t, vh = VH;
    g.drawImage(bgImage(CCAM, { up: Math.floor(t * 3.4) % 2, vh, ring: true, seed: 3 }), 0, 0);
    const cam0 = makeCam(CCAM.eye, CCAM.tgt, CCAM.fov, W, vh);
    const S = new S3();
    const mine = Game.fighter || 'EL';
    const rest = ORDER.filter(k => k !== mine);
    const xs = [-4.2, -3.2, -2.2, -1.2, 1.2, 2.2, 3.2, 4.2];
    for (let i = 0; i < 7; i++) { const x = xs[i + (i >= 4 ? 1 : 0)]; blob(g, cam0, x, FY + .01, -.2, .5, .3); put(S, rest[i], x, FY, -.2, x < 0 ? .4 : -.4, poseCheer(t + i, i)); }
    blob(g, cam0, 0, FY + .01, 1.0, .6, .3);
    put(S, mine, 0, FY, 1.0, 0, poseCheer(t * 1.2, 0));
    blob(g, cam0, -1.3, FY + .01, 1.5, .5, .3); blob(g, cam0, 1.3, FY + .01, 1.5, .5, .3);
    put(S, 'M', -1.3, FY, 1.5, .3, Object.assign(poseCheer(t * .9, 1), { notool: true }));
    put(S, 'Z', 1.3, FY, 1.5, -.3, Object.assign(poseCheer(t * 1.1, 2), { notool: true }));
    dynRender(g, S, CCAM, vh, .74);
    beams(g, t, 3, .09, vh);
    confetti(g, t, 90, vh);
    bigBanner(g, 'CAMPEÃO!', 8, this.t * 2, F46, GOLD);
    ctext(g, 240, 58, FIGHTERS[mine].name, F16, WHITE);
    if (Dialog.active) Dialog.draw(g, 286);
    else if (this.stage === 'menu') {
      panel(g, 100, 292, 380, 350, [26, 44, 128], [8, 14, 58]);
      for (let i = 0; i < 2; i++) {
        const on = i === this.sel, y = 300 + i * 22;
        if (on) { g.fillStyle = 'rgba(255,214,90,.22)'; g.fillRect(108, y - 3, 264, 18); g.fillStyle = rgb(GOLD); g.beginPath(); g.moveTo(114, y + 1); g.lineTo(122, y + 6); g.lineTo(114, y + 11); g.closePath(); g.fill(); }
        ltext(g, 132, y, this.opts[i].t, F13, on ? WHITE : [170, 182, 220]);
      }
    }
  }
};
Scenes.add('champion', CHAMP);
