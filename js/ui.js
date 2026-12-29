/* ============================================================
   UI — title screen, HUD, minimap, prompts, and the paper
   storybook overlay that presents Karl's resume.
   ============================================================ */

import {
  PROFILE,
  EDUCATION,
  SKILL_GROUPS,
  EXPERIENCE,
  PROJECTS,
  CERTIFICATES,
  EXHIBITS,
  EXHIBIT_IDS,
} from './data.js';
import { Audio } from './audio.js';
import { TAU, clamp, mulberry32 } from './core.js';
import {
  ISLAND,
  PLAZA,
  HOUSE,
  WINDMILL,
  BIG_TREE,
  PIER,
  PATHS,
  PODIUM_SPOTS,
  riverZ,
  riverHalf,
  islandWobble,
} from './world.js';

const $ = (sel, root = document) => root.querySelector(sel);

/* ---------------- little inline SVG icon set ---------------- */

const ICONS = {
  hat: '<path d="M3.5 17.5h17M7 17.5c.3-4.7 2.2-7.6 5-7.6s4.7 2.9 5 7.6M12 9.9c.2-2.2 1.3-3.8 3.2-4.6"/><path d="M14.2 7.3c1.6-.5 2.8-.1 3.6 1-1.4.6-2.8.3-3.6-1z" fill="currentColor" stroke="none"/>',
  bag: '<rect x="4.5" y="8" width="15" height="12" rx="3.2"/><path d="M8.5 8V6.5a3.5 3.5 0 017 0V8M4.5 12.5h15"/><circle cx="12" cy="12.5" r="1.1" fill="currentColor" stroke="none"/>',
  book: '<path d="M12 6.2C9.7 4.9 6.8 4.7 4 5.4v12.8c2.8-.7 5.7-.5 8 .8 2.3-1.3 5.2-1.5 8-.8V5.4c-2.8-.7-5.7-.5-8 .8zM12 6.2V19"/>',
  plane: '<path d="M21 3.5L2.8 10.8l6.9 2.3L12 20l3-6.5L21 3.5zM9.7 13.1l4.2-4.4"/>',
  cap: '<path d="M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5z"/><path d="M6.5 11.7v4.2c1.7 1.3 3.5 1.9 5.5 1.9s3.8-.6 5.5-1.9v-4.2M19.5 10.5v4.2"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.6"/><path d="M4 7.5l8 5.6 8-5.6M4.8 17l4.7-4M19.2 17l-4.7-4"/>',
  home: '<path d="M3.5 11L12 4l8.5 7M5.5 9.6V20h13V9.6M9.8 20v-5.4h4.4V20"/>',
  leaf: '<path d="M19.5 4.5c-7.5.3-12.3 3.6-12.3 9.2 0 2.6 1.4 4.7 3.5 5.9 4.2-1.6 7.3-5.9 8.8-15.1zM5 19.5c2.4-4.8 6.2-8.2 10.8-10.4"/>',
  pin: '<path d="M12 21s6.3-5.8 6.3-10.5a6.3 6.3 0 10-12.6 0C5.7 15.2 12 21 12 21z"/><circle cx="12" cy="10.4" r="2.2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  spark: '<path d="M12 3.2l2.3 6.3 6.3 2.5-6.3 2.5L12 20.8l-2.3-6.3L3.4 12l6.3-2.5L12 3.2z"/>',
  doc: '<path d="M6.5 3.5h7l4.5 4.5V20.5h-11.5V3.5zM13.5 3.5V8H18M9 12.5h6.5M9 16h6.5"/>',
  at: '<circle cx="12" cy="12" r="3.4"/><path d="M15.4 12v1.3c0 1.5.8 2.4 2 2.4 1.7 0 2.6-1.6 2.6-3.7a8 8 0 10-3.3 6.4"/>',
  phone: '<path d="M5 4.5h4l1.5 4-2.3 1.7a12.6 12.6 0 005.6 5.6l1.7-2.3 4 1.5v4c0 .8-.7 1.5-1.6 1.4C10 19.5 4.5 14 3.6 6.1 3.5 5.2 4.2 4.5 5 4.5z"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3.2-3.2a4 4 0 00-5.7-5.7L11.6 6.7M14 10a4 4 0 00-5.7 0l-3.2 3.2a4 4 0 005.7 5.7l1.6-1.6"/>',
  heart: '<path d="M12 20.2s-7.3-4.4-7.3-9.4a4.2 4.2 0 017.3-2.9 4.2 4.2 0 017.3 2.9c0 5-7.3 9.4-7.3 9.4z"/>',
  star: '<path d="M12 3.5l2.6 5.4 6 .8-4.4 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9L3.4 9.7l6-.8L12 3.5z"/>',
};

function icon(name, size = 20) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.spark}</svg>`;
}

const PANEL_META = {
  home: {
    label: 'The Cottage',
    kicker: 'The cottage · a note of welcome',
    icon: 'home',
    accent: '#4f8a4c',
    accentSoft: '#e3f0dc',
  },
};
for (const ex of EXHIBITS) {
  PANEL_META[ex.id] = { label: ex.label, kicker: ex.kicker, icon: ex.icon, accent: ex.accent, accentSoft: ex.accentSoft };
}

/* ---------------- 2D sticker portrait of the villager ---------------- */

function drawVillagerPortrait(canvas) {
  const g = canvas.getContext('2d');
  const W = 440;
  const H = 520;
  g.clearRect(0, 0, W, H);

  const leafShape = (x, y, r, rot, color, alpha = 1) => {
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-r, 0);
    g.quadraticCurveTo(0, -r * 0.62, r, 0);
    g.quadraticCurveTo(0, r * 0.62, -r, 0);
    g.fill();
    g.restore();
  };

  /* dreamy backdrop */
  const sun = g.createRadialGradient(330, 98, 8, 330, 98, 112);
  sun.addColorStop(0, 'rgba(255,243,200,0.95)');
  sun.addColorStop(1, 'rgba(255,243,200,0)');
  g.fillStyle = sun;
  g.beginPath();
  g.arc(330, 98, 112, 0, TAU);
  g.fill();
  leafShape(62, 128, 20, -0.5, '#7fae68', 0.55);
  leafShape(384, 170, 15, 0.7, '#6b9c5e', 0.5);
  leafShape(46, 318, 13, 0.5, '#92bb78', 0.4);
  g.fillStyle = 'rgba(132,177,112,0.4)';
  g.beginPath();
  g.ellipse(70, 512, 210, 98, 0, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(156,197,126,0.42)';
  g.beginPath();
  g.ellipse(380, 518, 190, 86, 0, 0, TAU);
  g.fill();

  /* back hair */
  g.fillStyle = '#4b3328';
  g.beginPath();
  g.ellipse(220, 236, 142, 132, 0, 0, TAU);
  g.fill();

  /* tunic + neck */
  const tunic = g.createLinearGradient(0, 390, 0, 520);
  tunic.addColorStop(0, '#7ca161');
  tunic.addColorStop(1, '#61864f');
  g.fillStyle = tunic;
  g.beginPath();
  g.moveTo(90, 520);
  g.bezierCurveTo(98, 452, 142, 416, 182, 401);
  g.lineTo(258, 401);
  g.bezierCurveTo(298, 416, 342, 452, 350, 520);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(54,86,52,0.28)';
  g.beginPath();
  g.moveTo(296, 520);
  g.bezierCurveTo(298, 468, 316, 432, 344, 470);
  g.lineTo(350, 520);
  g.closePath();
  g.fill();
  g.fillStyle = '#e7b58e';
  g.beginPath();
  g.moveTo(190, 366);
  g.lineTo(250, 366);
  g.lineTo(254, 418);
  g.lineTo(186, 418);
  g.closePath();
  g.fill();

  /* cream collar */
  g.fillStyle = '#f2e6cc';
  g.beginPath();
  g.moveTo(174, 400);
  g.lineTo(220, 458);
  g.lineTo(266, 400);
  g.lineTo(246, 392);
  g.lineTo(220, 434);
  g.lineTo(194, 392);
  g.closePath();
  g.fill();

  /* satchel strap + bag peeking at the hip */
  g.strokeStyle = '#8e5f3d';
  g.lineWidth = 23;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(292, 412);
  g.lineTo(142, 516);
  g.stroke();
  g.strokeStyle = 'rgba(255,224,182,0.28)';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(289, 407);
  g.lineTo(140, 511);
  g.stroke();
  g.fillStyle = '#9b6a44';
  g.beginPath();
  g.ellipse(108, 504, 44, 34, -0.25, 0, TAU);
  g.fill();
  g.fillStyle = '#b98255';
  g.beginPath();
  g.ellipse(104, 492, 38, 16, -0.25, 0, TAU);
  g.fill();
  g.fillStyle = '#e7bb5c';
  g.beginPath();
  g.arc(104, 504, 7, 0, TAU);
  g.fill();

  /* scarf wrap, knot & tail */
  g.fillStyle = '#e37457';
  g.beginPath();
  g.moveTo(140, 384);
  g.bezierCurveTo(166, 420, 274, 420, 300, 384);
  g.bezierCurveTo(308, 404, 284, 434, 238, 442);
  g.bezierCurveTo(196, 440, 138, 416, 134, 394);
  g.closePath();
  g.fill();
  g.fillStyle = '#cb6047';
  g.beginPath();
  g.moveTo(252, 436);
  g.bezierCurveTo(270, 464, 268, 494, 282, 522);
  g.lineTo(326, 522);
  g.bezierCurveTo(304, 490, 298, 460, 284, 434);
  g.closePath();
  g.fill();
  g.fillStyle = '#e37457';
  g.beginPath();
  g.ellipse(262, 434, 27, 21, -0.25, 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(255,214,186,0.35)';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(286, 452);
  g.bezierCurveTo(294, 478, 300, 498, 310, 514);
  g.stroke();

  /* ears */
  g.fillStyle = '#edbb93';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(220 + s * 124, 270, 17, 25, 0, 0, TAU);
    g.fill();
  }

  /* face */
  const face = g.createRadialGradient(188, 204, 30, 220, 262, 144);
  face.addColorStop(0, '#fad8b5');
  face.addColorStop(1, '#eebc95');
  g.fillStyle = face;
  g.beginPath();
  g.ellipse(220, 262, 122, 124, 0, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(214,150,110,0.22)';
  g.beginPath();
  g.ellipse(220, 374, 74, 16, 0, 0, TAU);
  g.fill();

  /* side locks framing the face */
  g.fillStyle = '#4b3328';
  g.beginPath();
  g.moveTo(116, 218);
  g.bezierCurveTo(78, 282, 86, 352, 118, 380);
  g.bezierCurveTo(138, 358, 132, 298, 136, 248);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(324, 218);
  g.bezierCurveTo(362, 282, 354, 352, 322, 380);
  g.bezierCurveTo(302, 358, 308, 298, 304, 248);
  g.closePath();
  g.fill();

  /* fringe */
  g.beginPath();
  g.moveTo(112, 206);
  g.bezierCurveTo(108, 140, 150, 112, 220, 112);
  g.bezierCurveTo(292, 112, 332, 140, 328, 206);
  g.bezierCurveTo(310, 192, 298, 166, 284, 176);
  g.bezierCurveTo(272, 200, 250, 200, 238, 176);
  g.bezierCurveTo(228, 204, 200, 206, 188, 182);
  g.bezierCurveTo(172, 200, 150, 198, 140, 176);
  g.bezierCurveTo(130, 190, 120, 200, 112, 206);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(255,214,168,0.22)';
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(152, 152);
  g.quadraticCurveTo(186, 130, 230, 130);
  g.stroke();
  g.beginPath();
  g.moveTo(256, 134);
  g.quadraticCurveTo(292, 144, 304, 168);
  g.stroke();

  /* ---------- straw hat ---------- */
  const brim = g.createLinearGradient(0, 118, 0, 190);
  brim.addColorStop(0, '#f1d595');
  brim.addColorStop(1, '#dcb56c');
  g.fillStyle = brim;
  g.beginPath();
  g.ellipse(220, 150, 194, 50, 0, 0, TAU);
  g.fill();
  g.strokeStyle = '#b28c4e';
  g.lineWidth = 5;
  g.stroke();
  g.strokeStyle = 'rgba(255,244,207,0.55)';
  g.lineWidth = 4;
  g.beginPath();
  g.ellipse(220, 146, 164, 37, 0, Math.PI * 1.04, Math.PI * 1.9);
  g.stroke();

  const crown = g.createLinearGradient(130, 30, 310, 160);
  crown.addColorStop(0, '#f4d998');
  crown.addColorStop(1, '#e3bf78');
  g.fillStyle = crown;
  g.beginPath();
  g.moveTo(122, 148);
  g.bezierCurveTo(118, 68, 166, 22, 220, 22);
  g.bezierCurveTo(274, 22, 322, 68, 318, 148);
  g.bezierCurveTo(286, 168, 154, 168, 122, 148);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(178,140,78,0.5)';
  g.lineWidth = 4;
  g.stroke();
  g.strokeStyle = 'rgba(183,144,82,0.3)';
  g.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.ellipse(220, 100 + i * 15, 92 - i * 12, 22, 0, Math.PI * 0.08, Math.PI * 0.92);
    g.stroke();
  }

  /* coral band */
  g.fillStyle = '#e37457';
  g.beginPath();
  g.moveTo(126, 138);
  g.bezierCurveTo(160, 160, 280, 160, 314, 138);
  g.lineTo(316, 114);
  g.bezierCurveTo(280, 138, 160, 138, 124, 114);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(143,58,42,0.35)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(128, 126);
  g.bezierCurveTo(164, 148, 276, 148, 312, 126);
  g.stroke();

  /* daisy tucked into the band */
  g.fillStyle = '#fff6e2';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    g.beginPath();
    g.ellipse(280 + Math.cos(a) * 11, 128 + Math.sin(a) * 11, 8, 5, a, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#f3c24f';
  g.beginPath();
  g.arc(280, 128, 8, 0, TAU);
  g.fill();

  /* sprout on top */
  g.strokeStyle = '#6f9f53';
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(238, 30);
  g.quadraticCurveTo(250, 8, 268, 4);
  g.stroke();
  leafShape(282, 10, 24, -2.2, '#7fb063');
  leafShape(252, 30, 20, -0.6, '#9ac37a');

  /* ---------- face features ---------- */
  g.strokeStyle = '#4b3328';
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(154, 236);
  g.quadraticCurveTo(172, 226, 190, 234);
  g.stroke();
  g.beginPath();
  g.moveTo(250, 234);
  g.quadraticCurveTo(268, 226, 286, 236);
  g.stroke();
  for (const s of [-1, 1]) {
    const ex = 220 + s * 46;
    g.fillStyle = '#2c221d';
    g.beginPath();
    g.ellipse(ex, 270, 15, 21, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#fffdf6';
    g.beginPath();
    g.arc(ex + 5, 261, 6, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(ex - 4, 280, 3, 0, TAU);
    g.fill();
    g.strokeStyle = '#2c221d';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(ex - 15, 254);
    g.quadraticCurveTo(ex, 244, ex + 14, 252);
    g.stroke();
  }
  g.fillStyle = 'rgba(242,150,136,0.55)';
  g.beginPath();
  g.ellipse(146, 304, 25, 13, 0.08, 0, TAU);
  g.fill();
  g.beginPath();
  g.ellipse(294, 304, 25, 13, -0.08, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(207,142,104,0.55)';
  g.beginPath();
  g.ellipse(220, 296, 6, 4, 0, 0, TAU);
  g.fill();
  g.strokeStyle = '#7c4838';
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(202, 316);
  g.quadraticCurveTo(220, 336, 238, 316);
  g.stroke();
  g.fillStyle = 'rgba(124,72,56,0.18)';
  g.beginPath();
  g.ellipse(220, 330, 13, 5, 0, 0, TAU);
  g.fill();
}

/* ---------------- resume panels ---------------- */

function whoPanel() {
  return `
    <div class="ex-hero">
      <div class="avatar-frame"><canvas data-portrait width="440" height="520" aria-label="Illustration of Karl as a straw-hatted villager"></canvas></div>
      <div>
        <p class="ex-kicker">Villager profile</p>
        <h3 class="ex-name">${PROFILE.name}</h3>
        <p class="ex-role">${PROFILE.role} · ${PROFILE.location}</p>
        <p class="ex-blurb">${PROFILE.blurb}</p>
        <div class="pill-row">
          <span class="pill">${icon('pin', 14)} ${PROFILE.location}</span>
          <span class="pill">${icon('star', 14)} Dean’s Lister</span>
          <span class="pill">${icon('cap', 14)} Class of 2026</span>
        </div>
        <div class="cta-row">
          <a class="btn btn-pill btn-moss" href="${PROFILE.resumePdf}" target="_blank" rel="noopener">${icon('doc', 17)} Download résumé PDF</a>
          <a class="btn btn-pill btn-outline" href="${PROFILE.githubUrl}" target="_blank" rel="noopener">GitHub ↗</a>
          <a class="btn btn-pill btn-outline" href="${PROFILE.linkedinUrl}" target="_blank" rel="noopener">LinkedIn ↗</a>
        </div>
      </div>
    </div>
    <div class="info-grid">
      <article class="info-card">
        <span class="info-badge">${icon('spark', 19)}</span>
        <h4>Right now</h4>
        <p>Open to software developer roles — web platforms, AI tooling, and interfaces with a little heart.</p>
      </article>
      <article class="info-card">
        <span class="info-badge">${icon('heart', 19)}</span>
        <h4>Off the clock</h4>
        <p>Tinkering with side projects, playing cozy games, and watching rather a lot of Studio Ghibli films.</p>
      </article>
      <article class="info-card">
        <span class="info-badge">${icon('mail', 19)}</span>
        <h4>Say hello</h4>
        <p><a href="mailto:${PROFILE.email}">${PROFILE.email}</a><br>${PROFILE.phone}</p>
      </article>
    </div>`;
}

function skillsPanel() {
  return `
    <div class="ex-head">
      <p class="ex-kicker">What’s in the satchel</p>
      <h3>Skills &amp; tools</h3>
      <p class="ex-sub">Everything packed away from school, freelance work, and an internship — across the stack, from interfaces to models.</p>
    </div>
    <div class="ex-skills">
      ${SKILL_GROUPS.map(
        (g) => `
        <div class="skill-card">
          <h4>${g.label}</h4>
          <div class="chips">${g.items.map((s) => `<span class="chip">${s}</span>`).join('')}</div>
        </div>`
      ).join('')}
    </div>
    <div class="note-card">
      <span class="note-ico">${icon('spark', 20)}</span>
      <div>
        <h4>How I work</h4>
        <p>Clean, maintainable code; UI/UX first; ship on deadline. Comfortable across the whole stack — from Laravel and Express APIs to React/Next.js front ends and PyTorch models.</p>
      </div>
    </div>`;
}

function experiencePanel() {
  return `
    <div class="ex-head">
      <p class="ex-kicker">Notes from the trail</p>
      <h3>The journal</h3>
      <p class="ex-sub">Two chapters so far: an internship building responsive web tools, and freelance work taking client projects from brief to launch.</p>
    </div>
    <div class="timeline">
      ${EXPERIENCE.map(
        (e) => `
        <article class="t-card">
          <div class="t-top">
            <h4>${e.role}</h4>
            <span class="t-date">${e.date}</span>
          </div>
          <p class="t-org">${e.company}</p>
          <ul>${e.points.map((p) => `<li>${p}</li>`).join('')}</ul>
        </article>`
      ).join('')}
    </div>`;
}

/* continue panels below */

function projectsPanel() {
  return `
    <div class="ex-head">
      <p class="ex-kicker">Things built at the workbench</p>
      <h3>The workshop</h3>
      <p class="ex-sub">Three projects that show the range — an AI diagnostic platform, a live fleet dispatch system, and an internship management tool.</p>
    </div>
    <div class="proj-grid">
      ${PROJECTS.map(
        (p, i) => `
        <article class="proj-card">
          <div class="proj-top">
            <h4>${p.title}</h4>
            <span class="proj-num">Project 0${i + 1}</span>
          </div>
          <p class="proj-sub">${p.subtitle}</p>
          <div class="chips">${p.stack.map((s) => `<span class="chip">${s}</span>`).join('')}</div>
          <ul>${p.points.map((x) => `<li>${x}</li>`).join('')}</ul>
          <a class="proj-link" href="${p.url}" target="_blank" rel="noopener">View repository ↗</a>
        </article>`
      ).join('')}
    </div>`;
}

function educationPanel() {
  const e = EDUCATION[0];
  return `
    <div class="ex-head">
      <p class="ex-kicker">Field notes from the study</p>
      <h3>Education &amp; capstone</h3>
    </div>
    <article class="edu-card">
      <h4>${e.degree}</h4>
      <p class="edu-org">${e.school}</p>
      <span class="edu-date">${e.date}</span>
      <ul>${e.notes.map((n) => `<li>${n}</li>`).join('')}</ul>
    </article>
    <div class="capstone">
      <span class="capstone-icon">${icon('cap', 23)}</span>
      <div>
        <h4>Capstone project</h4>
        <p class="capstone-title">${e.capstone.title}</p>
        <p>${e.capstone.body}</p>
      </div>
    </div>`;
}

function contactPanel() {
  const tel = PROFILE.phone.replace(/[^+\d]/g, '');
  return `
    <div class="ex-head">
      <p class="ex-kicker">Letters are always welcome</p>
      <h3>Say hello</h3>
      <p class="ex-sub">Open to work, collaborations, or a good chat about web things, games, and Ghibli films.</p>
    </div>
    <div class="contact-grid">
      <a class="contact-card" href="mailto:${PROFILE.email}">
        <span class="contact-icon">${icon('mail', 20)}</span>
        <span class="contact-copy"><span class="contact-label">Email</span><span class="contact-value">${PROFILE.email}</span></span>
      </a>
      <a class="contact-card" href="tel:${tel}">
        <span class="contact-icon">${icon('phone', 20)}</span>
        <span class="contact-copy"><span class="contact-label">Phone</span><span class="contact-value">${PROFILE.phone}</span></span>
      </a>
      <a class="contact-card" href="${PROFILE.githubUrl}" target="_blank" rel="noopener">
        <span class="contact-icon">${icon('link', 20)}</span>
        <span class="contact-copy"><span class="contact-label">GitHub</span><span class="contact-value">${PROFILE.github}</span></span>
      </a>
      <a class="contact-card" href="${PROFILE.linkedinUrl}" target="_blank" rel="noopener">
        <span class="contact-icon">${icon('link', 20)}</span>
        <span class="contact-copy"><span class="contact-label">LinkedIn</span><span class="contact-value">${PROFILE.linkedin}</span></span>
      </a>
    </div>
    <h4 class="ex-section-title">Certificates &amp; training</h4>
    <div class="chips cert-chips">
      ${CERTIFICATES.map((c) => `<span class="chip">${c}</span>`).join('')}
    </div>
    <div class="contact-cta">
      <a class="btn btn-pill btn-moss" href="${PROFILE.resumePdf}" target="_blank" rel="noopener">${icon('doc', 17)} Open the résumé PDF</a>
      <a class="btn btn-pill btn-outline" href="${PROFILE.resumePdf}" download>Download PDF</a>
      <a class="btn btn-pill btn-outline" href="mailto:${PROFILE.email}">${icon('mail', 16)} Email Karl</a>
    </div>`;
}

function homePanel() {
  return `
    <div class="home-grid">
      <div class="avatar-frame"><canvas data-portrait width="440" height="520" aria-label="Illustration of Karl as a villager"></canvas></div>
      <div>
        <p class="ex-kicker">The cottage</p>
        <h3 class="ex-name">Welcome in, traveller!</h3>
        <p class="ex-blurb">Make yourself at home. I’m Karl — a software developer from Marikina City. This little cottage is where my island story starts, and the six glowing podiums across Willow Bridge are where it unfolds.</p>
        <div class="pill-row">
          <span class="pill">${icon('leaf', 14)} Six story podiums</span>
          <span class="pill">${icon('heart', 14)} Built with three.js</span>
          <span class="pill">${icon('mail', 14)} Say hello anytime</span>
        </div>
        <div class="home-actions">
          <button class="btn btn-pill btn-moss" type="button" data-goto="who">Start with The Villager →</button>
          <a class="btn btn-pill btn-outline" href="${PROFILE.resumePdf}" target="_blank" rel="noopener">${icon('doc', 16)} Open PDF résumé</a>
        </div>
      </div>
    </div>
    <div class="letter">
      <strong>A note from the porch:</strong> Wander freely — there’s no hurry here. Follow the gravel path to Willow Bridge, cross the river, and press <strong>E</strong> at each podium to read a chapter of my résumé. When you’re done, the mailbox by the path is always open for hellos.
    </div>`;
}

const PANELS = {
  who: whoPanel,
  skills: skillsPanel,
  experience: experiencePanel,
  projects: projectsPanel,
  education: educationPanel,
  contact: contactPanel,
  home: homePanel,
};

/* ============================================================
   UI controller
   ============================================================ */

export class UI {
  constructor() {
    const ids = [
      'startScreen', 'startBtn', 'startTrack', 'hud', 'prompt', 'promptTitle', 'promptSub',
      'objectiveText', 'helpCard', 'helpBtn', 'muteBtn', 'clockTime', 'trackLabel', 'minimap',
      'regionLabel', 'exhibitCount', 'toast', 'dpad', 'padInteract', 'overlay', 'overlayScrim',
      'exhibit', 'exStamp', 'exKicker', 'exTitle', 'exPdf', 'exClose', 'exBody', 'exPrev',
      'exNext', 'exDots',
    ];
    this.refs = {};
    for (const id of ids) this.refs[id] = document.getElementById(id);
    this.refs.foot = document.querySelector('.exhibit-foot');

    this.overlayOpen = false;
    this.currentId = null;
    this.visited = new Set();
    this._pendingFanfare = false;
    this._started = false;
    this._toastTimer = null;
    this._overlayHideTimer = null;
    this._promptKey = '';
    this._clockInit = false;
    this.onStart = null;
    this.onInteract = null;
    this.onOverlayOpen = null;
    this.onOverlayClose = null;

    this._initMinimap();
    this._bind();
    this.updateClock();
    setInterval(() => this.updateClock(), 12000);

    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      document.body.classList.add('is-touch');
    }
    window.addEventListener('touchstart', () => document.body.classList.add('is-touch'), {
      once: true,
      passive: true,
    });
  }

  _bind() {
    const r = this.refs;
    r.startBtn.addEventListener('click', () => this._beginStroll(true));
    r.helpBtn.addEventListener('click', () => this.toggleHelp());
    r.muteBtn.addEventListener('click', () => this.toggleMute());

    r.overlayScrim.addEventListener('click', () => this.closeOverlay());
    r.exClose.addEventListener('click', () => this.closeOverlay());
    r.exPrev.addEventListener('click', () => this.stepExhibit(-1));
    r.exNext.addEventListener('click', () => this.stepExhibit(1));
    r.exDots.addEventListener('click', (e) => {
      const b = e.target.closest('[data-id]');
      if (b) this.openExhibit(b.dataset.id, { fromNav: true });
    });
    r.exBody.addEventListener('click', (e) => {
      const b = e.target.closest('[data-goto]');
      if (b) this.openExhibit(b.dataset.goto, { fromNav: true });
    });

    window.addEventListener('keydown', (e) => {
      if (this.overlayOpen && !e.repeat) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeOverlay();
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.stepExhibit(-1);
          return;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.stepExhibit(1);
          return;
        }
      }
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'h') this.toggleHelp();
      else if (k === 'm') this.toggleMute();
    });
  }

  /* ---------------- start screen ---------------- */

  _beginStroll(withSound) {
    if (this._started) return;
    this._started = true;
    Audio.startMusic();
    Audio.sfx('chime');
    this.onStart?.();
    const screen = this.refs.startScreen;
    if (withSound && screen) {
      screen.classList.add('leaving');
      setTimeout(() => {
        this.showHud();
        screen.remove();
      }, 620);
    } else {
      screen?.remove();
      this.showHud();
    }
  }

  /** deep links (?exhibit=projects) jump straight onto the island */
  skipStart() {
    this._beginStroll(false);
  }

  showHud() {
    this.refs.hud.classList.remove('hidden');
  }

  /* ---------------- HUD bits ---------------- */

  setPrompt(p) {
    const key = p ? `${p.label}|${p.sub}` : '';
    if (key === this._promptKey) return;
    this._promptKey = key;
    const el = this.refs.prompt;
    if (!p) {
      el.classList.add('hidden');
      return;
    }
    this.refs.promptTitle.textContent = p.label;
    this.refs.promptSub.textContent = p.sub;
    el.classList.remove('hidden');
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  }

  setObjective(text) {
    if (this.refs.objectiveText.textContent !== text) this.refs.objectiveText.textContent = text;
  }

  setRegion(text) {
    if (this.refs.regionLabel.textContent !== text) this.refs.regionLabel.textContent = text;
  }

  updateClock() {
    Audio.tickHour();
    const d = new Date();
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h < 12 ? 'AM' : 'PM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    this.refs.clockTime.textContent = `${h12}:${m} ${ampm}`;
    const label = Audio.label;
    this.refs.trackLabel.textContent = label;
    if (this.refs.startTrack) this.refs.startTrack.textContent = `${label} mix`;
  }

  toggleHelp() {
    const shown = !this.refs.helpCard.classList.toggle('hidden');
    this.refs.helpBtn.classList.toggle('active', shown);
    Audio.sfx('tick');
  }

  toggleMute() {
    const muted = Audio.toggleMute();
    this.refs.muteBtn.classList.toggle('muted', muted);
    this.refs.muteBtn.setAttribute('aria-label', muted ? 'Unmute island radio' : 'Mute island radio');
    this.showToast(
      muted ? 'Island radio muted. Press <b>M</b> to bring it back.' : 'Island radio is back on. ♪',
      { duration: 1900 }
    );
    return muted;
  }

  showToast(html, { fanfare = false, duration = 2600 } = {}) {
    const t = this.refs.toast;
    if (!t) return;
    t.innerHTML = html;
    t.classList.remove('hidden');
    t.classList.toggle('fanfare', fanfare);
    t.style.animation = 'none';
    void t.offsetWidth;
    t.style.animation = '';
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.add('hidden'), duration);
  }

  /** wire the touch d-pad + E button to the game's virtual stick */
  bindTouch(stick) {
    const pad = this.refs.dpad;
    if (!pad) return;
    const held = new Set();
    const apply = () => {
      let x = 0;
      let y = 0;
      if (held.has('left')) x -= 1;
      if (held.has('right')) x += 1;
      if (held.has('up')) y -= 1;
      if (held.has('down')) y += 1;
      stick.x = x;
      stick.y = y;
      stick.active = held.size > 0;
    };
    pad.querySelectorAll('.pad-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      const on = (e) => {
        e.preventDefault();
        held.add(dir);
        btn.classList.add('held');
        if (btn.setPointerCapture) {
          try {
            btn.setPointerCapture(e.pointerId);
          } catch {}
        }
        apply();
      };
      const off = (e) => {
        if (e) e.preventDefault();
        held.delete(dir);
        btn.classList.remove('held');
        apply();
      };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('lostpointercapture', off);
    });
    this.refs.padInteract.addEventListener('click', () => this.onInteract?.());
  }

  /* ---------------- minimap ---------------- */

  _initMinimap() {
    const cv = this.refs.minimap;
    if (!cv) return;
    this.mapCtx = cv.getContext('2d');
    this.mapBase = document.createElement('canvas');
    this.mapBase.width = cv.width;
    this.mapBase.height = cv.height;
    this._drawMapBase();
    this._updateCount();
  }

  /* screen-up = +Z (ahead), screen-left = +X — matches the default camera */
  _mx(x) {
    return this.mapBase.width / 2 - (x - 0.5) * 3.78;
  }
  _my(z) {
    return this.mapBase.height / 2 - (z - 4.0) * 3.78;
  }

  _drawMapBase() {
    const g = this.mapBase.getContext('2d');
    const S = this.mapBase.width;

    const sea = g.createLinearGradient(0, 0, S, S);
    sea.addColorStop(0, '#bfe9e4');
    sea.addColorStop(1, '#8ccdd5');
    g.fillStyle = sea;
    g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(-14, 44 + i * 62, 78, -0.55, 0.55);
      g.stroke();
      g.beginPath();
      g.arc(S + 12, 70 + i * 72, 86, Math.PI - 0.5, Math.PI + 0.5);
      g.stroke();
    }

    const outline = (k) => {
      g.beginPath();
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * TAU;
        const w = islandWobble(a) * k;
        const x = ISLAND.cx + Math.cos(a) * ISLAND.rx * w;
        const z = ISLAND.cz + Math.sin(a) * ISLAND.rz * w;
        const px = this._mx(x);
        const py = this._my(z);
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
    };
    outline(1.13);
    g.fillStyle = 'rgba(128,214,204,0.72)';
    g.fill();
    outline(1.088);
    g.fillStyle = 'rgba(250,252,244,0.6)';
    g.fill();
    outline(1.062);
    g.fillStyle = '#f0e1b8';
    g.fill();
    outline(0.988);
    const grass = g.createLinearGradient(0, 20, 0, S - 20);
    grass.addColorStop(0, '#afd086');
    grass.addColorStop(1, '#78ac5b');
    g.fillStyle = grass;
    g.fill();

    /* decorative tree dots (painted before paths/river so they sit underneath) */
    const tr = mulberry32(77);
    for (let i = 0; i < 120; i++) {
      const a = tr() * TAU;
      const q = 0.08 + Math.sqrt(tr()) * 0.84;
      const w = islandWobble(a);
      const x = ISLAND.cx + Math.cos(a) * ISLAND.rx * w * q;
      const z = ISLAND.cz + Math.sin(a) * ISLAND.rz * w * q;
      const px = this._mx(x);
      const py = this._my(z);
      const r = 2.1 + tr() * 1.6;
      g.fillStyle = 'rgba(48,94,58,0.68)';
      g.beginPath();
      g.arc(px, py, r, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(150,195,120,0.55)';
      g.beginPath();
      g.arc(px - r * 0.3, py - r * 0.35, r * 0.45, 0, TAU);
      g.fill();
    }

    /* gravel paths */
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const pass of [
      ['#d6c296', 6.4],
      ['#f3e3bd', 4.2],
    ]) {
      g.strokeStyle = pass[0];
      g.lineWidth = pass[1];
      for (const path of PATHS) {
        g.beginPath();
        path.pts.forEach(([x, z], i) => {
          const px = this._mx(x);
          const py = this._my(z);
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        });
        g.stroke();
      }
    }

    /* overlook pier */
    const pierX = this._mx(PIER.x);
    const pierTop = this._my(PIER.z1);
    const pierBot = this._my(PIER.z0);
    const pierW = PIER.half * 2 * 3.78;
    const pierH = pierBot - pierTop;
    g.fillStyle = 'rgba(50,40,28,0.22)';
    g.beginPath();
    if (g.roundRect) g.roundRect(pierX - pierW / 2 + 1.5, pierTop + 2, pierW, pierH, 2.5);
    else g.rect(pierX - pierW / 2 + 1.5, pierTop + 2, pierW, pierH);
    g.fill();
    g.fillStyle = '#b08154';
    g.strokeStyle = '#6f4e33';
    g.lineWidth = 1.8;
    g.beginPath();
    if (g.roundRect) g.roundRect(pierX - pierW / 2, pierTop, pierW, pierH, 2.5);
    else g.rect(pierX - pierW / 2, pierTop, pierW, pierH);
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(90,62,38,0.45)';
    g.lineWidth = 1;
    for (let i = 1; i < 9; i++) {
      const yy = pierTop + (pierH * i) / 9;
      g.beginPath();
      g.moveTo(pierX - pierW / 2 + 1.5, yy);
      g.lineTo(pierX + pierW / 2 - 1.5, yy);
      g.stroke();
    }

    /* river */
    g.beginPath();
    for (let x = -38; x <= 38; x += 0.8) {
      const z = riverZ(x) + riverHalf(x) * 1.08;
      const px = this._mx(x);
      const py = this._my(z);
      if (x === -38) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    for (let x = 38; x >= -38; x -= 0.8) {
      g.lineTo(this._mx(x), this._my(riverZ(x) - riverHalf(x) * 1.08));
    }
    g.closePath();
    g.fillStyle = '#66c0c9';
    g.fill();
    g.strokeStyle = 'rgba(232,252,248,0.6)';
    g.lineWidth = 1.8;
    g.beginPath();
    for (let x = -36; x <= 36; x += 1.2) {
      const px = this._mx(x);
      const py = this._my(riverZ(x));
      if (x === -36) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.stroke();

    /* big tree + windmill */
    const btx = this._mx(BIG_TREE.x);
    const bty = this._my(BIG_TREE.z);
    for (const [ox, oy, r, c] of [
      [-6, 2, 7.5, '#4e7f4a'],
      [5, 0, 8.5, '#5d9452'],
      [0, -5, 8, '#6aa05a'],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(btx + ox, bty + oy, r, 0, TAU);
      g.fill();
    }
    const wmx = this._mx(WINDMILL.x);
    const wmy = this._my(WINDMILL.z);
    g.fillStyle = '#f4ead4';
    g.strokeStyle = '#7a5c40';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(wmx, wmy, 6, 0, TAU);
    g.fill();
    g.stroke();
    g.strokeStyle = '#6d5340';
    g.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.5;
      g.beginPath();
      g.moveTo(wmx, wmy);
      g.lineTo(wmx + Math.cos(a) * 10, wmy + Math.sin(a) * 10);
      g.stroke();
    }

    /* bridge */
    const bx = this._mx(0);
    const bTop = this._my(5.25);
    const bBot = this._my(-5.25);
    g.fillStyle = 'rgba(50,40,28,0.25)';
    if (g.roundRect) {
      g.beginPath();
      g.roundRect(bx - 8, bBot + 1, 16, bTop - bBot, 4);
      g.fill();
    }
    g.fillStyle = '#a97c50';
    g.strokeStyle = '#6f4e33';
    g.lineWidth = 2.2;
    g.beginPath();
    if (g.roundRect) g.roundRect(bx - 7, bBot, 14, bTop - bBot, 3.5);
    else g.rect(bx - 7, bBot, 14, bTop - bBot);
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(90,62,38,0.5)';
    g.lineWidth = 1.3;
    for (let i = 1; i < 6; i++) {
      const yy = bBot + ((bTop - bBot) * i) / 6;
      g.beginPath();
      g.moveTo(bx - 6, yy);
      g.lineTo(bx + 6, yy);
      g.stroke();
    }

    /* plaza */
    const px = this._mx(PLAZA.x);
    const py = this._my(PLAZA.z);
    const pr = PLAZA.r * 3.78;
    g.fillStyle = 'rgba(50,40,28,0.18)';
    g.beginPath();
    g.arc(px + 1.5, py + 2, pr + 1.5, 0, TAU);
    g.fill();
    g.fillStyle = '#dfd2b9';
    g.strokeStyle = '#b3a48b';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(px, py, pr, 0, TAU);
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(120,104,82,0.4)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(px, py, pr * 0.64, 0, TAU);
    g.stroke();
    g.fillStyle = '#4d7757';
    g.beginPath();
    g.arc(px, py, pr * 0.22, 0, TAU);
    g.fill();
    g.fillStyle = '#f2e7ce';
    g.beginPath();
    g.ellipse(px, py, 5.5, 2.8, -0.7, 0, TAU);
    g.fill();

    /* cottage */
    const hx = this._mx(HOUSE.x);
    const hy = this._my(HOUSE.z);
    g.fillStyle = 'rgba(50,40,28,0.25)';
    g.beginPath();
    g.ellipse(hx + 1, hy + 3, 13, 7, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#f6ead2';
    g.strokeStyle = '#7a5a3e';
    g.lineWidth = 1.8;
    g.beginPath();
    if (g.roundRect) g.roundRect(hx - 8, hy - 5, 16, 12, 2);
    else g.rect(hx - 8, hy - 5, 16, 12);
    g.fill();
    g.stroke();
    g.fillStyle = '#c26344';
    g.beginPath();
    g.moveTo(hx - 11, hy - 4);
    g.lineTo(hx, hy - 14);
    g.lineTo(hx + 11, hy - 4);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#3f7466';
    g.fillRect(hx - 2.2, hy + 1, 4.4, 6);
  }

  _updateCount() {
    if (!this.refs.exhibitCount) return;
    const n = EXHIBIT_IDS.filter((id) => this.visited.has(id)).length;
    this.refs.exhibitCount.textContent = `${n} / ${EXHIBIT_IDS.length} read`;
  }

  drawMinimap(x, z, yaw, t) {
    if (!this.mapCtx || !this.mapBase) return;
    const g = this.mapCtx;
    const S = this.mapBase.width;
    g.clearRect(0, 0, S, S);
    g.drawImage(this.mapBase, 0, 0);

    /* podium markers */
    for (const spot of PODIUM_SPOTS) {
      const px = this._mx(spot.x);
      const py = this._my(spot.z);
      const read = this.visited.has(spot.id);
      g.beginPath();
      g.arc(px, py, 6.4, 0, TAU);
      g.fillStyle = read ? spot.accent : '#fffaf0';
      g.fill();
      g.lineWidth = 2.4;
      g.strokeStyle = read ? 'rgba(255,250,238,0.95)' : spot.accent;
      g.stroke();
      if (read) {
        g.strokeStyle = '#fffaf0';
        g.lineWidth = 1.9;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(px - 2.9, py + 0.2);
        g.lineTo(px - 0.7, py + 2.3);
        g.lineTo(px + 3.1, py - 2.2);
        g.stroke();
      } else {
        g.fillStyle = spot.accent;
        g.beginPath();
        g.arc(px, py, 1.9, 0, TAU);
        g.fill();
      }
    }

    /* the villager marker with heading arrow */
    const px = this._mx(x);
    const py = this._my(z);
    g.beginPath();
    g.arc(px, py, 8 + Math.sin(t * 4) * 2.4, 0, TAU);
    g.fillStyle = 'rgba(255,209,102,0.3)';
    g.fill();
    const ang = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
    g.save();
    g.translate(px, py);
    g.rotate(ang);
    g.beginPath();
    g.moveTo(12, 0);
    g.lineTo(-6.5, -6.8);
    g.lineTo(-2.6, 0);
    g.lineTo(-6.5, 6.8);
    g.closePath();
    g.fillStyle = '#ffd166';
    g.fill();
    g.lineWidth = 2.2;
    g.strokeStyle = '#2f4638';
    g.lineJoin = 'round';
    g.stroke();
    g.restore();
  }

  /* ---------------- exhibit overlay ---------------- */

  openExhibit(id, { fromNav = false } = {}) {
    if (!PANELS[id]) return false;
    const meta = PANEL_META[id] || PANEL_META.who;
    const isExhibit = EXHIBIT_IDS.includes(id);
    const r = this.refs;

    let first = false;
    if (isExhibit && !this.visited.has(id)) {
      this.visited.add(id);
      first = true;
      this._updateCount();
      this._justVisited = true;
      if (this.visited.size === EXHIBIT_IDS.length) this._pendingFanfare = true;
    }

    const wasOpen = this.overlayOpen;
    this.overlayOpen = true;
    this.currentId = id;

    r.exhibit.style.setProperty('--accent', meta.accent);
    r.exhibit.style.setProperty('--accent-soft', meta.accentSoft);
    r.exStamp.innerHTML = icon(meta.icon, 30);
    r.exKicker.textContent = meta.kicker;
    r.exTitle.textContent = id === 'home' ? 'Welcome to Mosslight Isle' : meta.label;
    r.exPdf.href = PROFILE.resumePdf;
    r.exBody.innerHTML = PANELS[id]();
    r.exBody.scrollTop = 0;
    r.exBody.querySelectorAll('canvas[data-portrait]').forEach((c) => drawVillagerPortrait(c));
    r.foot.classList.toggle('hidden', !isExhibit);
    this._updateNav();

    clearTimeout(this._overlayHideTimer);
    r.overlay.classList.remove('hidden');
    r.overlay.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => r.overlay.classList.add('shown'));

    Audio.sfx(wasOpen || fromNav ? 'tick' : 'open');
    try {
      r.exhibit.focus({ preventScroll: true });
    } catch {}
    this.onOverlayOpen?.(id);
    return true;
  }

  _updateNav() {
    const r = this.refs;
    const isEx = EXHIBIT_IDS.includes(this.currentId);
    r.foot.classList.toggle('hidden', !isEx);
    if (!isEx) return;
    const idx = EXHIBIT_IDS.indexOf(this.currentId);
    r.exPrev.disabled = idx <= 0;
    r.exNext.disabled = idx >= EXHIBIT_IDS.length - 1;
    r.exDots.innerHTML = EXHIBIT_IDS.map((id, i) => {
      const ex = EXHIBITS[i];
      const cls = ['ex-dot'];
      if (id === this.currentId) cls.push('active');
      if (this.visited.has(id)) cls.push('read');
      return `<button class="${cls.join(' ')}" type="button" data-id="${id}" aria-label="Read ${ex.label}: ${ex.hint}" title="${ex.label} — ${ex.hint}"></button>`;
    }).join('');
  }

  stepExhibit(dir) {
    if (!this.overlayOpen) return;
    const idx = EXHIBIT_IDS.indexOf(this.currentId);
    if (idx < 0) return;
    const next = clamp(idx + dir, 0, EXHIBIT_IDS.length - 1);
    if (next === idx) return;
    this.openExhibit(EXHIBIT_IDS[next], { fromNav: true });
  }

  closeOverlay() {
    if (!this.overlayOpen) return;
    this.overlayOpen = false;
    const r = this.refs;
    r.overlay.classList.remove('shown');
    r.overlay.setAttribute('aria-hidden', 'true');
    Audio.sfx('close');
    clearTimeout(this._overlayHideTimer);
    this._overlayHideTimer = setTimeout(() => {
      if (!this.overlayOpen) r.overlay.classList.add('hidden');
    }, 280);
    this.onOverlayClose?.(this.currentId);

    if (this._pendingFanfare) {
      this._pendingFanfare = false;
      this._justVisited = false;
      setTimeout(() => {
        Audio.sfx('fanfare');
        this.showToast(
          '✦ <b>All six exhibits read!</b> Thanks for wandering Mosslight Isle — the cottage door is always open.',
          { fanfare: true, duration: 5400 }
        );
      }, 420);
    } else if (this._justVisited) {
      this._justVisited = false;
      const n = EXHIBIT_IDS.filter((id) => this.visited.has(id)).length;
      const meta = PANEL_META[this.currentId] || PANEL_META.who;
      setTimeout(() => {
        this.showToast(`<b>${meta.label}</b> added to your journal · ${n} / ${EXHIBIT_IDS.length} read`, {
          duration: 2600,
        });
      }, 320);
    }
  }
}
