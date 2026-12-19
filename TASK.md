# Project: "El Fuego del Apu" — a browser 3D game in Arequipa's Plaza de Armas

You are building a complete, playable third-person 3D browser game. Work autonomously
through both phases below, testing as you go. Do not stop at a prototype: the goal is a
polished, shareable game that people from Arequipa will recognize as THEIR plaza.

## 1. Vision
A ~30-minute third-person game: a calm, photorealistic morning in Arequipa's Plaza de
Armas → a mystery with three riddles → an earthquake and an eruption of the Misti volcano
→ third-person combat in the burning plaza and in tunnels under the Cathedral.
Priorities, in order: (1) the plaza looks and feels real, (2) it is fun and easy to
play, (3) it runs smoothly in a browser.

## 2. The setting

Use the [28 reference photos](references/README.md) for visible details. These are
published photos, not a field survey. Confirm the two pending puzzle values on site
before fixing the stone location or lock combination.
- The Basilica Cathedral of Arequipa fills one entire side of the plaza: a long
  neoclassical facade in white sillar (volcanic stone), with two bell towers.
- Extend the walkable area behind the Cathedral along Santa Catalina, the
  [Pasaje de la Catedral](tasks/evidence/REF_05/README.md) and San Francisco.
  Add pedestrian sidewalks on both streets. Keep the rear entrance closed unless requested. Extend Santa Catalina past the passage to the far end of the convent block. Preserve the Cathedral loop. Match the [restaurant and street references](references/pasaje/README.md)
  in daylight, warm night lighting and rain.
- Extend [Calle San Francisco](tasks/SAN_FRANCISCO.md) from the passage through
  Moral and Ugarte to Zela. Make the three blocks pedestrian-only with generous
  sidewalks, cobbles, red tree planters and varied reusable building exteriors.
  Allow one-way cross traffic on Moral. Face the player toward Iglesia de San
  Francisco across Zela and connect the adjacent park. Model the church exterior only.
- The other three sides are two-storey arcades (portales) with repeating stone arches,
  shops at ground level and balconies above.
- Center: a bronze fountain topped by the "Tuturutu" figure blowing a trumpet. Around
  it: gardens, palm trees, benches, lamp posts, paved paths, pigeons.
- Horizon: use the [terrain sightlines](tasks/evidence/REF_04/README.md).
  From the southern arcade, Misti is right of the Cathedral. From the elevated
  western viewpoint it falls between the towers as in [033](references/033.jpg).
  Chachani is left, Pichu Pichu farther right. Preserve natural occlusion.
- Plaza scale: use the [mapped layout](tasks/evidence/REF_01/README.md).
  The central plaza polygon measures roughly 87 × 83 m. The approximately
  105 m figure from [MINCETUR](https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=972)
  applies to each portal frontage. Preserve the separate forecourt and street gaps.
- Riddle landmarks:
  1. [Tuturutu’s trumpet](references/419.jpg) — bearing pending. From behind the
     figure, sight along the horn toward the rim of the plaza. Record the facing
     landmark and compass bearing. Do not infer it from the statue’s gaze.
  2. [Portal de San Agustín](references/30.jpg) is on the west side, facing east.
     Count pending. Count only ground-floor openings facing the plaza, from the
     Cathedral end to the municipal end, excluding side returns and upper arches.
     Take overlapping photos of the entire run to check the total.
  3. [Cathedral organ](references/54.jpg) — three gilded figures crown the pipe
     towers. Align the fictional seal below the tallest central group of pipes.

## 3. Visual quality (most important)
- Aim for photorealism throughout, indoors and outdoors, from the follow camera and at pedestrian height. Match the photos for scale, surface texture, weathering and how light
  falls across the stone. Keep that realism through dusk, night and the eruption.
- Stack: TypeScript + Vite + Three.js (WebGL2; WebGPU renderer if available with
  fallback). Physics/collision: Rapier or a simple capsule-vs-mesh system.
- Assets: **Option (b)**. No scan was supplied. Model the plaza from the photos
  using modular arches, façade sections and towers. Source CC0 PBR textures for
  sillar, cobblestone, bronze, palm bark and grass in /assets/textures.
- Lighting: physically based, ACES/AgX tone mapping, HDRI sky, cascaded shadow maps,
  SSAO, subtle bloom, atmospheric haze so the distant volcanoes read as far away.
- Distant volcanoes: real-shaped terrain meshes (from elevation data if available) or a
  high-quality layered backdrop; they must look right from everywhere in the plaza.
- The same map appears in three moods, with no new geometry needed:
  1. Golden sunrise (clean, warm, white stone glowing)
  2. Darkening afternoon (clouds rolling in, colder light)
  3. Eruption (orange sky, ash particles falling, fires, lava glow, cracks in the ground)
- Allow optional rain in Tarde, Ocaso, Erupción and Noche. Keep Amanecer dry.
  As dusk gives way to night around the third seal,
  let a light shower darken exposed paving. Break up reflections of lamps and
  the Cathedral with stone joints and small puddle ripples. Keep sheltered
  arcades mostly dry and rain out of the Cathedral. Let rain soften audibly
  under cover. Preserve visibility of clues and hazards.
- Life: animated pigeons that scatter when you approach, a few idle NPCs, swaying palms,
  fountain water, ambient city sound, Cathedral bells.

## 4. Gameplay — keep it simple
Play as one visible protagonist throughout the game. He has a slim build, long hair, glasses, a blue hoodie, shorts and a dragon tattoo on one calf. Follow behind the character, allow free camera orbit and keep the camera clear of walls. Walk, sprint, turn and jump with the same character.

Controls (desktop): WASD move relative to camera, mouse orbit, Shift sprint, Space jump, E interact, LMB
shoot, RMB aim, R reload, F flashlight, H hint. Mobile: virtual joystick + touch-look +
buttons. Settings: mouse sensitivity, quality (Low/Medium/High), volume.
UI language: Spanish by default, English toggle.

### Part 1 — Morning in the Plaza (~3 min, no danger)
Opening shot: slow camera move at sunrise from the arcades toward the Cathedral with the
Misti behind it, then hand over control. Objective: find the old book vendor under the
arcades. He hands over a manuscript with a prophecy: "Cuando los tres sellos sean
hallados, el Apu despertará." A small tremor; pigeons scatter.

### Part 2 — The Riddles (~8 min)
Three riddles, each yields a seal. A manuscript UI shows the riddle text; H gives a hint
(3 hint levels per riddle). Each solved riddle shifts the lighting darker and tremors
get stronger.
1. Fountain: "El que sopla pero nunca toca señala el camino." → follow the
   Tuturutu's trumpet direction to a marked stone.
2. Arcades: "Cuenta los arcos por donde sale el sol." → enter the arch count into a
   hidden box's lock.
3. Cathedral: "La voz de la casa blanca habla al anochecer." → go inside at dusk, find
   the mark near the organ.
Use the [interior photos](references/README.md#cathedral-interior) to match the
vaulted nave, rows of pews, columns, altar and choir stalls. Include the organ
and candles. NO combat inside
the Cathedral at any point — it is a real, active church.

### Part 3 — Earthquake and Eruption (~2 min, player keeps control)
Taking the third seal triggers a strong earthquake: camera shake, dust, falling debris.
Objective: get out of the Cathedral. Outside: palms fall, the fountain cracks, the Misti
erupts (big ash column, orange sky, falling ash). Hooded cultists appear in the arcades.

### Part 4 — Battle in the Plaza (~8 min)
Pick up a revolver. Three waves:
- Wave 1: cultists only (take cover behind arcade columns, benches, planters, shoot)
- Wave 2: + ash creatures (fast melee rushers rising from ground cracks)
- Wave 3: both, plus lava bombs with visible landing indicators
Shotgun pickup after wave 1. Ammo and health pickups placed around the plaza.
After wave 3 the cult leader escapes through a crack that opened at the Cathedral's base.

### Part 5 — Beneath the Cathedral (~8 min)
Fictional tunnels: dark, flashlight + lava glow through cracks. 2–3 short corridor
fights, then the seal chamber. Boss: the cult leader, possessed and wreathed in fire.
Three glowing seals around the chamber shield him; shoot each seal to make him
vulnerable, then defeat him. Ending: seals shatter, tremors stop, the player climbs
back to the plaza at dawn — damaged but standing, ash settling, the Misti calm. Credits.

### Combat feel
Lethal but not gory (no dismemberment, no blood pools). Enemies dissolve into ash/smoke
when defeated. Clear hit feedback (hitmarker, sound, enemy flinch), recoil, readable
health/ammo HUD, damage direction indicator. Difficulty: Fácil / Normal.

### Story tone
The prophecy and the cult are fictional. Treat Andean beliefs (the Apu) and the
Cathedral with respect. The earthquake is dramatic but shows no victims.

## 5. Technical requirements
- Target: 60 fps on a mid-range laptop (integrated GPU, High→Medium auto-adjust),
  30 fps on a recent mid-range phone (Low preset).
- Compress assets (KTX2 textures, Draco/meshopt geometry), LODs, instancing for
  repeated props (arches, benches, palms), frustum culling.
- Initial load under 30 MB with a loading screen showing progress; stream the rest.
- Checkpoints at the start of each Part, saved in localStorage (wrapped in try/catch).
- Debug menu (backtick key, hidden in release builds): jump to any Part, toggle god
  mode, show fps, show colliders.
- No external runtime services; must work as static files on any static host.

## 6. How to work
Use the [development board](tasks/README.md) and [roadmap](tasks/ROADMAP.md)
for task selection, dependencies, evidence and phase reviews.

Phase A: Parts 1–3 (plaza, mystery, earthquake/eruption). Make the plaza look great
FIRST, before building systems. Phase B: Parts 4–5 (combat, tunnels, boss).
At the end of each Phase, verify, fix, and only then continue:
- Run the game in a headless browser; take screenshots at fixed viewpoints in each mood
  (sunrise, afternoon, eruption, tunnels) and critically compare them with the reference
  photos. Include the nave and a rainy night view if rain is enabled.
  Fix anything that looks wrong, flat or fake.
- Run an automated playthrough of every Part (via debug hooks) to confirm each
  objective can be completed and nothing soft-locks.
- Zero console errors; measure fps on the Low and High presets and report numbers.
- Check every collider: the player can't fall out of the world or get stuck.

## 7. Deliverables
- Source repository with a README (how to run, build, and deploy as static files).
- A production build in /dist.
- A short report: what was built, the screenshots, fps numbers, known issues, and what
  you would improve next.