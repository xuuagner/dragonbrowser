import { SPRITE } from './palette.js';

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

function blit(ctx, ox, oy, scale, rows, palette, flipX = false) {
  const cols = rows[0].length;
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r];
    for (let c = 0; c < cols; c += 1) {
      const ch = row[c];
      if (ch === '.' || !palette[ch]) continue;
      const drawC = flipX ? cols - 1 - c : c;
      px(ctx, ox + drawC * scale, oy + r * scale, scale, scale, palette[ch]);
    }
  }
}

const DRAGON_UP = [
  '..............kkkk..............',
  '.............krrrrk.....kk......',
  '............krlllrrk...khhk.....',
  '...........krlmmmrrk..khhhhk....',
  '..........krlmmmmrrk.khhehhk....',
  '.........krlmmmmmrrkkhhhhhhk....',
  '........krlmmmmmmmrrkhhhhhhk....',
  '.kkkkkkkkrmmmmmmmmmrrhhhhhhk....',
  'ktttkkkrmmmmmmmmmmmmrrhhhhk.....',
  '.ktttkrmmmmmmmmmmmmmmrrk........',
  '..kttkrmmmmbbbbbbbbmmrk.........',
  '...kkkrmmmmbbbbbbbbmmk..........',
  '.....krmmmmbbbbbbbbmk...........',
  '......kkmmk....kmmkk............',
  '.......kddk....kddk.............',
  '......kdddk...kdddk.............',
];

const DRAGON_DOWN = [
  '................................',
  '................................',
  '........................kk......',
  '.......................khhk.....',
  '......................khhhhk....',
  '.....................khhehhk....',
  '....................khhhhhhk....',
  '.kkkkkkkkrmmmmmmmmmrrhhhhhhk....',
  'ktttkkkrmmmmmmmmmmmmrrhhhhk.....',
  '.ktttkrmmmmmmmmmmmmmmrrk........',
  '..kttkrlmmmmbbbbbbbbmmrk........',
  '...kkkrllmmmbbbbbbbbmmk.........',
  '.....krlllmmbbbbbbbbmk..........',
  '......krllk....kmmkk............',
  '.......kddk....kddk.............',
  '......kdddk...kdddk.............',
];

const DRAGON_PALETTE = {
  k: SPRITE.outline,
  r: SPRITE.dragonDark,
  m: SPRITE.dragonMid,
  l: SPRITE.dragonLite,
  b: SPRITE.dragonBelly,
  t: SPRITE.dragonWing,
  h: SPRITE.dragonHorn,
  e: SPRITE.dragonEye,
  d: SPRITE.dragonDark,
};

const COW = [
  '................kkkk..',
  '...............khhhhk.',
  '..kkkkkkkkkkkkkhhhhhk.',
  '.kwwwwwwwwwwwwwhhhhk..',
  'kwwksswwwwwwwwwwk.....',
  'kwksssswwwwwwwwwk.....',
  'kwwksswwwwwwwwwwk.....',
  '.kwwwwwwwwwwwwwwk.....',
  '..kkwwkkkkwwkkkk......',
  '...kddk..kddk.........',
  '...kddk..kddk.........',
];

const VILLAGER_A = [
  '...kkkk...',
  '..khhhhk..',
  '..khsshk..',
  '...kssk...',
  '..kcccck..',
  '.kcccccck.',
  'ks.kcck.sk',
  '...kccck..',
  '...kccck..',
  '..kppkppk.',
  '.kppk.kppk',
  'kppk...kpp',
];

const VILLAGER_B = [
  '...kkkk...',
  '..khhhhk..',
  '..khsshk..',
  '...kssk...',
  'ks.kccck.s',
  '.kcccccck.',
  '...kccck..',
  '...kccck..',
  '...kccck..',
  '...kpppk..',
  '..kppkppk.',
  '..kppkppk.',
];

export function drawDragon(ctx, dragon, heat, time) {
  const flash = dragon.invuln > 0 && Math.floor(time * 18) % 2 === 0;
  if (flash) ctx.globalAlpha = 0.4;

  const scale = 3;
  const palette = {
    ...DRAGON_PALETTE,
    e: heat.breathing ? SPRITE.dragonEyeFire : SPRITE.dragonEye,
    t: dragon.flapFrame === 0 ? SPRITE.dragonWingLite : SPRITE.dragonWing,
  };
  const matrix = dragon.flapFrame === 0 ? DRAGON_UP : DRAGON_DOWN;

  ctx.save();
  if (dragon.facing < 0) {
    ctx.translate(Math.round(dragon.x + dragon.w), Math.round(dragon.y));
    ctx.scale(-1, 1);
    blit(ctx, 0, 0, scale, matrix, palette, false);
  } else {
    blit(ctx, dragon.x, dragon.y, scale, matrix, palette, false);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawCow(ctx, target) {
  if (target.roasted) {
    px(ctx, target.x + 4, target.y + 16, 26, 10, '#7a2e12');
    px(ctx, target.x + 8, target.y + 18, 16, 5, '#ff7a18');
    px(ctx, target.x + 26, target.y + 18, 6, 4, '#f3e6c8');
    return;
  }
  blit(ctx, target.x, target.y, 2, COW, {
    k: SPRITE.outline,
    w: SPRITE.cow,
    s: SPRITE.cowSpot,
    h: SPRITE.cowMuzzle,
    d: '#3a2a22',
  }, target.dir > 0);
}

export function drawVillager(ctx, target) {
  if (target.roasted) {
    px(ctx, target.x + 2, target.y + 24, 16, 6, '#3a3330');
    px(ctx, target.x + 5, target.y + 20, 10, 5, '#5a5048');
    return;
  }
  blit(ctx, target.x, target.y, 2, target.frame === 0 ? VILLAGER_A : VILLAGER_B, {
    k: SPRITE.outline,
    h: SPRITE.villagerHair,
    s: SPRITE.villagerSkin,
    c: SPRITE.villagerCloth,
    p: '#2a241c',
  }, target.dir > 0);
}

export function drawEnemy(ctx, enemy, time) {
  const x = enemy.x;
  const y = enemy.y;
  if (enemy.type === 'knight') {
    px(ctx, x + 7, y + 1, 12, 4, SPRITE.outline);
    px(ctx, x + 8, y + 2, 10, 8, SPRITE.knightArmor);
    px(ctx, x + 9, y + 4, 3, 2, '#dfe6f0');
    px(ctx, x + 5, y + 10, 16, 14, SPRITE.outline);
    px(ctx, x + 6, y + 11, 14, 12, SPRITE.knightArmor);
    px(ctx, x + 8, y + 13, 10, 3, SPRITE.knightDark);
    px(ctx, x + 1, y + 11, 7, 16, SPRITE.knightCape);
    px(ctx, x + 20, y + 14, 8, 3, '#e8edf5');
    px(ctx, x + 7, y + 24, 5, 8, SPRITE.knightDark);
    px(ctx, x + 14, y + 24, 5, 8, SPRITE.knightDark);
  } else if (enemy.type === 'archer') {
    px(ctx, x + 6, y + 1, 10, 8, SPRITE.villagerSkin);
    px(ctx, x + 5, y, 12, 4, '#2a4a30');
    px(ctx, x + 4, y + 9, 14, 14, SPRITE.archer);
    px(ctx, x + 6, y + 11, 10, 4, '#4d8a58');
    px(ctx, x + 17, y + 6, 3, 18, SPRITE.wood);
    px(ctx, x + 16, y + 8, 6, 2, '#d9c7a0');
    px(ctx, x + 5, y + 23, 5, 7, '#2a241c');
    px(ctx, x + 12, y + 23, 5, 7, '#2a241c');
  } else if (enemy.type === 'wizard') {
    px(ctx, x + 8, y - 2, 8, 8, SPRITE.wizard);
    px(ctx, x + 3, y + 6, 18, 5, SPRITE.wizardLite);
    px(ctx, x + 6, y + 8, 12, 7, SPRITE.villagerSkin);
    px(ctx, x + 3, y + 15, 18, 16, SPRITE.wizard);
    px(ctx, x + 6, y + 17, 12, 6, SPRITE.wizardLite);
    px(ctx, x + 19, y + 16, 5, 5, SPRITE.orb);
    px(ctx, x + 20, y + 17, 2, 2, '#f4e8ff');
  } else if (enemy.type === 'ballista') {
    px(ctx, x, y + 16, 42, 12, SPRITE.woodDark);
    px(ctx, x + 3, y + 18, 36, 8, SPRITE.wood);
    px(ctx, x + 8, y + 6, 26, 12, SPRITE.stoneDark);
    px(ctx, x + 10, y + 8, 22, 8, SPRITE.stone);
    px(ctx, x + 30, y + 4, 12, 4, '#c9b48a');
    px(ctx, x + 4, y + 26, 6, 4, '#2a241c');
    px(ctx, x + 32, y + 26, 6, 4, '#2a241c');
  } else if (enemy.type === 'catapult') {
    px(ctx, x + 2, y + 16, 36, 12, SPRITE.woodDark);
    px(ctx, x + 4, y + 18, 32, 8, SPRITE.wood);
    px(ctx, x + 8, y + 2, 6, 18, SPRITE.wood);
    px(ctx, x + 20, y + 1, 16, 6, SPRITE.woodDark);
    px(ctx, x + 28, y - 2, 10, 10, SPRITE.stone);
    px(ctx, x + 30, y, 4, 4, SPRITE.stoneLite);
    px(ctx, x + 6, y + 26, 6, 4, '#2a241c');
    px(ctx, x + 28, y + 26, 6, 4, '#2a241c');
  } else if (enemy.type === 'castle') {
    drawObstacle(ctx, { ...enemy, type: 'castle' });
  } else if (enemy.type === 'wyvern') {
    const flap = Math.sin((enemy.bob || 0) * 2) * 7;
    px(ctx, x + 8, y + 8, 28, 12, SPRITE.outline);
    px(ctx, x + 10, y + 9, 24, 10, SPRITE.wyvern);
    px(ctx, x + 14, y + 11, 14, 4, SPRITE.wyvernLite);
    px(ctx, x + 32, y + 7, 12, 9, SPRITE.wyvern);
    px(ctx, x + 40, y + 10, 3, 3, SPRITE.dragonEye);
    px(ctx, x + 12, y + 3 + flap, 18, 7, SPRITE.wyvernLite);
    px(ctx, x + 2, y + 12, 10, 4, SPRITE.wyvern);
    px(ctx, x, y + 13, 4, 3, SPRITE.dragonLite);
  } else if (enemy.type === 'bird') {
    const flap = Math.sin(time * 12 + enemy.x) > 0 ? -5 : 5;
    px(ctx, x + 4, y + 6, 18, 7, '#2c2830');
    px(ctx, x + 6, y + 7, 14, 4, '#5a5360');
    px(ctx, x + 18, y + 6, 8, 5, '#6a4a38');
    px(ctx, x + 7, y + 4 + flap, 14, 4, '#8a7a82');
    px(ctx, x + 24, y + 7, 2, 2, SPRITE.dragonEye);
  }

  if (enemy.hp < enemy.maxHp && enemy.type !== 'bird') {
    const ratio = Math.max(0, enemy.hp / enemy.maxHp);
    px(ctx, x, y - 8, enemy.w, 4, '#1a1010');
    px(ctx, x, y - 8, enemy.w * ratio, 4, '#e23b32');
  }
}

export function drawObstacle(ctx, obstacle) {
  const { x, y, w, h, type } = obstacle;
  if (type === 'tower' || type === 'castle') {
    px(ctx, x + 4, y + 12, w - 8, h - 12, SPRITE.stoneDark);
    px(ctx, x + 7, y + 16, w - 14, h - 20, SPRITE.stone);
    px(ctx, x + 10, y + 20, 4, h - 28, SPRITE.stoneLite);
    px(ctx, x, y + 6, w, 10, SPRITE.stoneLite);
    const teeth = type === 'castle' ? 6 : 4;
    const toothW = Math.floor(w / teeth);
    for (let i = 0; i < teeth; i += 2) {
      px(ctx, x + i * toothW, y, toothW - 2, 8, SPRITE.stoneLite);
    }
    px(ctx, x + w / 2 - 3, y + 24, 6, 12, '#1a1218');
    px(ctx, x + w / 2 - 3, y + 46, 6, 12, '#1a1218');
    if (type === 'castle') {
      px(ctx, x + 6, y - 12, 16, 20, SPRITE.stoneDark);
      px(ctx, x + 8, y - 10, 12, 16, SPRITE.stone);
      px(ctx, x + w - 22, y - 12, 16, 20, SPRITE.stoneDark);
      px(ctx, x + w - 20, y - 10, 12, 16, SPRITE.stone);
      px(ctx, x + w / 2 - 6, y + h - 22, 12, 22, '#2a1810');
    }
  } else if (type === 'steeple') {
    px(ctx, x + 6, y + h * 0.4, w - 12, h * 0.6, SPRITE.stone);
    px(ctx, x + 8, y + h * 0.45, 4, h * 0.4, SPRITE.stoneLite);
    for (let s = 0; s < 6; s += 1) {
      const frac = (s + 1) / 6;
      const sw = Math.round((w - 4) * frac);
      px(ctx, x + (w - sw) / 2, y + s * 6, sw, 7, s % 2 ? SPRITE.stone : SPRITE.stoneDark);
    }
    px(ctx, x + w / 2 - 1, y - 10, 3, 12, SPRITE.dragonHorn);
    px(ctx, x + w / 2 - 5, y - 6, 11, 3, SPRITE.dragonHorn);
  } else {
    px(ctx, x + w / 2 - 4, y + h - 18, 8, 18, SPRITE.woodDark);
    px(ctx, x + w / 2 - 2, y + h - 18, 3, 18, SPRITE.wood);
    for (let t = 0; t < 4; t += 1) {
      const tierW = w * (0.45 + (t / 4) * 0.55);
      px(ctx, x + (w - tierW) / 2, y + t * 16, tierW, 20, t % 2 ? SPRITE.pineLite : SPRITE.pine);
      px(ctx, x + (w - tierW) / 2 + 3, y + t * 16 + 3, Math.max(4, tierW * 0.3), 6, '#4d8a58');
    }
  }
}

export function drawProjectile(ctx, shot) {
  if (shot.type === 'arrow') {
    ctx.save();
    ctx.translate(shot.x + shot.w / 2, shot.y + shot.h / 2);
    ctx.rotate(Math.atan2(shot.vy, shot.vx));
    px(ctx, -10, -1, 18, 3, '#d9c7a0');
    px(ctx, 6, -3, 6, 7, '#e23b32');
    px(ctx, -12, -3, 4, 7, '#ff9a1f');
    ctx.restore();
  } else if (shot.type === 'orb') {
    px(ctx, shot.x - 7, shot.y - 7, 14, 14, '#5a2a86');
    px(ctx, shot.x - 5, shot.y - 5, 10, 10, SPRITE.orb);
    px(ctx, shot.x - 2, shot.y - 2, 4, 4, '#f4e8ff');
  } else {
    px(ctx, shot.x, shot.y + 3, shot.w, shot.h - 6, SPRITE.stoneDark);
    px(ctx, shot.x + 3, shot.y, shot.w - 6, shot.h, SPRITE.stone);
    px(ctx, shot.x + 5, shot.y + 3, 4, 4, SPRITE.stoneLite);
    px(ctx, shot.x + shot.w - 2, shot.y + 4, 6, 6, SPRITE.fireMid);
  }
}
