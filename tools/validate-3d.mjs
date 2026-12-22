// node tools/validate-3d.mjs [id ...]   -> builds every 3D asset of src/ and checks it against the contract. Exit code 1 if anything breaks a rule.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { nodePack, registryEntry, root } from './lib/pack3d.mjs';

const pack = await nodePack();
const registry = JSON.parse(readFileSync(path.join(root, 'registry.json'), 'utf8')).assets3d ?? [];
const only = process.argv.slice(2).filter((argument) => !argument.startsWith('--'));
const MAX_TRIANGLES = 100000;
const problems = [];
const rows = [];

const meshesOf = (group) => {
  const list = [];
  group.traverse((child) => child.isMesh && list.push(child));
  return list;
};
const isInside = (part, group) => {
  for (let node = part; node; node = node.parent) if (node === group) return true;
  return false;
};
/** Everything that can move: places of the parts, places of the copies, corners of sheets that change their shape. */
const numbers = (group) => {
  const out = [];
  group.traverse((child) => {
    out.push(...child.position.toArray(), ...child.quaternion.toArray(), ...child.scale.toArray(), child.visible ? 1 : 0);
    if (!child.isMesh || child.userData.isInk) return;
    if (child.isInstancedMesh) out.push(...child.instanceMatrix.array);
    out.push(...child.geometry.getAttribute('position').array.filter((_, i) => i % 5 === 0));
  });
  return out;
};
const pose = (group) => numbers(group).map((value) => value.toFixed(5)).join();

/** World positions of all vertices of the coloured, non-instanced meshes. */
function* vertices(group) {
  const point = new THREE.Vector3();
  for (const mesh of meshesOf(group)) {
    if (mesh.userData.isInk || mesh.isInstancedMesh) continue;
    const position = mesh.geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) yield point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
  }
}

/** The cut edges on the left and on the right must have the same outline, otherwise a seam shows. */
function seamProblem(group, tileWidth) {
  const cut = { left: new Set(), right: new Set() };
  for (const point of vertices(group)) {
    const key = `${point.y.toFixed(2)}|${point.z.toFixed(2)}`.replace(/-0\.00/g, '0.00');
    if (Math.abs(point.x + tileWidth / 2) < 1e-4) cut.left.add(key);
    if (Math.abs(point.x - tileWidth / 2) < 1e-4) cut.right.add(key);
  }
  if (!cut.left.size) return 'nothing reaches the tile border';
  const missing = [...cut.left].filter((key) => !cut.right.has(key)).length + [...cut.right].filter((key) => !cut.left.has(key)).length;
  return missing ? `${missing} border points differ between left and right` : null;
}

/** Share of the strip whose walking surface lies at exactly y = 0. */
function surfaceShare(group, box) {
  const ray = new THREE.Raycaster();
  const targets = meshesOf(group).filter((mesh) => !mesh.userData.isInk);
  let flat = 0;
  const total = 200;
  for (let i = 0; i < total; i++) {
    const half = Math.min(7, (box.max.x - box.min.x) / 2 - 0.4);
    const x = -half + ((i * 0.618034) % 1) * half * 2;
    const z = box.min.z + 0.2 + ((i + 0.5) / total) * (box.max.z - box.min.z - 0.4);
    ray.set(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0));
    if (ray.intersectObjects(targets, false).some((hit) => Math.abs(hit.point.y) < 1e-4)) flat++;
  }
  return flat / total;
}

for (const entry of pack.catalog) {
  const asset = entry.create();
  const { group, rig, meta } = asset;
  if (only.length && !only.includes(meta.id)) continue;
  const fail = (message) => problems.push(`${meta.id}: ${message}`);
  const meshes = meshesOf(group);
  group.updateMatrixWorld(true);

  // colour slots, two-tone toon material, ink
  for (const mesh of meshes) {
    const slot = mesh.userData.colorSlot;
    if (!slot) fail(`mesh "${mesh.name}" has no userData.colorSlot`);
    else if (!(slot in pack.DAY_PALETTE)) fail(`mesh "${mesh.name}": unknown colour slot "${slot}"`);
    if (!mesh.name) fail('a mesh has no name');
    if (mesh.userData.isInk) {
      if (`#${mesh.material.color.getHexString(THREE.LinearSRGBColorSpace)}`.toUpperCase() !== '#141414' && `#${mesh.material.color.getHexString()}`.toUpperCase() !== '#141414') fail(`ink of "${mesh.name}" is not #141414`);
    } else {
      const map = mesh.material.gradientMap;
      if (mesh.userData.isLight) {
        // light in the air has no surface: it only adds itself to the picture
        if (mesh.material.blending !== THREE.AdditiveBlending || mesh.material.depthWrite || !mesh.geometry.getAttribute('color')) fail(`light "${mesh.name}" must use AdditiveBlending, no depthWrite and vertex colours`);
      } else if (!mesh.material.isMeshToonMaterial) fail(`mesh "${mesh.name}" is not MeshToonMaterial`);
      else if (!map?.isDataTexture || map.minFilter !== THREE.NearestFilter || map.magFilter !== THREE.NearestFilter) fail(`mesh "${mesh.name}": gradient map must be a DataTexture with NearestFilter`);
      else if (new Set(map.image.data).size !== 2) fail(`mesh "${mesh.name}": gradient map must have exactly two bands`);
    }
    if (mesh.geometry.getAttribute('position').array.some((value) => !Number.isFinite(value))) fail(`mesh "${mesh.name}" has broken numbers`);
  }
  const hulls = meshes.filter((mesh) => mesh.userData.isInk && mesh.material.side === THREE.BackSide);
  // light, drops and lightning are drawn without a line on purpose (inkGroup 'none'); whatever has a body needs one
  const bodies = meshes.some((mesh) => !mesh.userData.isInk && !mesh.userData.isLight && mesh.userData.inkGroup !== 'none');
  if (bodies && !meshes.some((mesh) => mesh.userData.isInk)) fail('no ink at all');
  if (bodies && meta.groundContact !== 'surface' && !hulls.length) fail('no ink hull (BackSide)');

  // rig
  const keys = Object.keys(rig);
  if (!keys.length) fail('rig is empty');
  for (const key of keys) {
    if (rig[key].name !== key) fail(`rig.${key} is named "${rig[key].name}"`);
    if (!isInside(rig[key], group)) fail(`rig.${key} is not inside group`);
  }
  if (meta.id.startsWith('tree-')) {
    if (rig.canopy?.parent !== rig.trunk) fail('rig.canopy must hang in rig.trunk');
    if (!(rig.canopy?.position.y > 0.8)) fail('pivot of rig.canopy must sit at the first branches');
  }

  // ground and size
  const box = pack.measure(group);
  const size = box.getSize(new THREE.Vector3());
  if (meta.groundContact === 'base' && Math.abs(box.min.y) > 0.002) fail(`lowest point is y = ${box.min.y.toFixed(3)}, must be 0`);
  if (meta.groundContact === 'waterline' && !(box.min.y < -0.05 && box.max.y > 0.05)) fail('y = 0 must be the water: part of the hull below it, part above');
  if (meta.groundContact === 'surface') {
    const share = surfaceShare(group, box);
    const top = pack.measure(rig.surface ?? group).max.y;
    if (rig.surface && Math.abs(top) > 0.01) fail(`highest point of rig.surface is y = ${top.toFixed(3)}, must be 0`);
    if (share < 0.5) fail(`only ${Math.round(share * 100)} % of the surface lies at y = 0`);
  }
  for (const [axis, key] of [['x', 'width'], ['y', 'height'], ['z', 'depth']]) if (Math.abs(size[axis] - meta.boundingSize[key]) > 0.01) fail(`boundingSize.${key} is wrong`);
  if (Math.abs(meta.relativeScale - size.y / pack.HUMAN_HEIGHT) > 0.01) fail('relativeScale is wrong');
  if (!pack.ZONE_ORDER.includes(meta.zDepthZone)) fail(`unknown zone "${meta.zDepthZone}"`);

  // tiles
  if (meta.isTileable) {
    const seam = seamProblem(group, meta.tileWidth);
    if (seam) fail(`seam: ${seam}`);
  } else if (meta.tileWidth) fail('tileWidth on an asset that is not tileable');

  // motion: the picture may depend on elapsed only, because frames are rendered out of order
  if (asset.update) {
    const rest = pose(group);
    asset.update(1 / 24, 3.37);
    const first = pose(group);
    asset.update(1 / 24, 11.2);
    asset.update(0.5, 3.37);
    if (pose(group) !== first) fail('update() does not give the same picture for the same elapsed time');
    if (first === rest) fail('update() moves nothing');
    // effects run in a loop: after meta.loop seconds the picture is the same again
    if (meta.category === 'vfx') {
      if (!(meta.loop > 0)) fail('meta.loop is missing');
      for (const time of [0.13, 1.7]) {
        asset.update(1 / 24, time);
        const before = numbers(group);
        asset.update(1 / 24, time + meta.loop);
        const off = numbers(group).reduce((most, value, i) => Math.max(most, Math.abs(value - before[i])), 0);
        if (off > 0.002) fail(`the loop does not close: ${off.toFixed(3)} difference after ${meta.loop} s`);
      }
    }
  }

  // same seed = same drawing, other seed = other drawing
  const shape = (options) => meshesOf(entry.create(options).group).map((mesh) => mesh.geometry.getAttribute('position').array.reduce((sum, value, i) => sum + value * ((i % 7) + 1), 0).toFixed(3)).join();
  if (shape({ seed: 5 }) !== shape({ seed: 5 })) fail('the same seed gives different shapes');
  if (shape({ seed: 5 }) === shape({ seed: 6 })) fail('seed changes nothing');

  // colour themes: new colours, same geometry
  const scene = new THREE.Scene();
  scene.add(group);
  const geometries = meshes.map((mesh) => mesh.geometry.uuid).join();
  const looks = Object.keys(pack.THEMES).map((name) => {
    const applied = pack.applySceneTheme(scene, name);
    if (!applied.key.isDirectionalLight || !applied.rim.isDirectionalLight || !scene.fog) fail(`theme ${name}: key light, rim light or fog missing`);
    return meshes.filter((mesh) => !mesh.userData.isInk).map((mesh) => mesh.material.color.getHexString()).join();
  });
  if (new Set(looks).size !== looks.length) fail('two themes give the same colours');
  if (meshes.map((mesh) => mesh.geometry.uuid).join() !== geometries) fail('a theme rebuilt the geometry');

  // registry
  const saved = registry.find((item) => item.id === meta.id);
  if (!saved) fail('not in registry.json, run: node tools/build-assets.mjs --registry');
  else if (JSON.stringify(saved) !== JSON.stringify(registryEntry(entry, asset))) fail('registry.json is out of date, run: node tools/build-assets.mjs --registry');

  const triangles = Math.round(meshes.reduce((sum, mesh) => sum + ((mesh.geometry.index?.count ?? mesh.geometry.getAttribute('position').count) / 3) * (mesh.isInstancedMesh ? mesh.count : 1), 0));
  if (triangles > MAX_TRIANGLES) fail(`${triangles} triangles, limit is ${MAX_TRIANGLES}`);
  rows.push({ id: meta.id, zone: meta.zDepthZone, size: `${meta.boundingSize.width} x ${meta.boundingSize.height} x ${meta.boundingSize.depth}`, tile: meta.tileWidth ?? '', triangles, meshes: meshes.length });
}
for (const item of registry) if (!pack.catalog.some((entry) => entry.factory === item.factory)) problems.push(`${item.id}: in registry.json but not in the catalog of src/`);

if (process.argv.includes('--table') || only.length) console.table(rows);
console.log(problems.length ? `${problems.join('\n')}\n${problems.length} problem(s) in ${rows.length} 3D assets` : `ok: ${rows.length} 3D assets follow the contract`);
process.exit(problems.length ? 1 : 0);
