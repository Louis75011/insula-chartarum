// Fullscreen, version label, service worker and gamepad support.
(function () {
  'use strict';

  const VERSION = '1.0.0';
  const by_id = (id) => document.getElementById(id);
  const visible = (id) => !by_id(id).classList.contains('hidden');

  by_id('app-version').textContent = 'v' + VERSION;

  function toggle_fullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  by_id('btn-fullscreen').addEventListener('click', toggle_fullscreen);
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyF' && !event.ctrlKey && !event.metaKey) toggle_fullscreen();
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  // Top-most layer first.
  const LAYERS = ['dialogue-modal', 'sign-modal', 'shop-modal', 'main-menu-modal', 'duel-screen', 'title-screen'];
  const DIRECTIONS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

  let previous = null;
  let walking = {};
  let focused = null;
  let last_point = null;
  let last_layer = '';

  function center(element) {
    const box = element.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  }

  function set_focus(element) {
    if (focused) focused.classList.remove('pad-focus');
    focused = element;
    if (!element) return;
    element.classList.add('pad-focus');
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    element.focus({ preventScroll: true });
    last_point = center(element);
  }

  // Menus are rebuilt often: fall back to the button nearest to the last one.
  function nearest(items, point) {
    if (!point) return items[0];
    const distance = (el) => Math.hypot(center(el)[0] - point[0], center(el)[1] - point[1]);
    return items.reduce((best, el) => (distance(el) < distance(best) ? el : best), items[0]);
  }

  // A new window starts on its main choice, never on a destructive one.
  function initial(items, layer) {
    const main = layer === 'duel-screen'
      ? items.find((el) => el.closest('#player-hand-row'))
      : items.find((el) => el.classList.contains('hd-btn-primary'));
    return main || items[0];
  }

  function neighbour(items, from, [dx, dy]) {
    const [x, y] = center(from);
    let best = null;
    let best_score = Infinity;
    items.forEach((el) => {
      if (el === from) return;
      const [ex, ey] = center(el);
      const along = (ex - x) * dx + (ey - y) * dy;
      if (along <= 4) return;
      const across = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx);
      const score = along + across * 3;
      if (score < best_score) { best = el; best_score = score; }
    });
    return best;
  }

  function release_walking() {
    Object.keys(walking).forEach((key) => { if (walking[key]) Input.setKey(key, false); });
    walking = {};
  }

  function poll() {
    requestAnimationFrame(poll);
    const pads = Array.from(navigator.getGamepads ? navigator.getGamepads() : [])
      .filter((pad) => pad && pad.connected);
    if (!pads.length) { previous = null; return; }

    const button = (i) => pads.some((pad) => pad.buttons[i] && pad.buttons[i].pressed);
    const axis = (i, sign) => pads.some((pad) => pad.axes[i] * sign > 0.5);
    const state = {
      ArrowUp: button(12) || axis(1, -1),
      ArrowDown: button(13) || axis(1, 1),
      ArrowLeft: button(14) || axis(0, -1),
      ArrowRight: button(15) || axis(0, 1),
      ok: button(0),
      back: button(1),
      select: button(8),
      start: button(9)
    };
    const before = previous || state;
    const pressed = (key) => state[key] && !before[key];
    previous = state;

    if (pressed('select')) toggle_fullscreen();

    const layer = LAYERS.find(visible);
    if (!layer) {
      set_focus(null);
      last_layer = '';
      Object.keys(DIRECTIONS).forEach((key) => {
        if (state[key] !== Boolean(walking[key])) {
          Input.setKey(key, state[key]);
          if (state[key]) Input.targetTile = null;
          walking[key] = state[key];
        }
      });
      if (pressed('ok')) Game.interact();
      if (pressed('start')) UI.openMainMenu('deck');
      return;
    }

    release_walking();
    const items = Array.from(by_id(layer).querySelectorAll('button:not(:disabled)'))
      .filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    if (layer !== last_layer) {
      last_layer = layer;
      set_focus(initial(items, layer));
    } else if (!items.includes(focused)) {
      const safe = items.filter((el) => el.getAttribute('onclick') !== 'Duel.forfeit()');
      set_focus(nearest(safe.length ? safe : items, last_point));
    }

    Object.keys(DIRECTIONS).forEach((key) => {
      if (!pressed(key)) return;
      const next = neighbour(items, focused, DIRECTIONS[key]);
      if (next) set_focus(next);
    });

    if (pressed('ok')) focused.click();
    if ((pressed('back') || pressed('start')) && UI.isModalOpen()) UI.closeAllModals();
  }

  requestAnimationFrame(poll);
})();
