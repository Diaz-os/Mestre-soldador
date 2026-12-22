'use strict';
/* Interface: caixa de diálogo estilo RPG, perguntas, transições, cenas e estado do jogo. */

const Game = {
  weld: null,            // { total, bead, pen, clean, grade }  melhor solda feita
  fighter: null,         // chave do lutador escolhido
  stage: 0, opps: [],    // campeonato
  wins: 0,
  introDone: false,
  gateHint: false,
  returnLoss: false,
  reduced: false,
  paused: false,
  t: 0
};

/* guardar um pouco de progresso (opcional, nunca quebra o jogo) */
const Save = {
  get() { try { return JSON.parse(localStorage.getItem('mestre-soldador') || '{}'); } catch (e) { return {}; } },
  set(o) { try { localStorage.setItem('mestre-soldador', JSON.stringify(Object.assign(Save.get(), o))); } catch (e) { } }
};

/* ---------- cenas e transições ---------- */
const Scenes = {
  cur: null, name: '', reg: {}, fade: 0, fadeDir: 0, pending: null, fadeSpeed: 4.0,
  add(name, sc) { this.reg[name] = sc; },
  go(name, arg, instant) {
    if (!this.reg[name]) { console.warn('cena desconhecida', name); return; }
    if (instant || !this.cur) { this._swap(name, arg); this.fade = 0; this.fadeDir = 0; return; }
    this.pending = [name, arg]; this.fadeDir = 1;
  },
  _swap(name, arg) {
    if (this.cur && this.cur.exit) this.cur.exit();
    this.name = name; this.cur = this.reg[name];
    Input.clear();
    if (this.cur.enter) this.cur.enter(arg || {});
  },
  update(dt) {
    if (this.fadeDir === 1) {
      this.fade = Math.min(1, this.fade + dt * this.fadeSpeed);
      if (this.fade >= 1 && this.pending) { const p = this.pending; this.pending = null; this._swap(p[0], p[1]); this.fadeDir = -1; }
    } else if (this.fadeDir === -1) {
      this.fade = Math.max(0, this.fade - dt * this.fadeSpeed);
      if (this.fade <= 0) this.fadeDir = 0;
    }
    if (this.cur && this.cur.update && this.fadeDir !== 1) this.cur.update(dt);
    Game.t += dt;
  },
  draw(g) {
    if (this.cur) this.cur.draw(g);
    if (this.fade > 0) { g.fillStyle = 'rgba(0,0,0,' + this.fade + ')'; g.fillRect(0, 0, W, H); }
  },
  get busy() { return this.fadeDir !== 0; }
};

/* ---------- caixa de diálogo ---------- */
const Dialog = {
  list: [], i: 0, active: false, shown: 0, onDone: null, done: false, t: 0, ph: 0, key: 'M',
  say(ids, onDone) {
    this.list = ids.slice(); this.i = -1; this.onDone = onDone || null; this.active = true;
    this.next();
  },
  next() {
    this.i++;
    if (this.i >= this.list.length) {
      this.active = false; Snd.stopVoice();
      const cb = this.onDone; this.onDone = null;
      if (cb) cb();
      return;
    }
    const id = this.list[this.i], ln = LINES[id];
    this.id = id; this.line = ln; this.key = SPK_ACT[ln.sp] || 'M';
    this.dur = Snd.voice(id) || Math.max(1.5, ln.cap.length * .06);
    this.t0 = performance.now() / 1000; this.shown = 0; this.t = 0; this.done = false;
    this.ph = (this.i * 1.7) % 6;
    this.typed = false;
  },
  get typingDone() { return this.shown >= this.line.cap.length; },
  update(dt) {
    if (!this.active) return;
    this.t += dt;
    const el = Math.max(0, performance.now() / 1000 - this.t0);
    const n = this.line.cap.length;
    const frac = Math.min(1, el / Math.max(.4, this.dur * .92));
    this.shown = Math.max(this.shown, Math.min(n, Math.ceil(frac * n)));
    if (Input.hit('a')) {
      if (!this.typingDone) this.shown = n;
      else { Snd.sfx('blip'); this.next(); }
    }
  },
  /* desenha a caixa dentro da área [y0, 360] */
  draw(g, y0) {
    if (!this.active) return;
    y0 = y0 || 286;
    const ln = this.line;
    const mouth = Snd.voiceId() === this.id && !this.typingDone ? Snd.mouth() : 0;
    panel(g, 6, y0, 473, 355, [26, 44, 128], [8, 14, 58]);
    const port = portrait(this.key, mouth, 56);
    g.drawImage(port, 12, y0 + 6);
    g.strokeStyle = 'rgb(225,232,255)'; g.strokeRect(11.5, y0 + 5.5, 57, 57);
    nameTab(g, 74, y0 - 8, SPK_NAME[ln.sp] || ln.sp, SPK_COL[ln.sp] || [150, 70, 10]);
    const full = ln.cap, txtv = full.slice(0, this.shown);
    const lines = wrapText(g, full, F11, 384);
    let used = 0;
    for (let k = 0; k < lines.length; k++) {
      const part = txtv.slice(used, used + lines[k].length + (k < lines.length - 1 ? 1 : 0));
      ltext(g, 76, y0 + 14 + k * 14, part.replace(/\s+$/, ''), F11, WHITE);
      used += lines[k].length + 1;
    }
    if (this.typingDone) {
      const bl = ((Game.t * 2.2) % 1) < .62;
      if (bl) { g.fillStyle = rgb(GOLD); g.beginPath(); g.moveTo(452, y0 + 48); g.lineTo(462, y0 + 48); g.lineTo(457, y0 + 54); g.closePath(); g.fill(); }
    }
  }
};

/* ---------- pergunta com opções ---------- */
const Ask = {
  active: false, opts: [], sel: 0, text: '', cb: null,
  open(text, opts, cb) { this.active = true; this.text = text; this.opts = opts; this.sel = 0; this.cb = cb; Input.clear(); },
  update(dt) {
    if (!this.active) return;
    if (Input.hit('up') || Input.hit('left')) { this.sel = (this.sel + this.opts.length - 1) % this.opts.length; Snd.sfx('select'); }
    if (Input.hit('down') || Input.hit('right')) { this.sel = (this.sel + 1) % this.opts.length; Snd.sfx('select'); }
    if (Input.hit('a')) { this.active = false; Snd.sfx('ok'); const cb = this.cb; this.cb = null; cb(this.sel); }
    else if (Input.hit('b')) { this.active = false; Snd.sfx('blip'); const cb = this.cb; this.cb = null; cb(-1); }
  },
  draw(g, y0) {
    if (!this.active) return;
    y0 = y0 || 286;
    const n = this.opts.length;
    const h = 24 + n * 18;
    const w = 244, x0 = 480 - w - 10, yy = y0 - h + 70 - 22;
    panel(g, x0, yy, x0 + w, yy + h, [26, 44, 128], [8, 14, 58]);
    ltext(g, x0 + 10, yy + 8, this.text, F11, GOLD);
    for (let i = 0; i < n; i++) {
      const on = i === this.sel, y = yy + 24 + i * 18;
      if (on) { g.fillStyle = 'rgba(255,214,90,.22)'; g.fillRect(x0 + 6, y - 2, w - 12, 16); g.fillStyle = rgb(GOLD); g.beginPath(); g.moveTo(x0 + 10, y + 1); g.lineTo(x0 + 17, y + 6); g.lineTo(x0 + 10, y + 11); g.closePath(); g.fill(); }
      ltext(g, x0 + 24, y, this.opts[i], F11, on ? WHITE : [170, 182, 220]);
    }
  }
};

/* ---------- cenário estático guardado ---------- */
const _SBG = {};
function staticBG(key, cam, vh, build, sky) {
  if (!_SBG[key]) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    if (sky) skyGrad(g, sky[0], sky[1], H);
    const S = new S3(); build(S);
    S.render(g, cam.eye, cam.tgt, { fov: cam.fov, vw: W, vh, amb: .62, fogc: [14, 16, 34], fog0: 16, fog1: 34 });
    _SBG[key] = cv;
  }
  return _SBG[key];
}

/* texto de dica de controles conforme o dispositivo */
function ctlHint(desktop, touch) { return Input.touch ? touch : desktop; }

/* ---------- vinheta e brilho do arco ---------- */
function flashScreen(g, a, col) {
  if (a <= 0) return;
  g.fillStyle = rgb(col || [255, 255, 255], Math.min(1, a)); g.fillRect(0, 0, W, H);
}

/* seta saltitante (objetivo) */
function arrowDown(g, x, y, t, col) {
  const b = Math.sin(t * 6) * 3;
  g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.moveTo(x - 7, y + b + 1); g.lineTo(x + 9, y + b + 1); g.lineTo(x + 1, y + b + 14); g.closePath(); g.fill();
  g.fillStyle = rgb(col || GOLD); g.beginPath(); g.moveTo(x - 8, y + b); g.lineTo(x + 8, y + b); g.lineTo(x, y + b + 13); g.closePath(); g.fill();
  g.strokeStyle = 'rgb(120,70,0)'; g.lineWidth = 1; g.stroke();
}

/* barra de objetivo no rodapé (quando não há diálogo) */
function objectiveBar(g, y0, label, text, hint) {
  panel(g, 6, y0 + 8, 473, 355, [26, 44, 128], [8, 14, 58]);
  ltext(g, 16, y0 + 17, label, F10, GOLD);
  const lines = wrapText(g, text, F13, 440);
  for (let i = 0; i < lines.length; i++) ltext(g, 16, y0 + 32 + i * 16, lines[i], F13, WHITE);
  if (hint) rtext(g, 466, y0 + 17, hint, F9, [160, 176, 224]);
}
