# Sector Zone: Arequipa

The [product plan](GAME_DESIGN_PLAN.md) defines campaign scope and mission order. This brief defines engineering and art requirements. Follow the [engine plan](tasks/SECTOR_ZONE.md) for dependencies and mission-specific rules.

## 1. Vision

Build a recognizable, photorealistic downtown for a Spanish-first third-person browser adventure with switchable aim perspectives. The reusable Sector Zone runtime interprets the Arequipa pack. Prioritize place, enjoyable controls and smooth desktop and landscape-only mobile play. On mobile, require landscape before entry and pause in portrait until the player rotates back. The current build is a traversal preview. The five-Part progression prototype remains a development fixture.

## 2. The setting

Use the [28 reference photos](references/README.md) for visible details. These are
published photos, not a field survey. Only verify the two historical puzzle values on site if those optional puzzles return. Neither is a campaign prerequisite.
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
- Optional historical puzzle references, outside campaign dependencies:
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
- Evaluate [Blender for offline asset production](tasks/BLENDER.md) through the San Francisco Church portal study. Keep procedural layouts and playable fallbacks. QA_32 gates pipeline adoption. Ordinary development and the static game must remain independent of Blender.
- Lighting: physically based, ACES/AgX tone mapping, HDRI sky, cascaded shadow maps,
  SSAO, subtle bloom, atmospheric haze so the distant volcanoes read as far away.
- Distant volcanoes: real-shaped terrain meshes (from elevation data if available) or a
  high-quality layered backdrop; they must look right from everywhere in the plaza.
- Reuse the same map across the full climate matrix. Retain three visual comparisons:
  1. Golden sunrise (clean, warm, white stone glowing)
  2. Darkening afternoon (clouds rolling in, colder light)
  3. Eruption (orange sky, ash particles falling, fires, lava glow, cracks in the ground)
- Allow rain in Tarde, Ocaso, Erupción and Noche. Keep Amanecer dry.
  As dusk gives way to night,
  let a light shower darken exposed paving. Break up reflections of lamps and
  the Cathedral with stone joints and small puddle ripples. Keep sheltered
  arcades mostly dry and rain out of the Cathedral. Let rain soften audibly
  under cover. Preserve visibility of clues and hazards.
- Life: animated pigeons that scatter when you approach, a few idle NPCs, swaying palms,
  fountain water, ambient city sound, Cathedral bells.

## 4. Campaign

Deliver M01–13 street jobs and escalating turf war, M14–27 political unrest, Santa Catalina and the cult, then M28–31 eruption, Tuturutu restoration and the Main Demon. Restore clear daylight and unlock climate selection and survival. No fixed 30-minute target. Test pacing by mission.

Reuse mapped streets, arcades and stairs. Verify new interiors, roof links, traffic routes and entrances against references before authoring encounters. Keep indoor rain excluded across all modes. Follow the [campaign rules](tasks/SECTOR_ZONE.md#campaign-rules) for the M22 rooftop encounter, M25 steps, M27 main-door breach and M29 indoor Cathedral Siege. M29 requires FPS waves through the nave to the main altar during the full orange eruption. Restore ordinary interior behavior outside that encounter. Treat factions and supernatural events as fiction. Preserve respectful treatment of local culture and bystanders.

### Combat feel
Lethal but not gory (no dismemberment, no blood pools). Enemies dissolve into ash/smoke
when defeated. Clear hit feedback (hitmarker, sound, enemy flinch), recoil, readable
health/ammo HUD, damage direction indicator. Difficulty: Fácil / Normal.

## 5. Technical requirements
- Target: 60 fps on a mid-range laptop (integrated GPU, High→Medium auto-adjust),
  30 fps on a recent mid-range phone (Low preset).
- Compress assets (KTX2 textures, Draco/meshopt geometry), LODs, instancing for
  repeated props (arches, benches, palms), frustum culling.
- Initial load under 30 MB with a loading screen showing progress; stream the rest.
- Versioned mission checkpoints at safe boundaries, saved in localStorage (wrapped in try/catch).
- Debug menu (backtick key, hidden in release builds): jump to a mission in isolated memory, toggle god
  mode, show fps, show colliders.
- No external runtime services; must work as static files on any static host.

## 6. How to work
Use the [development board](tasks/README.md) and [roadmap](tasks/ROADMAP.md)
for task selection, dependencies, evidence and phase reviews.

Run the [review protocol](tasks/ROADMAP.md) on the first playable missions, each act and the complete campaign. Include input-driven completion, checkpoint recovery, collision, accessibility, visual references, console logs and device measurements.

## 7. Deliverables
- Source repository with a README (how to run, build, and deploy as static files).
- A production build in /dist.
- A short report: what was built, the screenshots, fps numbers, known issues, and what
  you would improve next.
