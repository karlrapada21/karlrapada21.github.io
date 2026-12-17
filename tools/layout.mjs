/** Dev-only: responsive layout checks for desktop + phone. node tools/layout.mjs */
import fs from 'node:fs';
import { launch, waitReady, clickStart, sleep } from './harness.mjs';

fs.mkdirSync('shots', { recursive: true });
const PF = 'shots/progress-layout.txt';
fs.writeFileSync(PF, '');
const P = (m) => { try { fs.appendFileSync(PF, m + '\n'); } catch {} console.log(m); };
let failed = 0;
const check = (name, cond, extra = '') => {
  if (!cond) failed++;
  P(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  :: ' + String(extra).replace(/\s+/g, ' ').slice(0, 200) : ''}`);
};

async function runCase(name, width, height, mobile) {
  const ctx = await launch({ width, height, mobile });
  const page = ctx.page;
  try {
    await waitReady(page, 150000);
    await sleep(500);
    const t = await page.evaluate(`(() => {
      const q = (s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
      const vw = innerWidth, vh = innerHeight;
      const bad = [...document.querySelectorAll('.start-screen *')].filter((el) => { if (!el.innerText && el.tagName !== 'svg') return false; const r = el.getBoundingClientRect(); if (r.width === 0 && r.height === 0) return false; return r.right > vw + 1 || r.left < -1 || r.bottom > vh + 1 || r.top < -1; }).slice(0, 8).map((el) => el.className || el.tagName);
      return { vw, vh, btn: q('#startBtn'), title: q('.start-title'), tips: q('.start-tips'), foot: q('.start-foot'), bad, sw: document.documentElement.scrollWidth };
    })()`);
    check(`${name}: title fits viewport`, t.bad.length === 0, JSON.stringify(t.bad));
    check(`${name}: start button inside viewport`, t.btn && t.btn.x >= 0 && t.btn.right <= t.vw && t.btn.bottom <= t.vh && t.btn.y >= 0, JSON.stringify(t.btn));
    check(`${name}: no horizontal page overflow`, t.sw <= t.vw + 1, `${t.sw}/${t.vw}`);
    await page.shot(`shots/layout-${name}-title.jpg`);

    await clickStart(page);
    await sleep(1000);
    if (mobile) await page.evaluate(`document.body.classList.add('is-touch')`);
    await sleep(120);
    await page.evaluate(`window.__isle.snapCamera()`);
    await sleep(300);
    const hud = await page.evaluate(`(() => {
      const vis = (el) => getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
      const vw = innerWidth, vh = innerHeight;
      const touch = document.getElementById('touchUi');
      const dpad = document.getElementById('dpad');
      const act = document.getElementById('padInteract');
      const rr = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }; };
      const bad = [...document.querySelectorAll('#hud .card, #hud .hud-buttons, #hud .touch-ui')].filter((el) => { if (!vis(el)) return false; const r = el.getBoundingClientRect(); return r.right > vw + 1 || r.left < -1 || r.bottom > vh + 1 || r.top < -1; }).map((el) => el.className);
      return { vw, vh, touchShown: vis(touch), hintShown: vis(document.getElementById('desktopHint')), dpad: rr(dpad), act: rr(act), bad };
    })()`);
    check(`${name}: HUD cards stay inside the viewport`, hud.bad.length === 0, JSON.stringify(hud.bad));
    if (mobile) {
      check(`${name}: touch controls appear`, hud.touchShown === true && hud.dpad.bottom <= hud.vh + 1 && hud.act.bottom <= hud.vh + 1, JSON.stringify({ touch: hud.touchShown, dpad: hud.dpad, act: hud.act }));
      check(`${name}: desktop hint hides on touch`, hud.hintShown === false);
      const pad = await page.evaluate(`(() => { const b = document.querySelector('.pad-btn.up'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); const s1 = { x: window.__isle.touchStick.x, y: window.__isle.touchStick.y, active: window.__isle.touchStick.active }; b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); const s2 = { x: window.__isle.touchStick.x, y: window.__isle.touchStick.y, active: window.__isle.touchStick.active }; return { s1, s2 }; })()`);
      check(`${name}: D-pad drives virtual stick`, pad.s1.active === true && pad.s1.y === -1 && pad.s2.active === false, JSON.stringify(pad));
    } else {
      check(`${name}: desktop controls hint is visible`, hud.hintShown === true);
    }
    await page.shot(`shots/layout-${name}-play.jpg`);

    const ids = ['who', 'skills', 'experience', 'projects', 'education', 'contact', 'home'];
    for (const id of ids) {
      await page.evaluate(`window.__ui.openExhibit(${JSON.stringify(id)})`);
      await sleep(120);
      const m = await page.evaluate(`(() => {
        const vw = innerWidth, vh = innerHeight;
        const ex = document.getElementById('exhibit'); const body = document.getElementById('exBody'); const head = document.querySelector('.exhibit-head'); const foot = document.querySelector('.exhibit-foot');
        const r = ex.getBoundingClientRect();
        const bad = [...ex.querySelectorAll('*')].filter((el) => { const s = getComputedStyle(el); if (s.display === 'none') return false; const rr = el.getBoundingClientRect(); if (rr.width === 0 && rr.height === 0) return false; return rr.right > vw + 2 || rr.left < -2; }).slice(0, 5).map((el) => el.className || el.tagName);
        return { r: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }, vw, vh, bodyClient: body.clientHeight, bodyScroll: body.scrollHeight, bodyWidth: body.clientWidth, bodySw: body.scrollWidth, headH: Math.round(head.getBoundingClientRect().height), title: document.getElementById('exTitle').innerText, bad, exOverflowY: getComputedStyle(body).overflowY };
      })()`);
      const fits = m.r.x >= -2 && m.r.right <= m.vw + 2 && m.r.y >= -2 && m.r.bottom <= m.vh + 2;
      check(`${name}/${id}: overlay fits viewport`, fits, JSON.stringify(m.r));
      check(`${name}/${id}: no sideways clipping`, m.bad.length === 0 && m.bodySw <= m.bodyWidth + 2, JSON.stringify({ bad: m.bad, sw: m.bodySw, cw: m.bodyWidth }));
      check(`${name}/${id}: scrollable body present`, m.headH > 40 && m.bodyClient > 120 && m.exOverflowY === 'auto', JSON.stringify({ head: m.headH, client: m.bodyClient, scroll: m.bodyScroll }));
      if (id === 'who' || id === 'education' || id === 'contact') await page.shot(`shots/layout-${name}-${id}.jpg`);
      await page.evaluate(`window.__ui.closeOverlay()`);
      await sleep(320);
    }
    check(`${name}: console clean`, page.errors.length === 0, page.errors.join(' | '));
  } finally {
    await ctx.close();
  }
}

try {
  await runCase('desktop', 1280, 800, false);
  await runCase('phone', 390, 844, true);
  P(`RESULT ${failed === 0 ? 'ALL PASS' : failed + ' FAILED'}`);
} catch (err) {
  failed++;
  P('LAYOUT THREW: ' + (err.stack || err.message));
} finally {
  P('done');
  process.exitCode = failed ? 1 : 0;
}
