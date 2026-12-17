/* ============================================================
   Mosslight Isle — entry point
   ============================================================ */

import { Game } from './game.js';
import { UI } from './ui.js';
import { EXHIBITS } from './data.js';

console.log('[main] module loaded');

async function boot() {
  console.log('[main] boot');
  const app = document.getElementById('app');
  const canvas = document.getElementById('scene');
  if (!app || !canvas) return;

  try {
    /* canvas-painted signs look best once the web fonts have arrived */
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    }
    console.log('[main] fonts settled');

    const ui = new UI();
    console.log('[boot] ui ready');
    const game = new Game(canvas, ui);
    console.log('[boot] game constructed');
    window.__isle = game;
    window.__ui = ui;

    game.onReady = () => app.classList.add('ready');
    game.start();

    /* deep link: ?exhibit=projects (or who, skills, experience, education, contact) */
    const id = new URLSearchParams(location.search).get('exhibit');
    const valid = id === 'home' || EXHIBITS.some((e) => e.id === id);
    if (valid) {
      game.skipIntro();
      setTimeout(() => game.ui.openExhibit(id), 140);
    }
  } catch (err) {
    console.error('[Mosslight] failed to start:', err);
    const loading = document.getElementById('loading');
    if (loading) {
      const msg = String(err && err.message ? err.message : err).replace(/</g, '&lt;');
      loading.innerHTML =
        '<div class="loading-inner"><p style="max-width:36em;font-family:system-ui,sans-serif;line-height:1.6">' +
        'Mosslight Isle couldn’t wake its 3D scene. Please open this page in a browser with WebGL enabled and reload.' +
        '<br><small style="opacity:.75">' +
        msg +
        '</small></p></div>';
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
