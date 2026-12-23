# Ready movements for the 3D characters (`engine/motion.js`)

Do not pose `man3d` or `bear3d` bone by bone when a movement below fits. Look at the pictures first: `assets/gallery-motions.jpg`, `assets/gallery-motions-bear.jpg`. The files are loaded for every film, nothing to import.

```js
let man, hat, run;
async function build() {
  World3.init({ theme: 'day' }); World3.floor('grass'); man = man3d({ clean: true }); hat = hat3d(); World3.add(man); World3.add(hat);
  run = Motion.track(man, [                              // a chain: every joint is blended, time follows from the speed
    ['walk', { to: [2, 0], over: 'talk' }],              // walk there, arms and head from 'talk'
    ['surprised', { face: 0 }],                          // turn to the angle 0 (towards +z, the camera)
    ['run', { to: [-4, 1], rate: 1.1 }],
    ['faint'] ], { x: -2, z: 0, ry: Math.PI / 2 });      // start; run.dur = seconds, run.parts = start and end of each part
}
const cam = t => { const p = run.place(t); return { pos: [p.x * .9, 1.6, 8], at: [p.x * .9, 1.1, 0], fov: 34 }; };      // follows him
function drawFrame(t) { World3.frame(t, cam, { samples: 3, pre: tt => { run.pose(tt); Motion.wear(man, hat); } }); }
```

| Call | Does |
|---|---|
| `Motion.play(rig, id, t, at)` | one movement, `t` = seconds since its start, `at` = `{ x, z, ry, y }` of the start; looping movements walk on by themselves (`move`) |
| `Motion.track(rig, list, at)` | chain; per part `to: [x, z]`, `for: seconds`, `face: angle`, `rate`, `mix` (blend, default 0.42 s), `over`, `mirror`; `.pose(t)` in `pre`, `.place(t)` = `{ x, z, ry, id }` for a camera that follows |
| `over: id`, `overAt: seconds`, `overOpt` | arms, chest and head from a second movement: `walk` + `carry`, `sit-chair` + `drink`, `sit-floor` + `pray-hands` |
| `rate`, `mirror`, `k`, `breath: 0` | speed, left and right swapped, size of the steps, no breathing |
| `at.y` | height of the ground, number or `(x, z) => height` (bridge: `(x) => Pack3.bridgeDeckHeight(x)`) |
| `Motion.wear(man, hat)` | hat on the head, after every pose |
| `Motion.hold(man, 'R', thing, off, rot)` | object in one hand; `'both'` = between the hands (box, tray, map). Assets of the pack are held at their own `sockets.handGrip`; lantern, bag, letter, map and book stay upright by themselves. Other objects: origin = where they are gripped |
| `Motion.seat(chair)`, `Motion.lie(bed)` | the right `at` for that seat or bed, also turned, on a step or scaled: `Motion.play(man, 'sit-chair', t, { ...Motion.seat(throne), over: 'point', overAt: .8 })`. Second argument = another socket (`'edge'` of the bed) |
| `Motion.driveCar(man, car, t)`, `Motion.rowBoat(man, boat, t, { rate })` | seat, feet and both hands on the steering wheel or the oars; call `Pack3.rollWheels(car, metres, steer)` before it |
| `Motion.follow(man, id, t, asset, socket, { turn, fwd })` | a movement on a spot of something that itself moves: deck, load of a pickup, behind a cart; `fwd` = metres forward of the spot |
| `Motion.grab(man, pose, at, { L: V3, R: V3 })` | palms on two points of the world, for handles and rails |
| `Motion.pose(kind, id, t, o)` + `Motion.solve(rig, pose, at)` | numbers first, change what you like, then bones: `const P = Motion.pose('man', 'idle', t); P.head = [.2, .4, 0]; Motion.solve(man, P, { x: 1 })` |
| `Motion.list('man')` | all ids with title, length, speed; the same list is `motions3d` in `registry.json` |

Two movements one after the other belong in one `Motion.track`: it blends them. Two `Motion.play` calls in a row jump, because `idle` stands with the weight on one leg.

Feet stay where they step when the way matches the speed: use `to:` or the speed of the table, never slide a looping walk by hand. `bear3d({ coat: 'brown' })` is the plain brown bear for day scenes; without it he has the moonlit silver back of the night attack.

## A new movement
One entry in `engine/motions-man.js` or `engine/motions-bear.js`, numbers only (fields: top of `engine/motion.js`). Units are metres in standing coordinates, so "hand at the chin" is `[.05, 1.55, .17]` even when he leans.
```js
M('knock', 'umum', 'mengetuk pintu', { loop: true, len: .5, make: t => ({ hR: [-.12, 1.45, .4 + .06 * S(t * TAU * 2)], eR: [-.6, -1, 0], grip: [.25, 1] }) });        // looping: a function of t
M('salute', 'umum', 'hormat', { keys: [[0, null], [.3, { hR: [-.27, 1.65, .1], eR: [-1, 0, .1], dR: [.75, .5, .15, .2, -.6, .7], grip: [.25, .02] }], [1.1, { hR: [-.27, 1.65, .1] }], [1.4, null]] });   // key poses: null = back to standing
```
An arm by its joints instead of by the hand, in degrees (this is how `wave` is made):
```js
const a = Motion.arm('R', { up: 115, fwd: 20, bend: 80 + 18 * S(w), roll: 82 });   // up = upper arm away from the body, fwd = turned forward, bend = elbow, roll 0 = forearm forward, 90 = forearm up
return { hR: a.h, eR: a.e, dR: [...a.u, 0, 0, 1, 1], grip: [.36, .13], thumb: [0, .06] };        // a.u = direction of the forearm
```
`Motion.stand(pose, yaw)` turns the whole stance and keeps the feet under the body. The collar bones rise by themselves when an arm goes up; `shoulder: [left, right]` adds more. `grip` = curl of the four fingers per joint (.36 relaxed, 1.1 fist), `thumb` + = open.

Then `node tools/validate-motions.mjs` (no gaps, no jumps, loops close, limbs within reach), look at it with `node engine/render.mjs examples/motions/catalog stills 0,1,2,3,4`, and rebuild tables and registry with `npm run motions`.

## Limits
- The mouth and the brows of `man3d` do not move, only eyes and lids: laughing and crying are told by body and hands. Show such shots from half distance, or cover the mouth. `gent3d` and `toon3d` have moving mouth and brows.
- `man3d` options may change colours, hair and face; a much bigger or smaller body needs a look at hands that touch something (`phone`, `drink`, `cry`).
- Objects are not part of a movement: the column "notes" says what is needed and where it must stand.
- Drawn body cards (`bodyCard`) keep their own three: `idle`, `walkFront` / `walkSide`, `runSide`.

<!-- tables: node tools/build-motions.mjs -->
### man3d, umum (everyday)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `idle` | berdiri santai | 4 loop |  | default while others act |
| `attention` | berdiri tegap siap | 4 loop |  | soldiers, guards, ceremony |
| `walk` | jalan | 0.94 loop | 1.25 |  |
| `walk-slow` | jalan pelan | 1.36 loop | 0.75 |  |
| `walk-fast` | jalan cepat | 0.85 loop | 1.9 |  |
| `walk-back` | jalan mundur | 1.19 loop | -0.8 |  |
| `run` | lari | 0.65 loop | 3.6 |  |
| `sprint` | lari kencang | 0.53 loop | 5.6 |  |
| `march` | baris-berbaris | 1.18 loop | 1.1 |  |
| `stairs-up` | naik tangga | 0.97 loop | 0.62 | steps 0.17 m high, 0.30 m deep |
| `stairs-down` | turun tangga | 0.97 loop | 0.62 | steps 0.17 m high, 0.30 m deep |
| `turn-around` | balik badan | 0.9 |  |  |
| `sit-chair` | duduk di kursi | 1.4 |  | needs seat 0.46 m high: Motion.play(man, "sit-chair", t, Motion.seat(chair)) finds place and height by itself; by hand: front edge of the seat 0.15 m behind the feet, seat: other height |
| `stand-up` | berdiri dari kursi | 1.25 |  |  |
| `drive` | menyetir | 4 loop |  | needs low seat of a car: Motion.driveCar(man, car, t) finds seat and steering wheel by itself |
| `sit-floor` | duduk bersila | 1.3 |  |  |
| `sit-hug-knees` | duduk memeluk lutut | 1.3 |  |  |
| `squat` | jongkok | 0.7 |  |  |
| `kneel` | berlutut satu kaki | 0.95 |  |  |
| `lie-down` | berbaring lalu tidur | 2.6 |  | in a bed: Motion.play(man, "lie-down", 3, Motion.lie(bed)), bed with filled: 1 |
| `sleep-side` | tidur menyamping | 4 loop |  |  |
| `get-up` | bangun dari tanah | 1.9 |  |  |
| `jump` | lompat di tempat | 1.6 |  |  |
| `jump-far` | lompat jauh | 1.9 |  |  |
| `look-around` | celingak-celinguk | 3.1 |  |  |
| `wave` | melambaikan tangan | 0.8 loop |  |  |
| `point` | menunjuk ke depan | 0.35 |  |  |
| `nod` | mengangguk | 0.9 loop |  |  |
| `shake-head` | menggeleng | 0.9 loop |  |  |
| `shrug` | angkat bahu | 1.25 |  |  |
| `talk` | bicara dengan tangan | 3.2 loop |  |  |
| `think` | berpikir, pegang dagu | 2.6 |  |  |
| `cross-arms` | bersedekap | 0.55 |  |  |
| `hands-on-hips` | berkacak pinggang | 0.45 |  |  |
| `clap` | tepuk tangan | 0.42 loop |  |  |
| `phone` | lihat HP | 0.5 |  | needs phone: Motion.hold(man, "R", phone) |
| `drink` | minum | 2.9 |  | needs cup: Motion.hold(man, "R", cup) |
| `eat` | makan dengan tangan | 1.7 loop |  |  |
| `knock` | mengetuk pintu | 0.5 loop |  | needs door 0.5 m in front |
| `salute` | hormat | 1.4 |  |  |

### man3d, kerja (work and objects)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `pick-up` | ambil barang di tanah | 1.7 |  | attach the object with Motion.hold from t = 0.75 |
| `carry` | bawa barang di depan dada | 1 loop |  | needs object: Motion.hold(man, "both", box); over a walk: Motion.play(man, 'walk', t, { over: 'carry' }) |
| `put-down` | taruh barang ke tanah | 1.7 |  |  |
| `give` | menyerahkan barang | 0.55 |  |  |
| `push` | mendorong benda berat | 1.45 loop | 0.55 | needs object with its back 0.62 m in front of the body; { lean: .4 } keeps the head of a big man behind it |
| `pull` | menarik tali | 1.6 loop | -0.4 | needs rope at 1.05 m height towards the front |
| `throw` | melempar | 1.4 |  | let the object go at t = 0.62 |
| `dig` | mencangkul atau menyekop | 1.5 loop |  | needs hoe or shovel: Motion.hold(man, "both", tool) |
| `chop` | mengayun kapak | 1.3 loop |  | needs axe: Motion.hold(man, "both", axe) |
| `climb` | memanjat tangga atau dinding | 1.1 loop |  | rises 0.55 m per second; ladder 0.42 m in front, rungs 0.30 m apart |
| `write` | menulis sambil duduk | 2.4 loop |  | needs seat 0.46 m, table top 0.75 m high from 0.05 m in front of the feet |
| `row` | mendayung | 2 loop |  | needs seat 0.3 m high in a boat |

### man3d, rasa (feelings)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `laugh` | tertawa terbahak | 2.4 loop |  |  |
| `cry` | menangis menutup muka | 2 loop |  |  |
| `surprised` | kaget | 1.3 |  |  |
| `scared` | ketakutan, mundur | 1.05 loop | -0.55 |  |
| `angry` | marah, menghentak | 1.4 loop |  |  |
| `cheer` | bersorak lompat-lompat | 0.62 loop |  |  |
| `sad-walk` | jalan lesu | 1.53 loop | 0.55 |  |
| `tired` | kelelahan, ngos-ngosan | 1.3 loop |  |  |
| `beg` | memohon berlutut | 1.6 loop |  |  |

### man3d, ibadah (prayer)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `pray-hands` | berdoa menengadahkan tangan | 0.8 |  | also over sit-floor or sit-iftirasy |
| `takbir` | takbir lalu bersedekap | 1.9 |  |  |
| `ruku` | rukuk | 0.9 |  |  |
| `sujud` | sujud | 1.5 |  |  |
| `sit-iftirasy` | duduk di antara dua sujud, tahiyat | 1.4 |  |  |

### man3d, laga (fight and flight)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `guard` | pasang kuda-kuda | 0.7 loop |  |  |
| `punch` | memukul | 0.75 |  | hit at t = 0.3 |
| `kick` | menendang | 1.05 |  | hit at t = 0.45 |
| `dodge` | merunduk menghindar | 0.85 |  |  |
| `hit-back` | kena pukul, terhuyung | 1.2 |  |  |
| `hide` | jongkok melindungi kepala | 0.32 |  |  |
| `faint` | pingsan | 1.75 |  |  |
| `fallen-asymmetric` | roboh lalu tergeletak tidak simetris | 1.15 |  | hit from the front at t = 0; falls backwards (-z). Only the lying pose: start at t = 2. mirror with o.flip |
| `roll` | berguling ke depan | 1.45 |  |  |
| `land-hero` | mendarat ala pahlawan super | 2 |  | touches the ground at t = 0.45 |
| `blown-away` | terpental ke belakang | 1.6 |  | the blow hits at t = 0 |

### man3d, aneh (strange)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `sneak` | mengendap-endap | 1.84 loop | 0.5 |  |
| `crawl` | merangkak | 1.22 loop | 0.55 |  |
| `crawl-army` | merayap tiarap | 1.5 loop | 0.38 |  |
| `zombie` | jalan zombi | 1.7 loop | 0.5 |  |
| `robot` | gerakan robot patah-patah | 2.4 loop |  |  |
| `moonwalk` | moonwalk | 1 loop | -0.75 |  |
| `drunk` | jalan sempoyongan | 2.9 loop | 0.6 |  |
| `limp` | jalan pincang | 1.5 loop | 0.55 |  |
| `crab-walk` | jalan menyamping seperti kepiting | 0.8 loop |  |  |
| `spider-walk` | kayang berjalan | 1.1 loop | 0.45 |  |
| `frog-jump` | lompat kodok | 0.95 loop |  |  |
| `electrocuted` | kesetrum | 0.5 loop |  |  |
| `shiver` | menggigil kedinginan | 1 loop |  |  |
| `slip` | terpeleset | 1.5 |  | the foot slides away at t = 0.15 |
| `levitate` | melayang bersila | 4 loop |  |  |
| `fly` | terbang ala pahlawan super | 3 loop | 6 | height: y |
| `fall-sky` | jatuh dari langit meronta | 1.2 loop |  | height: y as a function of time |
| `swim` | berenang | 1.5 loop | 0.9 | y = height of the water surface |
| `puppet` | seperti boneka tali | 2.4 loop |  |  |
| `dragged` | diseret kakinya | 1 loop | -1.1 | something pulls the left foot, the body slides feet first |
| `matrix-dodge` | menghindar peluru ke belakang | 2.2 |  |  |
| `cartoon-run` | lari di tempat lalu melesat | 1.6 |  | legs spin for 1 s, then away |
| `tornado` | berputar seperti gasing | 0.5 loop |  |  |
| `sneeze` | bersin | 2 |  |  |

### man3d, panggung (dance and stage)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `dance-groove` | joget santai | 1.9 loop |  | about 126 beats per minute |
| `dance-disco` | joget disko | 1.9 loop |  |  |
| `dance-chicken` | joget ayam | 1 loop |  |  |
| `dance-floss` | joget floss | 0.9 loop |  |  |
| `spin` | berputar satu kali | 1.6 |  |  |
| `cartwheel` | meroda | 1.85 |  | moves 2.3 m to his left |
| `backflip` | salto ke belakang | 1.85 |  |  |
| `handstand-walk` | jalan dengan tangan | 1 loop | 0.3 |  |
| `headspin` | berputar di atas kepala | 0.9 loop |  |  |
| `air-guitar` | main gitar bohongan | 0.9 loop |  |  |
| `bow` | membungkuk hormat | 2.1 |  |  |

### man3d, tegang (thriller)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `hand-on-hair` | tangan memegang rambut, melirik | 4 loop |  | arriving nervous, relief on the phone |
| `zapped-back` | disetrum dari belakang, badan melenting | 0.5 loop |  | the stick touches the back: Noir.hold.baton for the other one; m.faceState("zapped"), m.hairUp(1, t) |
| `get-down` | berlutut dengan telapak ke depan, lalu tiarap | 3.1 |  | on the knees with both palms to the front from 0.9 to 1.7 s, flat on the ground at 3.1 s; go on with prone-fear |
| `prone-fear` | tiarap, kepala terangkat, gemetar | 2 loop |  | o.lift 0 to 1 = how high the head comes up (default 1); face to the lens |
| `prone-cheek` | tiarap, pipi di lantai, napas berat | 2.4 loop |  | face to his left; vfx-breath-dust before the mouth; o.flip = other side |
| `get-up-prone` | bangkit dari tiarap, tangan kanan menarik lakban | 2.25 |  | the hand is at the eyes from 1.5 to 1.9 s and pulls to the side: m.tape(false) at 1.95 s, then Props3.tapeBall3d in the right hand |
| `crawl-gap` | merayap lewat celah di bawah pintu | 1.6 loop | 0.3 | needs a gap of 0.5 m; the body moves forward, elbows out, fists on the ground |
| `laugh-collapse` | tertawa lega, lalu kaki lemas dan jatuh ke depan | 2.9 |  | laughs to 1.5 s with the left hand on the belly, right arm loose, knees on the ground at 2.15 s, flat at 2.9 s; go on with prone-fear or Noir.dragged |
| `punch-rage` | pukulan beruntun penuh amarah | 0.9 loop |  | hits at 0.18 s (right) and 0.63 s (left), 0.62 m in front; the other one plays stagger with the same t |
| `stagger` | terhuyung kena pukulan beruntun | 0.9 loop |  | blows arrive at 0.18 s and 0.63 s, same t as punch-rage of the other one |
| `sit-elbows-knees` | duduk, siku di lutut, tangan terkatup | 4 loop |  | needs seat 0.46 m high: Motion.play(man, "sit-elbows-knees", t, Motion.seat(bed, "edge")); prison bed, waiting room, guilt; o.head turns the head, o.nod bends it |
| `spread-sheet` | berjongkok satu lutut, membentangkan plastik | 2.4 loop |  | one knee on the ground, turned a little to the side (at.ry .7 to 1.1 from the lens); both hands lift the front edge and pull it apart: Props3.sheetEdge3d().hang(man) puts that edge into the fingers, asset.unroll(k) = the sheet on the floor |
| `hide-behind` | menyembunyikan sesuatu di balik punggung | 0.7 |  | turns the shoulders at 0.25 s, the hands are behind the back at 0.7 s; the thing hangs on rightHandGrip |

### bear3d, umum (everyday)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `stand` | berdiri | 4 loop |  |  |
| `walk` | jalan dua kaki | 1.55 loop | 1.1 |  |
| `all-fours` | berdiri empat kaki | 4 loop |  |  |
| `walk-fours` | jalan empat kaki | 1.5 loop | 1.2 |  |
| `stand-up` | bangkit dari empat kaki | 2 |  |  |
| `go-down` | turun ke empat kaki | 1.6 |  |  |
| `sniff` | mengendus tanah | 2.4 loop |  |  |
| `sit` | duduk | 1.2 |  |  |
| `sleep` | tidur | 5 loop |  |  |

### bear3d, laga (fight and flight)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `gallop` | lari mengejar | 0.6 loop | 6.5 |  |
| `roar` | mengaum | 2.6 |  |  |
| `rear-up` | berdiri tinggi mengancam | 2.3 |  |  |
| `swipe` | mencakar | 1.3 |  | hit at t = 0.55 |
| `slam` | menghantam tanah | 2.2 |  | hit at t = 0.95 |
| `bite` | menggigit | 1.2 |  | jaws close at t = 0.42 |
| `hurt` | kena serang, mundur | 1.1 |  |  |
| `fall` | roboh ke samping | 1.6 |  | hits the ground at t = 1.25 |

### bear3d, aneh (strange)
| id | Indonesian | seconds | speed m/s | notes |
|---|---|---|---|---|
| `dance` | joget | 1.9 loop |  |  |
| `wave` | melambaikan tangan | 1 loop |  |  |
| `scratch-back` | garuk punggung di pohon | 1.2 loop |  | needs tree trunk 0.95 m behind the feet |
| `sneak` | mengendap dua kaki | 2 loop | 0.7 |  |
<!-- end of tables -->
