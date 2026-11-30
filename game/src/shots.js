// The screenshot scenes behind ?shot=day|night|build|dawn. Each one stages a real, playable
// state through the world's own helpers — a time of day, an inventory, a fire, walls, wolves —
// then plays it forward a few fixed steps, so the frame is what the game really looks like at
// that moment and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { SCREEN_PLAY } from './render.js';

const IDLE = { mx: 0, my: 0, click: null, interact: false, craftToggle: false, craftChoice: null, eat: false, select: null };

/** A few quiet steps so flames flicker and floaters settle before the shot is taken. */
function settle(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) world.step(STEP, IDLE, true);
}

/** Walk the player next to a tree and strike it once, mid-swing, so the day scene shows a gather in progress. */
function chopOnce(world) {
  const player = world.state.player;
  const tree = world.nearestResource(player.x + 150, player.y, 900);
  if (!tree) return;
  world.teleport(tree.x - 70, tree.y + 30);
  world.face(1, 0);
  world.strikeAt(tree.x, tree.y);
  world.startSwing();
}

/**
 * Set `world` to the named scene (day, night, build or dawn; any other name is day) and
 * return the screen to draw over it and the best result to show.
 */
export function stageShot(name, world) {
  world.reset();
  const player = world.state.player;
  const cx = FIELD.width / 2;
  const cy = FIELD.height / 2;

  if (name === 'night') {
    // Deep night: the campfire is lit, two wolves close in, the player is hurt and hungry.
    world.setTime(0.72);
    world.give(9, 6, 4, 1);
    world.state.score.wood = 9;
    world.state.score.stone = 6;
    world.state.score.berry = 4;
    world.placeCampfire(cx + 40, cy - 60);
    world.placeWall(cx - 150, cy + 90);
    world.placeWall(cx - 96, cy + 90);
    world.teleport(cx, cy + 20);
    world.face(1, -0.4);
    world.spawnWolf(cx + 260, cy - 40);
    world.spawnWolf(cx - 280, cy + 140);
    world.hurtPlayer(34);
    world.drainHunger(38);
    world.startSwing();
    world.say('A wolf howls in the dark…');
    settle(world, 1.2);
    return { screen: SCREEN_PLAY, best: 2 };
  }

  if (name === 'build') {
    // Late afternoon at the camp: a fire, a wall of shelter, and a full pack.
    world.setTime(0.38);
    world.give(14, 9, 8, 2);
    world.state.score.wood = 14;
    world.state.score.stone = 9;
    world.state.score.berry = 8;
    world.placeCampfire(cx + 90, cy - 40);
    world.placeWall(cx - 170, cy + 60);
    world.placeWall(cx - 116, cy + 60);
    world.placeWall(cx - 62, cy + 60);
    world.placeWall(cx - 170, cy + 6);
    world.teleport(cx, cy + 40);
    world.face(-1, -0.3);
    world.spawnWolf(cx + 420, cy - 160);
    world.state.craftOpen = true;
    world.say('Campfire lit! Shelter up before dark.');
    settle(world, 1.2);
    return { screen: SCREEN_PLAY, best: 1 };
  }

  if (name === 'dawn') {
    // First light after the first night: embers, a driven-off wolf's trail, the camp intact.
    world.setTime(0.96);
    world.setDay(2);
    world.state.survived = 1;
    world.give(11, 7, 5, 1);
    world.placeCampfire(cx + 40, cy - 60);
    world.placeWall(cx - 150, cy + 90);
    world.placeWall(cx - 96, cy + 90);
    world.teleport(cx, cy + 20);
    world.face(1, 0.2);
    world.spawnWolf(cx + 430, cy + 180);
    world.state.score.wolves = 1;
    world.state.score.built = 3;
    world.state.score.wood = 11;
    world.state.score.stone = 7;
    world.state.score.berry = 5;
    world.hurtPlayer(18);
    world.drainHunger(22);
    world.say('Day 2 — you survived the night!');
    settle(world, 1.2);
    return { screen: SCREEN_PLAY, best: 1 };
  }

  // Day: bright morning, the player mid-swing at a pine with a fire already going.
  world.setTime(0.2);
  world.give(6, 2, 3, 1);
  world.state.score.wood = 6;
  world.state.score.stone = 2;
  world.state.score.berry = 3;
  world.placeCampfire(cx + 220, cy - 120);
  world.placeWall(cx - 190, cy + 110);
  world.spawnWolf(cx + 460, cy - 200);
  world.teleport(cx, cy);
  chopOnce(world);
  world.say('Chop wood, mine stone, pick berries — build before dark.');
  settle(world, 0.8);
  return { screen: SCREEN_PLAY, best: 0 };
}
