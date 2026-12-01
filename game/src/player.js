// Castaway Isle — the castaway: movement, gathering, crafting, eating,
// drinking, and fighting wolves. The game owns the clock; the player owns
// the body and the backpack.
import {
  PLAYER_SPEED, PLAYER_RADIUS, GATHER_RANGE, GATHER_TIME, SWING_RANGE,
  SWING_COOLDOWN, YIELD, RECIPES, EAT_HUNGER, EAT_HEALTH, DRINK_THIRST,
  HUNGER_DRAIN, THIRST_DRAIN, STARVE_DAMAGE, FIRE_HEAL, SHELTER_HEAL,
  WOLF_MEAT, TILE,
} from './config.js';
import { isLand, nearestResource } from './world.js';

export class Player {
  constructor(world) {
    this.x = 20.5 * TILE;
    this.y = 12.5 * TILE;
    this.hp = 100;
    this.hunger = 100;
    this.thirst = 100;
    this.inv = { wood: 0, stone: 0, food: 2, water: 1 };
    this.hasAxe = false;
    this.campfire = null; // {x, y}
    this.shelter = null; // {x, y}
    this.signalLit = false;
    this.facing = 1;
    this.walkAnim = 0;
    this.moving = false;
    this.swingTimer = 0;
    this.swingAnim = 0;
    this.gatherTarget = null;
    this.gatherProgress = 0;
    this.hurtFlash = 0;
  }

  reset(world) {
    const fresh = new Player(world);
    Object.assign(this, fresh);
  }

  canAfford(recipe) {
    return Object.entries(recipe.cost).every(([k, v]) => (this.inv[k] || 0) >= v);
  }

  craft(kind, game) {
    const recipe = RECIPES[kind];
    if (!recipe) return false;
    if (kind === 'axe' && this.hasAxe) { game.toast('You already carry an axe.'); return false; }
    if (kind === 'campfire' && this.campfire) { game.toast('Your campfire is already burning.'); return false; }
    if (kind === 'shelter' && this.shelter) { game.toast('Your shelter already stands.'); return false; }
    if (kind === 'signal' && this.signalLit) return false;
    if (recipe.needs === 'campfire' && !this.campfire) {
      game.toast('Build a campfire first — the signal fire needs its flames.');
      return false;
    }
    if (!this.canAfford(recipe)) {
      const missing = Object.entries(recipe.cost)
        .filter(([k, v]) => (this.inv[k] || 0) < v)
        .map(([k, v]) => `${v - (this.inv[k] || 0)} more ${k}`).join(', ');
      game.toast(`Need ${missing} for ${recipe.label}.`);
      return false;
    }
    for (const [k, v] of Object.entries(recipe.cost)) this.inv[k] -= v;
    if (kind === 'axe') {
      this.hasAxe = true;
      game.toast('Crafted a Stone Axe — chopping and fighting, twice as strong.');
    } else if (kind === 'campfire') {
      this.campfire = { x: this.x + this.facing * 30, y: this.y + 18 };
      game.toast('Campfire lit. Its light keeps the wolves back.');
      game.sound.fire();
    } else if (kind === 'shelter') {
      this.shelter = { x: this.x - this.facing * 34, y: this.y - 10 };
      game.toast('Shelter built. Rest here at night to heal.');
    } else if (kind === 'signal') {
      this.signalLit = true;
      game.toast('SIGNAL FIRE LIT! A rescue ship is turning toward the isle!');
      game.sound.fire();
      game.signalTimer = 4;
    }
    game.sound.craft();
    return true;
  }

  eat(game) {
    if (this.inv.food <= 0) { game.toast('No food — gather berries, coconuts, or hunt.'); return; }
    this.inv.food -= 1;
    this.hunger = Math.min(100, this.hunger + EAT_HUNGER);
    this.hp = Math.min(100, this.hp + EAT_HEALTH);
    game.sound.eat();
    game.toast('Ate some food. Hunger restored.');
  }

  drink(game) {
    if (this.inv.water <= 0) { game.toast('No water — fill up at the spring.'); return; }
    this.inv.water -= 1;
    this.thirst = Math.min(100, this.thirst + DRINK_THIRST);
    game.sound.drink();
    game.toast('Drank fresh water. Thirst restored.');
  }

  swing(game) {
    if (this.swingTimer > 0) return;
    this.swingTimer = SWING_COOLDOWN;
    this.swingAnim = 0.22;
    game.sound.swing();
    const dmg = this.hasAxe ? 25 : 10;
    let hit = false;
    for (const w of game.world.wolves) {
      if (w.dead) continue;
      const d = Math.hypot(w.x - this.x, w.y - this.y);
      if (d < SWING_RANGE) {
        w.hp -= dmg;
        hit = true;
        w.x += ((w.x - this.x) / (d || 1)) * 26;
        w.y += ((w.y - this.y) / (d || 1)) * 26;
        if (w.hp <= 0) {
          w.dead = true;
          this.inv.food += WOLF_MEAT;
          game.wolvesSlain += 1;
          game.toast(`Wolf driven off! +${WOLF_MEAT} meat.`);
          game.sound.wolfDie();
        }
      }
    }
    if (hit) game.sound.chop();
  }

  update(dt, input, game) {
    const world = game.world;
    this.swingTimer = Math.max(0, this.swingTimer - dt);
    this.swingAnim = Math.max(0, this.swingAnim - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);

    // --- movement, blocked by the sea ---
    const mv = input.moveVector();
    this.moving = mv.x !== 0 || mv.y !== 0;
    if (this.moving) {
      this.facing = mv.x !== 0 ? Math.sign(mv.x) : this.facing;
      this.walkAnim += dt * 10;
      const nx = this.x + mv.x * PLAYER_SPEED * dt;
      const ny = this.y + mv.y * PLAYER_SPEED * dt;
      if (isLand(world, nx, this.y)) this.x = nx;
      if (isLand(world, this.x, ny)) this.y = ny;
      this.x = Math.max(PLAYER_RADIUS, Math.min(40 * TILE - PLAYER_RADIUS, this.x));
      this.y = Math.max(PLAYER_RADIUS, Math.min(22 * TILE - PLAYER_RADIUS, this.y));
    }

    // --- gathering: hold E, or hold the mouse on a resource ---
    const target = nearestResource(world, this.x, this.y, GATHER_RANGE);
    const wantGather = input.down('e') || (input.mouseDown && target);
    if (wantGather && target) {
      if (this.gatherTarget !== target) { this.gatherTarget = target; this.gatherProgress = 0; }
      const rate = (this.hasAxe && (target.type === 'tree' || target.type === 'rock' || target.type === 'palm')) ? 2 : 1;
      this.gatherProgress += dt / (GATHER_TIME / rate);
      if (Math.random() < dt * 6) game.sound.chop();
      if (this.gatherProgress >= 1) {
        this.finishGather(target, game);
        this.gatherTarget = null;
        this.gatherProgress = 0;
      }
    } else {
      this.gatherTarget = null;
      this.gatherProgress = 0;
    }

    // --- needs drain; an empty belly or dry throat costs health ---
    this.hunger = Math.max(0, this.hunger - HUNGER_DRAIN * dt);
    this.thirst = Math.max(0, this.thirst - THIRST_DRAIN * dt);
    if (this.hunger <= 0 || this.thirst <= 0) {
      this.hp -= STARVE_DAMAGE * dt;
    }
    // Warmth and rest heal.
    if (this.campfire && Math.hypot(this.campfire.x - this.x, this.campfire.y - this.y) < 130) {
      this.hp = Math.min(100, this.hp + FIRE_HEAL * dt);
    }
    if (this.shelter && game.isNight && Math.hypot(this.shelter.x - this.x, this.shelter.y - this.y) < 70) {
      this.hp = Math.min(100, this.hp + SHELTER_HEAL * dt);
    }
    if (this.hp <= 0) {
      this.hp = 0;
      game.lose('Your strength gave out on Castaway Isle.');
    }
  }

  finishGather(target, game) {
    const spec = YIELD[target.type];
    const bonus = this.hasAxe ? (spec.axeBonus || 0) : 0;
    for (const [k, v] of Object.entries(spec)) {
      if (k === 'axeBonus') continue;
      this.inv[k] = (this.inv[k] || 0) + v + (k === 'wood' || k === 'stone' || k === 'food' ? bonus : 0);
    }
    const names = { tree: 'wood', palm: 'coconuts', rock: 'stone', bush: 'berries', spring: 'water' };
    game.gatheredTotal += 1;
    game.toast(`Gathered ${names[target.type]}.`);
    game.sound.gatherDone();
    if (target.type !== 'spring') {
      target.amount -= 1;
      if (target.amount <= 0) {
        const i = game.world.resources.indexOf(target);
        if (i >= 0) game.world.resources.splice(i, 1);
      }
    }
  }
}
