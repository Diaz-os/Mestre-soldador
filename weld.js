'use strict';
/* Minigame de soldar: siga a junta (cima/baixo) e controle a velocidade (esquerda/direita). Depois, a inspeção dá a nota. */

const WELD = (function () {
  const LEN = 1200, STEP = 3, BASE = 70, TX = 150, CY = 156, TOP = 50, BOT = 262;
  const A1 = 36, A2 = 14, F1 = .0112, F2 = .0274;
  const V_LO = .8, V_HI = 1.25;
  const MAXT = 52;

  function seamY(s) {
    const r = Math.min(1, Math.max(0, s) / 150);
    const e = Math.max(0, Math.min(1, (LEN + 40 - s) / 140));
    return CY + (A1 * Math.sin(s * F1 + .6) + A2 * Math.sin(s * F2 + 2.0)) * r * e;
  }
  function speedQ(v) {
    if (v >= V_LO && v <= V_HI) return 1;
    if (v < V_LO) return clamp((v - .25) / (V_LO - .25)) * .65 + .0;
    return clamp(1 - (v - V_HI) / .62) * .9;
  }

  const sc = {
    phase: 'ready', t: 0, first: false,
    pos: 0, ty: CY, vy: 0, vset: 1, veff: 1, drift: 0,
    samples: [], holes: [], sparks: [], nextS: 0,
    slowT: 0, cd: { off: 0, slow: 0, fast: 0, good: 0 }, goodT: 0,
    tip: null, shake: 0, flash: 0, count: 3, cdT: 0, time: 0,
    res: null, step: 0, stepT: 0, ins: null, seamY, LEN,

    enter(arg) {
      this.first = !!arg.first;
      this.phase = 'ready'; this.t = 0; this.count = 3; this.cdT = 0;
      this.pos = -4; this.ty = CY; this.vy = 0; this.vset = 1; this.veff = 1;
      this.samples = []; this.holes = []; this.sparks = []; this.nextS = 0;
      this.slowT = 0; this.cd = { off: -100, slow: -100, fast: -100, good: -100 }; this.goodT = 0; this.tip = null; this.shake = 0; this.flash = 0; this.time = 0;
      this.res = null; this.step = 0; this.stepT = 0;
      Snd.music(null);
      Snd.sfx('blip');
    },
    exit() { Snd.loopOff('sizzle'); Snd.stopVoice(); },

    say(id, key) {
      if (Snd.voiceActive()) return;
      const dur = Snd.voice(id);
      this.tip = { id, t0: Game.t, dur: dur || 2, txt: LINES[id].cap };
    },

    update(dt) {
      this.t += dt;
      this.shake = Math.max(0, this.shake - dt * 3); this.flash = Math.max(0, this.flash - dt * 3);
      if (this.phase === 'ready') {
        this.cdT += dt;
        const n = 3 - Math.floor(this.cdT / .8);
        if (n !== this.count) {
          this.count = n;
          if (n > 0) Snd.sfx('blip', { rate: 1 + (3 - n) * .12 });
          else { this.phase = 'weld'; Snd.sfx('ding'); Snd.loopOn('sizzle', .5); this.flash = .5; }
        }
        return;
      }
      if (this.phase === 'weld') return this.updateWeld(dt);
      if (this.phase === 'end') {
        this.stepT += dt;
        this.sparks.length = 0;
        if (this.stepT > 1.6) this.beginInspect();
        return;
      }
      if (this.phase === 'inspect') return this.updateInspect(dt);
    },

    updateWeld(dt) {
      this.time += dt;
      const sy = Input.axisY();
      const targetV = sy * 135;
      this.vy += (targetV - this.vy) * Math.min(1, dt * 11);
      this.ty = clamp(this.ty + this.vy * dt, CY - 88, CY + 88);
      this.vset = clamp(this.vset + Input.axisX() * 1.0 * dt, .3, 1.8);
      this.drift = .2 * Math.sin(this.time * .8 + 1.2) + .13 * Math.sin(this.time * 2.1 + .5);
      const v = this.veff = clamp(this.vset + this.drift, .2, 1.95);
      const adv = v * BASE * dt;
      const old = this.pos; this.pos += adv;
      // amostras do cordão
      while (this.nextS * STEP <= this.pos && this.nextS * STEP <= LEN) {
        const s = this.nextS * STEP; this.nextS++;
        const off = Math.abs(this.ty - seamY(s));
        const al = off <= 3 ? 1 : clamp(1 - (off - 3) / 12);
        const sq = speedQ(v);
        const wdt = clamp(9.5 / Math.max(.45, v), 4, 17);
        let sp = 0;
        if ((off > 11 || v > 1.55) && Math.random() < .5) sp = 1 + (Math.random() < .5 ? 1 : 0);
        let col = [208, 212, 224];
        if (al < .5) col = [150, 142, 134];
        else if (v < V_LO) col = [232, 176, 120];
        else if (v > V_HI) col = [196, 206, 232];
        this.samples.push({ s, y: this.ty, w: wdt, al, sq, sp, col, dx: (Math.random() - .5) * 14, dy: (Math.random() < .5 ? -1 : 1) * (wdt / 2 + 2 + Math.random() * 4) });
      }
      const off = Math.abs(this.ty - seamY(this.pos));
      // furo por ficar devagar
      if (v < .55) this.slowT += dt; else this.slowT = Math.max(0, this.slowT - dt * 1.5);
      if (this.slowT > .65) {
        this.slowT = 0; this.holes.push({ s: this.pos, y: this.ty, r: 5 + Math.random() * 3 });
        Snd.sfx('zap'); this.shake = .5; this.flash = .3;
      }
      // faíscas
      const nsp = off > 9 || v > 1.5 ? 4 : 2;
      for (let i = 0; i < nsp; i++) {
        const a = -Math.PI * (.2 + Math.random() * .6);
        const sp = 70 + Math.random() * 120;
        this.sparks.push({ x: TX, y: this.ty, vx: Math.cos(a) * sp * (Math.random() < .35 ? -1 : 1) * .8, vy: Math.sin(a) * sp, life: .25 + Math.random() * .35, t: 0 });
      }
      for (const p of this.sparks) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 330 * dt; }
      this.sparks = this.sparks.filter(p => p.t < p.life);
      // som do arco: mais áspero quando ruim
      Snd.loopOn('sizzle', off > 9 || v < .6 || v > 1.5 ? .85 : .42);
      // dicas do Mestre
      const T = Game.t;
      if (off > 15) this.badT = (this.badT || 0) + dt; else this.badT = Math.max(0, (this.badT || 0) - dt);
      if (this.badT > .9 && T - this.cd.off > 6) { this.cd.off = T; this.say('tip_off'); this.badT = 0; }
      if (v < .6 && T - this.cd.slow > 7) { this.cd.slow = T; this.say('tip_slow'); }
      if (v > 1.5 && T - this.cd.fast > 7) { this.cd.fast = T; this.say('tip_fast'); }
      if (off < 5 && v >= V_LO && v <= V_HI) this.goodT += dt; else this.goodT = 0;
      if (this.goodT > 4 && T - this.cd.good > 12) { this.cd.good = T; this.goodT = 0; this.say('tip_good'); }
      // fim
      if (this.pos >= LEN || this.time > MAXT) this.finish();
    },

    finish() {
      this.phase = 'end'; this.stepT = 0;
      Snd.loopOff('sizzle'); Snd.sfx('bell'); this.flash = .4;
      const n = this.samples.length, total = LEN / STEP;
      let sa = 0, ss = 0, spat = 0;
      for (const s of this.samples) { sa += s.al; ss += s.sq; spat += s.sp ? 1 : 0; }
      const holes = this.holes.length;
      const bead = clamp(sa / total, 0, 1) * 100;
      const pen = clamp(ss / total - holes * .07, 0, 1) * 100;
      const clean = clamp(1 - spat * .008 - holes * .07, 0, 1) * 100;
      const totalScore = Math.round(.4 * bead + .4 * pen + .2 * clean);
      this.res = { bead: Math.round(bead), pen: Math.round(pen), clean: Math.round(clean), total: totalScore, holes, spat, grade: gradeOf(totalScore) };
    },

    beginInspect() {
      this.phase = 'inspect'; this.step = 0; this.stepT = 0; this.ins = { reveal: 0, stamp: 0, said: false };
      Snd.music('calm');
      Dialog.say(['r_insp'], () => { this.step = 1; this.stepT = 0; });
    },

    updateInspect(dt) {
      if (Dialog.active) { Dialog.update(dt); return; }
      this.stepT += dt;
      const r = this.res;
      if (this.step >= 1 && this.step <= 3) {
        if (this.stepT > .9) { this.step++; this.stepT = 0; Snd.sfx('score'); }
        if (this.step === 1 && this.stepT < .02) Snd.sfx('score');
      } else if (this.step === 4) {
        if (this.stepT > .8) { this.step = 5; this.stepT = 0; Snd.sfx(r.grade.g === 'S' || r.grade.g === 'A' ? 'jingle' : (r.grade.g === 'D' ? 'buzz' : 'ding')); this.flash = .5; }
      } else if (this.step === 5) {
        if (this.stepT > 1.0) {
          this.step = 6; this.stepT = 0;
          const prev = Game.weld, better = !prev || r.total >= prev.total;
          if (better) Game.weld = { total: r.total, bead: r.bead, pen: r.pen, clean: r.clean, grade: r.grade.g };
          Save.set({ weld: Game.weld });
          const ids = [r.grade.line];
          if (this.first) ids.push('w_8');
          Dialog.say(ids, () => { this.step = 7; this.stepT = 0; });
        }
      } else if (this.step === 7) {
        Scenes.go('workshop', { fromBench: true });
        this.step = 8;
      }
    },

    /* ----- desenho ----- */
    draw(g) {
      if (this.phase === 'inspect' || (this.phase === 'end' && this.stepT > 1.2)) return this.drawInspect(g);
      const sh = this.shake > 0 && !Game.reduced ? [(Math.random() - .5) * 6 * this.shake, (Math.random() - .5) * 6 * this.shake] : [0, 0];
      g.save(); g.translate(sh[0], sh[1]);
      this.drawBench(g);
      this.drawPlates(g);
      this.drawBead(g);
      this.drawTorch(g);
      g.restore();
      this.drawMask(g);
      this.drawHud(g);
      if (this.phase === 'ready') {
        const n = this.count;
        const u = (this.cdT % .8) / .8;
        if (n > 0) bigBanner(g, String(n), 130, u * 1.4, F64, GOLD);
        else bigBanner(g, 'SOLDE!', 130, u * 1.4, F46, GREEN);
        ctext(g, 240, 186, 'SIGA A LINHA DA JUNTA', F13, WHITE);
      } else if (this.phase === 'end') {
        bigBanner(g, 'PRONTO!', 130, this.stepT * 2.2, F46, GOLD);
      }
      flashScreen(g, this.flash * .35, this.phase === 'weld' ? [255, 200, 120] : [255, 255, 255]);
    },

    drawBench(g) {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgb(18,22,40)'); gr.addColorStop(1, 'rgb(10,12,24)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgb(56,38,24)'; g.fillRect(0, TOP - 10, W, BOT - TOP + 20);
      g.fillStyle = 'rgb(30,20,12)'; g.fillRect(0, TOP - 10, W, 2); g.fillRect(0, BOT + 8, W, 2);
    },

    sx(s) { return TX + (s - this.pos); },

    drawPlates(g) {
      const x0 = -8, x1 = W + 8;
      const endX = this.sx(LEN + 54);
      const right = Math.min(x1, endX);
      g.save();
      g.beginPath(); g.rect(0, TOP, Math.max(0, right), BOT - TOP); g.clip();
      // placa de baixo
      const lg = g.createLinearGradient(0, TOP, 0, BOT);
      lg.addColorStop(0, 'rgb(112,120,136)'); lg.addColorStop(1, 'rgb(88,96,112)');
      g.fillStyle = lg; g.fillRect(0, TOP, W, BOT - TOP);
      // riscos de escova (rolam)
      g.fillStyle = 'rgba(255,255,255,.05)';
      const off = ((this.pos * .8) % 40);
      for (let y = TOP + 3; y < BOT; y += 5) g.fillRect(0, y, W, 1);
      g.fillStyle = 'rgba(0,0,0,.06)';
      for (let i = -1; i < 14; i++) g.fillRect(i * 40 - off, TOP, 1, BOT - TOP);
      // placa de cima: polígono acima da junta
      g.beginPath(); g.moveTo(x0, TOP);
      for (let x = x0; x <= x1; x += 4) g.lineTo(x, seamY(this.pos + (x - TX)) - 3);
      g.lineTo(x1, TOP); g.closePath();
      const ug = g.createLinearGradient(0, TOP, 0, CY);
      ug.addColorStop(0, 'rgb(128,136,152)'); ug.addColorStop(1, 'rgb(108,116,132)');
      g.fillStyle = ug; g.fill();
      g.fillStyle = 'rgba(255,255,255,.05)';
      for (let y = TOP + 1; y < CY + 60; y += 5) { /* escova da placa de cima */ }
      // junta (sulco)
      g.beginPath();
      for (let x = x0; x <= x1; x += 4) { const y = seamY(this.pos + (x - TX)); if (x === x0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.strokeStyle = 'rgb(22,24,30)'; g.lineWidth = 5; g.stroke();
      g.strokeStyle = 'rgba(240,246,255,.35)'; g.lineWidth = 1;
      g.beginPath();
      for (let x = x0; x <= x1; x += 4) { const y = seamY(this.pos + (x - TX)) - 3.5; if (x === x0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.35)';
      g.beginPath();
      for (let x = x0; x <= x1; x += 4) { const y = seamY(this.pos + (x - TX)) + 3.5; if (x === x0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
      // parafusos
      for (let s = 40; s < LEN + 40; s += 150) {
        const x = this.sx(s); if (x < -8 || x > W + 8) continue;
        const y = seamY(s);
        for (const dy of [-70, 70]) {
          g.fillStyle = 'rgb(62,68,80)'; g.beginPath(); g.arc(x, clamp(y + dy, TOP + 8, BOT - 8), 4, 0, 2 * PI); g.fill();
          g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 1, clamp(y + dy, TOP + 8, BOT - 8) - 3, 2, 1);
        }
      }
      g.restore();
      // borda final da chapa
      if (endX < W + 10) {
        g.fillStyle = 'rgb(18,16,16)'; g.fillRect(endX, TOP - 8, W, BOT - TOP + 16);
        g.fillStyle = 'rgb(170,176,190)'; g.fillRect(endX - 2, TOP, 2, BOT - TOP);
      }
      // início da solda: marca
      const sx0 = this.sx(0);
      if (sx0 > -4 && sx0 < W) { g.fillStyle = 'rgba(90,230,130,.8)'; g.fillRect(sx0, TOP + 2, 1, BOT - TOP - 4); }
    },

    drawBead(g) {
      g.save(); g.beginPath(); g.rect(0, TOP, W, BOT - TOP); g.clip();
      for (const h of this.holes) {
        const x = this.sx(h.s); if (x < -12) continue;
        g.fillStyle = 'rgb(255,120,40)'; g.beginPath(); g.ellipse(x, h.y, h.r + 1.5, h.r, 0, 0, 2 * PI); g.fill();
        g.fillStyle = 'rgb(6,6,10)'; g.beginPath(); g.ellipse(x, h.y, h.r - .5, h.r - 1.5, 0, 0, 2 * PI); g.fill();
      }
      let k = 0;
      for (let i = this.samples.length - 1; i >= 0; i--) {
        const s = this.samples[i], x = this.sx(s.s);
        if (x < -6) break;
        const hot = clamp(1 - (TX - x) / 55), c = s.col;
        const r = Math.min(255, c[0] + hot * 40), gg = c[1] - hot * 30, b = c[2] - hot * 90;
        g.fillStyle = 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ')';
        const hw = s.w / 2;
        g.fillRect(x - 2, s.y - hw, 4, s.w);
        if ((i & 1) === 0) { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x - 1, s.y - hw + 1, 2, s.w - 2); }
        g.fillStyle = 'rgba(40,40,50,.55)'; g.fillRect(x - 2, s.y - hw, 4, 1); g.fillRect(x - 2, s.y + hw - 1, 4, 1);
        if (s.sp) {
          g.fillStyle = 'rgb(255,164,70)';
          g.fillRect(x + s.dx * .3, s.y + s.dy, 2, 2);
          if (s.sp > 1) g.fillRect(x - s.dx * .3, s.y - s.dy, 2, 2);
        }
      }
      g.restore();
    },

    drawTorch(g) {
      const x = TX, y = this.ty;
      if (this.phase === 'weld') {
        for (const p of this.sparks) {
          const k = 1 - p.t / p.life;
          g.fillStyle = k > .55 ? 'rgb(255,250,200)' : k > .25 ? 'rgb(255,190,80)' : 'rgb(255,120,40)';
          g.fillRect(p.x | 0, p.y | 0, k > .5 ? 2 : 1, k > .5 ? 2 : 1);
        }
        glow(g, x, y, 34, [120, 170, 255], 1.1);
        glow(g, x, y, 18, [255, 230, 190], 1.2);
      }
      // porta-eletrodo (vem de cima, à direita)
      g.save();
      g.lineCap = 'round';
      g.strokeStyle = 'rgb(210,212,222)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30, y - 26); g.stroke();
      g.strokeStyle = 'rgb(46,46,52)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + 30, y - 26); g.lineTo(x + 52, y - 44); g.stroke();
      g.strokeStyle = 'rgb(150,70,20)'; g.lineWidth = 9; g.beginPath(); g.moveTo(x + 52, y - 44); g.lineTo(x + 74, y - 62); g.stroke();
      g.restore();
      // marcador de mira
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1;
      const sy = seamY(this.pos);
      const off = Math.abs(y - sy);
      if (this.phase === 'weld' && off > 6) {
        g.strokeStyle = off > 12 ? 'rgba(255,90,70,.9)' : 'rgba(255,214,90,.8)';
        g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x - 10, sy); g.stroke();
        g.fillStyle = g.strokeStyle; g.fillRect(x - 13, sy - 1, 6, 2);
      }
      if (this.phase === 'weld' || this.phase === 'ready') {
        g.fillStyle = 'rgba(255,255,255,.7)';
        g.beginPath(); g.moveTo(TX - 40, y - 4); g.lineTo(TX - 32, y); g.lineTo(TX - 40, y + 4); g.closePath();
        if (this.phase === 'ready') g.fill();
      }
    },

    /* visão pela máscara: escurece a volta do arco */
    drawMask(g) {
      if (this.phase !== 'weld') return;
      const x = TX, y = this.ty;
      const r = g.createRadialGradient(x, y, 40, x, y, 250);
      r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,.42)');
      g.fillStyle = r; g.fillRect(0, TOP - 10, W, BOT - TOP + 20);
    },

    drawHud(g) {
      // topo
      panel(g, 6, 4, 473, 38, [26, 44, 128], [8, 14, 58]);
      ltext(g, 16, 11, 'SOLDA COM ELETRODO REVESTIDO', F11, GOLD);
      const prog = clamp(this.pos / LEN);
      ltext(g, 16, 24, 'CORDÃO', F9, [170, 186, 230]);
      hbar(g, 62, 26, 262, 31, prog, [90, 190, 255]);
      rtext(g, 466, 11, Math.round(prog * 100) + '%', F13, WHITE);
      // qualidade em tempo real
      const off = Math.abs(this.ty - seamY(this.pos));
      const al = off <= 3 ? 1 : clamp(1 - (off - 3) / 12);
      ltext(g, 286, 24, 'MIRA', F9, [170, 186, 230]);
      hbar(g, 318, 26, 418, 31, al, al > .7 ? [80, 220, 90] : al > .35 ? [240, 200, 50] : [240, 70, 50]);
      // rodapé
      panel(g, 6, 268, 300, 355, [26, 44, 128], [8, 14, 58]);
      const T = Game.t;
      const mouth = this.tip && Snd.voiceId() === this.tip.id ? Snd.mouth() : 0;
      g.drawImage(portrait('M', mouth, 56), 12, 274);
      g.strokeStyle = 'rgb(225,232,255)'; g.strokeRect(11.5, 273.5, 57, 57);
      ltext(g, 76, 274, 'MESTRE SOLDADOR', F10, GOLD);
      let msg = ctlHint('↑↓ mira   ←→ velocidade', 'D-PAD: ↑↓ mira · ←→ velocidade');
      let col = [200, 214, 250];
      if (this.tip && T - this.tip.t0 < this.tip.dur + 1.2) { msg = this.tip.txt; col = WHITE; }
      else if (this.phase === 'ready') msg = 'Siga a linha da junta e mantenha o ponteiro na faixa verde.';
      const lines = wrapText(g, msg, F11, 216);
      for (let i = 0; i < Math.min(4, lines.length); i++) ltext(g, 76, 290 + i * 14, lines[i], F11, col);
      // velocímetro
      panel(g, 306, 268, 473, 355, [26, 44, 128], [8, 14, 58]);
      ltext(g, 316, 274, 'VELOCIDADE', F10, GOLD);
      const gx0 = 316, gx1 = 464, gy = 296;
      const vx = v => gx0 + (gx1 - gx0) * clamp((v - .2) / 1.75);
      g.fillStyle = 'rgb(60,18,22)'; g.fillRect(gx0, gy, gx1 - gx0, 12);
      g.fillStyle = 'rgb(240,170,50)'; g.fillRect(gx0, gy, vx(V_LO) - gx0, 12);
      g.fillStyle = 'rgb(80,220,90)'; g.fillRect(vx(V_LO), gy, vx(V_HI) - vx(V_LO), 12);
      g.fillStyle = 'rgb(240,170,50)'; g.fillRect(vx(V_HI), gy, gx1 - vx(V_HI), 12);
      g.strokeStyle = 'rgb(225,232,255)'; g.strokeRect(gx0 - .5, gy - .5, gx1 - gx0 + 1, 13);
      const px = vx(this.veff);
      g.fillStyle = 'rgb(255,255,255)'; g.beginPath(); g.moveTo(px, gy + 13); g.lineTo(px - 5, gy + 21); g.lineTo(px + 5, gy + 21); g.closePath(); g.fill();
      g.strokeStyle = '#000'; g.stroke();
      g.fillRect(px - 1, gy - 3, 2, 18);
      ltext(g, gx0, gy + 24, 'LENTO', F9, [240, 190, 90]);
      ctext(g, (gx0 + gx1) / 2, gy + 24, 'IDEAL', F9, [110, 240, 130]);
      rtext(g, gx1, gy + 24, 'RÁPIDO', F9, [240, 190, 90]);
      const ok = this.veff >= V_LO && this.veff <= V_HI;
      ctext(g, (gx0 + gx1) / 2, 334, this.phase === 'weld' ? (ok ? 'ÓTIMO!' : (this.veff < V_LO ? 'ACELERE →' : '← DESACELERE')) : '', F11, ok ? GREEN : ORANGE);
    },

    drawInspect(g) {
      const r = this.res;
      skyGrad(g, [20, 26, 60], [8, 10, 28], H);
      // faixa com a solda inteira, em escala
      panel(g, 14, 40, 465, 118, [22, 30, 80], [8, 12, 44]);
      ltext(g, 22, 46, 'SUA SOLDA', F10, GOLD);
      const k = 440 / (LEN + 60), x0 = 20, yc = 84;
      g.save(); g.beginPath(); g.rect(18, 56, 444, 58); g.clip();
      g.fillStyle = 'rgb(104,112,128)'; g.fillRect(18, 56, 444, 58);
      g.fillStyle = 'rgb(122,130,146)'; g.beginPath(); g.moveTo(18, 56);
      for (let s = -20; s <= LEN + 40; s += 12) g.lineTo(x0 + (s + 20) * k, yc + (seamY(s) - CY) * .42 - 1.5);
      g.lineTo(462, 56); g.closePath(); g.fill();
      g.strokeStyle = 'rgb(22,24,30)'; g.lineWidth = 2; g.beginPath();
      for (let s = -20; s <= LEN + 40; s += 12) { const x = x0 + (s + 20) * k, y = yc + (seamY(s) - CY) * .42; if (s === -20) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
      for (const s of this.samples) {
        const x = x0 + (s.s + 20) * k, y = yc + (s.y - CY) * .42;
        g.fillStyle = rgb(s.col); g.fillRect(x, y - s.w * .22, 2, Math.max(1.5, s.w * .44));
        if (s.sp) { g.fillStyle = 'rgb(255,164,70)'; g.fillRect(x, y + s.dy * .4, 1.5, 1.5); }
      }
      for (const h of this.holes) { const x = x0 + (h.s + 20) * k, y = yc + (h.y - CY) * .42; g.fillStyle = 'rgb(255,120,40)'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#000'; g.fillRect(x - 2, y - 2, 4, 4); }
      g.restore();
      // notas
      const rows = [['CORDÃO (alinhamento)', r.bead], ['PENETRAÇÃO (velocidade)', r.pen], ['LIMPEZA (respingos e furos)', r.clean]];
      for (let i = 0; i < 3; i++) {
        const y = 134 + i * 28;
        const shown = this.step > i + 0 || (this.phase === 'inspect' && this.step > i);
        ltext(g, 22, y, rows[i][0], F11, shown ? WHITE : [90, 100, 140]);
        const u = shown ? (this.step === i + 1 ? clamp(this.stepT / .5) : 1) : 0;
        hbar(g, 22, y + 14, 262, y + 20, rows[i][1] / 100 * u, rows[i][1] > 70 ? [80, 220, 90] : rows[i][1] > 45 ? [240, 200, 50] : [240, 70, 50]);
        if (shown) rtext(g, 306, y + 7, String(Math.round(rows[i][1] * u)), F13, WHITE);
      }
      // carimbo da nota
      if (this.step >= 5) {
        const u = clamp(this.step === 5 ? this.stepT / .4 : 1), sc2 = 1 + (1 - ease(u)) * 1.6;
        const cx = 390, cy = 190;
        g.save(); g.translate(cx, cy); g.rotate(-.12); g.scale(sc2, sc2);
        g.strokeStyle = rgb(r.grade.col); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 44, 0, 2 * PI); g.stroke();
        g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 38, 0, 2 * PI); g.stroke();
        ctext(g, 0, -34, r.grade.g, F64, r.grade.col, [40, 20, 0], 3);
        g.restore();
        ctext(g, cx, 238, 'NOTA ' + r.total, F16, WHITE);
      }
      if (this.step >= 5) {
        const b = r.total / 100;
        ltext(g, 22, 222, 'BÔNUS NA LUTA', F10, GOLD);
        ltext(g, 22, 236, '+' + Math.round(b * 20) + '% de vida   +' + Math.round(b * 15) + '% de dano', F13, GREEN);
        if (r.holes) ltext(g, 22, 254, 'furos: ' + r.holes + '   respingos: ' + r.spat, F9, [170, 186, 230]);
        else ltext(g, 22, 254, 'respingos: ' + r.spat, F9, [170, 186, 230]);
      }
      if (Dialog.active) Dialog.draw(g, 286);
      else { panel(g, 6, 300, 473, 355, [26, 44, 128], [8, 14, 58]); ctext(g, 240, 320, this.step >= 5 ? 'Muito bem!' : 'O Inspetor está avaliando...', F13, WHITE); }
      flashScreen(g, this.flash * .3);
    }
  };
  return sc;
})();
Scenes.add('weld', WELD);
