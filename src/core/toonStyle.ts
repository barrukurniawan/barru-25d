import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { DAY_PALETTE, HUMAN_HEIGHT, INK } from './palette';
import { surfaceUv } from './shapes';
import type { AssetMeta, AssetRig, ColorSlot, CommonOptions } from './types';

/*
 * The look: two flat tones with a hard border, a dark ink hull round every shape and ink on the sharp edges.
 *
 * How the two tones are made: the gradient map below only knows "off" and "on". The part of a mesh that faces the
 * key light gets key + ambient, the rest gets ambient only. src/core/themes.ts chooses both lights so that
 * key + ambient = the palette colour exactly and ambient = the shadow tint of the theme.
 */

const BAND_TEXELS = 32;
const gradientCache = new Map<number, THREE.DataTexture>();

/**
 * Two-band gradient map with a hard border.
 * @param border angle term N.L where light turns into shadow: 0 = half of a ball is lit, 0.2 = a little less
 */
export function getToonGradient(border = 0.16): THREE.DataTexture {
  const key = Math.round(border * 100);
  const cached = gradientCache.get(key);
  if (cached) return cached;
  const data = new Uint8Array(BAND_TEXELS);
  const firstLit = Math.round((border * 0.5 + 0.5) * BAND_TEXELS);
  for (let i = 0; i < BAND_TEXELS; i++) data[i] = i >= firstLit ? 255 : 0;
  const texture = new THREE.DataTexture(data, BAND_TEXELS, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  gradientCache.set(key, texture);
  return texture;
}

/** Drawn surface: a few flat brush marks inside the two tones. engine/world3d.js paints them; plain three.js shows the flat colour. */
export type PaintKind = 'plain' | 'wood' | 'bark' | 'stone' | 'plaster' | 'roof' | 'grass' | 'earth' | 'snow' | 'leaf' | 'cloth' | 'water';

/** What a colour slot looks like when a mesh does not say it. */
const SLOT_PAINT: Partial<Record<ColorSlot, PaintKind>> = {
  bark: 'bark', deadwood: 'bark', wood: 'wood', woodAlt: 'wood',
  stone: 'stone', stoneAlt: 'stone', rock: 'stone', ridgeFar: 'stone', ridgeNear: 'stone',
  envPrimary: 'plaster', roof: 'roof', roofAlt: 'roof', cloth: 'cloth', envAccent: 'cloth',
  grass: 'grass', hillFar: 'grass', hillNear: 'grass', soil: 'earth', snow: 'snow',
  foliage: 'leaf', foliageAlt: 'leaf', foliageDark: 'leaf',
};

export interface MeshStyle {
  /** drawn surface, default by colour slot */
  paint?: PaintKind;
  /** second colour of the brush marks, for example dry grass between green */
  paintAlt?: ColorSlot;
  /** meshes of one asset with the same group are one body for the ink: no line between them. Decals join 'surface' by themselves; 'none' = no line at all */
  inkGroup?: string;
  /** jump in depth, in metres, that already gets a line inside one mesh; default 0.06 */
  inkDepth?: number;
  /** instances: all copies are one body, only the outer edge gets a line (dust, foam). Default: a thin line round every copy */
  oneBody?: boolean;
  /** angle between light and surface where the dark side begins, default 0.1; -0.5 = almost everything is lit. Only engine/world3d.js */
  shadeFrom?: number;
  /** true = ink on every hard corner. Default: when edgeInk is set */
  hardEdges?: boolean;
  /** width of the ink hull in metres; 0 or undefined = no hull */
  outline?: number;
  /** width in metres of ink on sharp edges (THREE.EdgesGeometry); 0 or undefined = none */
  edgeInk?: number;
  /** smallest angle in degrees that counts as a sharp edge */
  edgeAngle?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** false = no coloured light from behind on its edges: fire, walls of a room, thin cloth */
  rim?: boolean;
  /** false for things that stand in front of the haze, such as clouds */
  fog?: boolean;
  /** 'double' for open sheets */
  side?: 'front' | 'double';
  /** pulls coplanar details in front of the surface they lie on; 1, 2, 3 ... */
  decal?: number;
  /** drawn over everything that stands in front of it, a higher number later: balloons, speed lines */
  onTop?: number;
}

/** Outline width for an object of this size: 0.4 % of its largest side, never thinner than 5 mm. */
export function outlineWidth(size: number): number {
  return Math.max(0.005, size * 0.004);
}

/** Builds the meshes of one asset and shares one material per colour slot between them. */
export class ToonKit {
  /** false = no hulls are built, because the renderer draws the ink itself (engine/world3d.js) */
  static hulls = true;
  private readonly materials = new Map<string, THREE.Material>();
  private readonly colors: Partial<Record<ColorSlot, string>>;
  private readonly ink: boolean;

  constructor(options: CommonOptions = {}) {
    this.colors = options.colors ?? {};
    this.ink = options.ink ?? true;
  }

  material(slot: ColorSlot, style: MeshStyle = {}): THREE.MeshToonMaterial {
    const key = [slot, style.fog === false ? 'clear' : 'fog', style.side ?? 'front', style.decal ?? 0, style.onTop ? 'top' : ''].join('|');
    const cached = this.materials.get(key);
    if (cached) return cached as THREE.MeshToonMaterial;
    const material = new THREE.MeshToonMaterial({
      color: this.colors[slot] ?? DAY_PALETTE[slot],
      gradientMap: getToonGradient(),
      side: style.side === 'double' ? THREE.DoubleSide : THREE.FrontSide,
      fog: style.fog ?? true,
    });
    material.toneMapped = false;
    material.name = slot;
    if (style.decal) {
      material.polygonOffset = true;
      material.polygonOffsetFactor = -style.decal;
      material.polygonOffsetUnits = -style.decal * 2;
    }
    if (style.onTop) material.depthTest = false;
    if (this.colors[slot]) material.userData.ownColor = this.colors[slot];
    this.materials.set(key, material);
    return material;
  }

  private inkMaterial(side: THREE.Side, fog: boolean, onTop = false): THREE.MeshBasicMaterial {
    const key = `ink|${side}|${fog}|${onTop}`;
    const cached = this.materials.get(key);
    if (cached) return cached as THREE.MeshBasicMaterial;
    const material = new THREE.MeshBasicMaterial({ color: INK, side, fog });
    material.toneMapped = false;
    material.name = 'ink';
    material.depthTest = !onTop;
    this.materials.set(key, material);
    return material;
  }

  /** Toon mesh with its colour slot, plus ink hull and edge ink when asked for. */
  mesh(geometry: THREE.BufferGeometry, slot: ColorSlot, name: string, style: MeshStyle = {}): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, this.material(slot, style));
    mesh.name = name;
    dress(mesh, slot, style);
    mesh.castShadow = style.castShadow ?? true;
    mesh.receiveShadow = style.receiveShadow ?? true;
    if (style.onTop) mesh.renderOrder = style.onTop;
    if (this.ink && ToonKit.hulls && style.outline) {
      const hull = this.hull(geometry, style.outline, `${name}Outline`, style.fog ?? true, Boolean(style.onTop));
      if (style.onTop) hull.renderOrder = style.onTop - 0.5;
      mesh.add(hull);
    }
    if (this.ink && ToonKit.hulls && style.edgeInk) {
      const lines = edgeInkGeometry(geometry, style.edgeInk, style.edgeAngle ?? 28);
      if (lines) mesh.add(this.line(lines, `${name}Edges`, style.fog ?? true));
    }
    return mesh;
  }

  /** Many copies of one small shape in one draw call. */
  instances(
    geometry: THREE.BufferGeometry,
    slot: ColorSlot,
    name: string,
    matrices: THREE.Matrix4[],
    style: MeshStyle = {},
  ): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geometry, this.material(slot, style), matrices.length);
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.name = name;
    dress(mesh, slot, style);
    mesh.castShadow = style.castShadow ?? false;
    mesh.receiveShadow = style.receiveShadow ?? true;
    if (this.ink && ToonKit.hulls && style.outline) {
      // the outline copies share the places of the figures, so update() has to move them only once
      const hull = new THREE.InstancedMesh(hullGeometry(geometry, style.outline), this.inkMaterial(THREE.BackSide, style.fog ?? true), matrices.length);
      hull.instanceMatrix = mesh.instanceMatrix;
      hull.computeBoundingSphere();
      hull.name = `${name}Outline`;
      markInk(hull);
      mesh.add(hull);
    }
    return mesh;
  }

  /** Ink drawn as geometry: bark lines, cracks, leaf marks. Fades with the haze like the hull does. */
  line(geometry: THREE.BufferGeometry, name: string, fog = true, onTop = 0): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, this.inkMaterial(THREE.FrontSide, fog, Boolean(onTop)));
    mesh.name = name;
    mesh.visible = this.ink;
    if (onTop) mesh.renderOrder = onTop;
    markInk(mesh);
    return mesh;
  }

  /** Inverted hull: the same shape, a little bigger, only its back faces are drawn. */
  private hull(geometry: THREE.BufferGeometry, width: number, name: string, fog: boolean, onTop = false): THREE.Mesh {
    const mesh = new THREE.Mesh(hullGeometry(geometry, width), this.inkMaterial(THREE.BackSide, fog, onTop));
    mesh.name = name;
    markInk(mesh);
    return mesh;
  }

  /** Ink border of a flat sheet that changes its shape: `geometry` is the sheet a little wider, with its triangles turned round. */
  backing(geometry: THREE.BufferGeometry, name: string, fog = true, onTop = 0): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, this.inkMaterial(THREE.BackSide, fog, Boolean(onTop)));
    mesh.name = name;
    if (onTop) mesh.renderOrder = onTop;
    mesh.frustumCulled = false;
    markInk(mesh);
    return mesh;
  }

  /**
   * Light in the air: adds its colour to whatever is behind it (AdditiveBlending), throws no shadow and gets no ink.
   * The vertex colours of the geometry, 0 to 1, say how strong it is at every point. soft = metres in front of a surface over
   * which it fades out (engine/world3d.js), 0 for light that lies on the ground.
   */
  light(geometry: THREE.BufferGeometry, slot: ColorSlot, name: string, soft = 0.3): THREE.Mesh {
    const key = `light|${slot}`;
    let material = this.materials.get(key) as THREE.MeshBasicMaterial | undefined;
    if (!material) {
      material = new THREE.MeshBasicMaterial({
        color: this.colors[slot] ?? DAY_PALETTE[slot],
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      });
      material.toneMapped = false;
      material.name = slot;
      if (this.colors[slot]) material.userData.ownColor = this.colors[slot];
      this.materials.set(key, material);
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.userData.colorSlot = slot;
    mesh.userData.isLight = true;
    mesh.userData.soft = soft;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    return mesh;
  }
}

/** Notes for the renderer and for the themes. */
function dress(mesh: THREE.Mesh, slot: ColorSlot, style: MeshStyle): void {
  surfaceUv(mesh.geometry);
  mesh.userData.colorSlot = slot;
  mesh.userData.paint = style.paint ?? SLOT_PAINT[slot] ?? 'plain';
  if (style.paintAlt) mesh.userData.paintAlt = style.paintAlt;
  const inkGroup = style.inkGroup ?? (style.decal ? 'surface' : undefined);
  if (inkGroup) mesh.userData.inkGroup = inkGroup;
  if (style.inkDepth) mesh.userData.edge = style.inkDepth;
  if (style.hardEdges ?? Boolean(style.edgeInk)) mesh.userData.hardEdges = true;
  if (style.rim === false) mesh.userData.rimW = 2;
  if (style.oneBody) mesh.userData.oneBody = true;
  if (style.shadeFrom !== undefined) mesh.userData.thr = style.shadeFrom;
}

function markInk(mesh: THREE.Mesh): void {
  mesh.userData.colorSlot = 'ink' satisfies ColorSlot;
  mesh.userData.isInk = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
}

/** Copy of a geometry pushed outwards by `width`, welded first so that hard edges do not tear open. */
export function hullGeometry(geometry: THREE.BufferGeometry, width: number): THREE.BufferGeometry {
  const bare = new THREE.BufferGeometry();
  bare.setAttribute('position', geometry.getAttribute('position').clone());
  if (geometry.index) bare.setIndex(geometry.index.clone());
  const welded = mergeVertices(bare, 1e-4);
  welded.computeVertexNormals();
  const position = welded.getAttribute('position');
  const normal = welded.getAttribute('normal');
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(
      i,
      position.getX(i) + normal.getX(i) * width,
      position.getY(i) + normal.getY(i) * width,
      position.getZ(i) + normal.getZ(i) * width,
    );
  }
  return welded;
}

/** THREE.EdgesGeometry turned into thin bars, because WebGL draws plain lines only one pixel wide. */
export function edgeInkGeometry(geometry: THREE.BufferGeometry, width: number, angle: number): THREE.BufferGeometry | null {
  const edges = new THREE.EdgesGeometry(geometry, angle);
  const points = edges.getAttribute('position');
  const bars: THREE.BufferGeometry[] = [];
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i + 1 < points.count; i += 2) {
    from.fromBufferAttribute(points, i);
    to.fromBufferAttribute(points, i + 1);
    const length = direction.subVectors(to, from).length();
    if (length < width) continue;
    const bar = new THREE.CylinderGeometry(width / 2, width / 2, length + width * 0.6, 4, 1);
    bar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, direction.divideScalar(length)));
    bar.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
    bars.push(bar);
  }
  edges.dispose();
  if (!bars.length) return null;
  const merged = mergeGeometries(bars, false);
  bars.forEach((bar) => bar.dispose());
  return merged;
}

/** Everything meta holds except what can be measured on the finished group. */
export type MetaDraft = Omit<AssetMeta, 'boundingSize' | 'relativeScale' | 'colorSlots' | 'rigParts'>;

const round = (value: number, digits = 2): number => Number(value.toFixed(digits));

/** Box round the coloured parts of an object; ink is left out, because its hull may reach a hair below the ground, and so is everything that fills the picture (isScreen). */
export function measure(object: THREE.Object3D): THREE.Box3 {
  object.updateWorldMatrix(true, true);
  const box = new THREE.Box3();
  const part = new THREE.Box3();
  const matrix = new THREE.Matrix4();
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || child.userData.isInk || child.userData.isScreen) return;
    if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
    const local = child.geometry.boundingBox as THREE.Box3;
    if (child instanceof THREE.InstancedMesh) {
      for (let i = 0; i < child.count; i++) {
        child.getMatrixAt(i, matrix);
        box.union(part.copy(local).applyMatrix4(matrix.premultiply(child.matrixWorld)));
      }
    } else {
      box.union(part.copy(local).applyMatrix4(child.matrixWorld));
    }
  });
  return box;
}

/** Measures the finished group and completes the metadata. Call it last in every factory. */
export function describe(draft: MetaDraft, group: THREE.Group, rig: AssetRig): AssetMeta {
  const box = measure(group);
  const slots = new Set<ColorSlot>();
  group.traverse((child) => {
    const slot = child.userData.colorSlot as ColorSlot | undefined;
    if (slot && slot !== 'ink') slots.add(slot);
  });
  const size = {
    width: round(box.max.x - box.min.x),
    height: round(box.max.y - box.min.y),
    depth: round(box.max.z - box.min.z),
  };
  const meta: AssetMeta = {
    ...draft,
    relativeScale: round(size.height / HUMAN_HEIGHT),
    boundingSize: size,
    colorSlots: [...slots],
    rigParts: Object.keys(rig),
  };
  group.name = draft.id;
  group.userData.assetId = draft.id;
  group.userData.zDepthZone = draft.zDepthZone;
  return meta;
}

/** Frees the GPU memory of an asset that is no longer needed. */
export function disposeAsset(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.dispose();
    for (const material of [child.material].flat()) material.dispose();
  });
}
