/** Dev-only: one browser session, many screenshots. node tools/tour.mjs */
import fs from 'node:fs';
import { launch, waitReady, clickStart, sleep } from './harness.mjs';

const outDir = 'shots';
fs.mkdirSync(outDir, { recursive: true });
const progressFile = `${outDir}/progress-tour.txt`;
fs.writeFileSync(progressFile, '');
const P = (m) => { try { fs.appendFileSync(progressFile, `${new Date().toISOString()} ${m}\n`); } catch {} console.log(m); };

const W = Number(process.env.SHOT_W || 1440);
const H = Number(process.env.SHOT_H || 900);
let ctx = null;
try {
  ctx = await launch({ width: W, height: H, onEvent: (k, t) => { if (k === 'error') P('EVENT ' + t); } });
  const { page, close } = ctx;
  await waitReady(page, 150000);
  P('ready errors=' + page.errors.length);
  await sleep(1400);
  await page.shot(`${outDir}/tour-title.jpg`);
  P('title shot');

  await clickStart(page);
  await sleep(800);
  await page.evaluate(`(() => { window.__isle.snapCamera(); return true; })()`);
  await sleep(1400);
  await page.shot(`${outDir}/tour-play.jpg`);
  P('play shot ' + JSON.stringify(await page.evaluate(`window.__isle.getState()`)));

  const goto = async (name, x, z, yaw = 0, extra = '') => {
    await page.evaluate(`(() => { const g = window.__isle; g.teleport(${x}, ${z}, ${yaw}, true); for (let i = 0; i < 30; i++) g.step(0.016); ${extra}; return true; })()`);
    await sleep(1300);
    await page.shot(`${outDir}/tour-${name}.jpg`);
    P(name + ' ' + JSON.stringify(await page.evaluate(`window.__isle.getState()`)));
  };

  await goto('bridge', 0, -7.2, 0);
  await goto('plaza', 0.6, 19.2, 0);
  await goto('south', 0.6, 36.5, 0);

  // home + exhibits
  await page.evaluate(`(() => { const g = window.__isle; g.teleport(-1.6, -23.9, Math.PI, true); for (let i = 0; i < 25; i++) g.step(0.016); g._lastInteractAt = 0; g.tryInteract(); return g.getState(); })()`);
  await sleep(900);
  await page.shot(`${outDir}/tour-home.jpg`);
  P('home overlay ' + JSON.stringify(await page.evaluate(`window.__isle.getState()`)));

  const exhibitShot = async (id) => {
    await page.evaluate(`(() => { window.__ui.openExhibit(${JSON.stringify(id)}); return true; })()`);
    await sleep(800);
    await page.shot(`${outDir}/tour-${id}.jpg`);
    P('overlay ' + id + ' title=' + (await page.evaluate(`document.getElementById('exTitle').textContent`)));
  };
  for (const id of ['who', 'skills', 'experience', 'projects', 'education', 'contact']) await exhibitShot(id);
  await page.evaluate(`(() => { window.__ui.closeOverlay(); return true; })()`);
  await sleep(600);

  P('errors ' + JSON.stringify(page.errors));
  P('logs ' + page.logs.filter((l) => l.includes('error') || l.includes('EXC') || l.includes('warn')).slice(-12).join(' | '));
  P('done');
} catch (err) {
  P('FAILED ' + (err.stack || err.message));
  if (ctx) P('LOGS ' + ctx.page.logs.slice(-40).join('\n'));
  process.exitCode = 1;
} finally {
  if (ctx) await ctx.close();
}
