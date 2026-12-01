// Castaway Isle — the island itself: terrain, resources, and the wolves
// that hunt at night. Generated once from a seed; wolves live and die here.
import { TILE, WORLD_W, WORLD_H, WOLF_HEALTH, WOLF_SPEED, WOLF_BITE_RANGE, WOLF_BITE_DAMAGE, CAMPFIRE_SAFE } from './config.js';
import { makeRng } from './rng.js';

// Terrain codes: 0 sea, 1 sand, 2 grass, 3 forest floor, 4 rock ground.
export function generateWorld(seed) {
  const rng = makeRng(seed);
  const tiles = [];
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;
  for (let y = 0; y < WORLD_H; y++) {
    const row = [];
    for (let x = 0; x < WORLD_W; x++) {
      const dx = (x - cx) / (WORLD_W / 2);
      const dy = (y - cy) / (WORLD_H / 2);
      const wobble = Math.sin(x * 0.55 + seed) * 0.09 + Math.cos(y * 0.7 - seed * 0.5) * 0.09;
      const d = Math.sqrt(dx * dx + dy * dy) + wobble;
      let t = 0;
      if (d < 0.86) t = 1;
      if (d < 0.72) t = 2;
      if (d < 0.6 && rng.chance(0.34)) t = 3;
      if (d < 0.3 && rng.chance(0.1)) t = 4;
      row.push(t);
    }
    tiles.push(row);
  }
  // Carve a freshwater spring and a small clearing near the middle.
  tiles[6][20] = 2; tiles[6][21] = 2; tiles[7][20] = 2;

  const resources = [];
  const landSpots = [];
  for (let y = 1; y < WORLD_H - 1; y++) {
    for (let x = 1; x < WORLD_W - 1; x++) {
      if (tiles[y][x] > 0) landSpots.push({ x, y });
    }
  }
  const shuffled = landSpots.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const place = (type, count, tileOk) => {
    let placed = 0;
    for (const s of shuffled) {
      if (placed >= count) break;
      if (!tileOk(tiles[s.y][s.x])) continue;
      if (resources.some((r) => Math.abs(r.tx - s.x) + Math.abs(r.ty - s.y) < 2)) continue;
      resources.push({
        type,
        tx: s.x, ty: s.y,
        x: (s.x + 0.5) * TILE, y: (s.y + 0.5) * TILE,
        amount: type === 'rock' ? 3 : 4,
        max: type === 'rock' ? 3 : 4,
        sway: rng.range(0, Math.PI * 2),
      });
      placed++;
    }
  };
  place('tree', 26, (t) => t === 3 || t === 2);
  place('palm', 8, (t) => t === 1);
  place('rock', 14, (t) => t === 2 || t === 4);
  place('bush', 12, (t) => t === 2 || t === 3);
  resources.push({
    type: 'spring', tx: 20, ty: 6,
    x: 20.5 * TILE, y: 6.5 * TILE, amount: 99, max: 99, sway: 0,
  });
  return { tiles, resources, wolves: [], seed };
}

export function tileAt(world, px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return 0;
  return world.tiles[ty][tx];
}

export function isLand(world, px, py) {
  return tileAt(world, px, py) > 0;
}

export function nearestResource(world, px, py, range) {
  let best = null;
  let bestD = range;
  for (const r of world.resources) {
    const d = Math.hypot(r.x - px, r.y - py);
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}

// ---- wolves ----
export function spawnWolf(world, rng, day) {
  const edge = rng.int(0, 3);
  let x, y;
  if (edge === 0) { x = rng.range(60, WORLD_W * TILE - 60); y = 60; }
  else if (edge === 1) { x = rng.range(60, WORLD_W * TILE - 60); y = WORLD_H * TILE - 60; }
  else if (edge === 2) { x = 60; y = rng.range(60, WORLD_H * TILE - 60); }
  else { x = WORLD_W * TILE - 60; y = rng.range(60, WORLD_H * TILE - 60); }
  // Wolves wash up on land, never in the sea.
  if (!isLand(world, x, y)) { x = WORLD_W * TILE / 2; y = 80; }
  world.wolves.push({
    x, y, hp: WOLF_HEALTH, speed: WOLF_SPEED + day * 6 + rng.range(-8, 8),
    biteTimer: 0, anim: rng.range(0, Math.PI * 2), dead: false,
  });
}

export function updateWolves(world, dt, game) {
  const p = game.player;
  const fire = p.campfire;
  for (const w of world.wolves) {
    if (w.dead) continue;
    w.anim += dt * 10;
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const fireD = fire ? Math.hypot(fire.x - w.x, fire.y - w.y) : Infinity;
    let dirX = dx / d;
    let dirY = dy / d;
    if (fireD < CAMPFIRE_SAFE) {
      // A wolf will not charge through firelight: it circles off.
      dirX = -dirX;
      dirY = -dirY;
    }
    const step = w.speed * dt;
    const nx = w.x + dirX * step;
    const ny = w.y + dirY * step;
    if (isLand(world, nx, w.y)) w.x = nx;
    if (isLand(world, w.x, ny)) w.y = ny;
    w.biteTimer -= dt;
    if (d < WOLF_BITE_RANGE && w.biteTimer <= 0) {
      w.biteTimer = 1.0;
      game.damagePlayer(WOLF_BITE_DAMAGE, 'A wolf bites you!');
      game.sound.hurt();
    }
  }
  world.wolves = world.wolves.filter((w) => !w.dead);
}
