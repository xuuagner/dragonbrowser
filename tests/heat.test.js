import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHeatState, updateHeat } from '../src/game/heat.js';
import {
  HEAT_DRAIN_PER_SEC,
  HEAT_OVERHEAT_CLEAR,
  HEAT_OVERHEAT_RECHARGE_PER_SEC,
  HEAT_RECHARGE_PER_SEC,
} from '../src/game/constants.js';

describe('heat / cooldown math', () => {
  it('drains flame fuel while breathing fire', () => {
    const heat = createHeatState();
    const next = updateHeat(heat, true, 0.5);
    assert.equal(next.breathing, true);
    assert.equal(next.fuel, 100 - HEAT_DRAIN_PER_SEC * 0.5);
    assert.equal(next.overheated, false);
  });

  it('overheats at empty fuel and stops the breath', () => {
    let heat = createHeatState();
    heat = updateHeat(heat, true, 100 / HEAT_DRAIN_PER_SEC);
    assert.equal(heat.fuel, 0);
    assert.equal(heat.overheated, true);
    assert.equal(heat.breathing, false);

    const blocked = updateHeat(heat, true, 0.2);
    assert.equal(blocked.breathing, false);
    assert.equal(blocked.overheated, true);
  });

  it('recharges faster when not overheated and clears overheat at 45 fuel', () => {
    let heat = { fuel: 10, overheated: false, breathing: false };
    heat = updateHeat(heat, false, 1);
    assert.equal(heat.fuel, 10 + HEAT_RECHARGE_PER_SEC);

    heat = { fuel: 0, overheated: true, breathing: false };
    heat = updateHeat(heat, false, 1);
    assert.equal(heat.fuel, HEAT_OVERHEAT_RECHARGE_PER_SEC);
    assert.equal(heat.overheated, true);

    heat = { fuel: HEAT_OVERHEAT_CLEAR - 1, overheated: true, breathing: false };
    heat = updateHeat(heat, false, 1);
    assert.ok(heat.fuel >= HEAT_OVERHEAT_CLEAR);
    assert.equal(heat.overheated, false);
  });
});
