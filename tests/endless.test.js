import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  endlessBaseSpeed,
  endlessDistanceScore,
  endlessMilestoneCrossed,
  endlessSpawnIntervals,
  endlessSpeed,
} from '../src/game/endless.js';
import { Game } from '../src/game/Game.js';

describe('endless scaling', () => {
  it('starts slower on narrow screens and ramps toward the speed cap', () => {
    assert.equal(endlessBaseSpeed(500), 270);
    assert.equal(endlessBaseSpeed(960), 330);
    assert.equal(endlessSpeed(0, 960), 330);
    assert.equal(endlessSpeed(10, 960), 330 + 52);
    assert.equal(endlessSpeed(200, 960), 680);
  });

  it('scores distance from current speed and fires 500-point milestones', () => {
    assert.equal(endlessDistanceScore(330, 1), 330 * 0.035);
    assert.equal(endlessMilestoneCrossed(499, 0), null);
    assert.equal(endlessMilestoneCrossed(500, 0), 1);
    assert.equal(endlessMilestoneCrossed(1000, 1), 2);
  });

  it('tightens spawn intervals as the run goes on', () => {
    const early = endlessSpawnIntervals(0);
    const late = endlessSpawnIntervals(100);
    assert.ok(late.targets < early.targets);
    assert.ok(late.obstacles < early.obstacles);
    assert.ok(late.airHazards < early.airHazards);
    assert.equal(late.targets, 0.85);
  });

  it('increases live endless speed over elapsed time', () => {
    const game = new Game({ viewportWidth: 960, rng: () => 0.3 });
    game.start('endless');
    const startSpeed = game.endless.gameSpeed;
    for (let i = 0; i < 120; i += 1) {
      game.health.invuln = 99;
      game.update(0.05, { up: false, down: false, left: false, right: false, fire: false });
    }
    assert.ok(game.endless.elapsedTime > 5);
    assert.ok(game.endless.gameSpeed > startSpeed);
  });
});
