// places3d.js - ready places for modern stories: room, furniture, lamp and light belong together. Built from the asset pack, so every piece can be moved, hidden or left out.
//   const P = Places3.build('police-office', { x, z, ry, set, without: ['plant'] });   once in build()
//   P.light(t, { at, power })      in drawFrame before World3.frame: the mood of the place, the lamp stands where its light comes from
//   P.lamps(t)                     in pre: small second lights (television, phone). P.off() at a cut to another place
//   P.cam('front')                 { pos, at, fov } of a view that works; P.cams = names. P.to([x, y, z]) = a point of the place in the world
//   P.spot('officer')              { x, z, ry } or a seat for Motion.play(man, 'sit-chair', t, P.spot('officer'))
//   P.part.lamp, P.part.room ...   the assets.  P.hide('front') hides a wall or a piece behind the lens, P.hide() shows everything
// Two places together: 'garage-interior' and 'garage-exterior' share one floor, the rolling door is one and the same: build('garage-exterior', { inside: true })
const Places3 = (() => {
const PI = Math.PI, K = () => Pack3;
const PLACES = {
  'garage-interior': { title: 'Garasi tua: lampu oranye, papan perkakas, lantai plastik', mood: 'garage-lamp', use: 'trap, workshop, evidence; the rolling door is part.shutter.lift(k)',
    make(A) { const P = K(), room = A('room', P.createRoomModern({ kind: 'garage', beams: 0 }), {}, true);
      A('shutter', P.createGarageShutter({ colors: { lightRay: '#9CC4FF' } }), { x: .7, z: 3.18, ry: PI }); A('lamp', P.createLampHanging({ kind: 'standing', head: 'shade', length: 1.5 }), { x: -1.9, z: -2.1, ry: .5 }); A('hanging', P.createLampHanging({ kind: 'hanging', length: .34, beam: 2.2 }), { x: 1.5, y: 2.8, z: -1.4 });
      A('chair', P.createChairFolding(), { x: -1.75, z: -1.35, ry: .7 }); A('pegboard', P.createPegboardTools({ width: 2.4 }), { x: .5, y: 1.62, z: -3.08 }); A('bench', P.createDeskOffice({ papers: false, colors: { envAccent: '#5B4E66', wood: '#6A5668' } }), { x: .6, z: -2.62 }); A('camera', P.createCameraTripod(), { x: 2.05, z: -1.75, ry: -.55 });
      A('sheet', P.createPlasticSheet({ width: 3.6, depth: 3.4 }), { x: .1, z: -.1 }); A('scratches', P.createVfxFloorScratches({ width: 3.2, depth: 3 }), { x: .1, y: .012, z: -.1 }); },
    glow: [['lamp', .16, '#FFB060'], ['hanging', .2, '#FFB060']], source: 'lamp', drop: [0, 0, .1], at: [0, 0, 0], reach: 3.4,
    cams: { wide: { pos: [1.2, 1.9, 3.3], at: [-.15, 1.12, -1.2], fov: 54, hide: ['wallFront', 'shutter'] }, door: { pos: [-.9, 1.55, -2.7], at: [.75, .95, 3], fov: 50, hide: ['wallBack', 'pegboard', 'bench', 'lamp', 'chair', 'hanging'], gap: .16 }, high: { pos: [2.2, 2.62, 2.5], at: [-.3, .5, -.6], fov: 50, hide: ['wallFront', 'ceiling', 'shutter'] } },
    spots: { middle: [.1, -.4, 0], lamp: [-.9, -1.3, .6], door: [.7, 2.4, PI], side: [2.3, 1.3, -PI / 2] } },
  'garage-exterior': { title: 'Depan garasi malam hari: tembok merah muda, jalan, rumah tetangga', mood: 'garage-night-street', use: 'arriving, running away, looking in; part.shutter.lift(k) lets the orange light out',
    make(A, o) { const P = K(), z0 = 3.42; if (o.inside) PLACES['garage-interior'].make((n, a, q, s) => n === 'shutter' ? null : A('in_' + n, a, q, s));
      A('ground', { group: ground([[-30, z0 - 8.5, 60, 26, '#5B6AA8', 'mortar']]) }); A('drive', { group: ground([[-.95, z0, 3.3, 6.2, '#8D90B8', 'mortar'], [-30, z0 + 6.3, 60, 5.4, '#3C4B86', 'mortar'], [-30, z0 + 11.8, 60, .9, '#7D88B4', 'mortar']], .004) });
      A('front', P.createBuildingGarageFront({ colors: { envPrimary: '#D8899C', envSecondary: '#7A6699' } }), { z: z0 }); A('shutter', P.createGarageShutter({ colors: { lightRay: '#FF9A4C' } }), { x: .7, z: z0 - .1 });
      for (const [i, x, l] of [[0, -8.3, 9], [1, 8.3, 9]]) A('fence' + i, P.createFenceWoodenPalisade({ length: l, height: 1.9, seed: i + 3, colors: { wood: '#46568E', woodAlt: '#3A4A80' } }), { x, z: z0 - .4 });
      A('tree', P.createTreeOak({ seed: 4, colors: { foliage: '#2E4A6E', foliageAlt: '#375A80', foliageDark: '#223A5E', bark: '#33406C' } }), { x: -6.3, z: z0 - 4.2 }); A('tree2', P.createTreePine({ seed: 7, colors: { foliage: '#2A4568', foliageAlt: '#33557A', foliageDark: '#203658', bark: '#33406C' } }), { x: 7.4, z: z0 - 5 });
      A('pole', P.createStreetUtilityPole({ cables: 14 }), { x: -4.9, z: z0 + 5.6 }); A('street', P.createStreetLamp({ colors: { windowGlow: '#FFEFC0' } }), { x: 4.4, z: z0 + 13.4, ry: PI }); A('car', P.createVehicleModernCar({ kind: 'coupe', doorway: true, colors: { envAccent: '#D2413C' } }), { x: -1.9, z: z0 + 8.6, ry: PI / 2 });
      for (const [i, x, s] of [[0, -9.5, 3], [1, 0, 5], [2, 9.5, 8]]) A('house' + i, P.createHouseSuburb({ seed: s, lit: .6 }), { x, z: z0 + 20, ry: PI }); },
    glow: [['street', .5, '#FFF2C8']], gap: 'shutter', at: [.7, 0, 4.2], reach: 7,
    cams: { front: { pos: [-.4, 1.62, 11.4], at: [1.25, 1.78, 3.4], fov: 50, gap: .34 }, door: { pos: [5.2, 1.66, 9.2], at: [2.0, 1.62, 3.4], fov: 46, gap: .1 }, into: { pos: [1.05, 1.62, 6.9], at: [.45, 1.18, -.6], fov: 46, gap: 1, inside: true }, street: { pos: [.2, 1.62, 3.2], at: [1.5, 1.95, 14], fov: 54, hide: ['front', 'shutter', 'fence0', 'fence1'] } },
    spots: { gate: [.7, 5.2, 0], side: [2.75, 4.3, PI], drive: [.4, 7.4, PI], car: [3.4, 8.6, -.35] } },
  'car-interior': { title: 'Di dalam mobil malam hari: lampu jalan, kabut, rumah jauh', mood: 'car-night', use: 'call, secret, escape; Motion.driveCar(man, P.part.car, t); the views look through the windscreen or from the seat beside', off: ['phone'],
    make(A) { const P = K(); A('ground', { group: ground([[-30, -40, 60, 64, '#54639E', 'mortar'], [-3.4, -40, 6.8, 64, '#36447C', 'mortar']]) }); A('car', P.createVehicleModernCar({ kind: 'coupe', doorway: true, colors: { envAccent: '#D2413C' } }));
      A('street', P.createStreetLamp({ colors: { windowGlow: '#FFEFC0' } }), { x: 3.5, z: -8.6, ry: PI }); A('pole', P.createStreetUtilityPole({ cables: 14 }), { x: -4.4, z: -12, ry: PI / 2 }); for (const [i, x, z, r, s] of [[0, 10.5, -13, -PI / 2, 5], [1, -11, -18, PI / 2, 3], [2, 11, -26, -PI / 2, 8]]) A('house' + i, P.createHouseSuburb({ seed: s, lit: .6 }), { x, z, ry: r });
      for (const [i, x, z] of [[0, -7.4, -6.5], [1, 8.6, -12], [2, -8.4, -16]]) A('tree' + i, P.createTreeOak({ seed: 11 + i, colors: { foliage: '#2E4A6E', foliageAlt: '#375A80', foliageDark: '#223A5E', bark: '#33406C' } }), { x, z }); },
    glow: [['street', .5, '#FFF2C8']], source: 'street', at: [1.4, 0, -5.4], reach: 6,
    cams: { front: { pos: [.06, 1.3, 2.75], at: [.36, 1.36, -.3], fov: 40 }, outside: { pos: [-3.2, 1.5, 5.0], at: [.5, 1.75, -1.6], fov: 50 }, beside: { pos: [-.72, 1.3, .78], at: [.42, 1.14, -.3], fov: 58 } },
    spots: { door: [1.6, .2, -PI / 2], behind: [-1.4, -3.4, .3] } },
  'police-office': { title: 'Kantor polisi: lampu meja, papan berkas, tirai', mood: 'police-desk', use: 'questioning, confession, evidence on the desk; officer and visitor sit face to face',
    make(A) { const P = K(); A('room', P.createRoomModern({ kind: 'office' }), {}, true); A('desk', P.createDeskOffice(), { z: -.55, ry: -PI / 2 }); A('lamp', P.createLampDesk({ colors: { cloth: '#FFD27A' } }), { x: .1, y: .74, z: -1.02, ry: -.5 }); A('chairOfficer', P.createChairOffice(), { x: .92, z: -.5, ry: -PI / 2 }); A('chairVisitor', P.createChairOffice({ seed: 3 }), { x: -.92, z: -.5, ry: PI / 2 });
      A('board', P.createBoardNotice(), { x: -.62, y: 1.72, z: -2.29 }); A('cabinet', P.createConcreteBlock({ width: .9, height: 1.15, depth: .42, colors: { stone: '#6B7CA8', stoneAlt: '#5B6B96' } }), { x: 2.0, z: -2.05 }); A('plant', P.createPlantPot({ seed: 2 }), { x: -2.12, z: -1.95 }); },
    glow: [['lamp', .2, '#FFC463']], source: 'lamp', drop: [0, .04, .03], at: [0, .3, -.3], reach: 3,
    cams: { side: { pos: [0, 1.42, 3.5], at: [0, 1.22, -.7], fov: 47 }, visitor: { pos: [1.5, 1.5, .5], at: [-1.0, 1.12, -.6], fov: 42, hide: ['chairOfficer'] }, wide: { pos: [2.1, 2.05, 3.3], at: [-.1, 1.05, -.8], fov: 50 } },
    seats: { officer: 'chairOfficer', visitor: 'chairVisitor' }, spots: { door: [-2.0, .9, PI / 2] } },
  'living-room-tv': { title: 'Ruang tamu senja: sofa, jendela besar, televisi', mood: 'sunset-tv-room', use: 'news on television, memory, ending; view tv looks from behind the sofa, view window looks at the person against the light',
    make(A) { const P = K(); A('room', P.createRoomModern({ kind: 'living', open: [] }), {}, true); A('sofa', P.createSofaTwoSeat({ colors: { cloth: '#6F74B4', clothAlt: '#585C9C' } }), { z: -.95 }); A('cabinet', P.createCabinetTv(), { z: 1.98, ry: PI }); A('tv', P.createScreenFlatTv({ width: 1.45 }), { y: .5, z: 1.98, ry: PI }); A('plant', P.createPlantPot({ height: 1.15 }), { x: 2.05, z: -1.75 }); A('plant2', P.createPlantPot({ height: .7, seed: 5 }), { x: -2.05, z: 1.85 });
      A('table', P.createCabinetTv({ width: 1.0, colors: { wood: '#8A5646' } }), { z: .28 }); A('floorlamp', P.createLampHanging({ kind: 'standing', head: 'shade', length: 1.55, on: false }), { x: -1.95, z: -1.65, ry: 2.2 }); },
    source: [0, 1.72, -2.9], at: [0, .6, -.4], reach: 3.4, glowTv: ['tv', 3.0, '#7FB2FF'],
    cams: { window: { pos: [.32, 1.12, 1.4], at: [.27, 1.14, -1.2], fov: 46, hide: ['wallFront', 'tv', 'cabinet', 'table'] }, tv: { pos: [-.1, 1.5, -2.2], at: [.0, .98, 1.9], fov: 46, hide: ['wallBack'], lamp: .5, dim: 1 }, wide: { pos: [2.1, 1.75, 1.95], at: [-.5, .85, -1.0], fov: 56, hide: ['wallFront', 'tv', 'cabinet'] } },
    seats: { left: ['sofa', 'seatLeft'], right: ['sofa', 'seatRight'], middle: ['sofa', 'seatAnchor'] }, spots: { tv: [0, 1.2, PI] } },
  'prison-cell': { title: 'Sel penjara: jeruji, ranjang besi, televisi tabung', mood: 'prison-window', use: 'punishment, loneliness, last scene; the camera may look through the bars, part.bars.slide(k) opens them',
    make(A) { const P = K(); A('room', P.createRoomModern({ kind: 'cell', holes: { back: [{ kind: 'window', x: .1, width: .72, height: .62, y: 1.78 }] } }), {}, true); A('bed', P.createBedIron(), { x: -.28, z: -1.12 }); A('block', P.createConcreteBlock(), { x: .82, z: -.36, ry: -.75 }); A('tv', P.createScreenCrtTv(), { x: .82, y: .6, z: -.36, ry: -.95 }); A('bars', P.createPrisonBars(), { z: 1.6 }); },
    source: [.1, 3.95, -3.4], at: [.1, 0, .4], reach: 2.6, glowTv: ['tv', 1.15, '#FF4A3A'],
    cams: { bars: { pos: [.1, 1.42, 4.3], at: [.0, 1.28, -.6], fov: 46 }, bed: { pos: [.75, 1.1, 1.5], at: [-.25, .95, -1.0], fov: 48, hide: ['bars'] }, side: { pos: [-1.35, 1.22, 1.5], at: [.35, .92, -.62], fov: 58, hide: ['bars'] } },
    seats: { bed: ['bed', 'edge'] }, spots: { door: [.6, 1.0, PI], middle: [0, -.1, .3] } },
};
// flat pieces of ground in different colours: [x, z, width, depth, colour, slot]
function ground(list, y = 0) { const g = new THREE.Group(); list.forEach(([x, z, w, d, c, slot], i) => { const kit = new Pack3.ToonKit({ colors: { [slot]: c } }), q = new THREE.PlaneGeometry(w, d, Math.ceil(w / 2), Math.ceil(d / 2)).rotateX(-PI / 2).translate(x + w / 2, y + i * .003, z + d / 2); q.deleteAttribute('uv'); g.add(kit.mesh(q, slot, 'ground' + i, { castShadow: false, inkGroup: y ? 'g' + i : 'none' })); }); g.userData.zDepthZone = 'stage'; return g; }
function build(name, o = {}) {
  const D = PLACES[name]; if (!D) throw Error(`Places3.build: "${name}" is not there (${Object.keys(PLACES).join(', ')})`); const Y = new V3(0, 1, 0), ry = o.ry || 0, part = {}, holders = {}, out = new Set(o.without || []), S = { name, part, holders, cams: Object.keys(D.cams) };
  S.to = p => { const v = new V3(p[0], p[1], p[2]).applyAxisAngle(Y, ry); return [v.x + (o.x || 0), v.y + (o.y || 0), v.z + (o.z || 0)]; };
  D.make((n, a, q = {}, solid) => { if (out.has(n) || !a) return null; const [x, y, z] = S.to([q.x || 0, q.y || 0, q.z || 0]); if (solid) { World3.solid(a); a.group.traverse(m => { if (m.isMesh && m.userData.colorSlot === 'windowGlow') m.layers.disable(1); }); } part[n] = a; holders[n] = World3.add(a, { x, y, z, ry: ry + (q.ry || 0), set: o.set }); return a; }, o);
  const glows = [...(D.glow || []), ...(o.inside ? PLACES['garage-interior'].glow.map(([n, ...r]) => ['in_' + n, ...r]) : [])].filter(([n]) => part[n]).map(([n, size, c]) => { const g = Pack3.createVfxGlow({ size, streak: 0, colors: { lightRay: c } }); World3.add(g, { z: 0, set: o.set }); return [g, part[n].sockets.light]; });
  const where = k => { const v = new V3(); if (typeof k === 'string') { const q = part[k].sockets.light; q.updateWorldMatrix(true, false); v.setFromMatrixPosition(q.matrixWorld); const d = new V3(...(D.drop || [0, 0, 0])).applyAxisAngle(Y, ry); return v.add(d).toArray(); } return S.to(k); };
  S.gap = 0; S.view = null; const pieces = n => part.room?.rig[n] ? [part.room.rig[n]] : part['in_room']?.rig[n] ? [part['in_room'].rig[n]] : holders[n] ? [holders[n]] : [];
  S.hide = (...list) => { for (const h of Object.values(holders)) h.visible = !o.set || h.visible; for (const r of [part.room, part.in_room]) if (r) for (const k in r.rig) r.rig[k].visible = true; for (const h of Object.values(holders)) h.visible = true; for (const n of list.flat()) for (const h of pieces(n)) h.visible = false; return S; };
  S.lift = k => { S.gap = k; part.shutter?.lift(k); return S; };
  S.cam = (n, over = {}) => { const c = D.cams[n]; if (!c) throw Error(`${name}: no view "${n}" (${S.cams.join(', ')})`); S.view = c; S.hide(c.hide || []); if (c.gap !== undefined) S.lift(c.gap); return { pos: S.to(c.pos), at: S.to(c.at), fov: c.fov, ...over }; };
  S.spot = n => { const e = (D.seats || {})[n]; if (e) { const [p, s] = Array.isArray(e) ? e : [e]; return Motion.seat(part[p], s); } const q = D.spots[n]; if (!q) throw Error(`${name}: no spot "${n}"`); const p = S.to([q[0], 0, q[1]]); return { x: p[0], z: p[2], ry: ry + q[2] }; };
  S.light = (t = 0, q = {}) => { if (S.view?.inside && part.in_lamp) { const I = PLACES['garage-interior']; World3.mood(I.mood, { at: S.to(I.at), ry, source: where('in_lamp'), shadowReach: 5, ...q }); return S; } const src = D.gap ? S.to([.7, .16 + .9 * S.gap, 2.6]) : where(D.source); World3.mood(D.mood, { at: S.to(D.at), ry, source: src, shadowReach: D.reach, power: D.gap ? .35 + .65 * Math.min(1, S.gap * 3) : S.view?.lamp ?? 1, ...q }); return S; };
  S.lamps = (t = 0) => { for (const [g, l] of glows) { l.updateWorldMatrix(true, false); g.group.position.setFromMatrixPosition(l.matrixWorld); } if (D.glowTv && part[D.glowTv[0]]) { const [n, r, c] = D.glowTv, q = part[n].sockets.screen; q.updateWorldMatrix(true, false); const p = new V3(0, 0, .35).applyMatrix4(q.matrixWorld); World3.lamp(3, p.toArray(), (S.screenOn === false ? 0 : r) * (1 + .05 * Math.sin(t * 13) + .04 * Math.sin(t * 7.1)), c); } return S; };
  S.off = () => { World3.lamp(3, null, 0); return S; };
  return S;
}
return { PLACES, build, ground };
})();
if (typeof Noir !== 'undefined') Noir.place = Places3.build;
