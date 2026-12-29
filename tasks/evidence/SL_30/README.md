# SL_30 · El cuadrilátero clandestino

Run `npm run dev` and open `/?campaign=opening`. Return the bag in M02, choose M03 and enter the courtyard. A save through M02 starts at the invitation. Once M03 is complete, the invitation offers a replay. M04 is the next checkpoint and has no playable scene here.

![Opening exchange on desktop](desktop-fight.jpg)

## Play

- Tap the buttons or use **K** to block a jab, **L** or **Space** to dodge a hook and **J** to counter. Press once to commit. Defend when the marker reaches gold to earn a second punch. Wait for the first punch to land before tapping again.
- El Zurdo teaches blocking, La Roca introduces hooks and El Rayo mixes both at a faster tempo. Health carries over with up to 22 points restored between opponents. Difficulty changes reaction time and incoming damage.
- **P** or **Escape** pauses. Use **E** to resume, retry after defeat or return after winning. **Q** leaves the ring. Touch players can leave through pause. Losing focus pauses the bout. Reduced motion removes idle bouncing. There is no camera shake, hit flash or screen flash.
- The campaign records three knockouts in order. Only the last one saves cash and the melee counter unlock. The unlock is a campaign flag for later combat. This card adds no spending system. Leaving early or losing restarts the bout from round one. Replay cannot grant another reward.

## Design and review

This fictional night courtyard uses a fixed side camera, sillar arches, a wooden gallery and contrasting corner colours. The walk and its lighting stay in memory. The fight replaces the plaza draw and pauses its ambience. The protagonist and three resident rigs use existing game art. New poses, geometry and short synthesised sound effects use no external assets.

Compared with the first pass, raising the forearms makes the guard more readable. Pulling the camera back on wide phones leaves room for both shoes above the controls. The gold timing window and action names remain legible against the dark doors. The hands still have the residents' open fingers. The simplified walls and contact shadows are most apparent along the edges. The static camera prioritises reading an attack over exploring the courtyard.

| Capture | In combat | Win | Back in the plaza |
| --- | --- | --- | --- |
| WebGPU, 1280 × 720, Spanish | [Fight](desktop-fight.jpg) | [Reward](desktop-won.jpg) | [Return](desktop-return.jpg) |
| WebGL 2, 844 × 390, English, reduced motion | [Fight](touch-fight.jpg) | [Reward](touch-won.jpg) | [Return](touch-return.jpg) |

## Verification

Run `node tasks/evidence/SL_30/play.mjs` in the browser queue. It supplies two completed missions only in fresh Chrome contexts. It reads the visible fight state, presses keys or taps buttons, checks the save, reloads and leaves a replay. Desktop also loses and retries. The draw observer only measures CPU submission and frame intervals. Chrome runs muted. Listen separately to judge the bell and impact balance.

The Vite production build in memory produced a 96,798 byte opening JavaScript chunk (36,993 bytes gzipped) for all three missions. The new ring modules and stylesheet total 22,484 source bytes. The fight adds no asset downloads. Its meshes and lights are created only on entry.

| Headless Chrome, low quality | Fight draws | Mean interval | Mean CPU time in renderer.render |
| --- | ---: | ---: | ---: |
| WebGPU desktop | 2,068 | 16.67 ms | 0.91 ms |
| WebGL 2 emulated touch | 980 | 33.33 ms | 0.80 ms |

These are paced draws during a winning run. They exclude initial setup and do not measure GPU execution or physical phone performance. There was no previous playable M03 for a matched baseline.

`npm run test:changed` passed type checking and 187 tests. One existing local body generation test skipped because its optional source inputs were absent. The new tests cover missed and mistimed defences, repeated input, all three difficulties, the campaign ledger, reload and disposal of the chained scenes. The old opening test now expects M03 after two missions.

A separate desktop run started with only M01 saved. Using the SL_29 pursuit driver, it caught the thief near (70, −93), walked the bag back, selected M03, entered the first exchange and quit with Q. No page reload or browser error occurred. The first attempt had exposed a closed preparation scope, which a reload from a completed M02 could not catch. The fix gives each following encounter a child scope. A regression test runs both transitions and checks cleanup.

Both WebGPU and WebGL 2 passed `npm run test:smoke` for startup, walking and riding. The full suite remains a batch check.
