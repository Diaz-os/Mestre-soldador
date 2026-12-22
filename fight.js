'use strict';
/* Luta 2.5D em ringue: soco, chute, guarda e golpe especial. Rodadas de 45 s, melhor de 3. */

const RING = 2.6, FY = GY, SEP = .66, ROUND_T = 45;
const FCAM = { eye: [0, 1.75, 7.0], tgt: [0, 1.38, 0], fov: 41 };

const MOVES = {
  punch: { dur: .30, hit: .12, dmg: 6, stun: .20, kb: .22, range: .98 },
  kick: { dur: .50, hit: .22, dmg: 10, stun: .30, kb: .5, range: 1.28 }
};

function mkFighter(key, side, ai, bonus) {
  const st = fighterStats(key), f = FIGHTERS[key];
  bonus = bonus || { hp: 0, dmg: 0 };
  const hpMax = Math.round(st.hp * (1 + bonus.hp));
  return {
    key, side, f, st, ai: ai || null, hpMax, hp: hpMax, en: 20,
    x: side ? 1.7 : -1.7, dirf: side ? -1 : 1,
    state: 'idle', t: 0, dur: 0, kind: '', sideArm: 'A', hitDone: false, ev: 0,
    stun: 0, grace: 0, kv: 0, flash: 0, buf: null, blockT: 0,
    buff: null, burn: 0, dmgMul: st.dmg * (1 + bonus.dmg), walkT: 0, fallT: 0, dashV: 0, moving: false, lastHurt: 0,
    aiS: { t: 0, act: 'wait', hold: 0, mx: 0 }
  };
}

const FIGHT = {
  sim: false, A: null, B: null, round: 0, wins: [0, 0], timer: ROUND_T, phase: 'vs', phT: 0, ts: 1,
  proj: [], fx: [], shake: 0, flashA: 0, hitStop: 0, crowdUp: 0, stageNo: 0, lvl: .35, over: false, firstHint: 0,
  menu: null, won: false, ko: false, winner: -1, dmgDealt: 0, bonus: null, camObj: null, stats: null,

  enter(arg) {
    this.sim = false;
    this.setup(arg.p1, arg.p2, Game.stage, Game.weld);
    Snd.music(null);
    this.phase = 'vs'; this.phT = 0;
    const st = STAGES[Math.min(2, Game.stage)];
    Snd.voice(st.line);
    Snd.sfx('whoosh');
  },
  exit() { Snd.stopVoice(); },

  setup(k1, k2, stageNo, weld) {
    this.stageNo = stageNo || 0;
    this.lvl = STAGES[Math.min(2, this.stageNo)].ai;
    const b = weld ? weld.total / 100 : .35;
    this.bonus = { hp: .2 * b, dmg: .15 * b };
    this.A = mkFighter(k1, 0, null, this.bonus);
    this.B = mkFighter(k2, 1, 'ai', null);
    this.wins = [0, 0]; this.round = 0; this.proj = []; this.fx = []; this.shake = 0; this.flashA = 0; this.hitStop = 0; this.ts = 1;
    this.won = false; this.ko = false; this.winner = -1; this.menu = null; this.over = false; this.stats = { hits: 0, dmg: 0, taken: 0 };
    this.timer = ROUND_T;
    this.firstHint = Game.fightsPlayed ? 0 : 6;
  },

  resetRound() {
    const A = this.A, B = this.B;
    for (const f of [A, B]) {
      f.hp = f.hpMax; f.en = 20; f.state = 'idle'; f.t = 0; f.stun = 0; f.grace = 0; f.kv = 0; f.buff = null; f.burn = 0; f.buf = null; f.fallT = 0; f.flash = 0; f.blockT = 0;
      f.aiS = { t: .4, act: 'wait', hold: 0, mx: 0 };
    }
    A.x = -1.7; A.dirf = 1; B.x = 1.7; B.dirf = -1;
    this.proj = []; this.timer = ROUND_T;
  },

  startRound() {
    this.round++;
    this.resetRound();
    this.phase = 'rIntro'; this.phT = 0; this.ts = 1; this.rv1 = false; this.rv2 = false;
  },

  /* ---------- efeitos ---------- */
  sfx(n, o) { if (!this.sim) Snd.sfx(n, o); },
  say(id) { if (!this.sim) Snd.voice(id); },
  addFx(o) { if (!this.sim) this.fx.push(Object.assign({ t: 0, dur: .4 }, o)); },
  shk(a) { if (!this.sim && !Game.reduced) this.shake = Math.max(this.shake, a); },

  /* ---------- ações ---------- */
  canAct(f) { return f.state === 'idle' || f.state === 'walk' || f.state === 'block'; },

  startAction(f, kind) {
    const o = f === this.A ? this.B : this.A;
    if (kind === 'special') {
      const sp = f.f.sp;
      if (f.en < sp.cost) return false;
      f.en -= sp.cost;
      f.state = 'special'; f.kind = 'special'; f.t = 0; f.dur = sp.time; f.ev = 0; f.hitDone = false;
      this.addFx({ type: 'text', key: f, text: sp.name + '!', col: GOLD, dur: 1.0 });
      this.sfx(sp.kind === 'buff' || sp.kind === 'armor' ? 'rise' : sp.kind === 'flame' ? 'sizzle' : 'whoosh');
      if (sp.kind === 'buff') { f.buff = { t: sp.dur, dmg: sp.dmgMul, spd: sp.spdMul, take: 1, col: [90, 255, 130] }; }
      if (sp.kind === 'armor') { f.buff = { t: sp.dur, dmg: 1, spd: 1, take: sp.takeMul, col: [255, 170, 60] }; f.hp = Math.min(f.hpMax, f.hp + sp.heal); }
      if (sp.kind === 'dash') f.dashV = sp.dist / (sp.time * .6);
    } else {
      const m = MOVES[kind];
      f.state = kind; f.kind = kind; f.t = 0; f.dur = m.dur * f.st.tempo; f.hitDone = false;
      if (kind === 'punch') f.sideArm = f.sideArm === 'A' ? 'B' : 'A';
      this.sfx('tack', { rate: kind === 'kick' ? .8 : 1.1, vol: .5 });
    }
    f.buf = null;
    return true;
  },

  hitSpec(f, kind) {
    const bm = f.buff ? f.buff.dmg : 1;
    if (kind === 'punch' || kind === 'kick') { const m = MOVES[kind]; return { dmg: m.dmg * f.dmgMul * bm, stun: m.stun, kb: m.kb, range: m.range, kind }; }
    const sp = f.f.sp;
    if (sp.kind === 'dash') return { dmg: sp.dmg * f.dmgMul * bm, stun: .3, kb: .7, range: 1.0, kind: 'special', pierce: sp.pierce };
    if (sp.kind === 'volley') return { dmg: sp.dmg * f.dmgMul * bm, stun: .16, kb: .1, range: 0, kind: 'special' };
    if (sp.kind === 'wave') return { dmg: sp.dmg * f.dmgMul * bm, stun: .5, kb: 1.0, range: 0, kind: 'special' };
    if (sp.kind === 'flame') return { dmg: 8 * f.dmgMul * bm, stun: .2, kb: .12, range: sp.range, kind: 'special' };
    if (sp.kind === 'grab') return { dmg: sp.dmg * f.dmgMul * bm, stun: sp.stun, kb: 0, range: sp.range, kind: 'special', grab: true };
    return { dmg: 0, stun: 0, kb: 0, range: 0 };
  },

  /* tenta acertar o defensor; devolve true se acertou ou foi bloqueado */
  tryHit(att, def, spec, fromX) {
    if (def.state === 'down' || def.grace > 0 || this.phase !== 'fight') return false;
    const ax = fromX === undefined ? att.x : fromX;
    const dx = def.x - ax;
    if (spec.range > 0) {
      if (Math.abs(dx) > spec.range) return false;
      if (dx * att.dirf < -.05) return false;
    }
    const dir = att.dirf;
    const facing = (def.x - att.x) * def.dirf < 0;
    const blocked = def.state === 'block' && facing && !spec.grab;
    let dmg = spec.dmg * (def.buff ? def.buff.take : 1);
    const cy = FY + 1.15;
    if (blocked) {
      dmg *= spec.pierce ? .5 : .15;
      def.x += dir * .12; def.kv = dir * 1.2;
      def.grace = .08; def.en = Math.min(100, def.en + dmg * .8 * def.st.gain + 2);
      this.addFx({ type: 'text', x: def.x, y: FY + 1.9, text: 'BLOQUEOU!', col: CYAN, dur: .5 });
      this.sfx('clink'); this.shk(.2);
      this.addFx({ type: 'burst', x: def.x - dir * .25, y: cy, col: [150, 220, 255], dur: .2 });
      if (!spec.pierce) { def.hp = Math.max(0.0001, def.hp - dmg); return true; }
    }
    def.hp -= dmg;
    if (!blocked || spec.pierce) {
      def.state = 'hurt'; def.t = 0; def.stun = spec.stun; def.buf = null; def.grace = .14; def.kv = dir * spec.kb * 9;
      def.flash = 1; def.kind = '';
      this.addFx({ type: 'burst', x: def.x - dir * .2, y: cy + .1, col: [255, 236, 120], dur: .26 });
      this.sfx('punch', { rate: spec.kind === 'kick' ? .85 : spec.kind === 'special' ? .7 : 1.05 });
      this.shk(spec.kind === 'special' ? .8 : spec.kind === 'kick' ? .5 : .3);
      this.hitStop = Math.max(this.hitStop, spec.kind === 'special' ? .09 : spec.kind === 'kick' ? .06 : .035);
      if (spec.grab) this.addFx({ type: 'stars', key: def, dur: spec.stun });
    }
    att.en = Math.min(100, att.en + dmg * .9 * att.st.gain);
    def.en = Math.min(100, def.en + dmg * .55 * def.st.gain);
    if (att === this.A) { this.stats.hits++; this.stats.dmg += dmg; } else this.stats.taken += dmg;
    if (def.hp <= 0) this.knockOut(def, att);
    return true;
  },

  knockOut(def, att) {
    def.hp = 0; def.state = 'down'; def.t = 0; def.fallT = 0; def.kv = att.dirf * 2.2; def.flash = 1;
    if (this.phase === 'fight') this.endRound(att === this.A ? 0 : 1, 'ko');
  },

  /* ---------- fim de rodada e de luta ---------- */
  endRound(winnerSide, why) {
    this.phase = 'rEnd'; this.phT = 0; this.why = why; this.rwin = winnerSide;
    if (winnerSide >= 0) this.wins[winnerSide]++;
    this.ts = why === 'ko' ? .32 : 1;
    this.sfx(why === 'ko' ? 'ko' : 'bell');
    this.say(why === 'ko' ? 'f_ko' : winnerSide < 0 ? 'f_draw' : 'f_time');
    this.crowdUp = 1;
    if (this.wins[0] >= 2 || this.wins[1] >= 2) this.matchWinner = this.wins[0] >= 2 ? 0 : 1; else this.matchWinner = -1;
  },

  /* ---------- lógica ---------- */
  intentFor(f, o, dt) {
    if (f.ai) return this.aiThink(f, o, dt);
    return {
      mx: Input.axisX(), punch: Input.hit('a'), kick: Input.hit('b'), special: Input.hit('d'),
      block: Input.down('c') || Input.down('down')
    };
  },

  aiThink(f, o, dt) {
    const S = f.aiS, lvl = this.lvl;
    const dx = o.x - f.x, d = Math.abs(dx), dir = Math.sign(dx) || 1;
    const out = { mx: 0, punch: false, kick: false, special: false, block: false };
    const sp = f.f.sp;
    S.t -= dt;
    // reação a um ataque do oponente
    const oAtk = o.state === 'punch' || o.state === 'kick' || (o.state === 'special' && o.f.sp.kind !== 'buff' && o.f.sp.kind !== 'armor');
    const inReach = d < (o.state === 'kick' ? 1.5 : 1.2) || (o.state === 'special');
    if (oAtk && inReach && f.state !== 'hurt' && !S.reacted && S.react === undefined) {
      S.react = (.14 + Math.random() * .22) * (1.25 - lvl);
      S.reacted = false;
    }
    if (!oAtk) { S.react = undefined; S.reacted = false; }
    if (S.react !== undefined && !S.reacted) {
      S.react -= dt;
      if (S.react <= 0) {
        S.reacted = true;
        if (Math.random() < .2 + .45 * lvl && this.canAct(f)) { S.act = 'block'; S.hold = .35 + Math.random() * .35; }
      }
    }
    if (S.hold > 0) {
      S.hold -= dt;
      if (S.act === 'block') out.block = true;
      else if (S.act === 'approach') out.mx = dir;
      else if (S.act === 'retreat') out.mx = -dir * .9;
      if (S.hold <= 0) S.act = 'wait';
      if (S.act === 'block' || S.hold > 0) return out;
    }
    if (S.t > 0) return out;
    S.t = (.2 - .09 * lvl) + Math.random() * (.34 - .16 * lvl);
    if (!this.canAct(f)) return out;
    const aggr = .45 + .5 * lvl;
    const kind = sp.kind, en = f.en >= sp.cost;
    const r = Math.random();
    if (en && r < (.3 + .3 * lvl)) {
      const okRange = kind === 'dash' ? d > 1.0 && d < 2.6 : kind === 'volley' ? d > 1.4 : kind === 'wave' ? d > 1.3 : kind === 'flame' ? d < 1.6 : kind === 'grab' ? d < 1.1 : (d > 1.4 || f.hp < f.hpMax * .5);
      if (okRange) { out.special = true; return out; }
    }
    if (d > 2.1) { S.act = 'approach'; S.hold = .25 + Math.random() * .4; return out; }
    if (d > 1.32) { if (Math.random() < .8 * aggr + .2) { S.act = 'approach'; S.hold = .12 + Math.random() * .22; } return out; }
    const q = Math.random();
    if (q < .4 * aggr + .12) out.punch = true;
    else if (q < .66 * aggr + .26) out.kick = true;
    else if (q < .8) { S.act = 'retreat'; S.hold = .2 + Math.random() * .3; }
    else if (q < .8 + .12 * lvl) { S.act = 'block'; S.hold = .3 + Math.random() * .3; out.block = true; }
    return out;
  },

  stepFighter(f, o, dt, it) {
    f.flash = Math.max(0, f.flash - dt * 4);
    f.grace = Math.max(0, f.grace - dt);
    const rdy = f.en >= f.f.sp.cost;
    if (rdy && !f.rdy && f === this.A && this.phase === 'fight') this.sfx('ding', { vol: .5, rate: 1.3 });
    f.rdy = rdy;
    if (f.buff) { f.buff.t -= dt; if (f.buff.t <= 0) f.buff = null; }
    if (f.state === 'down') {
      f.fallT += dt; f.x += f.kv * dt; f.kv *= (1 - Math.min(1, dt * 5)); f.x = clamp(f.x, -RING, RING); return;
    }
    if (f.state === 'win') return;
    f.x += f.kv * dt; f.kv *= (1 - Math.min(1, dt * 9));
    f.t += dt;
    if (f.state === 'hurt') { if (f.t >= f.stun) { f.state = 'idle'; f.t = 0; } return this.bound(f); }
    // buffer de comandos
    if (it) {
      if (it.punch) f.buf = { k: 'punch', t: .2 };
      else if (it.kick) f.buf = { k: 'kick', t: .2 };
      else if (it.special) f.buf = { k: 'special', t: .2 };
    }
    if (f.buf) { f.buf.t -= dt; if (f.buf.t <= 0) f.buf = null; }
    if (f.state === 'punch' || f.state === 'kick') {
      const m = MOVES[f.kind];
      if (!f.hitDone && f.t >= m.hit * f.st.tempo) { f.hitDone = true; this.tryHit(f, o, this.hitSpec(f, f.kind)); }
      if (f.t >= f.dur) { f.state = 'idle'; f.t = 0; }
    } else if (f.state === 'special') {
      this.stepSpecial(f, o, dt);
      if (f.t >= f.dur) { f.state = 'idle'; f.t = 0; f.dashV = 0; }
    }
    if (this.canAct(f) && this.phase === 'fight') {
      if (f.buf) { const k = f.buf.k; this.startAction(f, k) || (f.buf = null); }
      else {
        const mv = it ? it.mx : 0;
        if (it && it.block) { f.state = 'block'; f.moving = false; }
        else {
          if (f.state === 'block') f.state = 'idle';
          const sp = f.st.walk * (f.buff ? f.buff.spd : 1);
          const away = mv * f.dirf < 0;
          f.x += mv * sp * (away ? .78 : 1) * dt;
          f.moving = Math.abs(mv) > .05; f.state = f.moving ? 'walk' : 'idle';
          if (f.moving) f.walkT += dt * sp * .6;
        }
      }
    } else if (this.phase !== 'fight' && this.canAct(f)) { f.state = 'idle'; f.moving = false; }
    // orientação: só vira quando não está atacando
    if (this.canAct(f) || f.state === 'hurt') f.dirf = Math.sign(o.x - f.x) || f.dirf;
    this.bound(f);
  },

  bound(f) { f.x = clamp(f.x, -RING, RING); },

  stepSpecial(f, o, dt) {
    const sp = f.f.sp, u = f.t / f.dur;
    if (sp.kind === 'dash') {
      if (u > .12 && u < .72 && !f.hitDone) {
        f.x += f.dirf * f.dashV * dt; this.bound(f);
        if (Math.abs(o.x - f.x) < .86 && (o.x - f.x) * f.dirf > -.1) { f.hitDone = true; this.tryHit(f, o, this.hitSpec(f, 'special')); f.dashV = 0; }
      } else if (u >= .12 && u < .72 && f.hitDone && Math.abs(o.x - f.x) > .9) { /* acabou o impulso */ }
    } else if (sp.kind === 'volley') {
      const times = [.2, .36, .52];
      while (f.ev < sp.n && f.t >= times[f.ev]) {
        this.proj.push({ x: f.x + f.dirf * .75, y: FY + 1.2 + (f.ev - 1) * .12, dir: f.dirf, owner: f, speed: sp.speed, kind: 'wire', spec: this.hitSpec(f, 'special'), life: 1.6 });
        this.sfx('zap', { rate: 1.3 + f.ev * .1, vol: .6 }); f.ev++;
      }
    } else if (sp.kind === 'wave') {
      if (!f.hitDone && f.t >= .3) { f.hitDone = true; this.proj.push({ x: f.x + f.dirf * .6, y: FY, dir: f.dirf, owner: f, speed: sp.speed, kind: 'wave', spec: this.hitSpec(f, 'special'), life: 2.2 }); this.sfx('land'); this.shk(.4); }
    } else if (sp.kind === 'flame') {
      const times = [.22, .42, .62];
      while (f.ev < 3 && f.t >= times[f.ev]) { f.ev++; this.tryHit(f, o, this.hitSpec(f, 'special')); }
    } else if (sp.kind === 'grab') {
      if (!f.hitDone && f.t >= sp.time * .4) { f.hitDone = true; this.tryHit(f, o, this.hitSpec(f, 'special')); }
    }
  },

  stepProj(dt) {
    for (const p of this.proj) {
      p.x += p.dir * p.speed * dt; p.life -= dt;
      const def = p.owner === this.A ? this.B : this.A;
      const hr = p.kind === 'wave' ? .55 : .3;
      if (Math.abs(def.x - p.x) < hr && (def.state !== 'down')) {
        if (this.tryHit(p.owner, def, Object.assign({}, p.spec, { range: 0 }), p.x)) p.life = 0;
      }
      if (Math.abs(p.x) > RING + 1.5) p.life = 0;
    }
    this.proj = this.proj.filter(p => p.life > 0);
  },

  logic(dt) {
    const A = this.A, B = this.B;
    const fighting = this.phase === 'fight';
    const iA = fighting ? this.intentFor(A, B, dt) : null, iB = fighting ? this.intentFor(B, A, dt) : null;
    this.stepFighter(A, B, dt, iA);
    this.stepFighter(B, A, dt, iB);
    // separação entre os dois
    const dx = B.x - A.x;
    if (Math.abs(dx) < SEP) {
      const push = (SEP - Math.abs(dx)) / 2, s = Math.sign(dx) || (A.dirf);
      if (A.state !== 'down') A.x -= s * push; if (B.state !== 'down') B.x += s * push;
      this.bound(A); this.bound(B);
    }
    this.stepProj(dt);
    for (const f of [A, B]) if (f.burn > 0) { f.burn -= dt; }
    if (fighting) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = 0;
        const fa = A.hp / A.hpMax, fb = B.hp / B.hpMax;
        this.endRound(Math.abs(fa - fb) < .004 ? -1 : fa > fb ? 0 : 1, 'time');
      }
    }
  },

  /* ---------- fases ---------- */
  update(dt) {
    if (Game.paused) return;
    this.phT += dt;
    for (const e of this.fx) e.t += dt;
    this.fx = this.fx.filter(e => e.t < e.dur);
    this.shake = Math.max(0, this.shake - dt * 3.2); this.flashA = Math.max(0, this.flashA - dt * 3);
    if (this.firstHint > 0) this.firstHint -= dt;
    const ph = this.phase;
    if (ph === 'vs') {
      if (this.phT > 3.0 || (this.phT > .8 && Input.hit('a'))) { Snd.music('fight'); this.startRound(); }
      return;
    }
    if (ph === 'rIntro') {
      this.logic(dt);
      const t = this.phT;
      if (!this.rv1 && t > .15) { this.rv1 = true; this.say('f_r' + Math.min(3, this.round)); this.sfx('bell', { vol: .6 }); }
      if (!this.rv2 && t > 1.75) { this.rv2 = true; this.say('f_go'); }
      if (t > 2.7) { this.phase = 'fight'; this.phT = 0; this.sfx('whistle'); }
      return;
    }
    if (this.hitStop > 0) { this.hitStop -= dt; return; }
    if (ph === 'fight') { this.logic(dt * this.ts); this.crowdUp = Math.max(0, this.crowdUp - dt); return; }
    if (ph === 'rEnd') {
      const t = this.phT;
      if (this.why === 'ko') this.ts = t < 1.2 ? .32 : Math.min(1, .32 + (t - 1.2) * 1.5);
      this.logic(dt * this.ts);
      if (t > 1.0) { for (const f of [this.A, this.B]) if (f.state !== 'down' && this.rwin >= 0 && f === (this.rwin ? this.B : this.A)) { f.state = 'win'; f.t = 0; } }
      if (t > 3.1) {
        if (this.matchWinner >= 0) this.beginMatchEnd();
        else this.startRound();
      }
      return;
    }
    if (ph === 'mEnd') {
      this.logic(dt);
      if (this.phT > 3.6) this.openResults();
      return;
    }
    if (ph === 'results') {
      this.logic(dt);
      this.updateMenu();
      return;
    }
  },

  beginMatchEnd() {
    this.phase = 'mEnd'; this.phT = 0; this.ts = 1;
    const w = this.matchWinner === 0 ? this.A : this.B;
    this.winner = this.matchWinner;
    this.won = this.matchWinner === 0;
    for (const f of [this.A, this.B]) if (f !== w && f.state !== 'down') { f.state = 'hurt'; f.stun = 99; f.t = 0; }
    w.state = 'win';
    this.say('f_win_' + w.key); this.sfx('cheer'); this.crowdUp = 5;
    Game.fightsPlayed = (Game.fightsPlayed || 0) + 1;
    if (this.won) Snd.music('hero');
  },

  openResults() {
    this.phase = 'results'; this.phT = 0;
    const final = this.stageNo >= 2;
    if (this.won && final) { Scenes.go('champion'); this.phase = 'leaving'; return; }
    this.menu = {
      sel: 0,
      title: this.won ? 'VOCÊ VENCEU!' : 'VOCÊ PERDEU',
      opts: this.won
        ? [{ t: 'Próxima luta: ' + STAGES[this.stageNo + 1].name, a: 'next' }, { t: 'Treinar a solda na oficina', a: 'shop' }, { t: 'Trocar de lutador', a: 'roster' }]
        : [{ t: 'Tentar de novo', a: 'retry' }, { t: 'Treinar a solda na oficina', a: 'shop' }, { t: 'Trocar de lutador', a: 'roster' }]
    };
    if (!this.won) Snd.music('calm');
  },

  updateMenu() {
    const m = this.menu; if (!m) return;
    if (Input.hit('up')) { m.sel = (m.sel + m.opts.length - 1) % m.opts.length; Snd.sfx('select'); }
    if (Input.hit('down')) { m.sel = (m.sel + 1) % m.opts.length; Snd.sfx('select'); }
    if (Input.hit('a') && this.phT > .5) {
      const a = m.opts[m.sel].a; Snd.sfx('ok'); this.menu = null; this.phase = 'leaving';
      if (a === 'next') { Game.stage++; Scenes.go('fight', { p1: Game.fighter, p2: Game.opps[Game.stage] }); }
      else if (a === 'retry') Scenes.go('fight', { p1: Game.fighter, p2: Game.opps[Game.stage] });
      else if (a === 'shop') { Game.returnLoss = !this.won; Scenes.go('workshop', { fromGate: true }); }
      else if (a === 'roster') Scenes.go('roster');
    }
  },

  /* ---------- simulação sem tela (para equilibrar) ---------- */
  simulate(k1, k2, lvlA, lvlB, weldTotal) {
    this.sim = true;
    this.setup(k1, k2, 0, { total: weldTotal === undefined ? 70 : weldTotal });
    this.A.ai = 'ai'; this.B.ai = 'ai';
    const out = { wins: [0, 0], rounds: 0, time: 0 };
    let guard = 0;
    this.startRound(); this.phase = 'fight';
    const lv = [lvlA, lvlB];
    while (guard++ < 60 * 400) {
      const dt = 1 / 60;
      this.lvl = this.phase === 'fight' ? lv[0] : lv[0];
      // cada IA usa o seu próprio nível
      const A = this.A, B = this.B;
      const fighting = this.phase === 'fight';
      const save = this.lvl;
      let iA = null, iB = null;
      if (fighting) { this.lvl = lvlA; iA = this.aiThink(A, B, dt); this.lvl = lvlB; iB = this.aiThink(B, A, dt); this.lvl = save; }
      this.stepFighter(A, B, dt, iA); this.stepFighter(B, A, dt, iB);
      const dx = B.x - A.x;
      if (Math.abs(dx) < SEP) { const push = (SEP - Math.abs(dx)) / 2, s = Math.sign(dx) || A.dirf; if (A.state !== 'down') A.x -= s * push; if (B.state !== 'down') B.x += s * push; this.bound(A); this.bound(B); }
      this.stepProj(dt);
      out.time += dt;
      if (fighting) {
        this.timer -= dt;
        if (this.timer <= 0) { const fa = A.hp / A.hpMax, fb = B.hp / B.hpMax; this.endRound(Math.abs(fa - fb) < .004 ? -1 : fa > fb ? 0 : 1, 'time'); }
      }
      if (this.phase === 'rEnd') {
        this.phT += dt;
        if (this.phT > .2) {
          out.rounds++;
          if (this.matchWinner >= 0) { out.winner = this.matchWinner; break; }
          this.startRound(); this.phase = 'fight';
        }
      }
    }
    out.wins = this.wins.slice();
    this.sim = false;
    return out;
  },

  /* ---------- desenho ---------- */
  poseOf(f, t) {
    const ph = f.side ? 1.3 : 0;
    const fighting = this.phase === 'fight' || this.phase === 'rIntro' || this.phase === 'rEnd' || this.phase === 'mEnd';
    switch (f.state) {
      case 'punch': return posePunch(f.t / f.dur, f.sideArm);
      case 'kick': return poseKick(f.t / f.dur);
      case 'block': return poseBlock(t, ph);
      case 'hurt': return Object.assign(poseHurt(Math.min(1, f.t / Math.max(.05, Math.min(f.stun, .5)))), f.stun > 5 ? { lean: -.2, head: .3 } : {});
      case 'win': return poseCheer(t, ph);
      case 'down': return poseDown();
      case 'special': {
        const u = f.t / f.dur, k = f.f.sp.kind;
        if (k === 'dash') return posePunch(clamp(u * 1.6 - .1), 'A');
        if (k === 'volley' || k === 'flame') { const p = posePunch(.5, 'A'); p.aA = -1.5; p.eA = -.15; p.lean = .15; return p; }
        if (k === 'wave') return poseKick(clamp(u * 1.4));
        if (k === 'grab') { const p = posePunch(clamp(u * 1.4), 'A'); p.aB = p.aA; p.eB = p.eA; return p; }
        const c = poseCheer(t * 1.5, ph); c.aA = -2.3; c.aB = -2.3; return c;
      }
      case 'walk': { const g = poseGuard(t, ph), w = poseWalk(f.walkT * 2.2, ph, 7); return Object.assign(g, { lgA: w.lgA * .9, lgB: w.lgB * .9, bob: w.bob }); }
      default: return fighting && this.phase !== 'rIntro' ? poseGuard(t, ph) : (this.phase === 'rIntro' ? poseGuard(t, ph) : poseIdle(t, ph));
    }
  },

  draw(g) {
    if (this.phase === 'vs') return this.drawVS(g);
    const t = Game.t;
    const cam0 = makeCam(FCAM.eye, FCAM.tgt, FCAM.fov, W, H);
    const up = this.crowdUp > 0 ? (Math.floor(t * 3.2) % 2) : 0;
    g.save();
    if (this.shake > 0 && !Game.reduced) g.translate((Math.random() - .5) * 7 * this.shake, (Math.random() - .5) * 5 * this.shake);
    g.drawImage(bgImage(FCAM, { up, vh: H, ring: true, seed: 3 }), 0, 0);
    // sombras
    const A = this.A, B = this.B;
    const refX = clamp((A.x + B.x) / 2 * .4, -1.1, 1.1);
    for (const f of [A, B]) blob(g, cam0, f.x, FY + .01, 0, .5, f.state === 'down' ? .2 : .34);
    blob(g, cam0, refX, FY + .01, -1.5, .5, .3);
    const S = new S3();
    // árbitro
    const refPose = this.phase === 'rIntro' || this.phase === 'mEnd' ? poseCheer(t, 2) : (this.phase === 'rEnd' ? poseCheer(t * .6, 2) : poseIdle(t, 2));
    put(S, 'A', refX, FY, -1.5, 0, Object.assign(refPose, { notool: true }));
    for (const f of [A, B]) {
      const p = this.poseOf(f, t);
      p.flash = Math.max(p.flash || 0, f.flash * .7);
      if (f.buff) p.flash = Math.max(p.flash, .15 + .12 * Math.sin(t * 20));
      if (f.f.sp.kind === 'flame' && f.state === 'special') p.flame = 1.6;
      let y = FY, rx = 0;
      if (f.state === 'down') { const u = ease(clamp(f.fallT / .45)); rx = -1.45 * u; y = FY + .12 * u; }
      const face = f.dirf > 0 ? PI / 2 : -PI / 2;
      put(S, f.key, f.x, y, 0, face, p, rx);
    }
    // projéteis e chamas como objetos 3D emissivos
    for (const p of this.proj) {
      if (p.kind === 'wire') {
        S.box(mm(T(p.x, p.y, 0)), [.5, .05, .05], [210, 230, 255], true, 3.5);
        S.box(mm(T(p.x - p.dir * .3, p.y, 0)), [.22, .09, .09], [90, 160, 255], true, 3.5);
      } else {
        for (let i = 0; i < 3; i++) S.box(mm(T(p.x - p.dir * i * .22, FY + .22 + i * .04, 0)), [.14, .44 - i * .08, 1.1 - i * .15], [255, 214 - i * 30, 90], true, 3.5);
      }
    }
    for (const f of [A, B]) {
      if (f.state === 'special' && f.f.sp.kind === 'flame') {
        const u = f.t / f.dur, a = clamp(u * 5) * clamp((1 - u) * 5);
        for (let i = 0; i < 5; i++) {
          const dd = .8 + i * .26, sz = .12 + i * .06 + .03 * Math.sin(t * 40 + i);
          S.box(mm(T(f.x + f.dirf * dd, FY + 1.1 + .02 * i, 0)), [.3 * a, sz * 2 * a, sz * 2 * a], i < 2 ? [255, 244, 190] : [255, 150 - i * 12, 50], true, 3.5);
        }
      }
    }
    dynRender(g, S, FCAM, H, .72);
    // marcador de quem é você
    { const pc = cam0.project([A.x, FY + (A.key === 'SU' ? 3.2 : 2.3), 0]), bl = Math.sin(t * 8) * 1.5;
      g.fillStyle = 'rgb(110,190,255)'; g.beginPath(); g.moveTo(pc[0] - 5, pc[1] - 11 + bl); g.lineTo(pc[0] + 5, pc[1] - 11 + bl); g.lineTo(pc[0], pc[1] - 3 + bl); g.closePath(); g.fill();
      g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke();
      if (this.phase === 'rIntro' || this.phT < 2.5) ctext(g, pc[0], pc[1] - 24, 'VOCÊ', F9, [170, 215, 255]); }
    // auras de buff
    for (const f of [A, B]) if (f.buff) { const c = cam0.project([f.x, FY + 1.0, 0]); glow(g, c[0], c[1], 54, f.buff.col, .9 + .2 * Math.sin(t * 9)); }
    // efeitos 2D
    for (const e of this.fx) {
      const u = e.t / e.dur;
      if (e.type === 'burst') { const c = cam0.project([e.x, e.y, .3]); burst(g, c[0], c[1], u, e.col, 8, 6, 30); }
      else if (e.type === 'text') {
        let c;
        if (e.key) c = cam0.project([e.key.x, FY + 2.15, 0]); else c = cam0.project([e.x, e.y, 0]);
        ctext(g, c[0], c[1] - 14 * u - 6, e.text, e.key ? F11 : F13, e.col, [20, 10, 40], 1);
      } else if (e.type === 'stars') {
        const c = cam0.project([e.key.x, FY + 2.0, 0]); starsFx(g, c[0], c[1], e.t, 3, 14);
      }
    }
    g.restore();
    this.drawHud(g, cam0);
    if (this.flashA > 0) flashScreen(g, this.flashA * .5);
    this.drawPhase(g);
    if (this.phase === 'results' && this.menu) this.drawMenu(g);
  },

  drawVS(g) {
    skyGrad(g, [16, 20, 56], [6, 8, 26], H);
    beams(g, Game.t, 3, .1, H);
    const st = STAGES[Math.min(2, this.stageNo)], t = this.phT;
    const k = clamp(t / .35);
    const A = this.A, B = this.B;
    const px = 28 + (1 - ease(k)) * -220, qx = 480 - 28 - 140 - (1 - ease(k)) * -220;
    for (const pr of [[A, 28 - (1 - ease(k)) * 240, [40, 90, 200], 0], [B, 480 - 28 - 140 + (1 - ease(k)) * 240, [200, 50, 50], 1]]) {
      const f = pr[0], x = pr[1];
      panel(g, x, 80, x + 140, 250, pr[2], dim(pr[2], .4));
      g.drawImage(portrait(f.key, 0, 96, dim(pr[2], .7)), x + 22, 90);
      ctext(g, x + 70, 196, f.f.name, F11, WHITE);
      ctext(g, x + 70, 212, pr[3] ? 'ADVERSÁRIO' : 'VOCÊ', F9, GOLD);
      // atributos pequenos
      const lab = [['VEL', f.f.spd], ['FOR', f.f.pow], ['RES', f.f.def], ['TEC', f.f.tec]];
      for (let i = 0; i < 4; i++) { ltext(g, x + 16 + (i % 2) * 62, 226 + (i >> 1) * 12, lab[i][0], F9, [190, 204, 250]); for (let j = 0; j < 5; j++) { g.fillStyle = j < lab[i][1] ? rgb(GOLD) : 'rgb(40,50,100)'; g.fillRect(x + 36 + (i % 2) * 62 + j * 4, 227 + (i >> 1) * 12, 3, 6); } }
    }
    bigBanner(g, 'VS', 160, clamp((t - .2) / .3), F46, ORANGE);
    bigBanner(g, st.name, 40, clamp((t - .1) / .3), F26, GOLD);
    if (t > .8) {
      const bl = ((Game.t * 2) % 1) < .6;
      if (bl) ctext(g, 240, 300, ctlHint('PRESSIONE [ENTER] PARA PULAR', 'TOQUE EM OK PARA PULAR'), F11, [200, 214, 250]);
    }
    ctext(g, 240, 326, 'Solda: nota ' + (Game.weld ? Game.weld.grade : '?') + '  (+' + Math.round(this.bonus.hp * 100) + '% vida, +' + Math.round(this.bonus.dmg * 100) + '% dano)', F11, GREEN);
  },

  drawHud(g, cam0) {
    const A = this.A, B = this.B;
    for (const pr of [[A, 8, 0], [B, 472, 1]]) {
      const f = pr[0], x = pr[1], right = pr[2];
      const frac = f.hp / f.hpMax;
      const x0 = right ? x - 200 : x, x1 = right ? x : x + 200;
      const w = (tlen(g, f.f.name, F11) | 0) + 16;
      nameTab(g, right ? x - w : x, 5, f.f.name, right ? [150, 40, 40] : [40, 90, 170]);
      if (!right && Game.weld) {
        const gr = gradeOf(Game.weld.total), bx = x + w + 6;
        panel(g, bx, 5, bx + 52, 21, [20, 50, 40], [6, 24, 20], [150, 230, 170]);
        ltext(g, bx + 5, 8, 'SOLDA', F9, [190, 240, 200]);
        ltext(g, bx + 39, 7, gr.g, F11, gr.col);
      }
      hbar(g, x0 + 2, 25, x1 - 2, 35, frac, null, right);
      // energia
      const ready = f.en >= f.f.sp.cost;
      const ex0 = right ? x1 - 2 - 130 : x0 + 2, ex1 = right ? x1 - 2 : x0 + 2 + 130;
      hbar(g, ex0, 42, ex1, 46, f.en / 100, ready ? (Math.floor(Game.t * 6) % 2 ? GOLD : [255, 250, 200]) : [80, 190, 240], right);
      const cx = ex0 + (ex1 - ex0) * f.f.sp.cost / 100;
      g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(cx, 40, 1, 8);
      // rodadas vencidas
      for (let i = 0; i < 2; i++) {
        const px = right ? x1 - 8 - i * 14 - 142 : x0 + 8 + i * 14 + 142;
        g.fillStyle = 'rgb(20,20,40)'; g.beginPath(); g.arc(px, 44, 5, 0, 2 * PI); g.fill();
        g.strokeStyle = 'rgb(225,232,255)'; g.stroke();
        if (this.wins[f === A ? 0 : 1] > i) { g.fillStyle = rgb(GOLD); g.beginPath(); g.arc(px, 44, 3, 0, 2 * PI); g.fill(); }
      }
      if (ready && this.phase === 'fight') ltext(g, right ? x1 - 130 - 70 : x0 + 2, 50, 'ESPECIAL PRONTO', F9, GOLD);
    }
    // relógio
    panel(g, 212, 5, 268, 38, [20, 30, 90], [6, 10, 40]);
    ctext(g, 240, 11, String(Math.max(0, Math.ceil(this.timer))), F20, this.timer < 10 ? RED : WHITE);
    ctext(g, 240, 40, 'RODADA ' + Math.max(1, this.round), F9, [200, 214, 250]);
    if (this.firstHint > 0 && this.phase === 'fight') {
      panel(g, 40, 322, 440, 354, [20, 30, 90], [6, 10, 40]);
      ctext(g, 240, 327, ctlHint('MOVER: ← →    SOCO: J    CHUTE: K    GUARDA: L    ESPECIAL: U', 'MOVER: D-PAD    SOCO / CHUTE / GUARDA / ESPECIAL: BOTÕES'), F9, WHITE);
      ctext(g, 240, 340, 'Segure a guarda para bloquear. Ataques enchem a barra de especial.', F9, [200, 214, 250]);
    }
  },

  drawPhase(g) {
    const t = this.phT;
    if (this.phase === 'rIntro') {
      if (t < 1.7) bigBanner(g, 'RODADA ' + this.round, 130, t * 3, F34, GOLD);
      else bigBanner(g, 'LUTEM!', 130, (t - 1.7) * 3, F46, ORANGE);
    } else if (this.phase === 'rEnd') {
      const txt2 = this.why === 'ko' ? 'NOCAUTE!' : this.rwin < 0 ? 'EMPATE!' : 'FIM DO TEMPO!';
      bigBanner(g, txt2, 120, t * 3, F46, this.why === 'ko' ? RED : GOLD);
    } else if (this.phase === 'mEnd' || this.phase === 'results' || this.phase === 'leaving') {
      const w = this.matchWinner === 0 ? this.A : this.B;
      if (this.phase === 'mEnd') {
        bigBanner(g, 'VITÓRIA!', 100, t * 3, F46, GOLD);
        ctext(g, 240, 150, w.f.name, F20, WHITE);
      }
      if (this.won && this.phase === 'mEnd') confetti(g, Game.t, 70);
    }
  },

  drawMenu(g) {
    const m = this.menu, w = 290, h = 40 + m.opts.length * 22, x0 = 95, y0 = 226;
    darken(g, .75, [0, 200, W, H]);
    panel(g, x0, y0, x0 + w, y0 + h, [26, 44, 128], [8, 14, 58]);
    ctext(g, 240, y0 + 8, m.title, F16, this.won ? GOLD : [255, 150, 130]);
    const st = this.stats;
    ctext(g, 240, y0 + 26, 'golpes: ' + st.hits + '   dano: ' + Math.round(st.dmg), F9, [190, 204, 250]);
    for (let i = 0; i < m.opts.length; i++) {
      const on = i === m.sel, y = y0 + 42 + i * 22;
      if (on) { g.fillStyle = 'rgba(255,214,90,.22)'; g.fillRect(x0 + 8, y - 3, w - 16, 18); g.fillStyle = rgb(GOLD); g.beginPath(); g.moveTo(x0 + 14, y + 1); g.lineTo(x0 + 22, y + 6); g.lineTo(x0 + 14, y + 11); g.closePath(); g.fill(); }
      ltext(g, x0 + 30, y, m.opts[i].t, F11, on ? WHITE : [170, 182, 220]);
    }
  }
};
Scenes.add('fight', FIGHT);
