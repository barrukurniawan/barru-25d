---
name: barru-25d
description: Make vertical story Shorts (1080x1920, 24 fps) in a 2.5D comic-ink look inspired by Zelva Studio - ink-outlined cartoon characters with flat colour and one hard shadow, coral light against blue shade, a drawn 3D set, one camera that never stops, crowds, animal heroes, lens blur / rack focus, yellow Futura captions. Drawn 100% by code (Canvas + three.js), no video generator, no paid API. Comes with headless body templates (20+ human bodies, grizzly, wolf, horse, bird, campfire, frontier props) where only head, costume colour and props change per video, a 3D world pack (nature, houses, castle, city, rooms, props, boats, cars, fire, rain, lightning, balloons), 9 light moods, 3D crowds, and real-3D characters (men, women, child, grizzly) with 132 ready movements in the same ink engine, so the camera can go round them. Use when the user says "style barru", "barru-25d", "style zelva", "Zelva Studio", "2.5D", "komik tinta", "ink story short", or wants a true-story Short in that look.
---

# Barru 2.5D ink stories

For camera work, attacks, chases and shot lists also read `cinematic/SKILL.md`.
Camera goes round a character, over the head or from wide to face without a cut? Read `references/3d-engine.md` and use the 3D characters.
A 3D character does something? Take the movement by name from `references/motions.md` (walk, run, sit, pick up, fall, pray, fight, sneak, dance, fly ...), do not pose bones by hand.

## Characters: ALWAYS from the template library
Never draw a new body for a video. Take one from `registry.json`, then change only **head/face, costume colours and props**. Details, API and pose numbers: `references/body-templates.md`.

1. **Read** `style-rules.json` and `registry.json`.
2. **Choose the shape before the role.** The silhouette must say who it is from far away; two people in one shot never share a shape.

| Character is... | Take | Shape |
|---|---|---|
| strong lead, soldier, worker | `hero-muscular` | upside-down trapezoid |
| giant, butcher, threat | `brute-colossal` | giant oval, no neck |
| rich, greedy, comic ruler | `noble-pear` | pear |
| proud, cold, elegant ruler | `noble-tall` | rectangle on a bell |
| old, poor, wise, schemer | `gaunt-elder` | thin cylinder |
| child, pupil, sidekick | `youth-petite` | small bean, 4 heads |
| guard, war, faceless force | `knight-armored` | barrel + balls + cylinders |
| horse / dog, wolf, cat, goat / any bird | `warhorse` / `quadruped-generic` / `bird-generic` | |
| fire and smoke / tree, bush, plant | `stylized-fire-smoke` / `organic-tree`, `organic-bush`, `organic-plant` | |

   **By role** (filter `registry.json` on `role`):

| Role in the story | Take | relativeHeight |
|---|---|---|
| protagonist, survivor | `rugged-fur-trapper` (+ `-crawling`), `rugged-muscular-bare` (+ `-back`) | 1.05, 1.03 |
| boss, employer | `aristocrat-tall-slim` | 1.12 |
| antagonist | `lanky-tall-antagonist` (preset fur-coat-heavy), `lanky-tall-antagonist-military` (preset military-tailcoat-xbelt) | 1.15 |
| teen, sidekick | `youth-poncho-aframe` | 0.85 |
| merchant | `merchant-round-pear` | 0.88 |
| extras, platoon | `crowd-standard-cloaked-*`, `soldier-uniform-base-*` with `short` / `medium` / `stocky`; mix all three, never three alike side by side | 0.90 / 1.00 / 0.96 |
| modern crew | `modern-crew-operator` (pose `tool-on-shoulder`) | 1.00 |
| colossal threat | `grizzly-colossal`, `grizzly-colossal-front` | 2.20 |
| pack threat | `wolf-predator` | 0.71 |
| scenery, props | `campfire-stylized`, `mossy-rotten-log`, `wooden-stretcher-pelt`, `env-fort-palisade`, `long-rifle`, `wooden-shovel`, `coin-pouch`, `cinema-camera`, `gold-trophy`, `maggot-*`, `organic-carcass-ribcage` | see registry |

   **Scale is fixed.** 1.0 = 1260 units = 1.8 m. Draw every asset of a shot at the SAME pixels per unit and the ratio is right by itself (bear 2.2, teen 0.85). Never resize one character to fill the frame: move the camera or change its depth `d`.
3. **Mount the head on `neckAnchor`.** The head is its own drawing in a 400 x 480 box, crown y 70, chin y 370, neck joint (200,400). Placement is always `translate(neckAnchor) rotate(neckAngle) scale(headScale) translate(-200,-400)`, painted at layer `zIndex`. Do not stretch, do not move the anchor, do not redraw the neck; tilt with `headRotation` (max +-15 degrees). Named characters get their own new head (start from `assets/_template/template-head.svg`); `assets/heads/` are only examples.
   Outside this engine (Remotion, HTML): put the head's children inside `<g id="neckAnchor">`, it is already transformed. `node tools/mount-head.mjs <body> <head> out.svg` does it.
4. **Costume = colour slots** (`primary`, `secondary`, `accent`, `leather`, `metal`, `cloak`, `skin`) plus the `*_optional` layers. Give the base colour, the shadow tone is derived. In plain SVG/CSS override the variables on a wrapper, always base AND shadow: `--skin-base`, `--skin-shadow`, `--outfit-primary`, `--outfit-primary-shadow`, ... (names per asset: `colorTokens`). Rim light: `rim: '#FFB066'` here, `--rim-light` in CSS; one colour per scene, off by default. Ink has no variable: never recolour it. One dominant colour per character.
5. **Props** go in a hand: `props: [{ id, hand: 'right', angle }]`. The hand closes by itself.
6. In `film.js`: `const ASSETS = ['hero-muscular', 'head-square', 'prop-sword']`, then `drawBody(g, id, {...})` or `bodyCard(id, {...})` for the 3D set. Working example: `examples/body-templates/`.

**Forbidden:** changing outline colour or width, gradients, blur or glow inside a character, a third shadow tone, cross-hatching, editing the points of a template for one video, putting a head or face inside a body file, using another character's face from the reference videos. If no body fits, add a new archetype with `assets/_template/README.md`, and `node tools/validate-assets.mjs` must print `ok`.

**Views:** the seven bodies of the first table also have a side view: add `-side` to the body AND to the head (`hero-muscular-side` + `head-square-side`), facing right; mirror with `scale(-1, 1)`. Front view for talking and walking at the lens, side view for walking past, running, two people facing each other. Cut between the views, never blend them. A named character needs both a front and a profile head. Move with `gait.walkSide` / `gait.runSide`.

**Limits:** back view only for `rugged-muscular-bare-back`, no 3/4 views, frontier bodies have no walking side view yet, animals only from the side. People and cats for films on cards, drawn whole and running: section "People and cats drawn in 2D". A person from behind: add a new archetype; a drawn 2D cat has every side: `Puss.cam({ az })`.

## Scene Composition, Z-Depth & Camera Rules (Three.js 2.5D)
Places come from the 3D pack, not from new drawings: filter `assets3d` in `registry.json` by `zDepthZone` and `tags`, build the set with `World3`, put 3D characters (`man3d`, `bear3d`) or drawn body cards into it. One engine (`ink3d.js`) draws everything: ink lines, uneven two-tone shade, painted surfaces, sun shadows, one real lens. Start from `examples/buildings/film.js`. Fire, smoke, rain, lightning, impact stars and balloons: section "Effects". `BATCH_PLAN.md` says what exists.

**1. Depth zones.** 1 unit = 1 m, the camera stands at z = 7 to 13 and looks towards -Z.

| Zone | Z in metres | What goes there | Look |
|---|---|---|---|
| `sky` | -260 to -170 | clouds, y = 35 to 95 (the sky itself follows the camera) | soft |
| `far-bg` | -160 to -80 | `mountains-ridge-far`, `city-skyline-...` | haze |
| `mid-bg` | -70 to -16 | `hills-rolling-mid`, `castle-fortress-tower` | light haze |
| `stage` | -14 to 2.5 | ground, characters (z = 0), houses and trees behind them (z = -4 to -14), rocks | sharp |
| `foreground` | 3 to 6.5 | one bush or branch at the side of the frame, never in front of a face | very soft |
| `overlay` | 7 to 8.6 | things right at the lens; move them with the camera | very soft |

Fill at least four zones in every wide shot: the parallax between them is the 2.5D effect. `World3.add(asset, { x, z, s, ry, y, set })` puts an asset into its own zone (`DEPTH_ZONES`), with y = 0. Blur is one real lens: `focus` in the camera key = sharp distance (default: distance to `at`), `bg` / `fg` in `World3.frame` = blur in px far away and close to the lens (4-6 and 9-16). Rack focus = change `focus` between two keys.

**2. Camera.** FOV 28-32 degrees (`COMIC_FOV`), never wider: a narrow lens keeps the drawn look and stacks the layers. Eye height 1.3-1.8 m, 0.5 m for a threat, 5 m and more for a crane shot. Distance for a full body in 9:16: 9-10 m, a house 20 m, a castle or a block 40 m. One slow move per shot; sideways moves show the depth best. Fast moves: `samples: 8` to `14`.

**3. Standing on the ground.** Origin of every asset = bottom centre, the ground surface is exactly y = 0, so x and z are enough. Only clouds get a height. Water beside a shore: `y: -.14`. A road on grass: leave a gap between two grass strips and put the road into it. Person = 1.75 m; `relativeScale` = height / 1.75. The drawn bodies use 1.0 = 1.8 m, so scale their cards by 1.75 / 1.8 and turn the card towards the camera in `pre`; the sun shadow comes by itself. `World3.floor('grass')` lays endless ground under everything (`'soil'`, `'snow'`, `'mortar'` for a city): use it in every place, otherwise an empty band shows behind the last strip. Walk on the bridge with `y = Pack3.bridgeDeckHeight(x)`.

**4. Time of day.** `World3.theme('night')`, or without this engine `applySceneTheme(scene, 'night', { focus, shadowReach })`: sets sky, haze, key light, hard rim light and every palette colour, no geometry is rebuilt. Themes: `day`, `sunset`, `night`, `dramaticDark`. For objects added later call `applyPalette(object, theme)` (`World3.add` does it). Own colour for one asset: `createTreeOak({ colors: { foliage: '#C7762E' } })`; it is still tinted by the theme. Never set material colours by hand. Warm light at night: `World3.lamp(0, [x, y, z], radius, '#FFB255')` in `drawFrame`, up to four; a small sine on the radius makes a fire flicker. It also lights the characters.

**5. Joining tiles.** `isTileable` assets repeat along X without a seam: place copies exactly `tileWidth` apart, or `Pack3.tileAlongX(asset, 5)`, which also keeps the copies moving. The four ground strips all repeat after 16 m, so they can be mixed in one row. Enough tiles = visible width at that distance (9:16: 0.3 x distance, 16:9: 0.95 x distance) plus the way the camera travels. Open plain or sea without hills: `apron: 90` continues the surface to the horizon.

**6. Moving parts.** Every factory returns `{ group, rig, update?, meta }`. Trees sway by themselves (`wind: 0` still, `1` breeze, `3` storm), water flows (`swell`, `current`), clouds breathe; `World3` calls `update`. For a push or a hit turn `rig.trunk` / `rig.canopy` yourself in `pre`. Doors, portcullis, tent flaps: move the `rig` part of that name; `sockets` mark where smoke, text cards or people belong. Motion may depend on `elapsed` only, because frames are rendered out of order.

| Want | Take | Options worth knowing |
|---|---|---|
| sky | `createCloudPuffy`, `createCloudOvercast`, `createCloudStorm` | `seed` changes the shape |
| horizon | `createMountainsRidgeFar` | `snowCaps: false` |
| countryside | `createHillsRollingMid` | `trees: false`, `colors: { hillNear, hillFar }` for snow or desert |
| trees | `createTreeOak`, `createTreePine`, `createTreeDead`, `createTreePalm` | `wind`, `snow` (pine), `coconuts: false` (date palm) |
| bushes, rocks | `createBushRound`, `createBushJagged`, `createRockBoulder`, `createRockCluster` | `berries` |
| ground | `createGroundGrass`, `createGroundSoil`, `createGroundSnow`, `createGroundCobblestone` | `depth`, `apron`, `wet` (soil) |
| water | `createWaterSurfaceStrip` | `swell`, `current`, `depth`, `apron`; `ry: Math.PI / 2` = a river that flows towards the camera |
| village | `createHouseMedievalCottage` | `doorOpen`, `ivy`, `colors: { roof, envAccent }`: three seeds with three roof colours make a street |
| forest home | `createCabinWoodenRustic` | `doorOpen`, `snow` |
| castle | `createCastleFortressTower` | `gateOpen`, `wind`; people walk through the gate |
| city | `createBuildingModernBlock` | `floors`, `bays`, `lit`, `balconies` |
| city far away | `createCitySkylineOldTown` (domes, slim towers), `createCitySkylineModern` | `lit`, `rise` |
| camp | `createTentCampModular` | `modules: ['tent', 'smallTent', 'awning', 'fire', 'benches']`, `flapOpen`, `burning` |
| crossing | `createBridgeStoneArch` | `length`, `rise`, `lamps`; hide `rig.parapetFront` for a low camera |
| borders | `createFenceWoodenPalisade`, `createWallStoneLow` | `height`, repeat after 8 m |
| signpost | `createRoadSignpost` | `boards`; text cards go on `sockets.board0` ... |
| room | `createInteriorRoomShell` | `style: 'cottage' / 'castle' / 'cabin'`, `bays: ['window', 'hearth', 'door', 'arch', 'plain']` (one word = 1.9 m of wall), `left` / `right` = side walls, `doorOpen`, `ceiling`, `burning`; the windows are real holes, so put trees or hills behind them |
| tables | `createFurnitureTableWooden` | `shape: 'farm' / 'round' / 'desk'`, `runner`, `drawerOpen`; things stand on `sockets.surfaceTop`, chairs on `seatFront` / `seatBack` |
| seats | `createFurnitureChairWooden`, `createFurnitureThroneOrnate` | `kind: 'chair' / 'stool' / 'bench'`, `cushion`; `step: false` |
| bed | `createFurnitureBedSimple` | `width: 1.6` = double, `filled: 1` = blanket over a body, `cover` = how far up |
| books | `createFurnitureBookshelf` | `fill`, `bookOut` pulls one book (secret door) |
| light | `createLightLantern`, `createLightWallTorch`, `createLightCandle` | `lit`, `count: 3` = candlestick, `left` = burnt down; `World3.lampAt` makes it light the room |
| story props | `createStoryChest`, `createStoryScrollLetter`, `createStoryMapSheet`, `createStoryMoneyBag`, `createStoryOpenBook` | `open` + `rig.lid`, `rolled`, `progress` + `rig.route` (red dashes one by one), `spilled`, `turn` = page |
| people far away or right at the lens | `createCrowdSilhouetteStrip` | `variant: 'warga' / 'massa' / 'pasukan'`, `silhouette: true` (one dark colour), `density`, `turn`; tile 8 m. From 12 m on; closer take `crowd3d` |
| cart | `createVehicleWoodenCart` | `load: 'hay' / 'crates' / 'sacks'`, `cover`, `lamp`; seats `driver`, `passenger` |
| boat | `createVehicleRowboat` | `stripe`, `oarsIn`, `net`; seats `rower`, `passenger`, `guest` |
| ship | `createVehicleSailingShip` | `kind: 'galleon' / 'pinisi'`, `sailsSet`, `ports`; people on `deck`, `helm`, `bow`, `stern`, `lookout` |
| car | `createVehicleModernCar` | `kind: 'mpv' / 'sedan' / 'pickup'`, `roof: 'taxi' / 'rack' / 'siren'`, `tinted`, `colors: { envAccent }` = paint; `rig.doorLeft` opens |
| fire, smoke, dust | `createVfxFireLoop`, `createVfxSmokeDust` | `width`, `height`; `kind: 'smoke' / 'dust'`, `size: 'small' / 'medium' / 'large'`, `path` = trail behind a wheel |
| weather | `createVfxWeatherParticles`, `createVfxLightningBolt` | `kind: 'rain' / 'snow' / 'embers'`, `strength`, `wind`; bolt: `start`, `height`, `slant`, `pool: false` on a roof |
| hit, light, words | `createVfxImpactComic`, `createVfxLightRays`, `createUiStoryCallout` | `word: 'BRAK!'`; `kind: 'slant' / 'cone' / 'halo'`; `kind: 'speech' / 'thought' / 'shout' / 'arrow'`, `text` |

```js
const INK = '#141414', DURATION = 5; let man, run;
async function build() {
  World3.init({ theme: 'sunset', shadowReach: 15, focus: [0, 0, -3] });           // World3 in film.js loads the pack as Pack3
  World3.floor('grass', { alt: 'grassAlt' }); World3.add(Pack3.tileAlongX(Pack3.createGroundGrass({ depth: 50 }), 5), { z: -14 });
  World3.add(Pack3.tileAlongX(Pack3.createHillsRollingMid(), 3)); World3.add(Pack3.tileAlongX(Pack3.createMountainsRidgeFar(), 3));
  World3.add(Pack3.createHouseMedievalCottage({ doorOpen: .6 }), { x: -2.2, z: -6 }); World3.add(Pack3.createTreeOak({ seed: 2 }), { x: 4.6, z: -9 }); World3.add(Pack3.createCloudPuffy(), { x: 14, y: 60 });
  man = man3d({ clean: true }); World3.add(man); run = Motion.track(man, [['walk', { to: [1, .6] }], ['wave', { face: 0, for: 2 }]], { x: -2.4, z: .6, ry: Math.PI / 2 });   // drawn figure instead: const ASSETS = ['hero-muscular', 'head-square'] at the top, then World3.add(new THREE.Group().add(bodyCard('hero-muscular', { head: 'head-square' }).mesh))
}
const cam = camKeys([[0, { pos: [-3.4, 1.5, 14], at: [-2, 2.5, 0], fov: 30 }], [5, { pos: [2, 1.7, 11.5], at: [1.6, 2.2, 0], fov: 30 }]]);  // travels with him
function drawFrame(t) {
  World3.frame(t, cam, { samples: 3, bg: 4, fg: 12, pre: tt => run.pose(tt) });         // pre poses everything for each sub-frame
}
```
Two places in one film: give the objects `set: 'village'` / `set: 'forest'`, then `World3.show('forest').theme('night')` at the cut.

**Inside a room.** Start from `examples/interior/film.js`.
```js
room = Pack3.createInteriorRoomShell({ bays: ['window', 'hearth', 'plain'] }); World3.add(room, { set: 'study' });          // back wall z = -2.3 (depth / 2), floor y = 0, no front wall: the camera stands there
desk = Pack3.createFurnitureTableWooden({ shape: 'desk' }); World3.add(desk, { set: 'study', x: -.3, z: .2, ry: -1.2 });
// in pre, after the poses:
Motion.play(man, 'write', tt, Motion.seat(chair));  Motion.play(man, 'lie-down', 3, Motion.lie(bed));  Motion.hold(man, 'R', lantern);  Motion.hold(man, 'both', letter);
World3.lampAt(0, candle.sockets.light, 2.3, tt).lampAt(1, room.sockets.fire, 3.2, tt, '#FF9A4A');                            // 4 lamps, radius in metres; World3.lamp(i, null, 0) switches one off at a cut
```
- Camera inside: distance 3.5 to 5.5 m, `fov` 34-38, eye 1.4-1.8 m, `at` 0.9-1.2 m high. Farther away the edge of the ceiling and the sky above it come into the picture: go closer, look lower or give the room more `height`.
- Theme decides the base: `night` with candle and fire, `dramaticDark` with torches, `day` / `sunset` with an open door. Lamp radius 1.5-3.2; a bigger or paler lamp burns the walls yellow. In `dramaticDark` the default sky is red behind windows.
- Put things on sockets (`surfaceTop`, `mantel`, `seatFront`), not on guessed heights. The grizzly needs `root.scale.setScalar(.62)` under a 2.8 m ceiling.
- A close look at a map, a letter or a book: camera 0.8-1.2 m above it, `focus` = that distance.

## People and cats drawn in 2D
For films on cards (no 3D place): twelve finished market people in `Folk` (`engine/folk2d.js`) and a cat family in `Puss` (`engine/cat2d.js`). Look at them first: `node engine/render.mjs examples/cast-sheet-2d stills 0.5,2.5,6.5,8.5,10.5,12.5`. Film: `examples/kucing-pasar/film.js`. Do not start new films with `villager`, `catHead`, `catRun` of `cast.js`; they stay for old films only.
```js
const mob = Folk.crowd(Stage.layer('mob'), [{ x: -1.7, z: .4, id: 'tukang-ikan' }, { x: -1.5, z: -.2, id: 'bocah-topi', item: 'sapu' }], 6);   // 6 px per cm; feet at y = 0. ids: registry.json, people. { hero: '#f0892f' } as 4th argument: nobody wears the colour of the hero
mob.place(x, camera.pos, lag, k);  mob.draw(t, side, running);     // place in Stage.pre AND right before draw (the steps follow the way run, so no foot slides), draw once per frame. side 0 = at the camera, 1 = to the right. x2, z2 of a person = second line-up, k 0..1 goes there
Folk.draw(g, 'ibu-sayur', { side: 0, angry: .1, t });               // one person, feet at (0, 0), 1 unit = 1 cm; run: phase 0..1 = distance / stride; swing 0 (drawn back) .. 1 (blow); lean, shout 0..1; blink; look [x, y]
Folk.head(g, Folk.CAST['pak-tani'].head, yaw, { shout, angry });    // head alone for a close-up, yaw 0..1
const me = { ...Folk.CAST['pak-tani'], tall: 170, belly: 8, head: { ...Folk.CAST['pak-tani'].head, hat: 'peci', beard: 'short', beardC: '#9d8f94' } };   // own person: every number is an option
Folk.hand(g, Folk.handGrip(.8), { skinColor: 'sawo', scale: 8, flip: 1, thing: 'sapu' });   // one hand for a close-up. Presets: handFist('back' | 'palm' | 'front'), handGrip(phi), handOpenAction(curl, 'palm' | 'back')
Folk.sheet(g, [['pak-tani', { run: .2 }], ['nenek-pasar', { run: .6 }]], { cols: 2, rows: 1 });   // people side by side, measured first, never touching
Puss.draw(g, Puss.gallop(way / Puss.STRIDE), Puss.cam({ az: 84, el: 12, dist: 220, at: [0, 16, 0] }), Puss.COAT.oren, { lw: .42, fish: { rot: .08 }, ears: .4 });   // cm; way in cm: no paw slides. az 0 front, 90 side, 180 from behind
Puss.draw(g, Puss.mix(Puss.step(), Puss.crouch(), k), cam, Puss.COAT.abu, { build: Puss.KID, look: [24, 0, 0] });   // kitten that bends down to the food. Poses: gallop prowl sit lie crouch step stand; mix = the way between two
Puss.draw(g, Puss.prowl(way / Puss.PROWL), cam, coat, { dark: x => 0 });   // low into the dark, head first and tail last;  { only: 'head' } = head for a close-up;  Puss.measure(pose) = numbers for gate(t)
Puss.prey(g, x, y, k, { wag });  Puss.rim(card.c, { ink: 7, w: 11 });      // the fish; hard light on the edge, called last
```
Options: `head` w, j, c (width of temples, jaw, chin), cheek, skin `sawo tua terang merah`, hat `straw caping peci topi udeng helm kerudung hijab`, hair `short grey mop curly bun side`, beard `full short goat`, kumis, glasses, freckle, stubble, old, lid, nose; body `tall sw waist belly arm leg`, `top` with pat `stripes plaid batik dots`, `bot` kind `skirt sarong`, apron, vest, braces, belt, scarf, `item` `sapu jaring wajan sandal sutil gayung pentungan ikan`.

**What makes a drawn person good, and what makes it look strange.** Check every new figure against this list:
- **One outline per garment.** Limbs glued on as separate tubes, each with its own ink line, look like a puppet made of sausages. Put sleeve and shirt, thigh and hip, leg and belly of an animal into ONE `Folk.mass(g, [polygons], {...})`; where a second piece must overlap, leave out the ink at the joint with `open: [x, y, r]`.
- Natural proportions: 5.5-6 heads high, a neck, shoulders wider than the head, forearm thinner than the sleeve, a fist .65 to .75 of the face. A head wider than the body only for babies.
- Every person: another height AND width AND head shape AND hat or hair AND one big mark (black beard, glasses, straw hat, moustache). Two people who differ only in colour are the same person.
- Face: long simple head, big ears set low, flat coral nose with ink on one side only, heavy lids, small iris, thick brows. Black hair = solid black with a few light specks, never drawn strand by strand.
- Cloth: two or three folds at elbow, waist, knee and short uneven ticks. No regular hatching over a whole shirt.
- Fur: smooth outline with three or four big locks at the cheeks. A saw-tooth edge all round looks like cut paper. Stripes swell in the middle, end in points and bend with the form.
- **Every pose is a whole silhouette.** An arm that goes up lifts its shoulder, turns the chest 6-10 degrees the other way and pulls folds from the armpit; `Folk.draw` does it. An arm that turns on a still body is a puppet.
- **Hands are a skeleton too**: three presets, every finger with three bones and a readable tip, three layers in a grip (palm, thing, fingers with thumb). One block with scratches for fingers looks like an oven glove. Elbow of the carrying arm 40 to 75 degrees; three arm patterns `pose: 'A' | 'B' | 'C'` in one crowd.
- **An animal is a skeleton, not a stack of cards.** Head card on body card gives a stiff cylinder as soon as it runs or turns. Bend the spine, let the legs follow, choose the angle with `Puss.cam`.
- Side view: the arm starts at the side of the chest, below the neck, never behind the head; far limbs a fifth darker; bent knees; skirts and sarongs lie over thigh and knee.
- All rules with limits: "Quality Gate 2D" in `AGENTS.md`; measure with `node tools/gate-2d.mjs <film>`.
- A line-up that works from the front hides faces from the side. Give the crowd a second line-up (`x2, z2`) and move it there during the whip.

**Order of work for new characters** (saves most of the time):
1. Character sheet first, no film yet: front, side, back if needed, three faces (calm, angry, speaking), whole body, all in one light. Copy `examples/cast-sheet-2d/`. Show it to the user and get the OK.
2. Then one still for every shot, then movement.
3. Spend real animation on one or two action shots; the other shots live from a slow push-in, a blink, a turn of the head.
4. Correct by naming the thing that is wrong ("the arm grows out of the chest"), not "make it better".

## Crowds and vehicles
Start from `examples/crowd-vehicles/film.js`: village street, river, sea, soldiers, angry crowd, night road.

**A crowd** is one call; it moves by itself, nothing to do in `pre`.
```js
World3.add(crowd3d({ who: 'desa', n: 60, area: [-6, 6, -9, -2], act: ['cheer', 'clap', 'talk'], face: [0, 0] }));                 // x0, x1, z0, z1; everybody looks at the point 0, 0
World3.add(crowd3d({ who: 'pasukan', rows: [7, 9, 1.05, 1.25], act: 'march', go: { speed: 1.1, angle: 0 } }), { z: -4 });         // across, deep, gaps; the whole block marches
World3.add(crowd3d({ who: 'massa', n: 34, area: [-3.4, 3.4, -9, 0], act: ['walk+angry', 'walk+cheer'], go: { speed: 1.25, angle: 0 }, detail: 'near' }));   // legs + arms
World3.add(crowd3d({ who: 'desa', n: 40, area: [-5, 5, -8, -2], act: 'idle', react: { at: 2, act: ['surprised'], spread: 1.2, from: [0, 0] } }));   // a wave of reaction from one point
```
| Option | Values |
|---|---|
| `who` | mixtures `desa` (villagers), `massa` (angry, with torches and forks), `pasukan` (soldiers with spears), `jamaah` (men in koko and peci); or a list of people: `warga-kaos warga-peci warga-kerja warga-nona warga-ibu warga-anak warga-tani prajurit`, every id of `toon3d` and `gent3d` |
| place | `area`, `rows`, `ring: [inner, outer]` round the hero, `spots: [[x, z, ry], ...]`; `keep: [[x, z, radius], ...]` = stays free: the way of the hero **and the line from the camera to the hero** |
| `hold` | `torch spear pitchfork flag lantern`, or `null` |
| `go` | `{ speed, angle }` = one block that walks away with the time of the whole film: at a later cut start it at `z: -speed * second of the cut`. `{ speed, angle, length }` = an endless stream in a street |
| `detail` | `near` within 8 m, `mid`, `far` |

- The hero is never part of the crowd: a separate `toon3d` or `gent3d`, in a free place, in another colour.
- Behind the last row put a `createCrowdSilhouetteStrip` of the same kind, then the street looks full to the end.
- People in a crowd have fixed faces: no talking lips, no props in both hands.

**Vehicles** have their front at +Z: `ry = Math.atan2(dx, dz)`. In `pre`: first put the vehicle in its place, then the wheels or waves, then the people.
```js
const h = World3.add(car, { set: 'road' });                                                                       // the holder that moves
h.position.z = z; h.updateMatrixWorld(true); Pack3.rollWheels(car, z, steer);                                     // metres driven: wheels never slide
Motion.driveCar(man, car, t);  Motion.play(woman, 'sit-chair', 3 + t, Motion.seat(car, 'passenger'));              // both hands stay on the wheel, also in a turn
World3.lampAt(0, car.sockets.headlightLeft, 2.2, t, '#FFD98A');                                                   // headlights on the road
Pack3.rideWaves(boat, t, { swell: 1, speed: .8 });  Motion.rowBoat(man, boat, t);                                 // boats: y = 0 is the water; he looks to the stern, as real rowers do
Motion.follow(boy, 'wave', t, ship, 'bow');  Motion.follow(man, 'push', t, cart, 'pusher', { lean: .4, fwd: -.34 });   // stands on a moving thing; lean and fwd for a big man
```
- `rideWaves` and the water strip take the same `swell`. A ship is 19 m high: camera 25-30 m away, `shadowReach: 22`.
- A car at night: `moon-mist` plus two `lampAt`. People inside are seen best from the front at 5-6 m, eye height 1.3 m.

## Riders, revolver, old west
Start from `examples/anak-koboi/film.js`: six riders at sunset, a duel in a yard, a town meeting, target practice, a fort. Everything hangs on one global, `West`; the full list of options is the head of `engine/west3d.js`.
```js
const { horse3d, horsePose, ride, revolver3d, holdGun, aimGun, inHolster, handOver, flash3d, shotAt, bottles3d, farmhouse, railFence, hillsAround } = West;
const horse = horse3d({ coat: ['#7A4A34', '#43282A'], blanket: ['#C98A3A', '#7A4E30'] }), man = toon3d('koboi-ketua'), gun = revolver3d(), flash = flash3d(), glass = bottles3d([[-.4, 1.02, -2.6], [.3, 1.02, -2.6]]);
// in pre(t, c). Riding: first the horse, then the rider, both with the same gait, rate and phase
const a = { gait: 'gallop', phase: .3 }; horsePose(horse, t, { z: 7 * t, ...a }); ride(man, horse, t, a);                  // gallop, trot, walk, stand; you move the horse, about 7, 3, 1.5 m/s
// both hands on the gun, shot at second 4: recoil, flash and glass follow from the same number
const k = t > 4 ? Math.exp(-(t - 4) * 10) : 0; aimGun(boy, { x: 0, z: 0, ry: Math.PI }, { gun, y: .955 + k * .04, reach: .33 - k * .025, t, pitch: k * .5 });
shotAt(flash, gun, t, 4, .26, c); glass.break(t, [4, undefined], { push: [0, 0, -1.2] });
holdGun(man, gun, [0, 0, 1]);  inHolster(teen, gun);                                                                         // one hand, direction of the barrel; or the gun in the holster
handOver(gun, old, boy, t, 9.4, 9.6, { a: { by: 'frame', turn: [0, Math.PI, 0] } });                                       // the giver holds the frame and offers the grip
```
| Part | Take |
|---|---|
| people, `toon3d(id)` | `koboi-ketua` (leader), `koboi-rompi`, `koboi-kumis`, `koboi-janggut`, `koboi-muda`, `jagoan-muda` (teen with holster), `bocah-tani` (boy, can cry), `kakek-tani`, `ayah-tani`, `juru-pidato`, `serdadu-biru`, `serdadu-jangkung`; crowd of the town: `crowd3d({ who: 'koboi' })` |
| hats, for every `toon3d` and own crowd person | `hat: { kind: 'round' / 'crease' / 'flat', h, brim, crease, curl, dip, color, band, tilt }`; bald head `fit: .9` |
| things to wear | `extra: [['kerchief', { color }], ['lapels', { color, shirt }], ['belt', { y }], ['holster', { k: 1.35 }], ['braces', { color, one, cross }], ['bib', { color }], ['patch', {...}]]` |
| feelings | `man.faceState('crying', t)`, `angry`, `talking`, `laughing`, `neutral`, after the movement; third number = strength. The change from one to the other in one close-up is a strong turning point |
| places, doors to +Z | `farmhouse()` (porch at y `West.PORCH_Y`, open door at 0, 0), `barn({ color })`, `railFence(length, { flat, h })` (flat = shelf for bottles), `table()`, `falseFront({ w, h, color, kind })` (houses of a main street; `text: 'HOTEL'` writes the sign), `church()`, `fortGate({ text })`, `tufts(n, [x0, x1, z0, z1], { keep })` (dry grass), `hillsAround(set)` (hills on all four sides, for a camera that turns) |

- All people of the old west have natural bodies (heads 1:4.9 to 1:6.8). Any other person gets one with `toon3d(natural(TOONS['id'], { build: 'dewasa' }))`; builds: `dewasa, jangkung, kekar, gemuk, perempuan, remaja, anak` (`engine/build3d.js`). Serious film = natural bodies, funny film = the comic people as they are; never both in one film.
- Things hang on sockets, never on world numbers: `man.mount('rightHandGrip', gun)`, `gun.socketAt('muzzleTip')` (`engine/sockets3d.js`).
- Somebody is shot or falls: `Motion.play(man, 'fallen-asymmetric', t - hit, at)`; it falls within a second and then lies still.
- Before the full render: `node tools/gate-3d.mjs <film>` and the list "Quality Gate 3D" in `AGENTS.md`. Test scene to copy: `examples/west-check/film.js`.
- Violence stays a sign: flash, the hand at the chest, the fall, the hat on the ground. No wound, no blood in a story with a child.
- Low sun behind riders: `sunset-back` with `at` on the leader every frame, `shadowReach: 11`, dust from `createVfxSmokeDust({ kind: 'dust', path })` behind the hooves.

## Thriller, thick-ink look
For stories in a garage, a car at night, a police office, a living room, a prison. 3D bodies that look drawn: flat colours, thick black outline, few long folds, one hard shadow. Everything hangs on `Noir`, `Places3`, `Props3`, `Screens`; the full lists are the heads of `engine/noir3d.js`, `places3d.js`, `props3d.js`, `screens2d.js`. Test scene to copy: `examples/noir-check/film.js`.
```js
const P = Places3.build('garage-interior', { set: 'garasi' }), korban = toon3d('korban-jaket-kuning'), pelaku = toon3d('pria-bertopeng');            // build(): room, furniture, lamp and light belong together
World3.add(korban); World3.add(pelaku); const gun = Props3.toyPistol3d({ look: 'steel', s: 1.32 }); World3.add(gun);
P.light(t);                                                                                                                 // drawFrame, before World3.frame: takes the mood of the place
World3.frame(t, () => { Noir.wrestle(korban, pelaku, gun, t, { x: 0, z: 0 }, { win: 1.1 }); korban.faceState('fear', t); return P.cam('wide'); }, { pre: () => P.lamps(t) });
```
| Part | Take |
|---|---|
| people, `toon3d(id)` | `korban-jaket-kuning` (hair stands up `hairUp(k, t)`, taped eyes `tape(on)`, `sweat(on)`), `pria-bertopeng` (`mask(on)`), `pria-penjara` (the same man in orange), `korban-kacamata`, `sahabat-tracksuit`, `polisi-kekar`, `polisi-jangkung` |
| feelings | `faceState('shock' / 'fear' / 'worried' / 'suspicious' / 'happy' / 'pain' / 'cold' / 'flat' / 'zapped', t, k)` next to `crying, angry, talking, laughing, neutral` |
| places | `garage-interior`, `garage-exterior` (`inside: true` = the room stands behind the rolling door), `car-interior`, `police-office`, `living-room-tv`, `prison-cell`; `P.cam(view)`, `P.cams`, `P.spot(name)`, `P.part.shutter.lift(k)`, `P.hide('front')`. The prison has a small tube television on a block, `P.part.tv`, seen from `bars` and `side` |
| things in hands | `Noir.hold.pistol / pistolTwo / baton / phone / phoneEar / photo / mask (man, thing, t, at, { n, off, own })` poses arm and fingers, hangs the thing into the hand and closes the fingers on it. Never place such a thing by numbers. `n: 'L'` or `'R'` chooses the hand (without it: `phone` and `phoneEar` left, the others right). `photo` holds the phone up with a bent elbow; `baton` takes `tip: [left, up, forward]`. Other things: `man.grasp('R', 'stick', thing)`, grips `pistol, support, phone, ear, photo, stick, over`; free hands: `man.hand('L', 'open')` |
| plastic sheet | `Props3.sheetEdge3d()`, then `sheet.hang(man, { far, y })` after `spread-sheet`: the edge hangs between both hands |
| two bodies | `Noir.dragged(victim, by, t, at)` (feet in the hands of the other one), `Noir.wrestle(a, b, gun, t, mid, { win })`, `punch-rage` + `stagger` with the same `t`, `Noir.enterCar(man, car, t)` with `createVehicleModernCar({ doorway: true })`, `Noir.touch(...)` for one hand on another body |
| movements | group `tegang` in `references/motions.md`: `zapped-back`, `get-down`, `prone-fear`, `prone-cheek`, `get-up-prone`, `crawl-gap`, `laugh-collapse`, `sit-elbows-knees`, `spread-sheet`, `hide-behind`, `hand-on-hair` |
| screens | `Props3.screenOn(tv, Screens.news({ title, line }))`, `Screens.series()`, `call`, `dial`, `message`, `photo`: they move a little, so a screen never looks like a sticker |
| effects | `Props3.arc3d()` (electric arc between two points), `createVfxFloorScratches`, `createVfxBreathDust`, `Noir.eyeGlow()` |

- The look is fixed, see "Thick-ink people" in `AGENTS.md`. Never mix these people with the comic or old-west people in one film.
- One warm lamp against a blue room. If more than a third of a night picture is orange, lower `power` or move the camera.
- Violence stays a sign: flash, arc, hair, shadow, the fall. No wound, no blood.

## Effects
Start from `examples/vfx/film.js`: rain, lightning strikes a house, fire, a door kicked in, morning rays, snow. Everything moves by itself and repeats without a seam (`meta.loop` seconds).
```js
World3.add(Pack3.createVfxWeatherParticles({ kind: 'rain', wind: 2.4, strength: 1.2 }), { set });                    // once per set, stays round the camera; mood 'storm'
World3.add(Pack3.createVfxLightningBolt({ start: 3.7, height: 14, slant: 3 }), { set, x: -4, z: -9 });               // origin = the point it hits; the flash lights the whole picture by itself
World3.add(Pack3.createVfxFireLoop({ width: 2.3, height: 2.7 }), { set, y: 5.9, z: -1 });                            // fire on a roof; World3.lamp near it makes it light the wall
World3.add(Pack3.createVfxSmokeDust({ size: 'large', wind: .7 }), { set, y: 6.4, z: -5 });                           // kind 'dust' with start = one burst at that second
World3.add(Pack3.createVfxImpactComic({ start: 9.35, word: 'BRAK!', lines: 'light' }), { set, y: 1.35 });            // lines: 'ink' on a bright picture, 'light' on a dark one
say = Pack3.createUiStoryCallout({ kind: 'speech', text: 'Terima kasih!', to: [-.1, .85], start: 11.4, hold: 2.4 }); tip = World3.add(say, { set });
// in pre, after the pose: the tip follows the mouth (thought: the temple, arrow: above the head)
const p = boy.carry('head', [.06, 1.2, .1]); tip.position.set(p.x, p.y, p.z);
```
- `start`, `every` and `hold` count in seconds of the whole film, not of the shot.
- `to: [right, up]` = where the balloon stands, in metres from the tip. In 9:16 a balloon needs about 1 m of free picture: keep `to` small at the edge, and look at the still.
- One big effect per shot. `World3.fireWall` = a wall of flames far behind him, `createVfxFireLoop` = fire on a thing; floating dust and sparks already come with the moods.
- Rain in a wide shot: `fg: 3` to `5` in `World3.frame`, otherwise the drops at the lens become thick and soft.
- A flash is two or three frames of light: at most one or two strikes in a shot, never a row of flashes (people with light-sensitive epilepsy).
- Balloon text is real text (Futura), 2 to 5 words. Captions stay the main text.

## Light

**Rule: every scene chooses one main light before anything is built.** Ask "where does the light come from, and why is it there?" (burning house, gold, lamp, moon), then take the mood for it. Never two moods in one shot; a new mood comes with a cut or with an event inside the story (lamp goes on, bang). Two scenes in a row should differ in colour or direction.
```js
World3.mood('fire-behind', { at: [0, 0, 0] });      // first line of drawFrame, or per scene: World3.show(set).mood(...). Sets sky, colours, main light, shadows, edge light, air, sparks, glow
```
| Mood | Looks like | Take it for | Set needs |
|---|---|---|---|
| `fire-behind` | dark violet figure, glowing orange edge, embers | threat, revenge, escape | `World3.add(World3.fireWall(8, 3), { z: -5 })` |
| `gold-below` | figure lit gold from below in a dark blue room, glitter | treasure, greed, secret, magic | open chest or glowing thing .5-.9 m in front of him, its open side towards him |
| `window-rays` | shafts through the window, warm patch on the floor | memory, prayer, decision | room with windows in the `left` wall, `World3.solid(room)`, figure .5-2 m in front of the window |
| `forest-rays` | shafts between trees, bright green air behind | lost, wonder, morning | trees 3 to 20 m behind him, free ground around him |
| `lamp-above` | cone of light on one person, dark corners | interrogation, secret, loneliness | lamp prop over the head, `source: [x, y, z]` = its flame |
| `sunset-back` | low sun behind him, long shadows towards the camera | farewell, victory, love | open land: a house or big tree between him and the sun puts him in shade and the edge light is gone |
| `moon-mist` | cold edge, big moon, low mist | hunt, ghost story, lonely walk | one warm spot: lit window or lantern with `World3.lampAt` |
| `storm` | dark blue rain sky, cold light, no moon | storm, flight, bad news | `createVfxWeatherParticles`, one warm window or lantern |
| `garage-lamp`, `garage-night-street`, `car-night`, `police-desk`, `sunset-tv-room`, `prison-window` | one warm source in a blue place | thriller, confession, loneliness | come with `Places3.build`, see "Thriller, thick-ink look" |
| `blast` | flash, ball of fire, flying sparks | war, accident, climax | `World3.add(World3.fireball(2.3, t0), { y: .9, z: -5 })`, the same `t0` in the mood |

Options: `at` feet of the main figure, `ry` when the camera does not look along -z (turns the whole light), `s` size of the figure / 1.75 m (bear 1.9), `power` 0.5-1.5, `source` world place of the light, `t0` second of the bang, `shadowReach`, `focus`. `World3.heroAt(lantern.sockets.light)` in `pre`: the hero light travels with a thing (only moods with a `hero`). `World3.theme(name)` = plain light again. Own mood: copy an entry of `engine/moods.js` into the film and pass the object instead of a name; keep one warm and one cold colour.
- `window-rays` and `forest-rays` fill the air with light. In open land everything turns pale: copy the mood, set `air: { beams: 0, mist: 0, color: [1, .8, .5], reach: 9, bits: [['dust', 120]] }` and `fog` with `near: 26, far: 170` (see `OPEN` in `examples/crowd-vehicles/film.js`).
- The main figure stays darker than what is behind it, except with light from below or above. Bright and blurred behind, dark and sharp in front: `bg: 8-10`.
- The camera looks into the light, at most 40 degrees beside it. From the side of the light the edge disappears.
- Fire, lamp or gold that causes the light must be in the picture, or have been seen just before.
- A face that has to act: turn it 20-40 degrees towards the light, or use `lamp-above` / `gold-below`.
- 4 small lamps (`World3.lamp`, `lampAt`) still work on top, without shadows: only for things that burn in the picture, radius 1-2 m.
- `blast`: `samples: 6` for the first half second, otherwise the ball shows double lines.

**Outside this engine** (own three.js app, Remotion) the pack still works, with a simpler look (no painted surfaces, no line round every single stone): `import { createTreeOak, applySceneTheme } from './src'`; needs three 0.170, `THREE.ColorManagement.enabled = false` and `renderer.outputColorSpace = THREE.LinearSRGBColorSpace` for the exact palette colours, camera far >= 600, `renderer.shadowMap.enabled = true`.

**Limits.** Characters with volume: one man (any face, hair, beard, colours), three men in suits, six unique people, twelve of the old west and seven in thick ink, twelve simple people for crowds, one grizzly, one horse; other animals are drawn cards, which only turn in three views. Vehicles have no damage, no moving water splash at the oars; dust behind the wheels only with `path` of `createVfxSmokeDust`; the inside of the ship is closed. Houses are shells: a look through a door ends at a lit panel; to go inside, cut to a room (`createInteriorRoomShell`). Letters and books show scribbles, no readable text. Blankets do not move with a turning sleeper. `render.mjs` writes 1080x1920; the assets also read well in 16:9.

**New 3D asset:** follow `BATCH_PLAN.md`, build it with `Builder` from `src/core/build.ts` (planks, beams, stones, tiles: every `put` is one piece with its own ink line and tone), finish with `describe()`, add it to the catalog, then `npm run typecheck`, `node tools/build-assets.mjs --registry` and `npm run check` (must print `ok` four times). Then `npm run compare`: shows every old film that looks different from the newest tag.

## Film

Read `references/style-analysis.md` before designing a film: it holds the measured numbers (palette, captions, pacing, camera moves) and what was observed in which reference video.
Working examples, start by copying the closest one (film.js + script.json):
- `examples/starter/` - the smallest complete film in a 3D place, commented; the tutorial in `README.md` uses it
- `examples/surat-terakhir/` - one person, one room, one object, quiet drama
- `examples/kucing-pasar/` (proof.mp4) - animal hero, crowd of twelve different drawn people, chase, body turn, sneaking into the dark, two sets, reveal; passes "Quality Gate 2D" and shows `gate(t)`
- `examples/cast-sheet-2d/` - character sheet of the twelve drawn people and the cats: running, standing, three faces, all sides
- `examples/body-templates/` - the template library moving: head swap, props, horse, bird, fire
- `examples/body-side/` - side views walking and running
- `examples/grizzly-attack/` (proof.mp4) - multiplane camera, giant animal, body from behind, top view, face on the ground
- `examples/grizzly-attack-3d/` (proof.mp4) - the same attack with real 3D characters: one unbroken camera, orbit in slow motion, over the head, top view, dive to the face
- `examples/heads-3d/` - six different people from the same 3D parts (hair, beard, face options)
- `examples/toons-3d/` (proof.mp4) - six unique people (`toon3d`): giant blacksmith, tall farmer, ball-shaped cook, big-headed boy, lady in a bell dress, mother with head scarf
- `examples/crowd-vehicles/` (proof.mp4) - crowds and vehicles: hay cart in a full street, rowing boat, sailing ships, marching soldiers, angry crowd with torches, car at night
- `examples/jebakan-garasi/` - thriller, act 1 (21 s, test version): one unbroken camera move, rack focus on a pistol, tape over the eyes, two people fighting for a pistol; `voice.py` makes a placeholder voice and the captions (macOS)
- `examples/anak-koboi/` (proof.mp4) - 31 s story with 14 shots: six riders, shot at the farmhouse, boy and old neighbour, town meeting, bottles, day and night of the years, fort gate
- `examples/vfx/` (proof.mp4) - effects in one little story: rain and thought bubble, lightning on a house, fire and smoke, door kicked in with BRAK!, morning rays with speech balloon and arrow, snow under a lamp
- `examples/gents-3d/` (proof.mp4) - three men in suits (`gent3d`): greeting, talking lips, walk, belly laugh
- `examples/buildings/` (proof.mp4) - 3D man and grizzly in 3D places: village walk, bridge before an old town, night camp with a bear, castle gate, city at night
- `examples/light/` (proof.mp4) - eight light moods, each scene first in plain light, then with the mood
- `examples/interior/` (proof.mp4) - inside: letter by candle light, map on a table, throne with torches, treasure chest, a bear beside the bed
- `examples/motions/` (proof.mp4) - ready movements in five scenes: walk and wave, chase by a galloping bear, jump, hero landing, dance; `examples/motions/catalog/` draws every movement on five pages
- `examples/environment/` (proof.mp4) - the nature part of the pack: village road, palm coast, winter forest, battlefield; from t = 100 every asset of the catalog alone
- `examples/turnaround-3d/` - 360 degree test sheet for 3D characters
- `examples/cast-sheet/` - the older hand-coded crowd, cat and market props on one page

**What this reaches.** The references look generated (image model + video model). Code gets the palette, light, ink, captions, camera, story rhythm, a drawn crowd of about twelve people, and with the 3D engine crowds of hundreds and free camera moves round a body. It does not get costume morphs, moving cloth, or the finest face and hand drawing. Flat templates only turn in three drawn views; 3D characters turn freely; the man can get any face, hair, beard and colour by options, other people start from `toon3d` or `gent3d`; other animals still have to be modelled. Say so if the user expects a 1:1 match. Copy the *formula*, never Zelva's characters, name, logo or frames.

## Pipeline
`S=~/.claude/skills/barru-25d`. First time on a machine: `$S/setup.sh` (Node, Google Chrome, ffmpeg and uv needed).
1. **Story** (get approval first): one ordinary person, one decision, one object that turns the story, last line changes how the first image reads. Start in the middle of the event, plan a new picture about every 1.8 s, and pick the kind of last line first (section 7 of the analysis). Present tense, 6-10 words per sentence. True stories need a real source; never invent facts about real people.
2. `script.json`: `chunks` = captions of 1-3 words, `say`/voice text, `dur`, `sfx`, and music: `chords`, `pattern` (driving plucks), `cut` (no music before the turn), `silence` (nothing at all, 0.25-0.35 s). Kinds are listed at the top of `audio.py`.
3. **Voice**: the user's recording -> `build/voice.wav` (48 kHz mono). Placeholder on macOS: `say -v Damayanti -r 172 -o build/v.aiff -f build/say.txt` then ffmpeg to wav.
4. `$S/.venv/bin/python $S/engine/captions.py <film> small id` -> `build/captions.json`. Move the camera keys in `film.js` (`T`) onto the spoken words.
5. **Stills first**: `node $S/engine/render.mjs <film> stills 0.3,1.8,3.3,...` -> `build/stills/sheet.jpg`. Look at it, fix, repeat.
   **Then the gate**: drawn film `node $S/tools/gate-2d.mjs <film>`, serious 3D film with people `node $S/tools/gate-3d.mjs <film>`. No full render before it prints `gate passed` and the user has seen the stills.
6. `node $S/engine/render.mjs <film> video 5`, `$S/.venv/bin/python $S/engine/audio.py <film>`, `$S/engine/mux.sh <film> out.mp4`.
7. **Frame check** (never skip): tile every frame of each fast move, every 3rd-4th frame elsewhere: `ffmpeg -ss 3.9 -i out.mp4 -vf "scale=200:-1,tile=8x2" -frames:v 1 chk.jpg`. Fix and repeat until one full pass is clean.

## Recipes
| Want | Do |
|---|---|
| Body turns round | cards for 0, 90, 180 degrees; `v = pickView(a)`, `group.rotation.y = viewYaw(a, v)`; keep the switch inside an orbit of 0.5-0.6 s |
| Run with the hero | camera keys as angle / distance / height round the hero (see `kA` in kucing-pasar); move hero and crowd in `Stage.pre(t, c)`, so they stay sharp while the set streaks; 7 samples while tracking, 14 in turns |
| Crowd in a 3D place | `crowd3d`, see "Crowds and vehicles" |
| Crowd of drawn cards | `Folk.crowd` with up to twelve people of `Folk.CAST`; `mob.draw(t, side, true)` once per frame, `mob.place(x, camPos, lag, k)` in `Stage.pre`. For "we stand in it": `backHeads` on a card near the lens, blur 9-18 |
| Go to a new place | layers get a set name, `Stage.show('b')` at the cut. Hide it: (1) dive into a hole until the frame is dark, then a jagged hole opens behind the hero; (2) the hero's head covers the lens |
| New chapter or time | `Stage.grade = t => [multiplyColour, amount, liftColour, amount]`; `placeLabel` only if the words do not say it |
| Night that still glows | everything blue, ONE warm shaft that ends on the thing that matters. If more than a third of the frame is warm, it reads as day |
| Cut through a black hole | camera flies into a barrel, a mouth, a well; black disc over the last .25 s, the next scene opens out of the same disc (`iris` in `examples/anak-koboi`) |
| Years pass in two seconds | camera almost still, same pose; every .3 s another mood (day, night, day) and at one of the changes the grown-up stands there. Not faster: more than three light-dark pairs a second can harm people with epilepsy |
| Camera that hangs on a thing | pose the people first inside `cam(t)`, then take `gun.carry(...)` or `man.carry('head', ...)` as `at` (`near` in `examples/anak-koboi`) |
| Fast move right before a cut | `World3.frame(t, cam, { samples: 8, cuts: [2.05, 14.1] })`: motion blur never mixes both pictures. Flash and recoil: hold the pose for the whole frame, or they smear |
| Animal hero | solid mass + one mark seen from every side, `furEdge` + `fur`, human eyelids (`lid`, `px`, `happy`) |

## Frame checklist
- head touches neck; feet touch floor with a contact shadow; hands touch what they hold
- number of hands! A held-object card brings its own hands, so swap the body to the `holding` pose inside the whip
- objects thrust at the lens enter from below the frame (`holdToLens`), never as a small cut-off card inside the set
- set change: hero has the same size, place and tint in the last frame before and the first frame after
- nobody floats: heads need a chest, paws rest on the edge, the crowd's feet touch the ground
- side view: at least one pursuer is in the frame, otherwise it is just a cat running
- captions do not cover the object that matters; brows are not hidden by hats or hair
- eyes blink, look at something, and change between the first and the last shot
- 3D people: heads 1:6.5 to 1:7 (child 1:4.8 to 1:5.2), guns on sockets, faces clean in close-up, nobody lies like a star, signs with real letters, what the narrator counts can be counted (`gate-3d.mjs`)
- the scene has one main light (`World3.mood`), its source is known to the viewer, the figure has a glowing edge on that side
- light always comes from the same side; the sun patches on the floor match the windows

## Engine
| File | Gives |
|---|---|
| `engine/moods.js`, `engine/light3d.js` | the fifteen light moods as numbers; hero light with own shadows, edge light, shafts, mist, glow, floating bits, `fireWall`, `fireball` |
| `engine/ink.js` | `shape` (flat fill + hard shadow `shade/sh` + sun `rim` + brush outline), `brush`, `hatch`, `stipple`, `dry`, `flecks`, `clipIn`. Seeded, so lines never flicker |
| `engine/stage.js` | `Stage.layer(name, comp)` back to front, `Stage.frame(t, cam, blur, samples)`, `card`, `surface`, `drawnBox`, `camKeys`, `valKeys`, `holdToLens`, `caption` (wraps to 2 lines), `Stage.pre`, `Stage.show`, `Stage.grade`, `placeLabel`, `sunDisc`, `shafts` |
| `engine/folk2d.js` | `Folk`: twelve drawn market people, `draw`, `head`, `crowd`, `mass`, `tube`, things for the hand, cloth patterns |
| `engine/cat2d.js` | `Puss`: drawn cat from the front, side, back, sitting, kittens, four coats |
| `engine/cast.js` | helpers and the first simple figures: `villager`, `crowd`, `backHeads`, `catHead`, `catBody`, `catBack`, `catRun`, `kitten`, `limb`, `ik`, `furEdge`, `fur`, `pickView`, `viewYaw`, `plaster`, `bricks`, `planks`, `heap`, `puff`, `fish`, `item` |
| `engine/bodies.js` | `drawBody`, `bodyCard`, `gait` (idle, walkFront, walkSide, runSide, gallop, flap): plays the SVG templates with moving joints |
| `engine/multiplane.js` | `Multi.frame`, `multiKeys`, `shake`, `grassRow`, `flatShadow`: flat planes at real distances, sharp at any zoom |
| `engine/ink3d.js` | `Ink3.init/frame`, `Rig` (bones, fur, decals, drops, `reach`), shapes `sd` + `nets`, `sunsetField`: characters with volume in the ink look, see `references/3d-engine.md` |
| `engine/parts3d.js` | ready-made `face3d`, `hair3d` (8 styles), `beard3d` (4 styles), `hand3d`: a new person by options only |
| `engine/cast3d.js` | `man3d`, `manWalk`, `hat3d`, `bear3d`, `farBear3d` |
| `engine/people3d.js` | `gent3d(id)`: men in suits with their own head shape, moving mouth and brows (`talk`, `mouth`, `brows`); ids in `registry.json` under `people` |
| `engine/toons3d.js` | `toon3d(id)`: unique people, each with an own body plan and clothes, same movements and same face controls as `gent3d`; ids in `registry.json` under `people` |
| `engine/crowd3d.js` | `crowd3d(options)`: many moving people in one call; all options at the top of the file |
| `engine/west3d.js` | `West`: horse with rider, revolver, flash, bottles, hats, straps, tears, twelve people, farm, town, fort |
| `engine/motion.js` + `motions-man.js`, `motions-bear.js` | `Motion.play/track/wear/hold/pose/solve/list`, on vehicles `follow/driveCar/rowBoat/grab`: 146 movements by name, see `references/motions.md` |
| `engine/noir3d.js`, `props3d.js` | `Noir`: seven people in thick ink, hands that hold and touch; `Props3`: pistol, stun baton, flip phone, mask, tape ball, electric arc, living screens |
| `engine/places3d.js`, `screens2d.js` | `Places3.build`: six furnished places with their own light and camera views; `Screens`: pictures for television, laptop, phone |
| `engine/world3d.js` | `World3.init/floor/add/show/theme/lamp/lampAt/frame`: 3D places with 3D or drawn characters, drawn by `ink3d.js` |
| `src/` (as `Pack3`) | asset factories, `applySceneTheme`, `applyPalette`, `tileAlongX`, `rollWheels`, `rideWaves`, `faceCamera`, `placeInZone`, `DEPTH_ZONES`, `ToonKit`, `Builder` |
| `engine/render.mjs` | stills / parallel video render |
| `engine/captions.py`, `audio.py`, `mux.sh` | word timing, generated score + sfx + ducking + voice-over-bed meter, -14 LUFS mux |

- `film.js` must define `INK`, `DURATION`, `async build()`, `drawFrame(t)`.
- One layer per focus depth (room, sun, air, char, letter, front). Blur in px per layer: 0 sharp, 11-13 character out of focus, 15-17 background behind a close-up, 16 foreground object. Light layers use comp `'screen'`; normal blending turns beams muddy.
- Whips: 8 samples, 16 when an object crosses the frame. Everything else 1 sample.
- Heads are redrawn every frame from an `acting(t)` state (yaw, pupils, blink, wide, brow, sad, mouth, smile, tear). `yaw` slides nose > eyes > ears by different amounts: a cheap head turn, good to about +-0.5.
- Draw heads at 2000+ px per metre (they fill the frame), bodies at 1800, rooms at 200-330.
