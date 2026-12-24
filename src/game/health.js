import { HIT_DAMAGE, INVULN_DURATION } from './constants.js';

export function createHealth(maxHp) {
  return {
    hp: maxHp,
    maxHp,
    invuln: 0,
    alive: true,
    lastHitFlash: 0,
  };
}

export function tickHealth(health, dt) {
  return {
    ...health,
    invuln: Math.max(0, health.invuln - dt),
    lastHitFlash: Math.max(0, health.lastHitFlash - dt),
  };
}

export function isInvulnerable(health) {
  return health.invuln > 0;
}

export function applyDamage(health, amount = HIT_DAMAGE) {
  if (!health.alive || isInvulnerable(health)) {
    return { health, applied: false, died: false };
  }

  const hp = Math.max(0, health.hp - amount);
  const died = hp <= 0;
  return {
    applied: true,
    died,
    health: {
      hp,
      maxHp: health.maxHp,
      invuln: died ? 0 : INVULN_DURATION,
      alive: !died,
      lastHitFlash: 0.28,
    },
  };
}

export function heal(health, amount = 1) {
  if (!health.alive) return health;
  return {
    ...health,
    hp: Math.min(health.maxHp, health.hp + amount),
  };
}
