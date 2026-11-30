// Glowcap Hollow — tuning constants.
// Every number the game balances on lives here so a single file
// explains the difficulty: day length, drain rates, wolf strength,
// recipe costs and the score formula's weights.

export const TILE = 32; // pixels per world tile
export const WORLD_W = 64; // tiles across
export const WORLD_H = 64; // tiles down
export const VIEW_W = 960; // canvas pixels across
export const VIEW_H = 600; // canvas pixels down
export const WORLD_SEED = 20261130; // fixed seed: the same hollow every run

// A full day lasts 165 seconds: long bright day, short dusk,
// a dangerous night, then dawn. Survive 5 nights to win.
export const DAY_LENGTH = 75;
export const DUSK_LENGTH = 15;
export const NIGHT_LENGTH = 60;
export const DAWN_LENGTH = 15;
export const CYCLE_LENGTH = DAY_LENGTH + DUSK_LENGTH + NIGHT_LENGTH + DAWN_LENGTH;
export const NIGHTS_TO_WIN = 5;

export const PLAYER_SPEED = 150; // pixels per second
export const PLAYER_RADIUS = 13;
export const GATHER_RANGE = 52; // pixels: how close to chop, pick or mine
export const ATTACK_RANGE = 62;
export const ATTACK_ARC = 1.9; // radians of the spear swing
export const ATTACK_COOLDOWN = 0.45; // seconds between swings

export const MAX_HEALTH = 100;
export const MAX_HUNGER = 100;
export const MAX_WARMTH = 100;
export const HUNGER_DRAIN = 100 / 240; // empty belly in 4 minutes
export const WARMTH_DRAIN_DAY = 100 / 600; // slow chill by day
export const WARMTH_DRAIN_NIGHT = 100 / 150; // fast chill at night
export const WARMTH_DRAIN_RAIN = 100 / 120; // rain soaks and chills
export const STARVE_DAMAGE = 2.5; // health per second at 0 hunger
export const FREEZE_DAMAGE = 2.0; // health per second at 0 warmth
export const WOLF_BITE = 12; // health per wolf bite
export const WOLF_BITE_COOLDOWN = 1.1;
export const WOLF_SPEED = 118;
export const WOLF_HP = 3; // spear hits to kill
export const HARE_SPEED = 95;
export const HARE_HP = 1;

export const FIRE_RADIUS = 150; // light radius of a lit campfire
export const FIRE_FUEL_MAX = 60; // seconds of burn per full load of wood
export const FIRE_WOOD_SECONDS = 20; // seconds one wood adds
export const TORCH_RADIUS = 110;
export const TORCH_SECONDS = 45; // a torch burns out, then is gone
export const WOLF_FIRE_KEEPOUT = 132; // wolves will not enter a lit fire's glow

// Crafting recipes: [item, count] costs. Wood is the contested
// resource: burn it for light and warmth, or build with it.
export const RECIPES = {
  campfire: { cost: { wood: 5, stone: 3 }, name: 'Campfire', key: '1',
    blurb: 'Light + warmth. Burns wood. Wolves keep their distance.' },
  torch: { cost: { wood: 2, fiber: 1, glowcap: 1 }, name: 'Torch', key: '2',
    blurb: 'Carried light for 45s. Wolves hate the glow.' },
  spear: { cost: { wood: 3, stone: 2 }, name: 'Spear', key: '3',
    blurb: 'Fight back. 3 hits drive off a shade wolf.' },
  wall: { cost: { wood: 4 }, name: 'Palisade Wall', key: '4',
    blurb: 'Blocks wolves. Build a ring around your fire.' },
  snare: { cost: { fiber: 2, wood: 1 }, name: 'Snare', key: '5',
    blurb: 'Set at dusk. May catch a hare by morning.' },
  bandage: { cost: { fiber: 2 }, name: 'Bandage', key: '6',
    blurb: 'Binds wounds. +25 health, used at once.' },
};

export const ITEM_INFO = {
  wood: { name: 'Wood', color: '#8a5a2b' },
  stone: { name: 'Stone', color: '#9aa0a8' },
  fiber: { name: 'Fiber', color: '#c9b458' },
  berry: { name: 'Berries', color: '#c94f6d' },
  glowcap: { name: 'Glowcap', color: '#7fe0c3' },
  meat: { name: 'Raw Meat', color: '#d97b6c' },
  cooked: { name: 'Roast Meat', color: '#e8a34c' },
  torch: { name: 'Torch', color: '#ffb347' },
  spear: { name: 'Spear', color: '#d8d3c3' },
};

export const EAT_BERRY = 14; // hunger restored by raw berries
export const EAT_MEAT = 8; // raw meat: little food, risky belly
export const EAT_COOKED = 42; // roast meat: a real meal

// Score: days are worth the most, then wolves driven off,
// then crafting, then gathering. Damage taken subtracts.
export const SCORE = {
  perNight: 1000,
  perWolfRepelled: 150,
  perWolfKilled: 250,
  perCraft: 50,
  perGather: 10,
  perHare: 80,
  perDamageTaken: -1,
};
