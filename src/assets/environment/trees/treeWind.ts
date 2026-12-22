import type * as THREE from 'three';

/** Every tree has the same two moving parts. canopy is a child of trunk, so it follows when the trunk bends. */
export type TreeRig = { trunk: THREE.Group; canopy: THREE.Group };

export interface SwayStyle {
  /** 0 = still, 1 = breeze, 3 = storm */
  wind: number;
  /** shifts the rhythm, so that two trees never move together */
  phase: number;
  /** largest lean in radians at wind 1 */
  trunk: number;
  canopy: number;
  /** seconds for one swing */
  period: number;
}

/** Wind from the left: a steady lean plus two slow waves that never line up. Depends on elapsed only. */
export function sway(rig: TreeRig, style: SwayStyle): (delta: number, elapsed: number) => void {
  const rest = { trunk: rig.trunk.rotation.clone(), canopy: rig.canopy.rotation.clone() };
  return (_delta, elapsed) => {
    const speed = ((Math.PI * 2) / style.period) * (0.8 + style.wind * 0.2);
    const t = elapsed * speed + style.phase * 1.9;
    const wave = Math.sin(t) * 0.7 + Math.sin(t * 2.3 + 1) * 0.3;
    const lean = -style.wind * 0.35;
    rig.trunk.rotation.z = rest.trunk.z + (lean + wave) * style.trunk * style.wind;
    rig.canopy.rotation.z = rest.canopy.z + (lean + Math.sin(t - 0.7) * 0.75 + Math.sin(t * 2.7) * 0.25) * style.canopy * style.wind;
    rig.canopy.rotation.x = rest.canopy.x + Math.sin(t * 0.8 + 2) * style.canopy * 0.45 * style.wind;
  };
}
