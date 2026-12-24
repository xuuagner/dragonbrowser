export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpColor(a, b, t) {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const r = Math.round(lerp(pa.r, pb.r, t));
  const g = Math.round(lerp(pa.g, pb.g, t));
  const bl = Math.round(lerp(pa.b, pb.b, t));
  return `rgb(${r}, ${g}, ${bl})`;
}

export function hexToRgb(hex) {
  const raw = hex.replace('#', '');
  return {
    r: parseInt(raw.slice(0, 2), 16),
    g: parseInt(raw.slice(2, 4), 16),
    b: parseInt(raw.slice(4, 6), 16),
  };
}

const DAY = {
  skyTop: '#3d6ea8',
  skyMid: '#d9894b',
  skyHorizon: '#f0c27a',
  sun: '#ffe29a',
  mountainFar: '#3a3148',
  mountainNear: '#2a2233',
  village: '#4a2c28',
  ground: '#3d4a2a',
  groundDark: '#2a331c',
  hud: '#f6e7c1',
};

const DUSK = {
  skyTop: '#2a1848',
  skyMid: '#a33b3b',
  skyHorizon: '#e07a3d',
  sun: '#ffb15a',
  mountainFar: '#24182c',
  mountainNear: '#160f1c',
  village: '#3a1c1c',
  ground: '#2a2418',
  groundDark: '#1a1610',
  hud: '#f6e7c1',
};

const NIGHT = {
  skyTop: '#070814',
  skyMid: '#141a33',
  skyHorizon: '#2a2140',
  sun: '#e8e0c8',
  mountainFar: '#10101c',
  mountainNear: '#090910',
  village: '#1a1014',
  ground: '#161410',
  groundDark: '#0c0b09',
  hud: '#efe2c4',
};

export function skyPalette(timeOfDay) {
  const t = ((timeOfDay % 1) + 1) % 1;
  if (t < 0.45) return mixPalette(DAY, DUSK, t / 0.45 * 0.25);
  if (t < 0.7) return mixPalette(DAY, DUSK, (t - 0.45) / 0.25);
  return mixPalette(DUSK, NIGHT, (t - 0.7) / 0.3);
}

function mixPalette(a, b, t) {
  const out = {};
  Object.keys(a).forEach((key) => {
    out[key] = lerpColor(a[key], b[key], t);
  });
  return out;
}

export const SPRITE = {
  outline: '#1a0d0c',
  dragonDark: '#6b1418',
  dragonMid: '#b4232a',
  dragonLite: '#e24b3a',
  dragonBelly: '#e8b15a',
  dragonWing: '#7a1c28',
  dragonWingLite: '#c43a3a',
  dragonHorn: '#f0d7a2',
  dragonEye: '#ffe566',
  dragonEyeFire: '#ff9a1f',
  cow: '#f3efe4',
  cowSpot: '#2a2420',
  cowMuzzle: '#d8c4a4',
  villagerCloth: '#3f6b45',
  villagerSkin: '#e2b48a',
  villagerHair: '#3a2418',
  knightArmor: '#9aa6b8',
  knightDark: '#5c6778',
  knightCape: '#b11226',
  archer: '#2f5a38',
  wizard: '#5b2a86',
  wizardLite: '#8d5ad1',
  wood: '#7a4a24',
  woodDark: '#4a2c14',
  stone: '#6d6a74',
  stoneDark: '#3f3d48',
  stoneLite: '#9a96a3',
  pine: '#1f4a32',
  pineLite: '#2f6a44',
  fireCore: '#fff3a8',
  fireMid: '#ff9a1f',
  fireDeep: '#d6281a',
  orb: '#d08cff',
  wyvern: '#8d1f2d',
  wyvernLite: '#c4453a',
};
