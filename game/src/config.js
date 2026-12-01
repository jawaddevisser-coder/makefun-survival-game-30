// Castaway Isle — tuning constants. One clear job: every number the game
// balances on lives here, so a balance pass touches this file only.
export const TILE = 32;
export const WORLD_W = 40;
export const WORLD_H = 22;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const DAY_LENGTH = 90; // seconds per in-game day
export const TOTAL_DAYS = 5;
export const PLAYER_SPEED = 150;
export const PLAYER_RADIUS = 13;

export const GATHER_RANGE = 56;
export const GATHER_TIME = 0.7; // seconds holding E / clicking, halved with an axe
export const SWING_RANGE = 64;
export const SWING_COOLDOWN = 0.45;
export const WOLF_BITE_RANGE = 30;
export const WOLF_BITE_DAMAGE = 8;
export const CAMPFIRE_LIGHT = 150;
export const CAMPFIRE_SAFE = 150; // wolves will not enter this radius

// What one gather yields, and what an axe adds.
export const YIELD = {
  tree: { wood: 2, axeBonus: 1 },
  palm: { food: 2, axeBonus: 1 },
  rock: { stone: 2, axeBonus: 1 },
  bush: { food: 2, axeBonus: 0 },
  spring: { water: 2, axeBonus: 0 },
};

// Crafting recipes: what each build costs, and what it needs first.
export const RECIPES = {
  axe: { label: 'Stone Axe', key: '1', cost: { wood: 2, stone: 1 }, needs: null,
    blurb: 'Chop twice as fast, fight wolves' },
  campfire: { label: 'Campfire', key: '2', cost: { wood: 3, stone: 2 }, needs: null,
    blurb: 'Light, warmth, wolves keep away' },
  shelter: { label: 'Shelter', key: '3', cost: { wood: 5 }, needs: null,
    blurb: 'Sleep safe, heal through the night' },
  signal: { label: 'Signal Fire', key: '4', cost: { wood: 5, stone: 3 }, needs: 'campfire',
    blurb: 'Light it and the rescue ship comes' },
};

export const EAT_HUNGER = 35;
export const EAT_HEALTH = 5;
export const DRINK_THIRST = 40;

// Drains per second, so a full belly lasts about two and a half days.
export const HUNGER_DRAIN = 100 / 210;
export const THIRST_DRAIN = 100 / 150;
export const STARVE_DAMAGE = 2.5; // health per second while hungry or thirsty
export const FIRE_HEAL = 1.5; // health per second near a campfire
export const SHELTER_HEAL = 3; // health per second inside a shelter at night

export const WOLF_HEALTH = 50;
export const WOLF_SPEED = 105;
export const WOLF_MEAT = 2; // food a slain wolf drops
