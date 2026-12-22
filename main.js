'use strict';
/* Início do jogo: carrega tudo, monta a tela, controla o laço de 60 passos por segundo, pausa e botões na tela. */

const STEP = 1 / 60;
const cv = document.getElementById('cv'), g = cv.getContext('2d');
g.imageSmoothingEnabled = false;
let acc = 0, lastTs = 0, started = false, running = false, errRun = 0;

/* ---------- pausa ---------- */
const PAUSE = {
  sel: 0, opts: [], help: false,
  open() {
    if (Scenes.name === 'title') return;
    Game.paused = true; this.sel = 0; this.help = false; Snd.sfx('select');
    this.build();
  },
  build() {
    this.opts = [{ t: 'CONTINUAR', a: 'go' }, { t: 'COMO JOGAR', a: 'help' }, { t: 'SOM: ' + (Snd.muted ? 'DESLIGADO' : 'LIGADO'), a: 'snd' }];
    if (Scenes.name !== 'workshop') this.opts.push({ t: 'VOLTAR À OFICINA', a: 'shop' });
    this.opts.push({ t: 'IR PARA O TÍTULO', a: 'title' });
  },
  update() {
    if (this.help) { if (Input.hit('a') || Input.hit('b') || Input.hit('start')) { this.help = false; Snd.sfx('blip'); } return; }
    if (Input.hit('start') || Input.hit('b')) { Game.paused = false; Snd.sfx('blip'); return; }
    if (Input.hit('up')) { this.sel = (this.sel + this.opts.length - 1) % this.opts.length; Snd.sfx('select'); }
    if (Input.hit('down')) { this.sel = (this.sel + 1) % this.opts.length; Snd.sfx('select'); }
    if (Input.hit('a')) {
      const a = this.opts[this.sel].a; Snd.sfx('ok');
      if (a === 'go') Game.paused = false;
      else if (a === 'help') this.help = true;
      else if (a === 'snd') { Snd.toggleMute(); this.build(); syncMute(); }
      else if (a === 'shop') { Game.paused = false; Dialog.active = false; Ask.active = false; Scenes.go('workshop', { fromGate: true }); }
      else if (a === 'title') { Game.paused = false; Dialog.active = false; Ask.active = false; Scenes.go('title'); }
    }
  },
  drawHelp(g) {
    darken(g, .6);
    panel(g, 30, 24, 449, 335, [26, 44, 128], [8, 14, 58]);
    ctext(g, 240, 32, 'COMO JOGAR', F16, GOLD);
    const kb = !Input.touch;
    const rows = kb ? [
      ['ANDAR', 'setas ou W A S D'], ['OK / SOCO', 'Enter, Espaço ou J'], ['CHUTE / VOLTAR', 'K ou X'], ['GUARDA', 'L, C, Shift ou seta para baixo'], ['ESPECIAL', 'U, V ou I'], ['PAUSA / SOM', 'Esc ou P  /  M']
    ] : [
      ['ANDAR', 'direcional na tela'], ['OK / SOCO', 'botão OK ou SOCO'], ['CHUTE / VOLTAR', 'botão CHUTE ou VOLTAR'], ['GUARDA', 'botão GUARDA ou seta para baixo'], ['ESPECIAL', 'botão ESPECIAL'], ['PAUSA / SOM', 'botões no canto da tela']
    ];
    for (let i = 0; i < rows.length; i++) { ltext(g, 48, 62 + i * 17, rows[i][0], F10, [255, 236, 170]); ltext(g, 176, 62 + i * 17, rows[i][1], F10, WHITE); }
    const tips = ['SOLDA: siga a linha da junta (↑↓) e mantenha a velocidade na faixa verde (←→).', 'Quanto melhor a nota da solda, mais vida e mais dano o seu lutador tem.', 'LUTA: golpes e pancadas enchem a barra de ESPECIAL (a marca branca é o custo).', 'Segure a GUARDA para bloquear quase todo o dano. Vença 2 de 3 rodadas.', 'São 3 lutas: quartas, semifinal e final. Boa sorte, Zeca!'];
    for (let i = 0; i < tips.length; i++) {
      const ls = wrapText(g, tips[i], F10, 372);
      ltext(g, 48, 176 + i * 30, '•', F10, GOLD);
      for (let j = 0; j < ls.length; j++) ltext(g, 60, 176 + i * 30 + j * 12, ls[j], F10, [210, 222, 255]);
    }
    ctext(g, 240, 318, ctlHint('PRESSIONE ENTER PARA VOLTAR', 'TOQUE EM OK PARA VOLTAR'), F9, [180, 196, 240]);
  },
  draw(g) {
    if (this.help) return this.drawHelp(g);
    darken(g, .5);
    const w = 250, h = 40 + this.opts.length * 22, x0 = 115, y0 = 120;
    panel(g, x0, y0, x0 + w, y0 + h, [26, 44, 128], [8, 14, 58]);
    ctext(g, 240, y0 + 8, 'PAUSA', F16, GOLD);
    for (let i = 0; i < this.opts.length; i++) {
      const on = i === this.sel, y = y0 + 34 + i * 22;
      if (on) { g.fillStyle = 'rgba(255,214,90,.22)'; g.fillRect(x0 + 8, y - 3, w - 16, 18); g.fillStyle = rgb(GOLD); g.beginPath(); g.moveTo(x0 + 14, y + 1); g.lineTo(x0 + 22, y + 6); g.lineTo(x0 + 14, y + 11); g.closePath(); g.fill(); }
      ltext(g, x0 + 30, y, this.opts[i].t, F11, on ? WHITE : [170, 182, 220]);
    }
  }
};

/* ---------- laço principal ---------- */
function updateStep() {
  if (Input.hit('start') && !Game.paused && started && Scenes.name !== 'title' && !Scenes.busy) PAUSE.open();
  else if (Game.paused) PAUSE.update();
  else Scenes.update(STEP);
  if (Input.hit('a') || Input.hit('b') || Input.hit('start')) { /* qualquer botão desbloqueia o som */ Snd.resume(); }
  Snd.update();
  Input.endFrame();
}

function drawFrame() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.textBaseline = 'top';
  Scenes.draw(g);
  if (Game.paused) PAUSE.draw(g);
}

function frame(ts) {
  requestAnimationFrame(frame);
  if (!running) return;
  const dt = Math.min(.25, (ts - lastTs) / 1000 || 0); lastTs = ts; acc += dt;
  let n = 0;
  try {
    while (acc >= STEP && n < 6) { updateStep(); acc -= STEP; n++; }
    if (n >= 6) acc = 0;
    drawFrame();
    syncControls();
    errRun = 0;
  } catch (err) {
    console.error('erro no jogo', err);
    acc = 0; errRun++;
    // se o erro se repete, volta para um lugar seguro em vez de travar
    if (errRun === 30) { try { Game.paused = false; Dialog.active = false; Ask.active = false; Input.clear(); Scenes.fade = 0; Scenes.fadeDir = 0; Scenes.pending = null; Scenes.go(Game.introDone ? 'workshop' : 'title', {}, true); } catch (e2) { } }
  }
}

/* ---------- botões na tela ---------- */
const $ = id => document.getElementById(id);
const padState = { key: '' };
function syncControls() {
  const sn = Scenes.name;
  let key = 'menu';
  if (Game.paused) key = 'menu';
  else if (sn === 'fight' && FIGHT.phase !== 'results' && FIGHT.phase !== 'vs' && FIGHT.phase !== 'leaving') key = 'fight';
  else if (sn === 'weld' && WELD.phase !== 'inspect' && WELD.phase !== 'end') key = 'weld';
  if (padState.key === key) return;
  padState.key = key;
  const A = $('bA'), B = $('bB'), C = $('bC'), D = $('bD');
  if (key === 'fight') { A.textContent = 'SOCO'; B.textContent = 'CHUTE'; C.textContent = 'GUARDA'; D.textContent = 'ESPECIAL'; C.hidden = false; D.hidden = false; A.hidden = false; B.hidden = false; }
  else if (key === 'weld') { A.hidden = true; B.hidden = true; C.hidden = true; D.hidden = true; }
  else { A.textContent = 'OK'; B.textContent = 'VOLTAR'; A.hidden = false; B.hidden = false; C.hidden = true; D.hidden = true; }
  document.body.dataset.pad = key;
}

function syncMute() { const b = $('mute'); b.textContent = Snd.muted ? '🔇' : '🔊'; b.setAttribute('aria-label', Snd.muted ? 'Ligar o som' : 'Desligar o som'); }

/* ---------- tamanho da tela ---------- */
function layout() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const coarse = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || Input.touch;
  const showPad = coarse;
  document.body.classList.toggle('touch', showPad);
  let cw, ch, x, y;
  const landscape = vw >= vh;
  if (showPad && !landscape) {
    cw = vw; ch = cw * 3 / 4;
    if (ch > vh * .62) { ch = vh * .62; cw = ch * 4 / 3; }
    x = (vw - cw) / 2; y = 0;
  } else {
    ch = vh; cw = ch * 4 / 3;
    if (cw > vw) { cw = vw; ch = cw * 3 / 4; }
    x = (vw - cw) / 2; y = (vh - ch) / 2;
  }
  cw = Math.floor(cw); ch = Math.floor(ch);
  const sc = $('screen');
  sc.style.width = cw + 'px'; sc.style.height = ch + 'px'; sc.style.left = Math.floor(x) + 'px'; sc.style.top = Math.floor(y) + 'px';
  const s = ch / 360;
  sc.style.setProperty('--scale', s);
  sc.classList.toggle('scan', s >= 1.45);
  sc.style.setProperty('--sl', (2 * s) + 'px');
  // controles
  const pad = $('pad');
  $('top').style.top = (showPad && !landscape ? (ch + 8) : 8) + 'px';
  document.body.classList.toggle('land', landscape);
  if (showPad) {
    if (landscape) { pad.style.cssText = 'left:0;top:0;width:100%;height:100%'; }
    else { pad.style.cssText = 'left:0;top:' + ch + 'px;width:100%;height:' + (vh - ch) + 'px'; }
    const area = landscape ? Math.min(vh, 420) : (vh - ch);
    const u = Math.max(38, Math.min(80, landscape ? Math.min(vh * .14, (vw - cw) / 2 / 3.7 + 8) : Math.min(vw / 7.9, (vh - ch) * .26)));
    document.documentElement.style.setProperty('--u', u + 'px');
  }
}

/* ---------- partida ---------- */
function startGame() {
  if (started) return;
  started = true;
  Snd.ensure(); Snd.unlock();
  $('loading').classList.add('gone');
  Scenes.go('title', {}, true);
  running = true;
  syncMute();
  try { cv.focus(); } catch (e) { }
}

async function boot(data) {
  if (data && typeof data === 'object') { if (data.weld) Game.weld = data.weld; if (data.introDone) Game.introDone = true; }
  Game.reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  Game.fightsPlayed = 0;
  layout();
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', () => setTimeout(layout, 120));
  // botões
  Input.bindDpad($('dpad'), { left: $('bL'), right: $('bR'), up: $('bU'), down: $('bDn') });
  for (const [id, a] of [['bA', 'a'], ['bB', 'b'], ['bC', 'c'], ['bD', 'd']]) Input.bindButton($(id), a);
  $('pause').addEventListener('pointerdown', e => { e.preventDefault(); Input.touch = Input.touch; Input.press('start', 'ui'); setTimeout(() => Input.release('start', 'ui'), 80); });
  $('mute').addEventListener('pointerdown', e => { e.preventDefault(); Snd.ensure(); Snd.resume(); Snd.toggleMute(); syncMute(); });
  window.addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat) { Snd.toggleMute(); syncMute(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && started && !Game.paused && ['fight', 'weld', 'workshop', 'roster'].includes(Scenes.name)) PAUSE.open(); });
  window.addEventListener('touchstart', () => { if (!Input.touch) { Input.touch = true; layout(); } }, { passive: true, once: true });
  // fontes
  const bar = $('bar'), msg = $('msg');
  try { await Promise.all([document.fonts.load('bold 12px DVM', 'Aá'), document.fonts.load('bold 12px DVS', 'Aá')]); } catch (e) { }
  msg.textContent = 'Carregando vozes e música...';
  requestAnimationFrame(frame);
  await Snd.load(p => { bar.style.width = Math.round(p * 100) + '%'; });
  bar.style.width = '100%';
  msg.textContent = '';
  const btn = $('go');
  btn.hidden = false; btn.focus();
  btn.addEventListener('click', startGame);
  window.READY = true;
}

/* depuração e testes */
window.__g = {
  Game, Scenes, FIGHT, WORKSHOP, WELD, ROSTER, TITLE, CHAMP, Input, Snd, Dialog, Ask, PAUSE, ORDER, FIGHTERS,
  step(n) { for (let i = 0; i < (n || 1); i++) updateStep(); },
  draw() { drawFrame(); syncControls(); },
  begin() { started = true; running = false; $('loading').style.display = 'none'; Scenes.go('title', {}, true); },
  run(on) { running = on; }
};

const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ weld: Game.weld, introDone: Game.introDone }));
if (hot && hot.ready) hot.ready(d => boot(d)); else boot(hot && hot.data ? hot.data : {});
