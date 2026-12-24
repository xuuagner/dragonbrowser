import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  campaignScrollSpeed,
  campaignStageBonus,
  campaignStageTarget,
  clearShowdown,
  createCampaignState,
  shouldBeginShowdown,
  showdownRoster,
  tickCampaignScroll,
} from '../src/game/campaign.js';
import { Game } from '../src/game/Game.js';
import { CAMPAIGN_FINAL_STAGE } from '../src/game/constants.js';

describe('campaign stage progression and showdown trigger', () => {
  it('scales stage distance, speed, and clear bonus from Dragon Roaster 2', () => {
    assert.equal(campaignStageTarget(1), 1400);
    assert.equal(campaignStageTarget(2), 1750);
    assert.equal(campaignScrollSpeed(1), 230);
    assert.equal(campaignScrollSpeed(3), 266);
    assert.equal(campaignStageBonus(4), 1200);
  });

  it('triggers a showdown once the stage distance is reached', () => {
    assert.equal(shouldBeginShowdown(1399, 1), false);
    assert.equal(shouldBeginShowdown(1400, 1), true);

    let campaign = createCampaignState();
    const before = tickCampaignScroll(campaign, 1);
    assert.equal(before.triggeredShowdown, false);
    assert.equal(before.campaign.phase, 'SCROLL');

    campaign = { ...campaign, stageDistance: 1390 };
    const after = tickCampaignScroll(campaign, 1);
    assert.equal(after.triggeredShowdown, true);
    assert.equal(after.campaign.phase, 'SHOWDOWN');
  });

  it('builds escalating showdown rosters and advances or wins after a clear', () => {
    assert.deepEqual(showdownRoster(1), ['knight', 'archer', 'wizard']);
    assert.ok(showdownRoster(2).includes('ballista'));
    assert.ok(showdownRoster(2).includes('wyvern'));
    assert.ok(showdownRoster(3).filter((type) => type === 'wyvern').length >= 2);

    const next = clearShowdown({ ...createCampaignState(), stage: 1, phase: 'SHOWDOWN' });
    assert.equal(next.stage, 2);
    assert.equal(next.phase, 'SCROLL');
    assert.equal(next.night, true);

    const victory = clearShowdown({
      ...createCampaignState(),
      stage: CAMPAIGN_FINAL_STAGE,
      phase: 'SHOWDOWN',
    });
    assert.equal(victory.victory, true);
    assert.equal(victory.phase, 'VICTORY');
  });

  it('starts a campaign showdown from the live game loop', () => {
    const game = new Game({ rng: () => 0.2 });
    game.start('campaign');
    game.campaign.stageDistance = game.campaign.stageTargetDistance;
    game.update(0.016, { up: false, down: false, left: false, right: false, fire: false });
    assert.equal(game.campaign.phase, 'SHOWDOWN');
    assert.ok(game.enemies.length >= 3);
  });
});
