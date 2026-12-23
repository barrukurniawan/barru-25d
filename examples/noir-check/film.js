// Test scene for thrillers in thick ink: stun baton from behind, fight for the pistol, dragged by the feet, getting into a car, a hand on a shoulder, news on television, prison. Copy the shot you need.
//   node engine/render.mjs examples/noir-check stills 0.6,1.6,2.9,4,5.2,6,7.3,8.4,10,12,14 ; node engine/render.mjs examples/noir-check video
const INK = '#141414', DURATION = 15, S = {}, M = {}, CUT = [2.2, 4.2, 6.2, 9, 11, 13], ZAP = 1.1; let gun, bat, arc, spark, phone, news, series;
async function build() {
  World3.init({ theme: 'night', shadowReach: 6, near: .02 });
  for (const id of ['garage-interior', 'garage-exterior', 'police-office', 'living-room-tv', 'prison-cell']) S[id] = Places3.build(id, { set: id });
  for (const [k, id] of [['korban', 'korban-jaket-kuning'], ['pelaku', 'pria-bertopeng'], ['tahanan', 'pria-penjara'], ['kedua', 'korban-kacamata'], ['sahabat', 'sahabat-tracksuit'], ['polisi', 'polisi-kekar'], ['jangkung', 'polisi-jangkung']]) World3.add(M[k] = toon3d(id));
  World3.add(gun = Props3.toyPistol3d({ look: 'steel', s: 1.32 })); World3.add(bat = Props3.stunBaton3d({ warn: ['#2B3A78', '#1C2650'], s: 1.05, long: .3, spark: .0042 })); World3.add(arc = Props3.arc3d({ n: 4, w: .0085 })); World3.add(spark = Pack3.createVfxGlow({ size: .19, streak: 1, flicker: .3, colors: { lightRay: '#2F7DFF' } }), { z: 0 }); World3.add(phone = Props3.flipPhone3d({ s: 1.45, draw: Screens.call({ name: 'Raka' }) }));
  news = Props3.screenOn(S['living-room-tv'].part.tv, Screens.news({})); series = Props3.screenOn(S['prison-cell'].part.tv, Screens.series());
}
const PLACE = ['garage-interior', 'garage-interior', 'garage-interior', 'garage-exterior', 'police-office', 'living-room-tv', 'prison-cell'], on = (...l) => { for (const k of l) M[k].on = true; };
const SHOT = [
  // 1. somebody stands behind him; at ZAP the stick touches the back
  t => { const { korban: a, pelaku: b } = M, k = t > ZAP ? 1 : 0; on('korban', 'pelaku'); bat.on = true; if (k) Motion.play(a, 'zapped-back', t, { x: 0, z: 0, ry: .35 }); else Motion.play(a, 'hand-on-hair', t, { x: 0, z: 0, ry: .35 }); a.faceState(k ? 'zapped' : 'worried', t); a.hairUp(k, t);
    b.mask(true); Noir.hold.baton(b, bat, t, { x: -.42, z: -.98, ry: .42 }, { k, tip: [lerp(-.04, .1, smooth((t - .7) / .35)), lerp(-.42, .1, smooth((t - .7) / .35)), 1], off: [.02, lerp(0, .27, smooth((t - .7) / .35)), lerp(0, .3, smooth((t - .8) / .3))] }); if (k) { const p = bat.socketAt('tip').p; arc.on = true; spark.power = .8; spark.group.position.copy(p); arc.fire(p, a.carry('chest', [.27, 1.5, -.2]), t, 1); }
    return { pos: [2.75, 1.4, .75], at: [-.15, 1.15, -.4], fov: 42 }; },
  // 2. four hands on one pistol, he tears it away
  t => { on('korban', 'pelaku'); gun.on = true; M.pelaku.mask(true); M.korban.faceState('pain', t); Noir.wrestle(M.korban, M.pelaku, gun, t, { x: 0, z: 0, ry: .2 }, { win: 1.4 }); return { pos: [.2, 1.35, 2.7], at: [0, 1.15, 0], fov: 44 }; },
  // 3. dragged by the feet
  t => { on('korban', 'pelaku'); M.pelaku.mask(true); M.korban.faceState('shock', t); Noir.dragged(M.korban, M.pelaku, t, { x: .15, z: .75, ry: .3 }); return { pos: [2.2, 1.2, 2.5], at: [-.1, .55, -.2], fov: 50 }; },
  // 4. into the car
  t => { on('korban'); M.korban.faceState('fear', t); const { x, z } = S['garage-exterior'].holders.car.position; Noir.enterCar(M.korban, S['garage-exterior'].part.car, t); return { pos: [x - 1.9, 1.75, z - 4.3], at: [x + .15, .85, z - .5], fov: 50 }; },
  // 5. a hand on the shoulder of somebody who sits
  t => { on('sahabat', 'polisi', 'jangkung'); const P = S['police-office'], a = M.sahabat, s = P.spot('visitor'), ry = s.ry || 0, at = { x: s.x - Math.sin(ry) * .5 + Math.cos(ry) * .34, z: s.z - Math.cos(ry) * .5 - Math.sin(ry) * .34, ry }; Motion.play(a, 'sit-chair', 3 + t, s); a.faceState('crying', t); Motion.play(M.jangkung, 'sit-chair', 3.4 + t, P.spot('officer')); M.jangkung.faceState('shock', t);
    Noir.touch(M.polisi, 'R', a, 'chest', [.17 * a.plan.b.h / 1.75, a.plan.b.neck - .055, .01], { at, off: [0, .02, 0], P: Noir.grabPose(M.polisi, t, at, { grip: [.4, .42], dR: [.2, -.5, 1, .1, -1, -.5, 1] }) }); M.polisi.faceState('flat', t); return P.cam('visitor'); },
  // 6. the news
  t => { on('kedua'); const P = S['living-room-tv']; Motion.play(M.kedua, 'sit-chair', 3 + t, P.spot('middle')); M.kedua.faceState('shock', t); return P.cam('tv'); },
  // 7. prison
  t => { on('tahanan'); const P = S['prison-cell']; Motion.play(M.tahanan, 'sit-elbows-knees', t, P.spot('bed')); M.tahanan.faceState('flat', t); return P.cam('bars'); },
];
function drawFrame(t) {
  const n = CUT.filter(c => t >= c).length, u = t - (n ? CUT[n - 1] : 0), P = S[PLACE[n]]; World3.show(PLACE[n]); for (const q of Object.values(S)) if (q !== P) q.off(); P.cam(n === 3 ? 'front' : P.cams[0]); P.light(t);
  World3.frame(t, tt => { for (const m of Object.values(M)) { m.on = false; m.tape?.(false); m.hairUp?.(0, 0); } gun.on = bat.on = arc.on = phone.on = false; spark.power = 0; return { bg: 5, fg: 4, ...SHOT[n](Math.max(0, tt - (n ? CUT[n - 1] : 0))) }; }, { cuts: CUT, pre: tt => { P.lamps(tt); news.set(tt); series.set(tt); } });
}
