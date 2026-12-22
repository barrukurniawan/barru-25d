import type * as THREE from 'three';

/** Depth zone of an asset, from the back of the picture to the lens. */
export type ZDepthZone = 'sky' | 'far-bg' | 'mid-bg' | 'stage' | 'foreground' | 'overlay';

/** What y = 0 means for an asset. */
export type GroundContact =
  /** the lowest visible point stands on y = 0 (trees, rocks, hills, mountains, houses) */
  | 'base'
  /** the walkable or resting surface lies at y = 0, the body goes below it (ground, water) */
  | 'surface'
  /** y = 0 is the still water, the hull goes below it (boats, ships); on land lift it by its draught */
  | 'waterline'
  /** hangs in the air, y = 0 is its own lowest point (clouds) */
  | 'free';

/** Every colour of the 3D pack comes from one of these slots, so a theme can swap it. */
export type ColorSlot =
  // buildings, props, vehicles: envPrimary = main wall, envSecondary = trim, envAccent = door, flag
  | 'envPrimary'
  | 'envSecondary'
  | 'envAccent'
  | 'windowGlow'
  | 'glass'
  | 'fire'
  | 'fireCore'
  // effects, they always shine by themselves: fireEdge = red border of a fire, bolt = coloured border of a lightning, drops = rain and snow in the air,
  // lightRay = light in the air, bubble = paper of a speech balloon; dust = whirled up earth, lit like everything else
  | 'fireEdge'
  | 'bolt'
  | 'boltCore'
  | 'drops'
  | 'lightRay'
  | 'bubble'
  | 'dust'
  | 'wood'
  | 'woodAlt'
  | 'roof'
  | 'roofAlt'
  | 'metal'
  | 'gold'
  | 'paper'
  | 'cloth'
  // people of a drawn crowd; rubber = tyres, soles, black caps
  | 'skin'
  | 'rubber'
  | 'skylineFar'
  | 'skylineNear'
  // water
  | 'waterBase'
  | 'waterLight'
  | 'waterFoam'
  // plants
  | 'foliage'
  | 'foliageAlt'
  | 'foliageDark'
  | 'bark'
  | 'deadwood'
  // ground
  | 'grass'
  | 'grassAlt'
  | 'soil'
  | 'soilAlt'
  | 'snow'
  | 'snowShade'
  | 'stone'
  | 'stoneAlt'
  | 'mortar'
  // rocks and distance
  | 'rock'
  | 'moss'
  | 'ridgeFar'
  | 'ridgeNear'
  | 'hillFar'
  | 'hillNear'
  // sky
  | 'cloudLight'
  | 'cloudFlat'
  | 'cloudStorm'
  // the line itself: never recoloured
  | 'ink';

export type Palette = Record<ColorSlot, string>;

export interface BoundingSize {
  width: number;
  height: number;
  depth: number;
}

/** Written into registry.json. `boundingSize` and `relativeScale` are measured, not typed by hand. */
export interface AssetMeta {
  id: string;
  title: string;
  category: 'environment' | 'buildings' | 'interior-props' | 'crowd-vehicles' | 'vfx';
  zDepthZone: ZDepthZone;
  groundContact: GroundContact;
  /** height divided by a standard person (1.75 m) */
  relativeScale: number;
  boundingSize: BoundingSize;
  isTileable: boolean;
  /** metres along X after which the asset repeats without a seam; only when isTileable */
  tileWidth?: number;
  /** effects: seconds after which the picture repeats exactly */
  loop?: number;
  colorSlots: ColorSlot[];
  rigParts: string[];
  use: string;
  tags: string[];
}

export type AssetRig = Record<string, THREE.Object3D>;

/** Return contract of every factory. */
export interface AssetInstance<Rig extends AssetRig = AssetRig> {
  group: THREE.Group;
  rig: Rig;
  sockets?: Record<string, THREE.Object3D>;
  /**
   * Idle motion. It only reads `elapsed`, so any frame can be drawn alone and in any order;
   * `delta` is part of the contract for assets that need it in a live loop.
   */
  update?: (delta: number, elapsed: number) => void;
  /** effects: second of the film at which it happens once; null = it repeats for ever. May be changed at any time */
  start?: number | null;
  /** effects: how strongly it lights up the whole picture right now, 0 to 1 (lightning). Written by update() */
  flash?: number;
  /** effects that fill the air: middle [x, z] of the filled place and place of the lens, in metres from the origin of the asset. engine/world3d.js sets both, so that the rain is always round the camera */
  center?: [number, number];
  eye?: [number, number, number];
  meta: AssetMeta;
}

/** Options every factory understands. */
export interface CommonOptions {
  /** another number gives another specimen of the same kind */
  seed?: number;
  /** own colours for this one object; themes still tint them */
  colors?: Partial<Record<ColorSlot, string>>;
  /** false = no ink hull and no edge lines, for crowds of tiny copies */
  ink?: boolean;
}
