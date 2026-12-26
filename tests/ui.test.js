import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { titleHitTest } from '../src/render/hud.js';
import { computePlayfield, letterboxInsets } from '../src/render/framing.js';
import { shouldShowTouchUi } from '../src/input/TouchControls.js';
import { Input } from '../src/input/Input.js';
import {
  DRAGON_HORIZONTAL_SPEED,
  DRAGON_VERTICAL_SPEED,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
} from '../src/game/constants.js';

describe('title menu layout', () => {
  it('keeps Campaign and Endless stacked and hittable', () => {
    assert.equal(titleHitTest(480, 273), 0);
    assert.equal(titleHitTest(480, 333), 1);
    assert.equal(titleHitTest(480, 200), -1);
  });
});

describe('tall-screen letterbox framing', () => {
  it('keeps the 960x540 canvas uncropped on a 390x844 phone', () => {
    const field = computePlayfield(390, 844);
    assert.equal(LOGICAL_WIDTH, 960);
    assert.equal(LOGICAL_HEIGHT, 540);
    assert.ok(Math.abs(field.width - 390) < 0.001);
    assert.ok(field.height < 844);
    const insets = letterboxInsets(390, 844);
    assert.ok(insets.top > 200);
    assert.ok(insets.bottom > 200);
    assert.equal(insets.left, 0);
  });

  it('letterboxes nearly square Fold viewports without cropping', () => {
    const field = computePlayfield(884, 1104);
    assert.ok(field.width <= 884);
    assert.ok(field.height < 1104);
    assert.ok(Math.abs(field.width / field.height - 960 / 540) < 0.001);
    const insets = letterboxInsets(884, 1104);
    assert.ok(insets.top > 80);
    assert.ok(insets.bottom > 80);
  });
});

describe('touch UI helpers', () => {
  it('shows phone touch controls on a tall 390-wide viewport', () => {
    const fakeWindow = {
      innerWidth: 390,
      innerHeight: 844,
      navigator: { maxTouchPoints: 0 },
      matchMedia: () => ({ matches: false }),
    };
    assert.equal(shouldShowTouchUi(fakeWindow), true);
  });

  it('merges keyboard and on-screen touch without changing flight speeds', () => {
    const input = new Input();
    input.touch.up = true;
    input.state.fire = true;
    assert.deepEqual(input.mergedState(), {
      up: true,
      down: false,
      left: false,
      right: false,
      fire: true,
    });
    assert.equal(DRAGON_VERTICAL_SPEED, 285);
    assert.equal(DRAGON_HORIZONTAL_SPEED, 210);
  });
});
