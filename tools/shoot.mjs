/**
 * Dev-only screenshot helper.
 *   node tools/shoot.mjs title shots/title.png
 *   node tools/shoot.mjs play shots/play.png
 *   node tools/shoot.mjs bridge shots/bridge.png
 *   node tools/shoot.mjs plaza shots/plaza.png
 *   node tools/shoot.mjs overlay:who shots/who.png
 *   node tools/shoot.mjs podium:projects shots/projects.png
 *   node tools/shoot.mjs home shots/home.png
 */
import { launch, waitReady, clickStart, sleep } from './harness.mjs';
import fs from 'node:fs';

const mode = process.argv[2] || 'title';
const out = process.argv[3] || `shots/${mode.replace(/[:]/g, '-')}.png`;
const W = Number(process.env.SHOT_W || 1440);
const H = Number(process.env.SHOT_H || 900);
const progressFile = `shots/progress-${mode.replace(/[:]/g, '-')}.txt`;
try { fs.mkdirSync('shots', { recursive: true }); fs.writeFileSync(progressFile, ''); } catch {}
const progress = (msg) => {
  try { fs.appendFileSync(progressFile, `${new Date().toISOString()} ${msg}\n`); } catch {}
  console.log(msg);
};

let ctx = null;
try {
  progress('launching');
  ctx = await launch({
    width: W,
    height: H,
    onEvent: (kind, text) => {
      if (kind === 'error') progress('EVENT ' + text);
      else progress('CONSOLE ' + text);
    },
  });
  const { page, close } = ctx;
  progress('launched, navigating; waiting for first frame');
  await waitReady(page, 150000);
  progress('ready; errors=' + JSON.stringify(page.errors.slice(0, 5)));
  await sleep(Number(process.env.SHOT_TITLE_WAIT || 1500));

  if (mode === 'title') {
    progress('shooting title');
    await page.shot(out);
    progress('state ' + JSON.stringify(await page.evaluate(`window.__isle.getState()`)));
  } else {
    await clickStart(page);
    progress('clicked start');
    await sleep(Number(process.env.SHOT_INTRO_WAIT || 3200));
    if (mode !== 'intro') {
      // under SwiftShader time advances slowly; settle the follow camera for a clean composition
      await page.evaluate(`(() => { const g = window.__isle; if (!g._followBlend || g._followBlend < 1) g.snapCamera(); return true; })()`);
    }

    if (mode === 'bridge') {
      await page.evaluate(`(() => { const g = window.__isle; g.teleport(0, -7.4, 0, true); for (let i = 0; i < 30; i++) g.step(0.016); return true; })()`);
      await sleep(900);
    } else if (mode === 'plaza') {
      await page.evaluate(`(() => { const g = window.__isle; g.teleport(0.6, 19.6, 0, true); for (let i = 0; i < 30; i++) g.step(0.016); return true; })()`);
      await sleep(900);
    } else if (mode === 'home') {
      await page.evaluate(`(() => { const g = window.__isle; g.teleport(-1.6, -23.9, Math.PI, true); for (let i = 0; i < 25; i++) g.step(0.016); g._lastInteractAt = 0; g.tryInteract(); return g.getState(); })()`);
      await sleep(900);
    } else if (mode.startsWith('overlay:')) {
      const id = mode.split(':')[1];
      await page.evaluate(`(() => { window.__ui.openExhibit(${JSON.stringify(id)}); return true; })()`);
      await sleep(900);
    } else if (mode.startsWith('podium:')) {
      const id = mode.split(':')[1];
      await page.evaluate(`(() => {
        const g = window.__isle;
        const it = g.interactables.find((x) => x.id === ${JSON.stringify(id)} && x.spotIndex !== undefined);
        const dx = 0.6 - it.x, dz = 25.5 - it.z; const l = Math.hypot(dx, dz);
        g.teleport(it.x + dx / l * 2.6, it.z + dz / l * 2.6, Math.atan2(-dx, -dz), true);
        for (let i = 0; i < 20; i++) g.step(0.016);
        g._lastInteractAt = 0; g.tryInteract();
        return g.getState();
      })()`);
      await sleep(900);
    } else if (mode === 'south') {
      await page.evaluate(`(() => { const g = window.__isle; g.teleport(0.6, 39.4, 0, true); for (let i = 0; i < 30; i++) g.step(0.016); return true; })()`);
      await sleep(900);
    } else {
      await sleep(300);
    }

    progress('shooting ' + mode);
    await page.shot(out);
    progress('state ' + JSON.stringify(await page.evaluate(`window.__isle.getState()`)));
  }
  progress(page.errors.length ? 'CONSOLE ERRORS:\n' + page.errors.join('\n') : 'no console errors');
} catch (err) {
  progress('FAILED: ' + (err.stack || err.message));
  if (ctx) progress('LOGS:\n' + ctx.page.logs.slice(-50).join('\n'));
  process.exitCode = 1;
} finally {
  if (ctx) await ctx.close();
  progress('done');
}
