import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createComboState, registerComboHit, tickCombo } from '../src/game/combo.js';
import { COMBO_MAX, COMBO_WINDOW } from '../src/game/constants.js';

describe('combo scoring', () => {
  it('awards base points times the current combo, then raises the multiplier', () => {
    let combo = createComboState();
    const first = registerComboHit(combo, 50);
    assert.equal(first.earned, 50);
    assert.equal(first.state.combo, 2);
    assert.equal(first.state.timer, COMBO_WINDOW);

    const second = registerComboHit(first.state, 75);
    assert.equal(second.earned, 150);
    assert.equal(second.state.combo, 3);
    assert.equal(second.state.maxCombo, 3);
  });

  it('caps the combo at 10 and decays back to x1 after the window', () => {
    let combo = createComboState();
    for (let i = 0; i < 12; i += 1) {
      combo = registerComboHit(combo, 10).state;
    }
    assert.equal(combo.combo, COMBO_MAX);

    combo = tickCombo(combo, COMBO_WINDOW - 0.1);
    assert.equal(combo.combo, COMBO_MAX);
    combo = tickCombo(combo, 0.2);
    assert.equal(combo.combo, 1);
  });
});
