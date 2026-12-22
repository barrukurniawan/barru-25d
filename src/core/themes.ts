import * as THREE from 'three';
import { DAY_PALETTE, INK } from './palette';
import { createRng } from './shapes';
import type { ColorSlot, Palette } from './types';

export type ThemeName = 'day' | 'sunset' | 'night' | 'dramaticDark';

export interface SceneTheme {
  name: ThemeName;
  sky: {
    top: string;
    middle: string;
    horizon: string;
    /** sun or moon: a flat disc on the sky. direction points from the ground to the disc */
    disc?: { color: string; halo: string; size: number; direction: [number, number, number] };
    stars?: { color: string; count: number };
  };
  /** haze that lets far things sink into the sky; distances in metres from the camera */
  fog: { color: string; near: number; far: number };
  /** main light: gives the hard border between the two tones and the cast shadow */
  key: { direction: [number, number, number] };
  /** colour of the lit side and of the shadow side, both multiplied with the palette colour */
  tones: { lit: string; shade: string };
  /** light from behind: a hard coloured edge. It stays low, so that it never lights the ground */
  rim: { color: string; intensity: number; direction: [number, number, number] };
  /** how strongly windowGlow shines by itself, 0 = plain glass */
  glow: number;
  /** multiplied into own colours given through options.colors */
  ownColorTint: string;
  /** multiplied into drawn figures on flat cards (userData.isCard), so that they stand in the same light */
  cardTint: string;
  palette: Palette;
}

const PALETTES: Record<ThemeName, Palette> = {
  day: DAY_PALETTE,
  sunset: {
    envPrimary: '#E8B08A',
    envSecondary: '#7E4C44',
    envAccent: '#D8503F',
    windowGlow: '#FFD27A',
    glass: '#9A8FA6',
    fire: '#F4822E',
    fireCore: '#FFD75E',
    fireEdge: '#C93A3E',
    bolt: '#B79BFF',
    boltCore: '#FFFFFF',
    drops: '#FFE9DA',
    lightRay: '#FFC98A',
    bubble: '#FFF8EC',
    dust: '#E9BF96',
    wood: '#A06A4C',
    woodAlt: '#734A3E',
    roof: '#B8553F',
    roofAlt: '#7D6C86',
    metal: '#82758A',
    gold: '#E2A244',
    paper: '#F8D3A4',
    cloth: '#EFC79C',
    skin: '#D48F68',
    rubber: '#43343F',
    skylineFar: '#D8A6A6',
    skylineNear: '#A283A0',
    waterBase: '#7C7FC4',
    waterLight: '#A594CF',
    waterFoam: '#FFDCC4',
    foliage: '#7C914B',
    foliageAlt: '#B7A24E',
    foliageDark: '#47695A',
    bark: '#7C5044',
    deadwood: '#836A6C',
    grass: '#A5AF5B',
    grassAlt: '#CDB960',
    soil: '#A66D50',
    soilAlt: '#855142',
    snow: '#FCE7DF',
    snowShade: '#DDBBCB',
    stone: '#C9A599',
    stoneAlt: '#A98F9C',
    mortar: '#573F55',
    rock: '#A48A93',
    moss: '#8F9150',
    ridgeFar: '#CFA0A8',
    ridgeNear: '#94829E',
    hillFar: '#9FAE8C',
    hillNear: '#7B9A78',
    cloudLight: '#FFE3C6',
    cloudFlat: '#E9B0A6',
    cloudStorm: '#7C6080',
    ink: INK,
  },
  night: {
    envPrimary: '#6D7BB0',
    envSecondary: '#3A3F70',
    envAccent: '#A4506A',
    windowGlow: '#FFC75A',
    glass: '#2C3E78',
    fire: '#F4822E',
    fireCore: '#FFD75E',
    fireEdge: '#B3304E',
    bolt: '#6E9BFF',
    boltCore: '#F4F8FF',
    drops: '#A9C6F2',
    lightRay: '#FFD48C',
    bubble: '#F7F8FF',
    dust: '#7E86B8',
    wood: '#545080',
    woodAlt: '#3E3C68',
    roof: '#594C80',
    roofAlt: '#3F4F88',
    metal: '#5C6A9C',
    gold: '#A3956F',
    paper: '#A3AED6',
    cloth: '#8C9ACB',
    skin: '#7F7BA6',
    rubber: '#1F2347',
    skylineFar: '#34509A',
    skylineNear: '#28407F',
    waterBase: '#26407F',
    waterLight: '#5A83C4',
    waterFoam: '#CFE0FA',
    foliage: '#35628A',
    foliageAlt: '#4B7FA0',
    foliageDark: '#28506F',
    bark: '#4A4872',
    deadwood: '#5A6190',
    grass: '#3B6A8A',
    grassAlt: '#4F86A2',
    soil: '#55507C',
    soilAlt: '#423E68',
    snow: '#B4C8F0',
    snowShade: '#8AA3DA',
    stone: '#7482B4',
    stoneAlt: '#6170A2',
    mortar: '#262A52',
    rock: '#6673A6',
    moss: '#3F7488',
    ridgeFar: '#35509A',
    ridgeNear: '#2A3F80',
    hillFar: '#2F5C8E',
    hillNear: '#2C5380',
    cloudLight: '#8FA6DC',
    cloudFlat: '#5F76B4',
    cloudStorm: '#2F3A6C',
    ink: INK,
  },
  dramaticDark: {
    envPrimary: '#8E7A7C',
    envSecondary: '#4B3A42',
    envAccent: '#C0322F',
    windowGlow: '#FF9A3C',
    glass: '#4A3F48',
    fire: '#F4822E',
    fireCore: '#FFD75E',
    fireEdge: '#A82A2C',
    bolt: '#A78BFF',
    boltCore: '#FFF6F0',
    drops: '#CDBFC6',
    lightRay: '#FFB86A',
    bubble: '#FFF6E8',
    dust: '#A58E80',
    wood: '#5F4A46',
    woodAlt: '#463638',
    roof: '#6E3B3A',
    roofAlt: '#4B4650',
    metal: '#5E5862',
    gold: '#B5893A',
    paper: '#BCA68F',
    cloth: '#9C8782',
    skin: '#8C6A60',
    rubber: '#26202A',
    skylineFar: '#6E4048',
    skylineNear: '#4A3340',
    waterBase: '#3A3F52',
    waterLight: '#70606C',
    waterFoam: '#CBB9B4',
    foliage: '#4C5A4C',
    foliageAlt: '#6B6A4C',
    foliageDark: '#37493F',
    bark: '#513F40',
    deadwood: '#6A5A5C',
    grass: '#5C614A',
    grassAlt: '#78714E',
    soil: '#664C44',
    soilAlt: '#4C3838',
    snow: '#C6BCC2',
    snowShade: '#9A8E9C',
    stone: '#847A7E',
    stoneAlt: '#6C6670',
    mortar: '#2B222B',
    rock: '#6E656E',
    moss: '#59604A',
    ridgeFar: '#6A3F47',
    ridgeNear: '#46313F',
    hillFar: '#514A48',
    hillNear: '#434540',
    cloudLight: '#A58C90',
    cloudFlat: '#6E5A66',
    cloudStorm: '#372D3B',
    ink: INK,
  },
};

/** The four ready times of day. Copy one and change it for a chapter with its own light. */
export const THEMES: Record<ThemeName, SceneTheme> = {
  day: {
    name: 'day',
    sky: {
      top: '#4B93CE',
      middle: '#86BFE2',
      horizon: '#D8ECEA',
      disc: { color: '#FFF6D0', halo: '#FFF3C4', size: 0.035, direction: [-0.32, 0.62, -0.72] },
    },
    fog: { color: '#CFE4EC', near: 45, far: 420 },
    key: { direction: [-0.62, 0.86, 0.6] },
    tones: { lit: '#FFFFFF', shade: '#8E86BE' },
    rim: { color: '#FFF2CC', intensity: 0.55, direction: [0.78, 0.1, -0.62] },
    glow: 0,
    ownColorTint: '#FFFFFF',
    cardTint: '#FFFFFF',
    palette: PALETTES.day,
  },
  sunset: {
    name: 'sunset',
    sky: {
      top: '#F0828C',
      middle: '#FFAA96',
      horizon: '#FFD9A6',
      disc: { color: '#FFF3BE', halo: '#FFE0A0', size: 0.058, direction: [0.16, 0.17, -0.97] },
    },
    fog: { color: '#FFC9A6', near: 35, far: 340 },
    key: { direction: [-0.8, 0.56, 0.5] },
    tones: { lit: '#FFFFFF', shade: '#8A6FA8' },
    rim: { color: '#FFB066', intensity: 1.15, direction: [0.74, 0.1, -0.66] },
    glow: 0.35,
    ownColorTint: '#FFE6D2',
    cardTint: '#FFE2CE',
    palette: PALETTES.sunset,
  },
  night: {
    name: 'night',
    sky: {
      top: '#0C1436',
      middle: '#1B2E66',
      horizon: '#3F5FA6',
      disc: { color: '#F2F0DA', halo: '#8FA9E6', size: 0.04, direction: [0.17, 0.4, -0.9] },
      stars: { color: '#DCE6FF', count: 150 },
    },
    fog: { color: '#3A599F', near: 40, far: 380 },
    key: { direction: [-0.6, 0.84, 0.46] },
    tones: { lit: '#F4F6FF', shade: '#6468A6' },
    rim: { color: '#BFD4FF', intensity: 1.1, direction: [0.76, 0.1, -0.64] },
    glow: 1,
    ownColorTint: '#6F82BE',
    cardTint: '#8C9BD6',
    palette: PALETTES.night,
  },
  dramaticDark: {
    name: 'dramaticDark',
    sky: {
      top: '#15101A',
      middle: '#3A1C28',
      horizon: '#A33A34',
    },
    fog: { color: '#7E3236', near: 30, far: 300 },
    key: { direction: [-0.94, 0.5, 0.26] },
    tones: { lit: '#FFF6EE', shade: '#56496A' },
    rim: { color: '#FF6A3C', intensity: 1.5, direction: [0.72, 0.1, -0.68] },
    glow: 0.9,
    ownColorTint: '#93818A',
    cardTint: '#C9ADAA',
    palette: PALETTES.dramaticDark,
  },
};

export interface ThemeOptions {
  /** where the action is: the shadow camera is centred here */
  focus?: [number, number, number];
  /** half size in metres of the square that gets cast shadows, default 16 */
  shadowReach?: number;
  shadowMapSize?: number;
  /** false = no cast shadows */
  shadows?: boolean;
  /** false = leave scene.background and the sky dome alone */
  sky?: boolean;
}

export interface AppliedTheme {
  theme: SceneTheme;
  key: THREE.DirectionalLight;
  rim: THREE.DirectionalLight;
  ambient: THREE.AmbientLight;
  sky: THREE.Group | null;
}

const RIG_NAME = 'sceneThemeRig';
/** Three.js divides diffuse light by PI; this factor gives it back, so that light 1 shows the palette colour itself. */
const FULL = Math.PI;
const SKY_RADIUS = 380;

/** Looks a theme up by name; own themes can be passed as an object. */
export function getTheme(theme: ThemeName | SceneTheme): SceneTheme {
  return typeof theme === 'string' ? THEMES[theme] : theme;
}

/**
 * Colours every mesh below `root` for a theme. No geometry is rebuilt.
 * applySceneTheme calls it; call it yourself for objects that are added later.
 */
export function applyPalette(root: THREE.Object3D, theme: ThemeName | SceneTheme): void {
  const look = getTheme(theme);
  const tint = new THREE.Color(look.ownColorTint);
  root.traverse((child) => {
    if (child.userData.isCard && child instanceof THREE.Mesh) (child.material as THREE.MeshBasicMaterial).color.set(look.cardTint);
    const slot = child.userData.colorSlot as ColorSlot | undefined;
    if (!slot || slot === 'ink' || !(child instanceof THREE.Mesh)) return;
    for (const material of [child.material].flat()) {
      if (!(material instanceof THREE.MeshToonMaterial) && !child.userData.isLight) continue;
      const own = material.userData.ownColor as string | undefined;
      if (own) material.color.set(own).multiply(tint);
      else material.color.set(look.palette[slot]);
      if (slot === 'windowGlow' && material instanceof THREE.MeshToonMaterial) {
        material.emissive.copy(material.color);
        material.emissiveIntensity = look.glow;
      }
    }
  });
}

/** Sets sky, haze, both lights and all palette colours of a scene. Can be called again at any time. */
export function applySceneTheme(scene: THREE.Scene, theme: ThemeName | SceneTheme, options: ThemeOptions = {}): AppliedTheme {
  const look = getTheme(theme);
  const old = scene.getObjectByName(RIG_NAME);
  if (old) {
    scene.remove(old);
    old.traverse((child) => {
      if (child instanceof THREE.DirectionalLight) child.dispose();
      if (!(child instanceof THREE.Mesh)) return;
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
    });
  }
  const rig = new THREE.Group();
  rig.name = RIG_NAME;
  scene.add(rig);

  // lit = key + ambient = tones.lit, shadow = ambient = tones.shade: the palette decides the picture, not the lamps
  const lit = new THREE.Color(look.tones.lit);
  const shade = new THREE.Color(look.tones.shade);
  const ambient = new THREE.AmbientLight(shade, FULL);
  const key = new THREE.DirectionalLight(
    new THREE.Color(Math.max(0, lit.r - shade.r), Math.max(0, lit.g - shade.g), Math.max(0, lit.b - shade.b)),
    FULL,
  );
  key.name = 'keyLight';
  const focus = new THREE.Vector3(...(options.focus ?? [0, 0, 0]));
  key.position.copy(focus).addScaledVector(new THREE.Vector3(...look.key.direction).normalize(), 60);
  key.target.position.copy(focus);
  if (options.shadows ?? true) {
    const reach = options.shadowReach ?? 16;
    const size = options.shadowMapSize ?? 4096;
    key.castShadow = true;
    key.shadow.mapSize.set(size, size);
    key.shadow.camera.left = -reach;
    key.shadow.camera.right = reach;
    key.shadow.camera.top = reach;
    key.shadow.camera.bottom = -reach;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 140;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.03;
  }
  const rim = new THREE.DirectionalLight(look.rim.color, look.rim.intensity * FULL);
  rim.name = 'rimLight';
  rim.position.copy(focus).addScaledVector(new THREE.Vector3(...look.rim.direction).normalize(), 60);
  rim.target.position.copy(focus);
  rig.add(ambient, key, key.target, rim, rim.target);

  scene.fog = new THREE.Fog(look.fog.color, look.fog.near, look.fog.far);
  let sky: THREE.Group | null = null;
  if (options.sky ?? true) {
    scene.background = new THREE.Color(look.sky.horizon);
    sky = createSky(look);
    rig.add(sky);
  }
  applyPalette(scene, look);
  return { theme: look, key, rim, ambient, sky };
}

/** The sky is painted, not lit: colour dome, disc and stars. It follows the camera, so nobody can reach it. */
export function createSky(look: SceneTheme): THREE.Group {
  const sky = new THREE.Group();
  sky.name = 'sky';
  sky.userData.zDepthZone = 'sky';
  const dome = new THREE.SphereGeometry(SKY_RADIUS, 32, 48);
  const position = dome.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const top = new THREE.Color(look.sky.top);
  const middle = new THREE.Color(look.sky.middle);
  const horizon = new THREE.Color(look.sky.horizon);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const height = Math.max(0, position.getY(i) / SKY_RADIUS);
    if (height < 0.16) color.lerpColors(horizon, middle, height / 0.16);
    else color.lerpColors(middle, top, Math.min(1, (height - 0.16) / 0.34));
    color.toArray(colors, i * 3);
  }
  dome.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  sky.add(skyMesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }), 'skyDome', -1000));

  const { disc, stars } = look.sky;
  if (disc) {
    const direction = new THREE.Vector3(...disc.direction).normalize();
    const halo = new THREE.MeshBasicMaterial({ color: disc.halo, transparent: true, opacity: 0.28 });
    sky.add(skyMesh(skyDisc(direction, disc.size * 1.75, SKY_RADIUS * 0.985), halo, 'skyHalo', -998));
    sky.add(skyMesh(skyDisc(direction, disc.size, SKY_RADIUS * 0.98), new THREE.MeshBasicMaterial({ color: disc.color }), 'skyDisc', -997));
  }
  if (stars) {
    sky.add(skyMesh(starGeometry(stars.count), new THREE.MeshBasicMaterial({ color: stars.color }), 'skyStars', -999));
  }
  return sky;
}

function skyMesh(geometry: THREE.BufferGeometry, material: THREE.MeshBasicMaterial, name: string, order: number): THREE.Mesh {
  material.fog = false;
  material.depthWrite = false;
  material.toneMapped = false;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    mesh.matrixWorld.makeTranslation(camera.matrixWorld.elements[12], camera.matrixWorld.elements[13], camera.matrixWorld.elements[14]);
  };
  return mesh;
}

/** size = radius as a share of the distance */
function skyDisc(direction: THREE.Vector3, size: number, distance: number): THREE.BufferGeometry {
  const geometry = new THREE.CircleGeometry(distance * size, 64);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction.clone().negate()));
  geometry.translate(direction.x * distance, direction.y * distance, direction.z * distance);
  return geometry;
}

/** Small four-pointed stars, all in one geometry. */
function starGeometry(count: number): THREE.BufferGeometry {
  const rng = createRng(77);
  const points: number[] = [];
  const triangles: number[] = [];
  const direction = new THREE.Vector3();
  const side = new THREE.Vector3();
  const up = new THREE.Vector3();
  const world = new THREE.Vector3(0, 1, 0);
  const distance = SKY_RADIUS * 0.99;
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const h = 0.12 + rng() * 0.8;
    const ring = Math.sqrt(1 - h * h);
    direction.set(Math.cos(a) * ring, h, Math.sin(a) * ring);
    side.crossVectors(world, direction).normalize();
    up.crossVectors(direction, side).normalize();
    const size = distance * (0.0009 + rng() ** 3 * 0.0032);
    const first = points.length / 3;
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? size * 0.3 : size;
      const b = (k / 8) * Math.PI * 2;
      const x = Math.cos(b) * r;
      const y = Math.sin(b) * r;
      points.push(
        direction.x * distance + side.x * x + up.x * y,
        direction.y * distance + side.y * x + up.y * y,
        direction.z * distance + side.z * x + up.z * y,
      );
    }
    for (let k = 1; k < 7; k++) triangles.push(first, first + k + 1, first + k);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(triangles);
  return geometry;
}
