import {
  HEAT_DRAIN_PER_SEC,
  HEAT_MAX,
  HEAT_OVERHEAT_CLEAR,
  HEAT_OVERHEAT_RECHARGE_PER_SEC,
  HEAT_RECHARGE_PER_SEC,
} from './constants.js';

export function createHeatState() {
  return {
    fuel: HEAT_MAX,
    overheated: false,
    breathing: false,
  };
}

export function canBreatheFire(heat) {
  return !heat.overheated && heat.fuel > 0;
}

export function updateHeat(heat, wantsFire, dt) {
  const next = {
    fuel: heat.fuel,
    overheated: heat.overheated,
    breathing: false,
  };

  if (wantsFire && canBreatheFire(heat)) {
    next.breathing = true;
    next.fuel -= HEAT_DRAIN_PER_SEC * dt;
    if (next.fuel <= 0) {
      next.fuel = 0;
      next.overheated = true;
      next.breathing = false;
    }
    return next;
  }

  const recharge = heat.overheated ? HEAT_OVERHEAT_RECHARGE_PER_SEC : HEAT_RECHARGE_PER_SEC;
  next.fuel = Math.min(HEAT_MAX, heat.fuel + recharge * dt);
  if (next.overheated && next.fuel >= HEAT_OVERHEAT_CLEAR) {
    next.overheated = false;
  }
  return next;
}

export function heatRatio(heat) {
  return Math.max(0, Math.min(1, heat.fuel / HEAT_MAX));
}
