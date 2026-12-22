'use strict';
/* Entrada: teclado e botões na tela viram as mesmas ações (esquerda, direita, cima, baixo, a, b, c, d, start). */

const Input = (function () {
  const ACTIONS = ['left', 'right', 'up', 'down', 'a', 'b', 'c', 'd', 'start'];
  const held = {}, pressed = {}, released = {};
  ACTIONS.forEach(a => { held[a] = false; pressed[a] = false; released[a] = false; });
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    Space: 'a', Enter: 'a', KeyJ: 'a', KeyZ: 'a',
    KeyK: 'b', KeyX: 'b',
    KeyL: 'c', KeyC: 'c', ShiftLeft: 'c', ShiftRight: 'c',
    KeyU: 'd', KeyV: 'd', KeyI: 'd',
    Escape: 'start', KeyP: 'start'
  };
  const srcs = {};   // ação -> conjunto de fontes que estão segurando (teclas e dedos)
  function press(a, src) {
    const s = srcs[a] || (srcs[a] = new Set());
    s.add(src);
    if (!held[a]) { held[a] = true; pressed[a] = true; }
  }
  function release(a, src) {
    const s = srcs[a]; if (!s) return;
    s.delete(src);
    if (s.size === 0 && held[a]) { held[a] = false; released[a] = true; }
  }
  window.addEventListener('keydown', e => {
    const a = KEYMAP[e.code]; if (!a) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    press(a, 'k' + e.code);
    Input.any = true;
  });
  window.addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (a) release(a, 'k' + e.code); });
  window.addEventListener('blur', () => { for (const a of ACTIONS) { if (srcs[a]) srcs[a].clear(); held[a] = false; } });

  /* botões na tela (pointer events: vários dedos ao mesmo tempo) */
  function bindButton(el, action) {
    const id = 'p' + action;
    const down = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) { } press(action, id + e.pointerId); el.classList.add('on'); Input.any = true; Input.touch = true; };
    const up = e => { e.preventDefault(); release(action, id + e.pointerId); if (!(srcs[action] && srcs[action].size)) el.classList.remove('on'); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* direcional que aceita deslizar o dedo de um lado para o outro, com várias direções ao mesmo tempo */
  function bindDpad(el, btns) {
    const ptr = new Map(), DIRS = ['left', 'right', 'up', 'down'];
    const refresh = () => { for (const a of DIRS) btns[a].classList.toggle('on', !!held[a]); };
    const upd = e => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const dead = .24, want = { left: dx < -dead, right: dx > dead, up: dy < -dead, down: dy > dead };
      const cur = ptr.get(e.pointerId) || {};
      for (const a of DIRS) {
        if (want[a] && !cur[a]) press(a, 'dp' + e.pointerId);
        if (!want[a] && cur[a]) release(a, 'dp' + e.pointerId);
      }
      ptr.set(e.pointerId, want); refresh();
    };
    const end = e => {
      const cur = ptr.get(e.pointerId); if (!cur) return;
      for (const a of DIRS) if (cur[a]) release(a, 'dp' + e.pointerId);
      ptr.delete(e.pointerId); refresh();
    };
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) { } Input.any = true; Input.touch = true; upd(e); });
    el.addEventListener('pointermove', e => { if (ptr.has(e.pointerId)) { e.preventDefault(); upd(e); } });
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }

  return {
    any: false, touch: false, held, pressed, released, ACTIONS,
    bindButton, bindDpad,
    down(a) { return held[a]; },
    hit(a) { return pressed[a]; },
    endFrame() { for (const a of ACTIONS) { pressed[a] = false; released[a] = false; } },
    clear() { for (const a of ACTIONS) { pressed[a] = false; released[a] = false; } },
    axisX() { return (held.right ? 1 : 0) - (held.left ? 1 : 0); },
    axisY() { return (held.down ? 1 : 0) - (held.up ? 1 : 0); },
    press, release
  };
})();
