/** Dev-only end-to-end smoke test: node tools/smoke.mjs */
import fs from 'node:fs';
import { launch, waitReady, clickStart, sleep } from './harness.mjs';

fs.mkdirSync('shots', { recursive: true });
const PF = 'shots/progress-smoke.txt';
fs.writeFileSync(PF, '');
const P = (m) => { try { fs.appendFileSync(PF, m + '\n'); } catch {} console.log(m); };
let failed = 0;
const check = (name, cond, extra = '') => {
  if (!cond) failed++;
  P(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  :: ' + String(extra).replace(/\s+/g, ' ').slice(0, 180) : ''}`);
};

let ctx = null;
let ctx2 = null;
try {
  ctx = await launch({ width: 1280, height: 800, onEvent: (k, t) => { if (k === 'error') P('EVENT ' + t); } });
  const { page } = ctx;
  await waitReady(page, 150000);
  P('booted');
  const s0 = await page.evaluate(`window.__isle.getState()`);
  check('title screen booted cleanly', s0.booted && s0.started === false);
  check('eight interactables registered', s0.stats.interactables === 8, s0.stats.interactables);
  check('collision world populated', s0.stats.colliders > 80, s0.stats.colliders);
  check('draw calls reasonable', s0.calls > 10 && s0.calls < 420, s0.calls);

  // soundtrack: every hour maps to a real file
  const tracks = await page.evaluate(`(async () => {
    const m = await import('./js/audio.js');
    const out = [];
    for (let h = 0; h < 24; h++) {
      const t = m.trackForHour(h);
      const r = await fetch(encodeURI(t.file), { method: 'HEAD' });
      out.push({ h, label: t.label, status: r.status });
    }
    return out;
  })()`);
  check('24 hourly soundtrack files resolve', tracks.every((t) => t.status === 200), JSON.stringify(tracks.filter((t) => t.status !== 200)));
  check('soundtrack labels map correctly', tracks[0].label === '12 AM' && tracks[13].label === '1 PM' && tracks[23].label === '11 PM' && tracks[12].label === '12 PM');

  await clickStart(page);
  await sleep(1100);
  const s1 = await page.evaluate(`window.__isle.getState()`);
  check('start button starts the game', s1.started === true);
  check('HUD becomes visible', await page.evaluate(`!document.getElementById('hud').classList.contains('hidden')`));
  check('title screen is removed', await page.evaluate(`!document.getElementById('startScreen')`));
  check('island radio is playing', s1.audio.playing === true, JSON.stringify(s1.audio));

  await page.evaluate(`(() => { window.__isle.snapCamera(); return true; })()`);
  await sleep(250);

  // every podium can be approached, read, paged, and closed
  const expected = {
    who: ['Karl Lynuz B. Rapada', 'karlrapada@gmail.com', 'Download résumé PDF'],
    skills: ['Skills', 'PyTorch', 'Laravel', 'PostgreSQL'],
    experience: ['Knowles Training Institute', 'Freelance Web Developer'],
    projects: ['SkinLesionAI', 'BITSI Dispatch', 'Intern Management System', 'View repository'],
    education: ['ieti college', 'capstone', 'convolutional neural networks'],
    contact: ['karlrapada@gmail.com', 'topcit level 3', 'ncii css & ict', 'linkedin'],
  };
  for (const id of Object.keys(expected)) {
    const r = await page.evaluate(`(() => {
      const g = window.__isle;
      const it = g.interactables.find((x) => x.id === ${JSON.stringify(id)} && x.spotIndex !== undefined);
      const dx = 0.6 - it.x, dz = 25.5 - it.z, l = Math.hypot(dx, dz);
      g.teleport(it.x + dx / l * 2.5, it.z + dz / l * 2.5, Math.atan2(-dx, -dz), true);
      for (let i = 0; i < 20; i++) g.step(0.016);
      const near = g.near ? g.near.id : null;
      g._lastInteractAt = 0;
      const ok = g.tryInteract();
      const title = document.getElementById('exTitle').textContent;
      const text = document.getElementById('exBody').innerText;
      return { near, ok, title, text, state: g.getState() };
    })()`);
    check(`podium ${id}: prompt detects it`, r.near === id, r.near);
    check(`podium ${id}: E opens exhibit`, r.ok && r.state.overlayOpen && r.state.currentId === id, r.title);
    const hay = r.text.toLowerCase();
    check(`podium ${id}: resume content present`, expected[id].every((s) => hay.includes(s.toLowerCase())), expected[id].filter((s) => !hay.includes(s.toLowerCase())).join(', '));
    await page.evaluate(`window.__ui.closeOverlay()`);
    await sleep(340);
  }
  const after = await page.evaluate(`({ state: window.__isle.getState(), count: document.getElementById('exhibitCount').textContent })`);
  check('all six exhibits tracked as read', after.state.visited.length === 6, JSON.stringify(after.state.visited));
  check('counter reads 6 / 6', after.count === '6 / 6 read', after.count);
  await sleep(520);
  const fanfare = await page.evaluate(`({ toast: document.getElementById('toast').innerText, hidden: document.getElementById('toast').classList.contains('hidden') })`);
  check('completion toast celebrates all six exhibits', fanfare.toast.includes('All six exhibits read') && !fanfare.hidden, fanfare.toast);

  // real keyboard events: E opens, Esc closes, arrows page
  await page.evaluate(`(() => { const g = window.__isle; const it = g.interactables.find((x) => x.id === 'who' && x.spotIndex !== undefined); const dx = 0.6 - it.x, dz = 25.5 - it.z, l = Math.hypot(dx, dz); g.teleport(it.x + dx / l * 2.5, it.z + dz / l * 2.5, Math.atan2(-dx, -dz), true); for (let i = 0; i < 20; i++) g.step(0.016); g._lastInteractAt = 0; return g.near && g.near.id; })()`);
  await page.press('KeyE', 'e', 60);
  await sleep(180);
  let kstate = await page.evaluate(`({ open: window.__ui.overlayOpen, id: window.__ui.currentId })`);
  check('keyboard E opens the nearby exhibit', kstate.open && kstate.id === 'who', JSON.stringify(kstate));
  await page.press('ArrowRight', 'ArrowRight', 50);
  await sleep(160);
  kstate = await page.evaluate(`({ open: window.__ui.overlayOpen, id: window.__ui.currentId })`);
  check('ArrowRight pages to the next exhibit', kstate.open && kstate.id === 'skills', JSON.stringify(kstate));
  await page.press('Escape', 'Escape', 50);
  await sleep(430);
  kstate = await page.evaluate(`({ open: window.__ui.overlayOpen, hidden: document.getElementById('overlay').classList.contains('hidden') })`);
  check('Escape closes the overlay', kstate.open === false && kstate.hidden === true, JSON.stringify(kstate));

  // cottage + mailbox
  const home = await page.evaluate(`(() => { const g = window.__isle; g.teleport(-1.6, -23.9, Math.PI, true); for (let i = 0; i < 25; i++) g.step(0.016); const near = g.near && g.near.kind; g._lastInteractAt = 0; const ok = g.tryInteract(); return { near, ok, id: g.ui.currentId, title: document.getElementById('exTitle').textContent, text: document.getElementById('exBody').innerText }; })()`);
  check('cottage door is interactable', home.near === 'home' && home.ok && home.id === 'home', home.title);
  check('welcome panel invites you in', home.text.includes('Welcome in, traveller') && home.text.includes('Start with The Villager'));
  await page.evaluate(`window.__ui.closeOverlay()`);
  await sleep(340);
  const mail = await page.evaluate(`(() => { const g = window.__isle; const it = g.interactables.find((x) => x.id === 'contact' && x.spotIndex === undefined); g.teleport(it.x, it.z + 1.25, 0, true); for (let i = 0; i < 20; i++) g.step(0.016); const near = g.near && g.near.id; g._lastInteractAt = 0; const ok = g.tryInteract(); return { near, ok, id: g.ui.currentId }; })()`);
  check('mailbox opens the contact exhibit', mail.near === 'contact' && mail.ok && mail.id === 'contact', JSON.stringify(mail));
  await page.evaluate(`window.__ui.closeOverlay()`);
  await sleep(340);

  // walking, bridge, river blocking, side paging
  let r = await page.evaluate(`(() => { const g = window.__isle; g.teleport(-0.7, -11.8, 0, true); g.keys.clear(); g.keys.add('KeyW'); for (let i = 0; i < 90; i++) g.step(0.016); g.keys.clear(); return g.getState(); })()`);
  check('W walks forward (+Z)', r.player.z > -9.8, r.player.z);
  r = await page.evaluate(`(() => { const g = window.__isle; g.teleport(0, 0, 0, false); for (let i = 0; i < 35; i++) g.step(0.016); return g.getState(); })()`);
  check('bridge deck elevates the player', Math.abs(r.player.y - 2.15) < 0.08, r.player.y);
  r = await page.evaluate(`(() => { const g = window.__isle; g.teleport(0, -7.8, 0, true); g.keys.clear(); g.keys.add('KeyW'); for (let i = 0; i < 270; i++) g.step(0.016); g.keys.clear(); return g.getState(); })()`);
  check('player can cross Willow Bridge on foot', r.player.z > 6.0, JSON.stringify(r.player));
  r = await page.evaluate(`(() => { const g = window.__isle; g.teleport(6, -8.5, 0, true); g.keys.clear(); g.keys.add('KeyW'); for (let i = 0; i < 180; i++) g.step(0.016); g.keys.clear(); return g.getState(); })()`);
  check('river blocks walking into the water', r.player.z < -2.55 && r.player.z > -4.6, r.player.z);
  r = await page.evaluate(`(() => { const g = window.__isle; g.teleport(6.5, -8.5, 0, true); g.keys.clear(); g.keys.add('KeyD'); for (let i = 0; i < 200; i++) g.step(0.016); g.keys.clear(); return g.getState(); })()`);
  check('player can still roam sideways along the bank', r.player.x < 5.0, r.player.x);

  await page.evaluate(`window.__ui.openExhibit('projects')`);
  await sleep(140);
  await page.evaluate(`document.querySelector('.ex-dot[data-id="contact"]').click()`);
  await sleep(220);
  const dotId = await page.evaluate(`window.__ui.currentId`);
  check('dot navigation jumps between exhibits', dotId === 'contact', dotId);
  await page.evaluate(`document.getElementById('exNext').click()`);
  await sleep(120);
  check('Next on last exhibit stays safely on it', (await page.evaluate(`window.__ui.currentId`)) === 'contact');
  await page.evaluate(`window.__ui.closeOverlay()`);
  await sleep(360);

  check('no desktop console errors', page.errors.length === 0, page.errors.join(' | '));

  // deep link
  const baseUrl = ctx.target.replace(/\/$/, '');
  ctx2 = await launch({ url: `${baseUrl}/?exhibit=projects`, width: 1280, height: 800 });
  const page2 = ctx2.page;
  await waitReady(page2, 150000);
  await sleep(600);
  const d = await page2.evaluate(`({ state: window.__isle.getState(), startGone: !document.getElementById('startScreen'), title: document.getElementById('exTitle').textContent })`);
  check('deep link boots straight onto the island', d.state.started === true && d.startGone === true, JSON.stringify({ started: d.state.started, startGone: d.startGone }));
  check('deep link opens the requested exhibit', d.state.overlayOpen === true && d.state.currentId === 'projects' && d.title === 'The Workshop', d.title);
  check('deep link console is clean', page2.errors.length === 0, page2.errors.join(' | '));

  P(`RESULT ${failed === 0 ? 'ALL PASS' : failed + ' FAILED'}`);
} catch (err) {
  failed++;
  P('SMOKE THREW: ' + (err.stack || err.message));
  if (ctx) P('LOGS ' + ctx.page.logs.slice(-30).join('\n'));
  if (ctx2) P('LOGS2 ' + ctx2.page.logs.slice(-20).join('\n'));
} finally {
  if (ctx2) await ctx2.close();
  if (ctx) await ctx.close();
  process.exitCode = failed ? 1 : 0;
}
