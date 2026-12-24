import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { applyDamage, createHealth, isInvulnerable, tickHealth } from '../src/game/health.js';
import { INVULN_DURATION } from '../src/game/constants.js';

describe('HP, damage, and invulnerability', () => {
  it('subtracts HP and starts an invulnerability window', () => {
    const start = createHealth(5);
    const hit = applyDamage(start, 1);
    assert.equal(hit.applied, true);
    assert.equal(hit.died, false);
    assert.equal(hit.health.hp, 4);
    assert.equal(hit.health.invuln, INVULN_DURATION);
    assert.equal(isInvulnerable(hit.health), true);
  });

  it('ignores damage while invulnerable', () => {
    const wounded = applyDamage(createHealth(5), 1).health;
    const blocked = applyDamage(wounded, 1);
    assert.equal(blocked.applied, false);
    assert.equal(blocked.health.hp, 4);
  });

  it('lets damage land again after invulnerability expires and dies at 0 HP', () => {
    let health = applyDamage(createHealth(2), 1).health;
    health = tickHealth(health, INVULN_DURATION);
    assert.equal(health.invuln, 0);
    const lethal = applyDamage(health, 1);
    assert.equal(lethal.died, true);
    assert.equal(lethal.health.hp, 0);
    assert.equal(lethal.health.alive, false);
  });
});
