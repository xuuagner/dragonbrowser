import {
  CAMPAIGN_BASE_DISTANCE,
  CAMPAIGN_BASE_SPEED,
  CAMPAIGN_DISTANCE_STEP,
  CAMPAIGN_FINAL_STAGE,
  CAMPAIGN_SPEED_STEP,
} from './constants.js';

export function campaignStageTarget(stage) {
  return CAMPAIGN_BASE_DISTANCE + (stage - 1) * CAMPAIGN_DISTANCE_STEP;
}

export function campaignScrollSpeed(stage) {
  return CAMPAIGN_BASE_SPEED + (stage - 1) * CAMPAIGN_SPEED_STEP;
}

export function campaignEnemyScale(stage) {
  return 1 + (stage - 1) * 0.25;
}

export function campaignStageBonus(stage) {
  return stage * 300;
}

export function campaignIsNight(stage) {
  return stage % 2 === 0;
}

export function campaignStageName(stage) {
  if (stage === 1) return 'GREEN VALLEY';
  return campaignIsNight(stage) ? 'MOONLIT SIEGE' : 'SUNLIT KINGDOM';
}

export function shouldBeginShowdown(stageDistance, stage) {
  return stageDistance >= campaignStageTarget(stage);
}

export function showdownRoster(stage) {
  const roster = ['knight', 'archer', 'wizard'];
  if (stage >= 2) {
    roster.push('ballista', 'wyvern', 'catapult');
  }
  if (stage >= 3) {
    roster.push('knight', 'archer', 'wyvern');
  }
  if (stage >= 4) {
    roster.push('wizard', 'ballista');
  }
  if (stage >= 5) {
    roster.push('wyvern', 'knight', 'wizard');
  }
  return roster;
}

export function createCampaignState() {
  return {
    stage: 1,
    phase: 'SCROLL',
    stageDistance: 0,
    stageTargetDistance: campaignStageTarget(1),
    night: false,
    bannerTimer: 2.0,
    bannerText: 'STAGE 1: GREEN VALLEY',
    victory: false,
  };
}

export function tickCampaignScroll(campaign, dt) {
  const speed = campaignScrollSpeed(campaign.stage);
  const stageDistance = campaign.stageDistance + speed * dt;
  if (shouldBeginShowdown(stageDistance, campaign.stage)) {
    return {
      campaign: {
        ...campaign,
        phase: 'SHOWDOWN',
        stageDistance,
        bannerTimer: 2.2,
        bannerText: `STAGE ${campaign.stage} SHOWDOWN! CLEAR ALL FOES!`,
      },
      triggeredShowdown: true,
      speed,
    };
  }
  return {
    campaign: { ...campaign, stageDistance },
    triggeredShowdown: false,
    speed,
  };
}

export function clearShowdown(campaign) {
  if (campaign.stage >= CAMPAIGN_FINAL_STAGE) {
    return {
      ...campaign,
      phase: 'VICTORY',
      victory: true,
      bannerTimer: 3,
      bannerText: 'THE KINGDOM IS ASH. VICTORY!',
    };
  }

  const stage = campaign.stage + 1;
  return {
    stage,
    phase: 'SCROLL',
    stageDistance: 0,
    stageTargetDistance: campaignStageTarget(stage),
    night: campaignIsNight(stage),
    bannerTimer: 2.4,
    bannerText: `STAGE ${stage} - ${campaignStageName(stage)}`,
    victory: false,
  };
}

export function campaignProgress(campaign) {
  if (campaign.phase !== 'SCROLL') return 1;
  return Math.max(0, Math.min(1, campaign.stageDistance / campaign.stageTargetDistance));
}
