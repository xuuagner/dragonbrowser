import {
  CAMPAIGN_MAX_HP,
  DRAGON_HORIZONTAL_SPEED,
  DRAGON_VERTICAL_SPEED,
  ENDLESS_MAX_HP,
  FIRE_ENEMY_DPS,
  GROUND_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  POINTS,
} from './constants.js';
import { createHeatState, updateHeat } from './heat.js';
import { createComboState, registerComboHit, tickCombo } from './combo.js';
import { applyDamage, createHealth, heal, tickHealth } from './health.js';
import {
  campaignEnemyScale,
  campaignProgress,
  campaignScrollSpeed,
  campaignStageBonus,
  clearShowdown,
  createCampaignState,
  showdownRoster,
  tickCampaignScroll,
} from './campaign.js';
import {
  createEndlessState,
  endlessDistanceScore,
  endlessMilestoneCrossed,
  endlessSpawnIntervals,
  tickEndless,
} from './endless.js';
import { dragonHitbox, rectsOverlap } from './collision.js';

const IDLE_INPUT = {
  up: false,
  down: false,
  left: false,
  right: false,
  fire: false,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export class Game {
  constructor({
    width = LOGICAL_WIDTH,
    height = LOGICAL_HEIGHT,
    viewportWidth = 960,
    rng = Math.random,
    audio = null,
  } = {}) {
    this.width = width;
    this.height = height;
    this.viewportWidth = viewportWidth;
    this.rng = rng;
    this.audio = audio;
    this.groundY = GROUND_Y;
    this.mode = 'title';
    this.screen = 'title';
    this.paused = false;
    this.titleIndex = 0;
    this.hiScore = 0;
    this.resetWorld();
  }

  setHiScore(value) {
    this.hiScore = Math.max(0, Math.floor(value) || 0);
  }

  resetWorld() {
    this.score = 0;
    this.shake = 0;
    this.timeOfDay = 0;
    this.scroll = 0;
    this.bannerTimer = 0;
    this.bannerText = '';
    this.deathReason = '';
    this.heat = createHeatState();
    this.combo = createComboState();
    this.health = createHealth(CAMPAIGN_MAX_HP);
    this.campaign = createCampaignState();
    this.endless = createEndlessState(this.viewportWidth);
    this.dragon = this.createDragon();
    this.targets = [];
    this.obstacles = [];
    this.enemies = [];
    this.projectiles = [];
    this.fireParticles = [];
    this.embers = [];
    this.ashParticles = [];
    this.floatingTexts = [];
    this.groundFires = [];
    this.clouds = this.makeClouds();
    this.mountains = this.makeMountains();
    this.villages = this.makeVillages();
    this.spawn = { targets: 0.2, obstacles: 1.1, air: 1.6, extras: 2.2 };
  }

  createDragon() {
    return {
      x: 118,
      y: 210,
      vx: 0,
      vy: 0,
      w: 96,
      h: 48,
      facing: 1,
      minY: 52,
      maxY: this.groundY - 62,
      flapTimer: 0,
      flapFrame: 0,
      mouthX: 0,
      mouthY: 0,
    };
  }

  makeClouds() {
    const clouds = [];
    for (let i = 0; i < 7; i += 1) {
      clouds.push({
        x: this.rng() * this.width,
        y: 36 + this.rng() * 150,
        w: 54 + this.rng() * 70,
        speed: 16 + this.rng() * 18,
      });
    }
    return clouds;
  }

  makeMountains() {
    const mountains = [];
    let x = -40;
    while (x < this.width + 280) {
      const w = 140 + this.rng() * 160;
      mountains.push({
        x,
        w,
        h: 70 + this.rng() * 80,
        castle: this.rng() > 0.55,
      });
      x += w * 0.72;
    }
    return mountains;
  }

  makeVillages() {
    const villages = [];
    let x = 20;
    while (x < this.width + 240) {
      villages.push({
        x,
        w: 70 + this.rng() * 50,
        burning: this.rng() > 0.45,
      });
      x += 150 + this.rng() * 90;
    }
    return villages;
  }

  start(mode) {
    this.resetWorld();
    this.mode = mode;
    this.screen = 'playing';
    this.paused = false;
    this.health = createHealth(mode === 'campaign' ? CAMPAIGN_MAX_HP : ENDLESS_MAX_HP);
    if (mode === 'campaign') {
      this.bannerTimer = this.campaign.bannerTimer;
      this.bannerText = this.campaign.bannerText;
      this.timeOfDay = 0.08;
    } else {
      this.bannerTimer = 1.6;
      this.bannerText = 'ENDLESS FLIGHT';
      this.timeOfDay = 0.05;
    }
    this.spawnTargetGroup();
    this.targets.forEach((target, index) => {
      target.x = 420 + index * 70;
    });
    this.audio?.playStart();
  }

  returnToTitle() {
    this.screen = 'title';
    this.mode = 'title';
    this.paused = false;
    this.resetWorld();
  }

  togglePause() {
    if (this.screen !== 'playing') return this.paused;
    this.paused = !this.paused;
    return this.paused;
  }

  snapshot() {
    return {
      screen: this.screen,
      mode: this.mode,
      paused: this.paused,
      score: Math.floor(this.score),
      hiScore: this.hiScore,
      heat: { ...this.heat },
      combo: { ...this.combo },
      health: { ...this.health },
      campaign: { ...this.campaign, progress: campaignProgress(this.campaign) },
      endless: { ...this.endless },
      dragon: { ...this.dragon, breathing: this.heat.breathing },
      counts: {
        targets: this.targets.length,
        obstacles: this.obstacles.length,
        enemies: this.enemies.length,
        projectiles: this.projectiles.length,
        fire: this.fireParticles.length,
      },
      timeOfDay: this.timeOfDay,
      bannerText: this.bannerText,
      deathReason: this.deathReason,
    };
  }

  update(dt, input = IDLE_INPUT) {
    const step = Math.min(0.05, Math.max(0, dt));
    this.updateBackdrop(step);

    this.dragon.flapTimer += step;
    const flapInterval = this.heat.breathing ? 0.11 : 0.16;
    if (this.dragon.flapTimer >= flapInterval) {
      this.dragon.flapTimer = 0;
      this.dragon.flapFrame = 1 - this.dragon.flapFrame;
      if (this.screen === 'playing' && !this.paused && this.dragon.flapFrame === 0) {
        this.audio?.playFlap();
      }
    }

    if (this.screen === 'title') {
      this.dragon.y = 188 + Math.sin(performanceNow() * 0.0032) * 10;
      this.timeOfDay = (this.timeOfDay + step * 0.035) % 1;
      return;
    }

    if (this.shake > 0) this.shake = Math.max(0, this.shake - step * 18);
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - step);

    if (this.screen !== 'playing' || this.paused) {
      this.updateParticles(step, 40);
      return;
    }

    this.health = tickHealth(this.health, step);
    this.combo = tickCombo(this.combo, step);
    this.updateDragon(step, input);
    this.updateFire(step, input);
    this.updateWorldEntities(step);
    this.updateParticles(step, this.currentSpeed());
    this.checkCollisions();
    this.maybeAdvanceMode(step);
  }

  currentSpeed() {
    if (this.mode === 'endless') return this.endless.gameSpeed;
    if (this.campaign.phase === 'SHOWDOWN' || this.campaign.phase === 'VICTORY') return 48;
    return campaignScrollSpeed(this.campaign.stage);
  }

  updateBackdrop(dt) {
    const speed = this.screen === 'playing' ? this.currentSpeed() : 70;
    this.scroll = (this.scroll + speed * dt) % 64;
    this.clouds.forEach((cloud) => {
      cloud.x -= cloud.speed * (this.campaign.phase === 'SHOWDOWN' ? 0.35 : 1) * dt;
      if (cloud.x + cloud.w < -20) {
        cloud.x = this.width + 30;
        cloud.y = 36 + this.rng() * 150;
      }
    });
    this.mountains.forEach((mountain) => {
      mountain.x -= speed * 0.18 * dt;
      if (mountain.x + mountain.w < -30) {
        const maxX = this.mountains.reduce((acc, item) => Math.max(acc, item.x + item.w), this.width);
        mountain.x = maxX - 24;
      }
    });
    this.villages.forEach((village) => {
      village.x -= speed * 0.42 * dt;
      if (village.x + village.w < -20) village.x = this.width + 40;
    });
  }

  updateDragon(dt, input) {
    const vertical = DRAGON_VERTICAL_SPEED;
    if (input.up && !input.down) this.dragon.vy = -vertical;
    else if (input.down && !input.up) this.dragon.vy = vertical;
    else this.dragon.vy *= 0.001 ** dt;

    if (input.left && !input.right) {
      this.dragon.vx = -DRAGON_HORIZONTAL_SPEED;
      this.dragon.facing = -1;
    } else if (input.right && !input.left) {
      this.dragon.vx = DRAGON_HORIZONTAL_SPEED;
      this.dragon.facing = 1;
    } else {
      this.dragon.vx *= 0.001 ** dt;
      if (this.mode === 'campaign' && this.campaign.phase === 'SCROLL') {
        this.dragon.facing = 1;
      }
    }

    this.dragon.x = clamp(this.dragon.x + this.dragon.vx * dt, 28, this.width - this.dragon.w - 28);
    this.dragon.y = clamp(this.dragon.y + this.dragon.vy * dt, this.dragon.minY, this.dragon.maxY);
  }

  updateFire(dt, input) {
    this.heat = updateHeat(this.heat, Boolean(input.fire), dt);
    if (!this.heat.breathing) return;

    this.audio?.playFireBreath();
    this.emitFireBreath();
    this.applyFlameToEnemies(dt);
  }

  emitFireBreath() {
    const facing = this.dragon.facing;
    this.dragon.mouthX = facing === 1 ? this.dragon.x + this.dragon.w * 0.9 : this.dragon.x + this.dragon.w * 0.1;
    this.dragon.mouthY = this.dragon.y + this.dragon.h * 0.52;
    for (let i = 0; i < 5; i += 1) {
      const spread = (this.rng() - 0.5) * 90;
      this.fireParticles.push({
        x: this.dragon.mouthX + (this.rng() - 0.5) * 6,
        y: this.dragon.mouthY + (this.rng() - 0.5) * 6,
        vx: facing * (150 + this.rng() * 70) + spread * 0.35 + this.currentSpeed() * 0.12,
        vy: 250 + this.rng() * 110,
        size: 5 + this.rng() * 7,
        life: 0.42 + this.rng() * 0.18,
        maxLife: 0.6,
      });
      this.embers.push({
        x: this.dragon.mouthX,
        y: this.dragon.mouthY,
        vx: facing * (40 + this.rng() * 80) + (this.rng() - 0.5) * 40,
        vy: 40 + this.rng() * 90,
        size: 2 + this.rng() * 3,
        life: 0.35 + this.rng() * 0.3,
        maxLife: 0.65,
      });
    }
  }

  flameBoxes() {
    const boxes = [];
    const mouthX = this.dragon.facing === 1 ? this.dragon.x + this.dragon.w - 4 : this.dragon.x + 4;
    const mouthY = this.dragon.y + 22;
    for (let step = 1; step <= 4; step += 1) {
      const reachX = this.dragon.facing * step * 34;
      const reachY = step * 40;
      const boxSize = 24 + step * 8;
      boxes.push({
        x: mouthX + reachX - boxSize / 2,
        y: mouthY + reachY - boxSize / 2,
        w: boxSize,
        h: boxSize,
      });
    }
    return boxes;
  }

  applyFlameToEnemies(dt) {
    const boxes = this.flameBoxes();
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      if (!boxes.some((box) => rectsOverlap(box, enemy))) continue;
      enemy.hp -= FIRE_ENEMY_DPS * dt;
      if (this.rng() < 0.4) {
        this.spawnBurst(enemy.x + enemy.w / 2, enemy.y + 8, ['#ffb347', '#ff6a1a']);
      }
      if (enemy.hp <= 0) this.defeatEnemy(i);
    }
  }

  updateWorldEntities(dt) {
    const speed = this.currentSpeed();
    const scrolling = !(this.mode === 'campaign' && this.campaign.phase !== 'SCROLL');

    this.maybeSpawn(dt);

    this.targets.forEach((target) => {
      if (scrolling) target.x -= speed * dt;
      if (!target.roasted) {
        const panic = target.type === 'villager' && this.heat.breathing && Math.abs(target.x - this.dragon.x) < 280 ? 1.8 : 1;
        target.x += target.dir * target.speed * panic * dt;
        target.anim += dt;
        if (target.anim > (target.type === 'cow' ? 0.35 : 0.14)) {
          target.anim = 0;
          target.frame = 1 - target.frame;
        }
      } else {
        target.roastTimer -= dt;
      }
      if (this.campaign.phase === 'SHOWDOWN') {
        if (target.x < 24) {
          target.x = 24;
          target.dir = 1;
        }
        if (target.x + target.w > this.width - 24) {
          target.x = this.width - 24 - target.w;
          target.dir = -1;
        }
      }
    });
    this.targets = this.targets.filter((target) => target.x + target.w > -50 && target.roastTimer > -0.2);

    this.obstacles.forEach((obstacle) => {
      if (scrolling) obstacle.x -= speed * dt;
    });
    this.obstacles = this.obstacles.filter((obstacle) => obstacle.x + obstacle.w > -60);

    this.enemies.forEach((enemy) => this.updateEnemy(enemy, dt, speed, scrolling));
    this.enemies = this.enemies.filter((enemy) => enemy.hp > 0 && (this.campaign.phase === 'SHOWDOWN' || enemy.x + enemy.w > -70));

    this.projectiles.forEach((shot) => {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      if (shot.gravity) shot.vy += shot.gravity * dt;
    });
    this.projectiles = this.projectiles.filter(
      (shot) => shot.x > -40 && shot.x < this.width + 40 && shot.y > -40 && shot.y < this.groundY + 24,
    );
  }

  updateEnemy(enemy, dt, speed, scrolling) {
    if (scrolling) enemy.x -= speed * dt;
    if (enemy.type === 'wyvern') {
      enemy.bob += dt * 4;
      enemy.x += enemy.vx * dt;
      enemy.y += Math.sin(enemy.bob) * 32 * dt;
      if (enemy.x < 30) {
        enemy.x = 30;
        enemy.vx = Math.abs(enemy.vx);
      }
      if (enemy.x + enemy.w > this.width - 30) {
        enemy.x = this.width - 30 - enemy.w;
        enemy.vx = -Math.abs(enemy.vx);
      }
    } else if (enemy.type === 'knight') {
      const targetX = this.dragon.x + this.dragon.w / 2;
      enemy.vx = targetX > enemy.x ? 82 : -82;
      enemy.x += enemy.vx * dt;
    } else if (enemy.type !== 'ballista' && enemy.type !== 'catapult' && enemy.type !== 'castle') {
      enemy.x += enemy.vx * dt;
    }

    if (this.campaign.phase === 'SHOWDOWN' && enemy.type !== 'wyvern') {
      if (enemy.x < 24) {
        enemy.x = 24;
        enemy.vx = Math.abs(enemy.vx || 40);
      }
      if (enemy.x + enemy.w > this.width - 24) {
        enemy.x = this.width - 24 - enemy.w;
        enemy.vx = -Math.abs(enemy.vx || 40);
      }
    }

    enemy.cooldown -= dt;
    if (enemy.cooldown > 0 || enemy.x < 8 || enemy.x > this.width - 8) return;
    this.enemyAttack(enemy);
  }

  enemyAttack(enemy) {
    const dx = this.dragon.x + this.dragon.w / 2 - (enemy.x + enemy.w / 2);
    const dy = this.dragon.y + this.dragon.h / 2 - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (enemy.type === 'archer' || enemy.type === 'wyvern') {
      enemy.cooldown = 1.8 + this.rng() * 0.9;
      this.projectiles.push({
        type: 'arrow',
        x: enemy.x + enemy.w / 2,
        y: enemy.y,
        vx: (dx / dist) * 250,
        vy: (dy / dist) * 250,
        w: 16,
        h: 8,
        burnable: true,
      });
      this.audio?.playShoot();
    } else if (enemy.type === 'wizard') {
      enemy.cooldown = 2.2 + this.rng() * 0.9;
      this.projectiles.push({
        type: 'orb',
        x: enemy.x + enemy.w / 2,
        y: enemy.y - 4,
        vx: (dx / dist) * 205,
        vy: (dy / dist) * 205,
        w: 14,
        h: 14,
        burnable: true,
      });
      this.audio?.playOrb();
    } else if (enemy.type === 'ballista' || enemy.type === 'catapult') {
      enemy.cooldown = 2.5 + this.rng() * 0.9;
      const flight = 1.15;
      this.projectiles.push({
        type: 'boulder',
        x: enemy.x + enemy.w / 2,
        y: enemy.y - 8,
        vx: dx / flight,
        vy: (dy - 0.5 * 340 * flight * flight) / flight,
        gravity: 340,
        w: 16,
        h: 16,
        burnable: false,
      });
      this.audio?.playBallista();
    } else if (enemy.type === 'castle') {
      enemy.cooldown = 2.8 + this.rng();
      this.projectiles.push({
        type: 'arrow',
        x: enemy.x + enemy.w / 2,
        y: enemy.y + 10,
        vx: (dx / dist) * 230,
        vy: (dy / dist) * 230,
        w: 16,
        h: 8,
        burnable: true,
      });
      this.audio?.playShoot();
    } else {
      enemy.cooldown = 2.4;
    }
  }

  maybeSpawn(dt) {
    if (this.mode === 'campaign' && this.campaign.phase !== 'SCROLL') return;

    this.spawn.targets -= dt;
    this.spawn.obstacles -= dt;
    this.spawn.air -= dt;
    this.spawn.extras -= dt;

    if (this.mode === 'endless') {
      const intervals = endlessSpawnIntervals(this.endless.elapsedTime);
      if (this.spawn.targets <= 0) {
        this.spawnTargetGroup();
        this.spawn.targets = intervals.targets + this.rng() * 0.9;
      }
      if (this.spawn.obstacles <= 0) {
        this.spawnObstacle();
        this.spawn.obstacles = intervals.obstacles + this.rng() * 1.1;
      }
      if (this.spawn.air <= 0) {
        this.spawnAirHazard();
        this.spawn.air = intervals.airHazards + this.rng() * 1.3;
      }
      if (this.spawn.extras <= 0 && this.endless.elapsedTime > 8) {
        this.spawnEnemy(this.width + 40, pick(this.rng, ['archer', 'knight', 'catapult', 'wizard']));
        this.spawn.extras = 3.4 + this.rng() * 1.6;
      }
      return;
    }

    if (this.spawn.targets <= 0) {
      const roll = this.rng();
      if (roll < 0.42) this.spawnObstacle();
      else if (roll < 0.78) this.spawnTargetGroup();
      else this.spawnEnemy(this.width + 36, this.campaign.stage >= 2 && this.rng() < 0.35 ? 'wyvern' : pick(this.rng, ['archer', 'catapult', 'castle']));
      this.spawn.targets = Math.max(0.85, 1.55 - this.campaign.stage * 0.08 + this.rng() * 0.5);
    }
    if (this.spawn.air <= 0) {
      this.spawnAirHazard();
      this.spawn.air = 2.4 + this.rng() * 1.2;
    }
  }

  spawnTargetGroup() {
    const count = 1 + Math.floor(this.rng() * 3);
    for (let i = 0; i < count; i += 1) {
      const cow = this.rng() < 0.55;
      this.targets.push({
        type: cow ? 'cow' : 'villager',
        x: this.width + 40 + i * 42,
        y: this.groundY - (cow ? 22 : 24),
        w: cow ? 44 : 20,
        h: cow ? 22 : 24,
        dir: cow ? -1 : this.rng() < 0.5 ? -1 : 1,
        speed: cow ? 18 : 48 + this.rng() * 28,
        anim: this.rng(),
        frame: 0,
        roasted: false,
        roastTimer: 99,
      });
    }
  }

  spawnObstacle() {
    const type = pick(this.rng, ['tower', 'steeple', 'pine', 'castle']);
    const h = type === 'castle' ? 92 + this.rng() * 18 : 78 + this.rng() * 36;
    const w = type === 'castle' ? 78 : type === 'tower' ? 46 : type === 'steeple' ? 38 : 42;
    this.obstacles.push({
      type,
      x: this.width + 50,
      y: this.groundY - h,
      w,
      h,
    });
  }

  spawnAirHazard() {
    const roll = this.rng();
    if (roll < 0.45) {
      this.enemies.push(this.makeEnemy(this.width + 40, 'bird'));
    } else if (roll < 0.78) {
      this.projectiles.push({
        type: 'arrow',
        x: this.width * (0.62 + this.rng() * 0.3),
        y: this.groundY - 12,
        vx: -(this.currentSpeed() * 0.85 + 70),
        vy: -(210 + this.rng() * 90),
        w: 18,
        h: 8,
        burnable: true,
      });
    } else {
      this.projectiles.push({
        type: 'boulder',
        x: this.width * (0.72 + this.rng() * 0.22),
        y: this.groundY - 16,
        vx: -(this.currentSpeed() * 0.75 + 50),
        vy: -(320 + this.rng() * 75),
        gravity: 230,
        w: 18,
        h: 18,
        burnable: false,
      });
    }
  }

  spawnEnemy(x, type) {
    this.enemies.push(this.makeEnemy(x, type));
  }

  makeEnemy(x, type) {
    const stage = this.mode === 'campaign' ? this.campaign.stage : 1 + Math.floor(this.endless.elapsedTime / 25);
    const scale = this.mode === 'campaign' ? campaignEnemyScale(stage) : 1 + (stage - 1) * 0.12;
    const specs = {
      knight: { w: 26, h: 32, hp: 35, y: this.groundY - 32, vx: 75, points: POINTS.knight },
      archer: { w: 22, h: 30, hp: 22, y: this.groundY - 30, vx: 45, points: POINTS.archer },
      wizard: { w: 24, h: 34, hp: 28, y: this.groundY - 34, vx: 35, points: POINTS.wizard },
      ballista: { w: 42, h: 28, hp: 50, y: this.groundY - 28, vx: 0, points: POINTS.ballista },
      catapult: { w: 40, h: 30, hp: 40, y: this.groundY - 30, vx: 0, points: POINTS.catapult },
      castle: { w: 70, h: 86, hp: 80, y: this.groundY - 86, vx: 0, points: POINTS.castle },
      wyvern: { w: 46, h: 26, hp: 32, y: 80 + this.rng() * 90, vx: 125, points: POINTS.wyvern },
      bird: { w: 28, h: 16, hp: 1, y: 70 + this.rng() * 180, vx: -(this.currentSpeed() * 1.2), points: POINTS.bird },
    };
    const spec = specs[type] || specs.archer;
    return {
      type,
      x,
      y: spec.y,
      w: spec.w,
      h: spec.h,
      hp: Math.round(spec.hp * scale),
      maxHp: Math.round(spec.hp * scale),
      vx: (this.rng() < 0.5 ? -1 : 1) * spec.vx,
      cooldown: 1.1 + this.rng() * 1.2,
      points: spec.points,
      bob: this.rng() * Math.PI * 2,
      burnable: type === 'bird',
    };
  }

  beginShowdown() {
    this.campaign = {
      ...this.campaign,
      phase: 'SHOWDOWN',
      bannerTimer: 2.2,
      bannerText: `STAGE ${this.campaign.stage} SHOWDOWN! CLEAR ALL FOES!`,
    };
    this.bannerTimer = this.campaign.bannerTimer;
    this.bannerText = this.campaign.bannerText;
    this.obstacles = [];
    this.audio?.playShowdown();
    const roster = showdownRoster(this.campaign.stage);
    roster.forEach((type, index) => {
      const x = 180 + ((index * 97) % (this.width - 260));
      this.spawnEnemy(x, type);
    });
    this.targets.push({
      type: 'villager',
      x: this.width - 90,
      y: this.groundY - 24,
      w: 20,
      h: 24,
      dir: -1,
      speed: 65,
      anim: 0,
      frame: 0,
      roasted: false,
      roastTimer: 99,
    });
  }

  maybeAdvanceMode(dt) {
    if (this.mode === 'endless') {
      this.endless = tickEndless(this.endless, dt, this.viewportWidth);
      this.score += endlessDistanceScore(this.endless.gameSpeed, dt);
      const crossed = endlessMilestoneCrossed(this.score, this.endless.lastMilestone);
      if (crossed !== null) {
        this.endless.lastMilestone = crossed;
        this.endless.night = !this.endless.night;
        this.audio?.playMilestone();
      }
      this.timeOfDay = this.endless.night
        ? Math.min(1, this.timeOfDay + dt * 0.35)
        : Math.max(0, this.timeOfDay - dt * 0.35);
      return;
    }

    if (this.campaign.phase === 'SCROLL') {
      const result = tickCampaignScroll(this.campaign, dt);
      this.campaign = result.campaign;
      this.score += dt * 12;
      this.timeOfDay += ((this.campaign.night ? 0.92 : 0.1) - this.timeOfDay) * Math.min(1, dt * 0.8);
      if (result.triggeredShowdown) this.beginShowdown();
    } else if (this.campaign.phase === 'SHOWDOWN') {
      this.timeOfDay += ((this.campaign.night ? 0.92 : 0.12) - this.timeOfDay) * Math.min(1, dt * 0.8);
      const living = this.enemies.filter((enemy) => enemy.type !== 'bird' && enemy.hp > 0);
      if (living.length === 0) this.finishShowdown();
    }
  }

  finishShowdown() {
    const bonus = campaignStageBonus(this.campaign.stage);
    this.score += bonus;
    this.floatingTexts.push({
      x: this.dragon.x,
      y: this.dragon.y - 12,
      text: `STAGE CLEAR +${bonus}`,
      color: '#8dff9a',
      life: 1.2,
      maxLife: 1.2,
    });
    this.health = heal(this.health, 1);
    this.audio?.playStageClear();
    this.campaign = clearShowdown(this.campaign);
    this.bannerTimer = this.campaign.bannerTimer;
    this.bannerText = this.campaign.bannerText;
    this.projectiles = [];
    this.enemies = this.enemies.filter((enemy) => enemy.type === 'bird');
    if (this.campaign.victory) {
      this.screen = 'victory';
      this.recordHiScore();
    }
  }

  updateParticles(dt, speed) {
    for (let i = this.fireParticles.length - 1; i >= 0; i -= 1) {
      const particle = this.fireParticles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt;
      if (particle.y >= this.groundY - 4) {
        particle.y = this.groundY - 4;
        particle.vy = -12 * this.rng();
        particle.vx *= 0.85;
        this.scorchGround(particle.x);
      }
      this.tryBurnWithParticle(particle);
      if (particle.life <= 0) this.fireParticles.splice(i, 1);
    }

    for (let i = this.embers.length - 1; i >= 0; i -= 1) {
      const ember = this.embers[i];
      ember.x += ember.vx * dt;
      ember.y += ember.vy * dt;
      ember.life -= dt;
      if (ember.life <= 0) this.embers.splice(i, 1);
    }

    for (let i = this.ashParticles.length - 1; i >= 0; i -= 1) {
      const ash = this.ashParticles[i];
      ash.x += ash.vx * dt;
      ash.y += ash.vy * dt;
      ash.vy += 320 * dt;
      ash.life -= dt;
      if (ash.life <= 0) this.ashParticles.splice(i, 1);
    }

    this.groundFires.forEach((fire) => {
      fire.x -= speed * dt;
      fire.life -= dt;
    });
    this.groundFires = this.groundFires.filter((fire) => fire.life > 0 && fire.x + fire.w > 0);

    this.floatingTexts.forEach((text) => {
      text.y -= 36 * dt;
      text.life -= dt;
    });
    this.floatingTexts = this.floatingTexts.filter((text) => text.life > 0);
  }

  tryBurnWithParticle(particle) {
    const box = {
      x: particle.x - particle.size,
      y: particle.y - particle.size,
      w: particle.size * 2,
      h: particle.size * 2,
    };

    this.targets.forEach((target) => {
      if (target.roasted || !rectsOverlap(box, target)) return;
      target.roasted = true;
      target.roastTimer = 1.2;
      if (target.type === 'cow') this.endless.cowsRoasted += 1;
      else this.endless.villagersScorched += 1;
      this.awardCombo(target.type === 'cow' ? POINTS.cow : POINTS.villager, target.x, target.y, target.type === 'cow');
      this.spawnRoast(target.x + target.w / 2, target.y + target.h / 2, target.type === 'cow');
    });

    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      if (enemy.type !== 'bird' || !rectsOverlap(box, enemy)) continue;
      this.score += POINTS.bird;
      this.floatingTexts.push({
        x: enemy.x,
        y: enemy.y - 8,
        text: `+${POINTS.bird}`,
        color: '#ffb347',
        life: 0.8,
        maxLife: 0.8,
      });
      this.spawnRoast(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, false);
      this.enemies.splice(i, 1);
      this.audio?.playRoast(false);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const shot = this.projectiles[i];
      if (!shot.burnable || !rectsOverlap(box, shot)) continue;
      const pts = shot.type === 'orb' ? POINTS.orb : POINTS.arrow;
      this.score += pts;
      this.floatingTexts.push({
        x: shot.x,
        y: shot.y - 8,
        text: `+${pts}`,
        color: '#ffd27a',
        life: 0.7,
        maxLife: 0.7,
      });
      this.spawnBurst(shot.x, shot.y, ['#ffd27a', '#ffffff']);
      this.projectiles.splice(i, 1);
    }
  }

  awardCombo(basePoints, x, y, isCow) {
    const result = registerComboHit(this.combo, basePoints);
    this.combo = result.state;
    this.score += result.earned;
    this.floatingTexts.push({
      x,
      y: y - 10,
      text: `+${result.earned}${this.combo.combo > 2 ? ` x${this.combo.combo - 1}` : ''}`,
      color: '#ffb347',
      life: 0.9,
      maxLife: 0.9,
    });
    this.audio?.playRoast(isCow);
  }

  defeatEnemy(index) {
    const enemy = this.enemies[index];
    const result = registerComboHit(this.combo, enemy.points);
    this.combo = result.state;
    this.score += result.earned;
    this.floatingTexts.push({
      x: enemy.x,
      y: enemy.y - 12,
      text: `+${result.earned}`,
      color: '#ff7a59',
      life: 0.9,
      maxLife: 0.9,
    });
    this.spawnRoast(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, false);
    this.enemies.splice(index, 1);
    this.audio?.playRoast(false);
  }

  scorchGround(x) {
    if (this.groundFires.length > 18) return;
    this.groundFires.push({ x: x - 10, w: 22, life: 0.9 });
  }

  spawnRoast(x, y, isCow) {
    this.spawnBurst(x, y, isCow ? ['#ff7a18', '#7a2e12', '#f3e6c8'] : ['#ff7a18', '#c81d25', '#3a3330']);
    this.groundFires.push({ x: x - 12, w: isCow ? 34 : 22, life: 1.3 });
  }

  spawnBurst(x, y, colors) {
    for (let i = 0; i < 10; i += 1) {
      this.ashParticles.push({
        x: x + (this.rng() - 0.5) * 16,
        y: y - this.rng() * 10,
        vx: (this.rng() - 0.5) * 140,
        vy: -50 - this.rng() * 130,
        size: 3 + this.rng() * 4,
        color: colors[i % colors.length],
        life: 0.45 + this.rng() * 0.3,
      });
    }
  }

  checkCollisions() {
    if (!this.health.alive) return;
    const hit = dragonHitbox(this.dragon);

    for (const obstacle of this.obstacles) {
      if (rectsOverlap(hit, obstacle, 6)) {
        this.hurt(`CRASHED INTO A ${obstacle.type.toUpperCase()}!`);
        return;
      }
    }

    for (const enemy of this.enemies) {
      if (enemy.type === 'bird' || enemy.type === 'wyvern' || enemy.type === 'castle') {
        if (rectsOverlap(hit, enemy, 5)) {
          this.hurt(enemy.type === 'bird' ? 'STRUCK BY A FLOCK OF BIRDS!' : `STRUCK BY A ${enemy.type.toUpperCase()}!`);
          return;
        }
      }
    }

    for (const shot of this.projectiles) {
      if (rectsOverlap(hit, shot, 4)) {
        this.hurt(shot.type === 'orb' ? 'STRUCK BY A WIZARD ORB!' : shot.type === 'boulder' ? 'STRUCK BY A BOULDER!' : "STRUCK BY AN ARCHER'S ARROW!");
        return;
      }
    }
  }

  hurt(reason) {
    const result = applyDamage(this.health);
    this.health = result.health;
    if (!result.applied) return;
    this.shake = 10;
    this.audio?.playHit();
    this.spawnBurst(this.dragon.x + this.dragon.w / 2, this.dragon.y + this.dragon.h / 2, ['#ff5533', '#ffd27a', '#ffffff']);
    if (result.died) this.gameOver(reason);
  }

  gameOver(reason) {
    this.screen = 'gameover';
    this.deathReason = reason;
    this.shake = 14;
    this.audio?.playCrash();
    this.recordHiScore();
  }

  recordHiScore() {
    if (Math.floor(this.score) > this.hiScore) {
      this.hiScore = Math.floor(this.score);
    }
  }

  debugSkipToShowdown() {
    if (this.mode !== 'campaign' || this.screen !== 'playing') return;
    this.campaign.stageDistance = this.campaign.stageTargetDistance;
    this.beginShowdown();
  }
}

function performanceNow() {
  if (typeof performance !== 'undefined' && performance.now) return performance.now();
  return Date.now();
}
