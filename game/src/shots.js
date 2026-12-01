// Castaway Isle — screenshot staging. ?shot=start|play|end (with ?seed=)
// puts the game into a fixed, readable scene so each screenshot shows the
// game at its best: title, mid-game at dusk with a wolf closing in, and
// the rescue ending with the signal fire lit.
import { TILE } from './config.js';

export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return;
  const p = game.player;
  if (shot === 'start') {
    game.state = 'title';
    game.day = 1;
    game.timeOfDay = 0.22;
  } else if (shot === 'play') {
    game.state = 'playing';
    game.day = 2;
    game.timeOfDay = 0.62; // late afternoon, dusk rolling in
    p.inv = { wood: 8, stone: 5, food: 4, water: 2 };
    p.hasAxe = true;
    p.x = 20.5 * TILE;
    p.y = 13.5 * TILE;
    p.hp = 82;
    p.hunger = 64;
    p.thirst = 57;
    p.campfire = { x: p.x + 90, y: p.y + 30 };
    p.shelter = { x: p.x - 110, y: p.y - 20 };
    game.gatheredTotal = 27;
    // One wolf already closing in from the treeline, for the threat.
    game.world.wolves.push({
      x: p.x + 260, y: p.y - 90, hp: 50, speed: 105,
      biteTimer: 0, anim: 0, dead: false,
    });
    game.toast('Dusk is coming — the wolves will hunt tonight.');
  } else if (shot === 'end') {
    game.state = 'won';
    game.day = 5;
    game.timeOfDay = 0.3;
    p.inv = { wood: 3, stone: 1, food: 2, water: 1 };
    p.hasAxe = true;
    p.campfire = { x: p.x + 60, y: p.y + 40 };
    p.signalLit = true;
    p.hp = 74;
    p.hunger = 58;
    p.thirst = 61;
    game.gatheredTotal = 41;
    game.wolvesSlain = 3;
    game.endReason = 'The signal fire was seen — the rescue ship is here!';
  }
}
