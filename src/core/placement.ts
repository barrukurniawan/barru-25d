import * as THREE from 'three';
import type { AssetInstance, ZDepthZone } from './types';

/**
 * Where every zone lives on the Z axis, in metres. The camera stands at about z = 9 and looks towards -Z.
 * `at` is the usual place of an asset's origin, `from` / `to` the range that still looks right.
 */
export const DEPTH_ZONES: Record<ZDepthZone, { from: number; to: number; at: number }> = {
  sky: { from: -260, to: -170, at: -210 },
  'far-bg': { from: -160, to: -80, at: -115 },
  'mid-bg': { from: -70, to: -16, at: -42 },
  stage: { from: -14, to: 2.5, at: 0 },
  foreground: { from: 3, to: 6.5, at: 4.6 },
  overlay: { from: 7, to: 8.6, at: 8 },
};

/** Painter's order, back to front. */
export const ZONE_ORDER: ZDepthZone[] = ['sky', 'far-bg', 'mid-bg', 'stage', 'foreground', 'overlay'];

/** Narrow lens of the comic look: 28 to 32 degrees, measured from bottom to top of the picture. */
export const COMIC_FOV = { min: 28, default: 30, max: 32 };

/** Puts an asset into its zone. y stays 0, so whatever stands on the ground keeps standing on it. */
export function placeInZone<T extends AssetInstance>(asset: T, x = 0, z?: number, y = 0): T {
  asset.group.position.set(x, y, z ?? DEPTH_ZONES[asset.meta.zDepthZone].at);
  return asset;
}

/** clone() copies the list of places of an InstancedMesh; the twins use the same list, so one update() moves them all. */
function shareInstances(from: THREE.Object3D, to: THREE.Object3D): void {
  if (from instanceof THREE.InstancedMesh && to instanceof THREE.InstancedMesh) to.instanceMatrix = from.instanceMatrix;
  from.children.forEach((child, i) => shareInstances(child, to.children[i]));
}

/**
 * Row of copies of a tileable asset, joined along X and centred on x = 0. Copies share geometry and materials.
 * The middle tile is the asset itself, so its rig and update() stay valid; the copies follow it.
 */
export function tileAlongX(asset: AssetInstance, count: number): { group: THREE.Group; update: (delta: number, elapsed: number) => void } {
  const { isTileable, tileWidth, id } = asset.meta;
  if (!isTileable || !tileWidth) throw new Error(`${id} is not tileable`);
  const row = new THREE.Group();
  row.name = `${id}-row`;
  row.userData.zDepthZone = asset.meta.zDepthZone;
  const middle = Math.floor(count / 2);
  const parts = Object.values(asset.rig);
  const followers: { from: THREE.Object3D; to: THREE.Object3D }[] = [];
  for (let i = 0; i < count; i++) {
    const tile = i === middle ? asset.group : asset.group.clone(true);
    tile.position.x = (i - (count - 1) / 2) * tileWidth;
    row.add(tile);
    if (i === middle) continue;
    shareInstances(asset.group, tile);
    for (const part of parts) {
      const twin = tile.getObjectByName(part.name);
      if (twin) followers.push({ from: part, to: twin });
    }
  }
  return {
    group: row,
    update: (delta, elapsed) => {
      asset.update?.(delta, elapsed);
      for (const { from, to } of followers) {
        to.position.copy(from.position);
        to.quaternion.copy(from.quaternion);
        to.scale.copy(from.scale);
      }
    },
  };
}
