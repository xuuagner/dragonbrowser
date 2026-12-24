import { COMBO_MAX, COMBO_WINDOW } from './constants.js';

export function createComboState() {
  return {
    combo: 1,
    maxCombo: 1,
    timer: 0,
  };
}

export function tickCombo(state, dt) {
  if (state.combo <= 1) {
    return { combo: 1, maxCombo: state.maxCombo, timer: 0 };
  }
  const timer = state.timer - dt;
  if (timer <= 0) {
    return { combo: 1, maxCombo: state.maxCombo, timer: 0 };
  }
  return { combo: state.combo, maxCombo: state.maxCombo, timer };
}

export function registerComboHit(state, basePoints) {
  const earned = basePoints * state.combo;
  const combo = Math.min(COMBO_MAX, state.combo + 1);
  return {
    earned,
    state: {
      combo,
      maxCombo: Math.max(state.maxCombo, combo),
      timer: COMBO_WINDOW,
    },
  };
}

export function addFlatScore(basePoints) {
  return basePoints;
}
