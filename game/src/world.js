// The clearing and everything in it: the day-night clock, the player, the trees, rocks and
// berry bushes to gather, the campfires and walls to build, and the wolves that come at night.
// All of it runs on the fixed step and the seed, so the same seed replays the same clearing.

import {
  AXE_DAMAGE,
  BERRY_FOOD,
  BERRY_HEAL,
  CRAFT,
  DAY_LENGTH,
  FIELD,
  PLAYER,
  RESOURCE,
  WOLF,
} from './config.js';
import { range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_GATHER = 1;
export const EVENT_CRAFT = 2;
export const EVENT_HIT = 4;
export const EVENT_WOLF_DIE = 8;
export const EVENT_EAT = 16;
export const EVENT_OVER = 32;

const KIND_TREE = 'tree';
const KIND_ROCK = 'rock';
const KIND_BUSH = 'bush';

/** Daylight factor 0..1 for a time of day: bright morning, dusk, dark night, pale dawn. */
export function daylight(time) {
  if (time < 0.4) return 1;
  if (time < 0.52) return 1 - ((time - 0.4) / 0.12) * 0.88;
  if (time < 0.9) return 0.12;
  return 0.12 + ((time - 0.9) / 0.1) * 0.88;
}

export function isNight(time) {
  return time >= 0.55 && time < 0.9;
}

/** Phase name for the HUD clock. */
export function phaseName(time) {
  if (time < 0.4) return 'Day';
  if (time < 0.55) return 'Dusk';
  if (time < 0.9) return 'Night';
  return 'Dawn';
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const state = {
    day: 1,
    time: 0.12,
    elapsed: 0,
    over: false,
    survived: 0,
    craftOpen: false,
    player: null,
    inv: null,
    resources: [],
    campfires: [],
    walls: [],
    wolves: [],
    particles: [],
    floaters: [],
    messages: [],
    score: null,
    nightTimer: 0,
    spawnTimer: 0,
    seed: 0,
  };

  function scatter(kind, count, minGap) {
    const placed = [];
    for (let tries = 0; tries < count * 40 && placed.length < count; tries += 1) {
      const x = range(random, 120, FIELD.width - 120);
      const y = range(random, 140, FIELD.height - 120);
      if (dist(x, y, FIELD.width / 2, FIELD.height / 2) < 190) continue;
      let clear = true;
      for (const other of placed) {
        if (dist(x, y, other.x, other.y) < minGap) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;
      placed.push({ kind, x, y, hp: kind === KIND_BUSH ? RESOURCE.bushHits : kind === KIND_TREE ? RESOURCE.treeHits : RESOURCE.rockHits });
    }
    return placed;
  }

  function reset(seed) {
    state.seed = seed >>> 0;
    state.day = 1;
    state.time = 0.12;
    state.elapsed = 0;
    state.over = false;
    state.survived = 0;
    state.craftOpen = false;
    state.player = {
      x: FIELD.width / 2,
      y: FIELD.height / 2,
      hp: PLAYER.maxHealth,
      hunger: PLAYER.maxHunger,
      faceX: 1,
      faceY: 0,
      swing: 0,
      hurt: 0,
      selected: 0,
    };
    state.inv = { wood: 0, stone: 0, berry: 2, torch: 1 };
    state.resources = [
      ...scatter(KIND_TREE, RESOURCE.trees, 110),
      ...scatter(KIND_ROCK, RESOURCE.rocks, 120),
      ...scatter(KIND_BUSH, RESOURCE.bushes, 110),
    ];
    state.campfires = [];
    state.walls = [];
    state.wolves = [];
    state.particles = [];
    state.floaters = [];
    state.messages = [];
    state.score = { wood: 0, stone: 0, berry: 0, wolves: 0, built: 0 };
    state.nightTimer = 0;
    state.spawnTimer = 0;
  }

  function say(text) {
    state.messages.push({ text, life: 4 });
    if (state.messages.length > 3) state.messages.shift();
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, life: 1.1, color });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = range(random, speed * 0.4, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 30,
        life: range(random, 0.4, 0.9),
        maxLife: 0.9,
        color,
        size: range(random, 2, 5),
      });
    }
  }

  function nearestResource(x, y, maxDist) {
    let best = null;
    let bestDist = maxDist;
    for (const res of state.resources) {
      const d = dist(x, y, res.x, res.y);
      if (d < bestDist) {
        bestDist = d;
        best = res;
      }
    }
    return best;
  }

  function nearestWolf(x, y, maxDist) {
    let best = null;
    let bestDist = maxDist;
    for (const wolf of state.wolves) {
      const d = dist(x, y, wolf.x, wolf.y);
      if (d < bestDist) {
        bestDist = d;
        best = wolf;
      }
    }
    return best;
  }

  function nearestCampfire(x, y, maxDist) {
    let best = null;
    let bestDist = maxDist;
    for (const fire of state.campfires) {
      const d = dist(x, y, fire.x, fire.y);
      if (d < bestDist) {
        bestDist = d;
        best = fire;
      }
    }
    return best;
  }

  /** Hit whatever is at the clicked world point: a wolf takes axe damage, a resource is struck. */
  function strikeAt(x, y) {
    const player = state.player;
    let events = EVENT_NONE;
    player.swing = PLAYER.swingSeconds;
    const wolf = nearestWolf(x, y, PLAYER.attackRange);
    if (wolf && dist(player.x, player.y, wolf.x, wolf.y) < PLAYER.gatherRange + 40) {
      wolf.hp -= AXE_DAMAGE;
      burst(wolf.x, wolf.y, '#e5484d', 8, 120);
      floater(wolf.x, wolf.y - 24, `-${AXE_DAMAGE}`, '#ff8a80');
      if (wolf.hp <= 0) {
        state.wolves.splice(state.wolves.indexOf(wolf), 1);
        state.score.wolves += 1;
        burst(wolf.x, wolf.y, '#7a7f8c', 16, 160);
        say('Wolf driven off!');
        return EVENT_WOLF_DIE;
      }
      return EVENT_NONE;
    }
    const res = nearestResource(x, y, 70);
    if (res && dist(player.x, player.y, res.x, res.y) < PLAYER.gatherRange) {
      res.hp -= 1;
      const kindColor = res.kind === KIND_TREE ? '#8a6a30' : res.kind === KIND_ROCK ? '#9a9aa2' : '#c23b5e';
      burst(res.x, res.y - 10, kindColor, 7, 110);
      if (res.hp <= 0) {
        state.resources.splice(state.resources.indexOf(res), 1);
        if (res.kind === KIND_TREE) {
          state.inv.wood += RESOURCE.treeWood;
          state.score.wood += RESOURCE.treeWood;
          floater(res.x, res.y - 30, `+${RESOURCE.treeWood} wood`, '#ffd23e');
        } else if (res.kind === KIND_ROCK) {
          state.inv.stone += RESOURCE.rockStone;
          state.score.stone += RESOURCE.rockStone;
          floater(res.x, res.y - 30, `+${RESOURCE.rockStone} stone`, '#dfe3ea');
        } else {
          state.inv.berry += RESOURCE.bushBerries;
          state.score.berry += RESOURCE.bushBerries;
          floater(res.x, res.y - 30, `+${RESOURCE.bushBerries} berries`, '#ff7d9c');
        }
        burst(res.x, res.y, kindColor, 14, 150);
        return EVENT_GATHER;
      }
      return EVENT_GATHER;
    }
    return events;
  }

  /** Spend resources to build at a spot just ahead of the player. Returns true when built. */
  function craft(kind) {
    const recipe = CRAFT[kind];
    const player = state.player;
    if (recipe.wood && state.inv.wood < recipe.wood) {
      say(`Need ${recipe.wood} wood for ${recipe.label}.`);
      return false;
    }
    if (recipe.stone && state.inv.stone < recipe.stone) {
      say(`Need ${recipe.stone} stone for ${recipe.label}.`);
      return false;
    }
    if (recipe.berry && state.inv.berry < recipe.berry) {
      say(`Need ${recipe.berry} berry for ${recipe.label}.`);
      return false;
    }
    state.inv.wood -= recipe.wood ?? 0;
    state.inv.stone -= recipe.stone ?? 0;
    state.inv.berry -= recipe.berry ?? 0;
    const x = player.x + player.faceX * 64;
    const y = player.y + player.faceY * 64;
    if (kind === 'campfire') {
      state.campfires.push({ x, y, fuel: 240 });
      floater(x, y - 30, 'Campfire lit!', '#ffd23e');
    } else if (kind === 'wall') {
      state.walls.push({ x, y });
      floater(x, y - 30, 'Wall raised!', '#d8c08a');
    } else {
      state.inv.torch += 1;
      floater(player.x, player.y - 34, 'Torch ready!', '#ffd23e');
    }
    state.score.built += 1;
    burst(x, y, '#ff9a2e', 12, 130);
    return true;
  }

  function eatBerry() {
    if (state.inv.berry <= 0) {
      say('No berries — pick a bush first.');
      return false;
    }
    state.inv.berry -= 1;
    const player = state.player;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + BERRY_FOOD);
    player.hp = Math.min(PLAYER.maxHealth, player.hp + BERRY_HEAL);
    floater(player.x, player.y - 34, `+${BERRY_FOOD} hunger`, '#ff7d9c');
    return true;
  }

  function spawnWolf() {
    const player = state.player;
    const angle = random() * Math.PI * 2;
    const radius = range(random, 520, 640);
    const x = Math.min(FIELD.width - 60, Math.max(60, player.x + Math.cos(angle) * radius));
    const y = Math.min(FIELD.height - 60, Math.max(60, player.y + Math.sin(angle) * radius));
    state.wolves.push({ x, y, hp: WOLF.hp, cd: 0, growl: 0 });
    say('A wolf howls in the dark…');
  }

  function stepWolves(dt) {
    const player = state.player;
    const night = isNight(state.time);
    for (const wolf of [...state.wolves]) {
      wolf.cd = Math.max(0, wolf.cd - dt);
      wolf.growl = Math.max(0, wolf.growl - dt);
      const dPlayer = dist(wolf.x, wolf.y, player.x, player.y);
      const fire = nearestCampfire(wolf.x, wolf.y, WOLF.fireFear);
      let tx = player.x;
      let ty = player.y;
      // A wolf keeps its distance from a lit campfire unless it is already on the player.
      if (fire && dPlayer > 130) {
        const away = Math.atan2(wolf.y - fire.y, wolf.x - fire.x);
        tx = wolf.x + Math.cos(away) * 100;
        ty = wolf.y + Math.sin(away) * 100;
      }
      const d = Math.max(1, dist(wolf.x, wolf.y, tx, ty));
      const speed = night ? WOLF.nightSpeed : WOLF.speed;
      wolf.x += ((tx - wolf.x) / d) * speed * dt;
      wolf.y += ((ty - wolf.y) / d) * speed * dt;
      if (dPlayer < WOLF.radius + PLAYER.radius + 6) {
        if (wolf.cd <= 0) {
          wolf.cd = WOLF.attackCooldown;
          if (player.hurt <= 0) {
            player.hp -= WOLF.damage;
            player.hurt = PLAYER.hurtSeconds;
            burst(player.x, player.y, '#e5484d', 10, 140);
            floater(player.x, player.y - 30, `-${WOLF.damage}`, '#ff8a80');
            say('The wolf bites!');
          }
        }
      }
      if (wolf.growl <= 0 && dPlayer < 420) wolf.growl = range(random, 2.5, 5);
    }
  }

  function collide(dt, moveX, moveY) {
    const player = state.player;
    player.x += moveX * PLAYER.speed * dt;
    player.y += moveY * PLAYER.speed * dt;
    player.x = Math.min(FIELD.width - 30, Math.max(30, player.x));
    player.y = Math.min(FIELD.height - 30, Math.max(30, player.y));
    const solids = [];
    for (const res of state.resources) {
      if (res.kind !== KIND_BUSH) solids.push({ x: res.x, y: res.y, r: res.kind === KIND_TREE ? 16 : 20 });
    }
    for (const wall of state.walls) solids.push({ x: wall.x, y: wall.y, r: 24 });
    for (const fire of state.campfires) solids.push({ x: fire.x, y: fire.y, r: 18 });
    for (const solid of solids) {
      const d = dist(player.x, player.y, solid.x, solid.y);
      const min = solid.r + PLAYER.radius - 6;
      if (d > 0 && d < min) {
        player.x = solid.x + ((player.x - solid.x) / d) * min;
        player.y = solid.y + ((player.y - solid.y) / d) * min;
      }
    }
  }

  /**
   * Advance the world one fixed step. `input` carries the frame's movement, clicks and keys;
   * `demo` skips the wolf spawns and messages so a staged screenshot stays exactly as set.
   */
  function step(dt, input, demo = false) {
    let events = EVENT_NONE;
    const player = state.player;
    if (state.over) {
      for (const p of state.particles) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      state.particles = state.particles.filter((p) => p.life > 0);
      return EVENT_NONE;
    }

    state.elapsed += dt;
    const prevTime = state.time;
    state.time += dt / DAY_LENGTH;
    if (state.time >= 1) {
      state.time -= 1;
      state.day += 1;
      if (!demo) {
        state.survived += 1;
        say(`Day ${state.day} — you survived the night!`);
      }
    }
    const night = isNight(state.time);
    if (night && !demo) {
      state.nightTimer += dt;
      state.spawnTimer -= dt;
      const want = Math.min(1 + Math.floor(state.day / 2), 4);
      if (state.spawnTimer <= 0 && state.wolves.length < want) {
        spawnWolf();
        state.spawnTimer = WOLF.spawnGap;
      }
    } else {
      state.nightTimer = 0;
      state.spawnTimer = Math.max(state.spawnTimer, 0);
    }
    void prevTime;

    player.swing = Math.max(0, player.swing - dt);
    player.hurt = Math.max(0, player.hurt - dt);

    // Hunger drains; starving drains health; a campfire's warmth heals.
    player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrain * dt);
    if (player.hunger <= 0) player.hp -= PLAYER.starveDrain * dt;
    const fire = nearestCampfire(player.x, player.y, 150);
    if (fire && player.hp < PLAYER.maxHealth) {
      player.hp = Math.min(PLAYER.maxHealth, player.hp + PLAYER.campfireHeal * dt);
    }
    for (const camp of state.campfires) camp.fuel = Math.max(0, camp.fuel - dt);
    state.campfires = state.campfires.filter((camp) => camp.fuel > 0);

    // Movement.
    const len = Math.hypot(input.mx, input.my) || 1;
    if (input.mx !== 0 || input.my !== 0) {
      player.faceX = input.mx / len;
      player.faceY = input.my / len;
      collide(dt, input.mx / len, input.my / len);
    }

    if (input.click) {
      events |= strikeAt(input.click.x, input.click.y);
    }
    if (input.interact) {
      const res = nearestResource(player.x, player.y, PLAYER.gatherRange);
      const wolf = nearestWolf(player.x, player.y, PLAYER.attackRange);
      if (wolf) events |= strikeAt(wolf.x, wolf.y);
      else if (res) events |= strikeAt(res.x, res.y);
      else {
        const camp = nearestCampfire(player.x, player.y, 90);
        if (camp && state.inv.wood > 0) {
          state.inv.wood -= 1;
          camp.fuel += 60;
          say('Fed the fire (+60s).');
        }
      }
    }
    if (input.craftToggle) state.craftOpen = !state.craftOpen;
    if (input.craftChoice) {
      if (craft(input.craftChoice)) events |= EVENT_CRAFT;
      state.craftOpen = false;
    }
    if (input.eat) {
      if (eatBerry()) events |= EVENT_EAT;
    }
    if (typeof input.select === 'number') player.selected = input.select;

    stepWolves(dt);

    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floaters) {
      f.life -= dt;
      f.y -= 34 * dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);
    for (const m of state.messages) m.life -= dt;
    state.messages = state.messages.filter((m) => m.life > 0);

    if (player.hp <= 0) {
      player.hp = 0;
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  return {
    state,
    reset,
    step,
    craft,
    eatBerry,
    strikeAt,
    say,
    // Staging helpers for the screenshot scenes: they set the world to a real, playable
    // state through the same fields the game itself uses.
    setTime(time) {
      state.time = time;
    },
    setDay(day) {
      state.day = day;
    },
    give(wood, stone, berry, torch) {
      state.inv.wood += wood;
      state.inv.stone += stone;
      state.inv.berry += berry;
      state.inv.torch += torch;
    },
    teleport(x, y) {
      state.player.x = x;
      state.player.y = y;
    },
    face(x, y) {
      const len = Math.hypot(x, y) || 1;
      state.player.faceX = x / len;
      state.player.faceY = y / len;
    },
    placeCampfire(x, y) {
      state.campfires.push({ x, y, fuel: 240 });
      state.score.built += 1;
    },
    placeWall(x, y) {
      state.walls.push({ x, y });
      state.score.built += 1;
    },
    spawnWolf(x, y) {
      state.wolves.push({ x, y, hp: WOLF.hp, cd: 0, growl: 0 });
    },
    hurtPlayer(amount) {
      state.player.hp = Math.max(1, state.player.hp - amount);
    },
    drainHunger(amount) {
      state.player.hunger = Math.max(1, state.player.hunger - amount);
    },
    startSwing() {
      state.player.swing = PLAYER.swingSeconds;
    },
    nearestResource(x, y, maxDist) {
      return nearestResource(x, y, maxDist);
    },
    nearestWolf(x, y, maxDist) {
      return nearestWolf(x, y, maxDist);
    },
    resourceAt(x, y) {
      return state.resources.find((r) => dist(r.x, r.y, x, y) < 80) ?? null;
    },
  };
}
