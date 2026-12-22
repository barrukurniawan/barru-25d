// Starter film: copy this folder, then change place, time of day, movements, camera and captions.
const INK = '#141414', DURATION = 6;                         // ink colour, length in seconds
let man, acting;

// 1. BUILD: runs once. Put the place and the characters into the world (metres, y = 0 is the ground).
async function build() {
  World3.init({ theme: 'sunset', shadowReach: 15, focus: [0, 0, -3] });          // day, sunset, night, dramaticDark
  World3.floor('grass', { alt: 'grassAlt' });
  World3.add(Pack3.tileAlongX(Pack3.createGroundGrass({ depth: 50 }), 5), { z: -14 });
  World3.add(Pack3.tileAlongX(Pack3.createHillsRollingMid(), 3));
  World3.add(Pack3.tileAlongX(Pack3.createMountainsRidgeFar(), 3));
  World3.add(Pack3.createHouseMedievalCottage({ doorOpen: .6 }), { x: -2.2, z: -6 });
  World3.add(Pack3.createTreeOak({ seed: 2 }), { x: 4.6, z: -9 });
  World3.add(Pack3.createCloudPuffy(), { x: 14, y: 60 });

  man = man3d({ clean: true, hairStyle: 'short', beardStyle: 'short' });
  World3.add(man);
  // 2. ACTING: movements by name, one after the other (all names: references/motions.md)
  acting = Motion.track(man, [['walk', { to: [1, .6] }], ['wave', { face: 0, for: 3 }]], { x: -2.4, z: .6, ry: Math.PI / 2 });
}

// 3. CAMERA: keys [second, { position, look-at point, lens angle }]
const cam = camKeys([
  [0, { pos: [-3.4, 1.5, 14], at: [-2, 2.3, 0], fov: 30 }],
  [3.5, { pos: [1.4, 1.6, 10], at: [1, 1.6, 0], fov: 30 }],
  [6, { pos: [1.2, 1.6, 7], at: [1, 1.35, 0], fov: 30 }],
]);

// 4. DRAW: called for every frame. The picture may depend on t only, never on the frame before.
function drawFrame(t) {
  World3.frame(t, cam, { samples: 3, bg: 4, fg: 12, pre: tt => acting.pose(tt) });
  caption(Stage.g, window.CHUNKS, t);                        // texts from build/captions.json
}
