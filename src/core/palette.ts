import type { Palette } from './types';

/** The one line colour of the whole style (style-rules.json > linework.color). */
export const INK = '#141414';

/** Height of a standard person in the 3D world, in metres. */
export const HUMAN_HEIGHT = 1.75;

/** Daylight colours. They are also the colours an asset has before any theme is applied. */
export const DAY_PALETTE: Palette = {
  envPrimary: '#E9CFA6',
  envSecondary: '#8C5B45',
  envAccent: '#D9573F',
  windowGlow: '#BFE0EA',
  glass: '#7FA9BF',
  fire: '#F4822E',
  fireCore: '#FFD75E',
  wood: '#A8764E',
  woodAlt: '#7E5439',
  roof: '#C4604A',
  roofAlt: '#6F7F96',
  metal: '#7E8496',
  gold: '#E3B03A',
  paper: '#F1E0B8',
  cloth: '#E4D3AE',
  skin: '#D9A074',
  rubber: '#3B3A46',
  skylineFar: '#A9C3D8',
  skylineNear: '#7F9FBC',
  waterBase: '#3D8DB6',
  waterLight: '#6FBBD3',
  waterFoam: '#F5FAF4',
  foliage: '#6BA24F',
  foliageAlt: '#93BF58',
  foliageDark: '#3E7C5E',
  bark: '#8A6146',
  deadwood: '#8D7F78',
  grass: '#8CB458',
  grassAlt: '#AECB69',
  soil: '#AB7D56',
  soilAlt: '#8B6143',
  snow: '#F4F7FC',
  snowShade: '#CEDCF0',
  stone: '#BDB6AC',
  stoneAlt: '#A0A5B0',
  mortar: '#55495A',
  rock: '#9C9CA6',
  moss: '#7DA254',
  ridgeFar: '#A3BED4',
  ridgeNear: '#7196B2',
  hillFar: '#A2C48C',
  hillNear: '#80AE64',
  cloudLight: '#FFFFFF',
  cloudFlat: '#D3DBE6',
  cloudStorm: '#68718A',
  ink: INK,
};
