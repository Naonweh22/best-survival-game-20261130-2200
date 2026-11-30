// Every tuning number and colour in one place. The world is a fixed 2000x1400 clearing; the
// camera shows a 720-unit-tall slice of it, as wide as the window's aspect asks for, so no rule
// below depends on the screen size.

export const FIELD = { width: 2000, height: 1400 };

/** The height, in world units, the camera always shows; width follows the window's aspect. */
export const VIEW_HEIGHT = 720;

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One full day (dawn to dawn) in seconds of play. */
export const DAY_LENGTH = 150;

export const PLAYER = {
  radius: 20,
  speed: 265,
  maxHealth: 100,
  maxHunger: 100,
  /** Hunger lost per second; starving (hunger 0) drains health instead. */
  hungerDrain: 100 / 260,
  starveDrain: 3.5,
  /** Health regained per second while standing in a campfire's warmth. */
  campfireHeal: 6,
  swingSeconds: 0.32,
  hurtSeconds: 0.9,
  gatherRange: 110,
  attackRange: 105,
};

export const RESOURCE = {
  treeHits: 3,
  treeWood: 3,
  rockHits: 3,
  rockStone: 3,
  bushHits: 1,
  bushBerries: 3,
  /** How many trees, rocks and berry bushes the clearing starts with. */
  trees: 26,
  rocks: 16,
  bushes: 14,
};

export const CRAFT = {
  campfire: { wood: 5, stone: 3, label: 'Campfire', hint: 'light + warmth + heals' },
  wall: { wood: 4, label: 'Wooden wall', hint: 'blocks wolves' },
  torch: { wood: 2, berry: 1, label: 'Torch', hint: 'carry light at night' },
};

export const WOLF = {
  radius: 18,
  speed: 150,
  nightSpeed: 195,
  hp: 100,
  damage: 12,
  attackCooldown: 1.1,
  /** Wolves arrive after this many seconds of night, one at a time. */
  firstNightDelay: 12,
  spawnGap: 22,
  /** Wolves shy away from a lit campfire unless they are already close to the player. */
  fireFear: 190,
};

export const AXE_DAMAGE = 34;
export const BERRY_FOOD = 26;
export const BERRY_HEAL = 4;

export const PALETTE = {
  grass: '#5d8a46',
  grassDark: '#4c7539',
  grassLight: '#6d9c52',
  dirt: '#8a6a44',
  dirtDark: '#75582f',
  tree: '#2f6b2f',
  treeDark: '#245524',
  trunk: '#6b4a2b',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c23b5e',
  bush: '#3e7a35',
  wall: '#a9803e',
  wallDark: '#8a6a30',
  fire: '#ff9a2e',
  fireCore: '#ffd23e',
  wolf: '#7a7f8c',
  wolfDark: '#565b66',
  player: '#e8b64c',
  playerDark: '#b98a2e',
  tunic: '#3f7d5a',
  panel: 'rgba(20, 26, 18, 0.82)',
  panelEdge: '#d8c08a',
  text: '#f4ead2',
  muted: '#b9ac8d',
  health: '#e5484d',
  hunger: '#f2a33c',
  night: '#060a24',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'emberwild.best';
