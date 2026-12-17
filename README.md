# Mosslight Isle

A cozy, **3D island portfolio** for **Karl Lynuz B. Rapada** — part *Animal Crossing* stroll, part Studio Ghibli storybook afternoon. You play as a little straw-hatted villager, free to wander a hand-built island: a cottage on a terrace, a flowing river with an old waterwheel, an arched wooden bridge, and a stone plaza across the water where six story podiums hold chapters of Karl's résumé. Walk up to a podium and press **E** to read it.

Everything is rendered live in one `<canvas>` with **three.js**: procedural low-poly models, a painted heightfield island, animated water shaders, drifting petals, fireflies, butterflies, koi, a turning windmill, and a third-person camera. No build step, no bundler — just static files.

---

## Quick start

The site is pure static files. Serve the folder with anything:

```bash
python -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` straight from disk won't work because browsers block ES modules on `file://`.

**Deep links** jump straight to an exhibit and skip the title screen:

```
/?exhibit=who        The Villager — about Karl
/?exhibit=skills     The Satchel — skills & tools
/?exhibit=experience The Journal — experience
/?exhibit=projects   The Workshop — projects
/?exhibit=education  The Study — education & capstone
/?exhibit=contact    The Mailbox — contact & certificates
```

---

## Controls

| Action | Keyboard / mouse | Touch |
| --- | --- | --- |
| Wander | `W A S D` or arrow keys | on-screen D-pad |
| Jog | hold `Shift` | — |
| Read a podium / knock / check mail | `E` | golden **E** button |
| Orbit the camera | drag on the world | swipe the world |
| Zoom | scroll wheel | — |
| Reset the camera | `R` or double-click | — |
| Close an exhibit | `Esc` or the ✕ button | ✕ button |
| Page between exhibits | `←` / `→` while an exhibit is open | footer buttons |
| Mute island radio | `M` | speaker button |
| Controls card | `H` or the `?` button | `?` button |
| Résumé PDF | document button in the HUD | document button |

Movement is camera-relative, so after orbiting the camera, `W` always walks away from it. The default view keeps the camera behind the villager looking down the path toward the bridge.

---

## The route

1. **North Bank · Cottage** — you start on the gravel path just outside **Mosslight Cottage**. Knock on the teal door with `E` for a welcome note, check the mailbox for contact details, peek at the porch cat, and visit the pocket vegetable garden (turnips, pumpkins and cabbages) and laundry line.
2. **Willow Bridge** — follow the path south. The river runs right across the island in front of the cottage, with a working waterwheel beside the bridge, koi drifting under the surface, lily pads, cattails, foam rings and drifting petals. The arched bridge has planks, railings, hanging vines and glowing lanterns.
3. **Podium Plaza** — across the bridge is a cobbled plaza with a leaf medallion and eight warm-pink sakura trees. Six glowing podiums stand around it, each with its own hand-built floating emblem, halo, light beam and readable sign.
4. **Beyond** — the big tree has a rope swing, there's a picnic blanket underneath it, a windmill turns on the north knoll, and the south trail ends at an overlook bench facing the sea.

### The six podiums

| Exhibit | What's inside | Emblem |
| --- | --- | --- |
| **The Villager** | About Karl, links, and the downloadable PDF résumé | straw hat |
| **The Satchel** | Skills & tools, grouped by languages, frameworks, data and tooling | leather satchel |
| **The Journal** | Work experience — internship and freelance work | open book |
| **The Workshop** | Projects with stack chips and repository links | paper plane |
| **The Study** | Education, coursework, honours and the CNN capstone | graduation cap |
| **The Mailbox** | Email, phone, GitHub, LinkedIn, certificates and PDF links | sealed envelope |

Reading all six fills in the minimap markers and counts toward the `0 / 6 read` journal counter in the HUD. The mailbox by the cottage path is a second door into **The Mailbox** exhibit.

---

## Updating the résumé

Almost all content is data-driven. Edit `js/resume-data.js`:

- `PROFILE` — name, role, contact details, PDF path
- `SKILL_GROUPS` — skill cards and chips
- `EXPERIENCE` — roles, dates and bullet points
- `PROJECTS` — project cards and repository URLs
- `EDUCATION` — degree, notes and capstone
- `CERTIFICATES` — certificate chips
- `EXHIBITS` — podium labels, hints, icons, kicker lines and accent colours

The exhibit layouts live in `js/ui.js` (`whoPanel`, `skillsPanel`, …). Replace `assets/Karl-Rapada-Resume.pdf` to update the downloadable file.

---

## Island radio

The HUD clock and the **Soundtrack/** folder are linked: the game picks the track for your computer's current local hour, using the 24 hourly tracks you provided:

```
hour 0  → Soundtrack/014 - Animal Crossing New Leaf (3DS) - 12 AM.ogg
hour 1  → Soundtrack/015 - Animal Crossing New Leaf (3DS) - 1 AM.ogg
...
hour 13 → Soundtrack/027 - Animal Crossing New Leaf (3DS) - 1 PM.ogg
...
hour 23 → Soundtrack/037 - Animal Crossing New Leaf (3DS) - 11 PM.ogg
```

`js/audio.js` handles fading, playback, tab-gesture retries and hourly roll-over; small UI blips (podium chimes, footsteps, the completion fanfare) are synthesised separately with the Web Audio API. The soundtrack starts when you press **Begin your stroll** (browsers need a click before audio may play). Press `M` or the speaker button to mute/unmute.

---

## Project structure

```
index.html              page shell: title screen, HUD, exhibit overlay
css/style.css           all interface styling (cream paper UI, responsive, reduced-motion)
js/main.js              entry point: boots UI + Game, waits for fonts, handles deep links
js/core.js              maths, seeded PRNG, value noise, 2D distance helpers
js/data.js              résumé content + six podium definitions
js/world.js             island silhouette, terrain height, river, bridge, plaza, paths, walkability
js/build.js             Batch geometry merger, materials (wind shader), canvas/painting helpers
js/sky.js               sky dome shader, ocean shader, clouds, distant isles, balloon, lights
js/terrain.js           vertex-coloured heightfield, river ribbon shader, gravel paths, plaza mosaic
js/nature.js            oaks, sakura, pines, big tree + swing, picnic, bushes, rocks, flowers, grass
js/house.js             Mosslight Cottage, garden, mailbox, laundry line, porch cat, home/mail prompts
js/bridge.js            Willow Bridge, lanterns, waterwheel, reeds, lily pads, wayfinding signs
js/landmarks.js         windmill, path lanterns, overlook bench
js/podiums.js           pedestals, floating emblems, halos, beams, signs, exhibit prompts
js/fx.js                falling petals, drifting river leaves, glowing motes, chimney smoke, ripples
js/critters.js          koi, butterflies, circling birds
js/villager.js          the player character model and all of its animations
js/ui.js                title screen, HUD, minimap, portrait drawing, exhibit panels, overlay logic
js/audio.js             hourly Soundtrack playback + Web Audio UI blips
js/game.js              renderer, world assembly, input, movement, collisions, follow camera, loop
js/vendor/              three.js r180 (module + core, vendored so the site works offline)
assets/                 Karl-Rapada-Resume.pdf
Soundtrack/             hourly .ogg tracks selected by local time
tools/                  dev-only headless-Chrome test helpers (not needed by the site)
```

### How a few things work

- **World units**: one unit is a metre. **+Z is forward** (the default camera looks toward +Z), so `W` walks toward the bridge/plaza, and the minimap is drawn with +Z up and +X left to match the view. `js/world.js` exports `terrainHeight()`, `groundHeight()`, `islandEdge()`, `riverZ()`, `riverHalf()`, `PODIUM_SPOTS` and `canStandAt()`.
- **Terrain**: a single `0.55 m` grid heightfield (~56k triangles) with a carved river channel, flattened cottage terrace, flattened plaza, windmill knoll, level bridge landings and an organic coastline. Colours are painted per-vertex from height, coast distance, river proximity, and noise.
- **Water**: the ocean and river are separate custom `ShaderMaterial` meshes with scrolling noise, foam bands, bank foam, sparkles and vertex movement. Both include three.js fog chunks so they fade into the horizon; fog uniforms are cloned from `UniformsLib.fog`.
- **Scenery batching**: almost every static model (cottage, bridge, trees, trunks, rocks, flowers, podiums, windmill) is merged into two `Batch` meshes — one matte vertex-coloured mesh and one foliage mesh whose vertex shader adds a small wind sway using a per-vertex `aSway` attribute. That keeps draw calls roughly in the 60–220 range even with thousands of objects.
- **Grass**: about 3,100 instanced tufts with a wind shader driven by `instanceMatrix`.
- **The villager**: built from primitive meshes with a jointed rig (hips, legs, torso, arms, head, hat sprout, scarf tail). It walks, jogs, turns smoothly, breathes and looks around while idle, blinks, and does a tiny happy hop when you interact. A 2D storybook portrait of the same character is drawn at runtime for the exhibit panels (`drawVillagerPortrait` in `js/ui.js`).
- **Collision**: 2D circle/rect colliders in the XZ plane, assembled by every world builder; the river is non-walkable except while inside the bridge's walkable lane, and the outer coast is limited by terrain height. Movement resolves X and Z separately so you slide along obstacles.
- **Interaction**: each interactable has `{ id, kind, label, sub, x, z, radius }`. Every frame the nearest one inside its radius drives the HUD prompt and (for podiums) lights up its halo/beam. `E` opens the matching panel in `js/ui.js`.
- **Camera**: title screen uses a slow cinematic drift; pressing start blends into a camera-relative third-person follow camera (FOV 42 → 50) and pulls in automatically if it would sit inside the cottage. Drag orbits, scroll zooms, `R` resets.
- **Minimap**: painted once to an offscreen canvas (sea, island silhouette, river, paths, bridge, plaza, cottage, trees) and composited each frame with exhibit markers (checkmarks when read) and a heading arrow.

### Tweaking the island

- Layout and geometry live in `js/world.js`: `HOUSE`, `PLAZA`, `BRIDGE`, `WINDMILL`, `BIG_TREE`, `GARDEN`, `PICNIC`, `WATERWHEEL`, `SPAWN`, `PATHS`, `PODIUM_SPOTS`, and the height/pad functions in `terrainHeight()`.
- Colours and palettes are near the top of each builder (`js/nature.js`, `js/house.js`, `js/bridge.js`, `js/podiums.js`) as hex constants.
- Interface colours, fonts, radii and responsive rules are CSS custom properties at the top of `css/style.css`.
- Canvas-drawn signage textures (podium signs, bridge signs, plaque, windows, door, roof shingles, plaza mosaic, minimap) are generated at boot, so there are no image assets to manage.

---

## Dev tools (optional)

`tools/` holds the headless-Chrome helpers used to build and verify the island. They require Node 18+ and Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe`; each script starts its own static server and launches Chrome with SwiftShader WebGL, so nothing needs to be left running.

| Script | Purpose |
| --- | --- |
| `harness.mjs` | tiny static server + Chrome DevTools Protocol driver (`launch`, `waitReady`, `shot`, `press`, …) |
| `smoke.mjs` | end-to-end checks: boot, all 24 soundtrack files, start button, all six podiums (approach, E opens, résumé content, close, journal counter, completion toast), real `E`/arrow/`Esc` key events, cottage + mailbox, walking, bridge deck elevation, bridge crossing, river blocking, dot paging, deep link |
| `shoot.mjs` | one-off screenshots (`title`, `play`, `intro`, `bridge`, `plaza`, `south`, `home`, `overlay:who`, `podium:projects`) |
| `tour.mjs` | one browser session that captures the title, gameplay, bridge, plaza, south overlook, cottage overlay and all six exhibits as JPEGs |
| `layout.mjs` | responsive checks at 1280×800 and 390×844 (phone): title fit, HUD bounds, touch D-pad events, every exhibit's overlay bounds, scrollable body, no sideways clipping |
| `lint.mjs` | quick report of imported names that are never used in `js/` |

Example:

```bash
node tools/smoke.mjs
# writes PASS/FAIL lines to shots/progress-smoke.txt and exits non-zero on failure
node tools/tour.mjs
# writes screenshots to shots/tour-*.jpg
node tools/layout.mjs
# writes PASS/FAIL lines to shots/progress-layout.txt
```

The page exposes `window.__isle` (the `Game`) and `window.__ui` for debugging. Useful `Game` helpers: `teleport(x, z, yaw, snapCamera)`, `snapCamera()`, `step(dt)`, `tryInteract()`, `getState()`.

---

## Deploying

The repo is `karlrapada21.github.io`, so pushing to `main` publishes the site at <https://karlrapada21.github.io/> through GitHub Pages. There is nothing to install or build.

## A note on inspiration

Mosslight Isle is a personal portfolio fan-made with love for cozy life-sim strolls, painted skies and quiet island films. It is not affiliated with Nintendo, Animal Crossing, or Studio Ghibli. The Soundtrack folder uses the hourly Animal Crossing: New Leaf tracks supplied with this project; three.js r180 is vendored under `js/vendor/` (MIT).

Made with a lot of low-poly triangles and one very good straw hat. ☁️
