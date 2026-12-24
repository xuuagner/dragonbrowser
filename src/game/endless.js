import {
  ENDLESS_BASE_SPEED_NARROW,
  ENDLESS_BASE_SPEED_WIDE,
  ENDLESS_DISTANCE_SCORE,
  ENDLESS_MAX_SPEED,
  ENDLESS_MILESTONE,
  ENDLESS_SPEED_PER_SEC,
} from './constants.js';

export function endlessBaseSpeed(viewportWidth) {
  return viewportWidth < 640 ? ENDLESS_BASE_SPEED_NARROW : ENDLESS_BASE_SPEED_WIDE;
}

export function endlessSpeed(elapsedTime, viewportWidth) {
  return Math.min(
    ENDLESS_MAX_SPEED,
    endlessBaseSpeed(viewportWidth) + elapsedTime * ENDLESS_SPEED_PER_SEC,
  );
}

export function endlessDistanceScore(speed, dt) {
  return speed * dt * ENDLESS_DISTANCE_SCORE;
}

export function endlessMilestoneIndex(score) {
  return Math.floor(score / ENDLESS_MILESTONE);
}

export function endlessMilestoneCrossed(score, lastMilestone) {
  const current = endlessMilestoneIndex(score);
  return current > lastMilestone ? current : null;
}

export function endlessSpawnIntervals(elapsedTime) {
  return {
    targets: Math.max(0.85, 2.2 - elapsedTime * 0.015),
    obstacles: Math.max(1.15, 2.5 - elapsedTime * 0.018),
    airHazards: Math.max(1.35, 3.1 - elapsedTime * 0.02),
  };
}

export function createEndlessState(viewportWidth) {
  return {
    elapsedTime: 0,
    gameSpeed: endlessBaseSpeed(viewportWidth),
    lastMilestone: 0,
    night: false,
    cowsRoasted: 0,
    villagersScorched: 0,
  };
}

export function tickEndless(endless, dt, viewportWidth) {
  const elapsedTime = endless.elapsedTime + dt;
  return {
    ...endless,
    elapsedTime,
    gameSpeed: endlessSpeed(elapsedTime, viewportWidth),
  };
}
