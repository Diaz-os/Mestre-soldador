'use strict';
/* Som: efeitos, vozes com boca sincronizada, músicas em loop. Tudo vem de arquivos em audio/. */

const Snd = (function () {
  let ctx = null, master = null, musicBus = null, sfxBus = null, voiceBus = null;
  const buf = {};
  let man = { voices: {}, sfx: {}, music: {} };
  let muted = false, loaded = false, failed = false;
  let curMusic = null, curVoice = null, musicWant = null;
  const loops = {};

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { failed = true; return null; }
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = .6; musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.gain.value = .8; sfxBus.connect(master);
      voiceBus = ctx.createGain(); voiceBus.gain.value = 1.0; voiceBus.connect(master);
    } catch (e) { failed = true; ctx = null; }
    return ctx;
  }
  function decode(ab) {
    return new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
  }
  async function load(onProgress) {
    ensure();
    try { man = await (await fetch('audio/manifest.json')).json(); } catch (e) { failed = true; if (onProgress) onProgress(1); return; }
    if (!ctx) { loaded = true; if (onProgress) onProgress(1); return; }
    const jobs = [];
    for (const k in man.voices) jobs.push(['v:' + k, man.voices[k].file]);
    for (const k in man.sfx) jobs.push(['s:' + k, man.sfx[k].file]);
    for (const k in man.music) jobs.push(['m:' + k, man.music[k].file]);
    let done = 0;
    const queue = jobs.slice();
    async function worker() {
      while (queue.length) {
        const j = queue.shift();
        try { const r = await fetch(j[1]); buf[j[0]] = await decode(await r.arrayBuffer()); } catch (e) { console.warn('áudio não carregou', j[1]); }
        done++; if (onProgress) onProgress(done / jobs.length);
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    loaded = true;
    if (musicWant) { const m = musicWant; musicWant = null; music(m); }
  }
  function resume() { if (ctx && ctx.state !== 'running') { try { ctx.resume(); } catch (e) { } } }
  /* iPhone/iPad só liberam o som depois de tocar algo dentro de um toque do usuário */
  function unlock() {
    if (!ctx) return; resume();
    try { const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); } catch (e) { }
  }

  function sfx(name, o) {
    o = o || {};
    if (!ctx || !buf['s:' + name]) return null;
    const src = ctx.createBufferSource(); src.buffer = buf['s:' + name];
    if (o.rate) src.playbackRate.value = o.rate;
    const g = ctx.createGain(); g.gain.value = o.vol === undefined ? 1 : o.vol;
    src.connect(g);
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus);
    src.start(ctx.currentTime + (o.delay || 0));
    return src;
  }

  function music(name) {
    if (!ctx || !loaded) { musicWant = name; return; }
    if (curMusic && curMusic.name === name) return;
    const t = ctx.currentTime;
    if (curMusic) {
      const c = curMusic; c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + .7);
      try { c.src.stop(t + .8); } catch (e) { }
    }
    curMusic = null;
    if (!name || !buf['m:' + name]) return;
    const m = man.music[name];
    const src = ctx.createBufferSource(); src.buffer = buf['m:' + name]; src.loop = true;
    src.loopStart = m.loopStart || 0; src.loopEnd = m.loopEnd || src.buffer.duration;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .8);
    src.connect(g); g.connect(musicBus); src.start(t);
    curMusic = { name, src, g };
  }

  function voice(id, onend) {
    stopVoice();
    const v = man.voices[id];
    if (!v) return 0;
    const dur = v.dur;
    const info = { id, t0: performance.now() / 1000, dur, env: v.env, src: null, onend };
    curVoice = info;
    if (ctx && buf['v:' + id]) {
      const src = ctx.createBufferSource(); src.buffer = buf['v:' + id];
      src.connect(voiceBus); src.start();
      info.src = src;
    }
    return dur;
  }
  function stopVoice() {
    if (curVoice && curVoice.src) { try { curVoice.src.stop(); } catch (e) { } }
    curVoice = null;
  }
  function voiceActive() {
    if (!curVoice) return false;
    if (performance.now() / 1000 - curVoice.t0 > curVoice.dur + .05) { curVoice = null; return false; }
    return true;
  }
  function voiceId() { return voiceActive() ? curVoice.id : null; }
  function mouth() {
    if (!voiceActive()) return 0;
    const k = Math.floor((performance.now() / 1000 - curVoice.t0) * 30);
    const c = curVoice.env.charCodeAt(k);
    return isNaN(c) ? 0 : (c - 48) / 9;
  }
  function voiceDur(id) { const v = man.voices[id]; return v ? v.dur : 0; }
  function voiceT() { return voiceActive() ? performance.now() / 1000 - curVoice.t0 : 0; }

  /* laço de chiado do arco de solda */
  function loopOn(name, vol) {
    if (!ctx || !buf['s:' + name]) return;
    let l = loops[name];
    if (!l) {
      const src = ctx.createBufferSource(); src.buffer = buf['s:' + name]; src.loop = true;
      const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(sfxBus); src.start();
      l = loops[name] = { src, g };
    }
    l.g.gain.setTargetAtTime(vol === undefined ? 1 : vol, ctx.currentTime, .03);
  }
  function loopOff(name) {
    const l = loops[name]; if (!l || !ctx) return;
    l.g.gain.setTargetAtTime(0, ctx.currentTime, .04);
  }

  function update() {
    if (!ctx) return;
    /* a música abaixa enquanto alguém fala */
    const want = voiceActive() ? .38 : 1.0;
    if (curMusic) curMusic.g.gain.setTargetAtTime(want, ctx.currentTime, .15);
  }
  function counts() { const c = { v: 0, s: 0, m: 0 }; for (const k in buf) c[k[0]]++; return { loaded: c, want: { v: Object.keys(man.voices).length, s: Object.keys(man.sfx).length, m: Object.keys(man.music).length } }; }
  function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 1; }
  function toggleMute() { setMuted(!muted); return muted; }

  return { counts, ensure, load, resume, unlock, sfx, music, voice, stopVoice, voiceActive, voiceId, mouth, voiceDur, voiceT, loopOn, loopOff, update, setMuted, toggleMute,
    get ready() { return loaded; }, get muted() { return muted; }, get ctx() { return ctx; }, get failed() { return failed; } };
})();
