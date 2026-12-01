// Castaway Isle — everything the eye sees: the island, its creatures and
// buildings, the HUD in the same hand-drawn style, and the title, victory
// and defeat screens. Canvas 2D only, no image assets.
import { TILE, WORLD_W, WORLD_H, VIEW_W, VIEW_H, RECIPES, CAMPFIRE_LIGHT } from './config.js';

const SEA = ['#1d6f8e', '#1a6480', '#227a9c'];
const SAND = '#e8d29a';
const GRASS = '#7cb45a';
const FOREST = '#5d9c48';
const ROCKG = '#8d8d7a';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  // --- helpers ---
  rr(x, y, w, h, r) {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  bar(x, y, w, h, frac, fill, label) {
    const c = this.ctx;
    c.fillStyle = 'rgba(10,20,16,0.72)';
    this.rr(x - 2, y - 2, w + 4, h + 4, 6);
    c.fill();
    c.fillStyle = '#233028';
    this.rr(x, y, w, h, 4);
    c.fill();
    c.fillStyle = fill;
    if (frac > 0) { this.rr(x, y, Math.max(6, w * frac), h, 4); c.fill(); }
    c.fillStyle = '#fff';
    c.font = 'bold 12px Trebuchet MS, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(label, x + 6, y + h / 2 + 0.5);
  }

  // --- world ---
  drawWorld(game, time) {
    const c = this.ctx;
    const world = game.world;
    for (let y = 0; y < WORLD_H; y++) {
      for (let x = 0; x < WORLD_W; x++) {
        const t = world.tiles[y][x];
        const px = x * TILE;
        const py = y * TILE;
        if (t === 0) {
          c.fillStyle = SEA[(x + y) % 3];
          c.fillRect(px, py, TILE, TILE);
          c.strokeStyle = 'rgba(255,255,255,0.14)';
          c.beginPath();
          c.moveTo(px + 4, py + 10 + ((x * 7 + y * 3) % 12));
          c.quadraticCurveTo(px + 16, py + 6 + ((x * 5) % 8), px + 28, py + 10 + ((y * 5) % 10));
          c.stroke();
        } else if (t === 1) {
          c.fillStyle = SAND;
          c.fillRect(px, py, TILE, TILE);
          c.fillStyle = 'rgba(120,90,40,0.25)';
          c.fillRect(px + ((x * 13) % 24), py + ((y * 17) % 24), 2, 2);
        } else if (t === 2) {
          c.fillStyle = GRASS;
          c.fillRect(px, py, TILE, TILE);
        } else if (t === 3) {
          c.fillStyle = FOREST;
          c.fillRect(px, py, TILE, TILE);
        } else {
          c.fillStyle = ROCKG;
          c.fillRect(px, py, TILE, TILE);
        }
      }
    }
    // Beach foam where sand meets sea.
    c.strokeStyle = 'rgba(255,255,255,0.5)';
    c.lineWidth = 2;
    for (let y = 0; y < WORLD_H; y++) {
      for (let x = 0; x < WORLD_W; x++) {
        if (world.tiles[y][x] !== 1) continue;
        if (y + 1 < WORLD_H && world.tiles[y + 1][x] === 0) {
          c.beginPath(); c.moveTo(x * TILE, (y + 1) * TILE - 2); c.lineTo((x + 1) * TILE, (y + 1) * TILE - 2); c.stroke();
        }
        if (x + 1 < WORLD_W && world.tiles[y][x + 1] === 0) {
          c.beginPath(); c.moveTo((x + 1) * TILE - 2, y * TILE); c.lineTo((x + 1) * TILE - 2, (y + 1) * TILE); c.stroke();
        }
      }
    }
    this.drawResources(game, time);
    this.drawBuildings(game, time);
  }

  drawResources(game, time) {
    const c = this.ctx;
    for (const r of game.world.resources) {
      const sway = Math.sin(time * 1.4 + r.sway) * 2;
      if (r.type === 'tree') {
        c.fillStyle = '#6b4a2b';
        c.fillRect(r.x - 3, r.y - 2, 6, 14);
        c.fillStyle = '#2f7a33';
        c.beginPath(); c.arc(r.x + sway, r.y - 12, 15, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#3f9c40';
        c.beginPath(); c.arc(r.x + sway - 5, r.y - 16, 9, 0, Math.PI * 2); c.fill();
      } else if (r.type === 'palm') {
        c.fillStyle = '#7a5a34';
        c.fillRect(r.x - 2, r.y - 4, 5, 18);
        c.strokeStyle = '#3f9c40';
        c.lineWidth = 4;
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i - 2) * 0.5;
          c.beginPath();
          c.moveTo(r.x, r.y - 4);
          c.quadraticCurveTo(r.x + Math.cos(a) * 14 + sway, r.y - 4 + Math.sin(a) * 12 - 6, r.x + Math.cos(a) * 22 + sway, r.y - 4 + Math.sin(a) * 16 + 4);
          c.stroke();
        }
        c.fillStyle = '#8a5a2b';
        c.beginPath(); c.arc(r.x - 5, r.y + 2, 4, 0, Math.PI * 2); c.arc(r.x + 6, r.y + 4, 4, 0, Math.PI * 2); c.fill();
      } else if (r.type === 'rock') {
        c.fillStyle = '#9a9a92';
        c.beginPath();
        c.moveTo(r.x - 13, r.y + 8); c.lineTo(r.x - 8, r.y - 10); c.lineTo(r.x + 6, r.y - 12); c.lineTo(r.x + 14, r.y + 8);
        c.closePath(); c.fill();
        c.fillStyle = '#c6c6bc';
        c.beginPath();
        c.moveTo(r.x - 8, r.y - 10); c.lineTo(r.x + 6, r.y - 12); c.lineTo(r.x + 2, r.y - 2); c.lineTo(r.x - 6, r.y - 2);
        c.closePath(); c.fill();
      } else if (r.type === 'bush') {
        c.fillStyle = '#2f7a33';
        c.beginPath(); c.arc(r.x - 6, r.y + 2, 8, 0, Math.PI * 2); c.arc(r.x + 6, r.y + 2, 8, 0, Math.PI * 2); c.arc(r.x, r.y - 4, 9, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e14b6a';
        c.beginPath();
        c.arc(r.x - 5, r.y - 2, 2.4, 0, Math.PI * 2); c.arc(r.x + 4, r.y + 3, 2.4, 0, Math.PI * 2); c.arc(r.x + 6, r.y - 5, 2.4, 0, Math.PI * 2);
        c.fill();
      } else if (r.type === 'spring') {
        c.fillStyle = '#7ec8e3';
        c.beginPath(); c.ellipse(r.x, r.y + 2, 16, 9, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#d6f2ff';
        c.lineWidth = 2;
        c.beginPath(); c.ellipse(r.x, r.y + 2, 10, 5, 0, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#5d9c48';
        c.beginPath(); c.arc(r.x - 16, r.y - 6, 5, 0, Math.PI * 2); c.arc(r.x + 15, r.y - 8, 5, 0, Math.PI * 2); c.fill();
      }
      // Depletion ticks: a nearly-spent resource looks thin.
      if (r.amount < r.max && r.type !== 'spring') {
        c.fillStyle = 'rgba(0,0,0,0.35)';
        c.font = 'bold 11px Trebuchet MS, sans-serif';
        c.textAlign = 'center';
        c.fillText(`${r.amount}/${r.max}`, r.x, r.y + 22);
      }
    }
  }

  drawBuildings(game, time) {
    const c = this.ctx;
    const p = game.player;
    if (p.shelter) {
      const s = p.shelter;
      c.fillStyle = '#8a6a3f';
      c.beginPath();
      c.moveTo(s.x - 26, s.y + 12); c.lineTo(s.x, s.y - 22); c.lineTo(s.x + 26, s.y + 12);
      c.closePath(); c.fill();
      c.fillStyle = '#5d9c48';
      c.beginPath();
      c.moveTo(s.x - 22, s.y + 8); c.lineTo(s.x, s.y - 18); c.lineTo(s.x + 22, s.y + 8);
      c.closePath(); c.fill();
      c.fillStyle = '#2b1d10';
      c.fillRect(s.x - 8, s.y - 2, 16, 14);
    }
    if (p.campfire) {
      const f = p.campfire;
      const flick = Math.sin(time * 9) * 2 + Math.sin(time * 13 + 1) * 1.5;
      const glow = c.createRadialGradient(f.x, f.y - 6, 4, f.x, f.y - 6, CAMPFIRE_LIGHT);
      glow.addColorStop(0, 'rgba(255,170,60,0.5)');
      glow.addColorStop(1, 'rgba(255,170,60,0)');
      c.fillStyle = glow;
      c.beginPath(); c.arc(f.x, f.y - 6, CAMPFIRE_LIGHT, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6b6b60';
      c.beginPath(); c.arc(f.x - 10, f.y + 4, 5, 0, Math.PI * 2); c.arc(f.x + 10, f.y + 4, 5, 0, Math.PI * 2); c.arc(f.x, f.y + 7, 5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ff8c2e';
      c.beginPath();
      c.moveTo(f.x - 9, f.y + 2);
      c.quadraticCurveTo(f.x - 6 + flick, f.y - 18, f.x, f.y - 24 + flick);
      c.quadraticCurveTo(f.x + 6 - flick, f.y - 18, f.x + 9, f.y + 2);
      c.closePath(); c.fill();
      c.fillStyle = '#ffd94d';
      c.beginPath();
      c.moveTo(f.x - 5, f.y + 2);
      c.quadraticCurveTo(f.x, f.y - 12, f.x + 5, f.y + 2);
      c.closePath(); c.fill();
      if (p.signalLit) {
        c.fillStyle = 'rgba(200,200,200,0.55)';
        c.beginPath();
        c.moveTo(f.x - 8, f.y - 24);
        c.quadraticCurveTo(f.x - 16 + flick * 2, f.y - 90, f.x - 4, f.y - 150);
        c.quadraticCurveTo(f.x + 8, f.y - 90, f.x + 8, f.y - 24);
        c.closePath(); c.fill();
        c.fillStyle = '#ffb347';
        c.beginPath();
        c.moveTo(f.x - 14, f.y - 2);
        c.quadraticCurveTo(f.x + flick, f.y - 40, f.x + 14, f.y - 2);
        c.closePath(); c.fill();
      }
    }
  }

  drawWolves(game, time) {
    const c = this.ctx;
    for (const w of game.world.wolves) {
      const bob = Math.sin(w.anim) * 2;
      c.fillStyle = '#5a5f6b';
      c.beginPath(); c.ellipse(w.x, w.y + bob, 17, 10, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(w.x + 14, w.y - 6 + bob, 8, 0, Math.PI * 2); c.fill();
      c.beginPath();
      c.moveTo(w.x + 9, w.y - 12 + bob); c.lineTo(w.x + 11, w.y - 20 + bob); c.lineTo(w.x + 15, w.y - 12 + bob);
      c.moveTo(w.x + 16, w.y - 12 + bob); c.lineTo(w.x + 18, w.y - 20 + bob); c.lineTo(w.x + 21, w.y - 12 + bob);
      c.fill();
      c.fillStyle = '#ff5a3c';
      c.beginPath(); c.arc(w.x + 16, w.y - 7 + bob, 2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#5a5f6b';
      c.lineWidth = 4;
      c.beginPath(); c.moveTo(w.x - 16, w.y + bob); c.lineTo(w.x - 26, w.y - 6 + bob); c.stroke();
      // Health bar over a hurt wolf.
      if (w.hp < 50) {
        c.fillStyle = 'rgba(0,0,0,0.6)';
        c.fillRect(w.x - 14, w.y - 30 + bob, 28, 4);
        c.fillStyle = '#e14b4b';
        c.fillRect(w.x - 14, w.y - 30 + bob, 28 * (w.hp / 50), 4);
      }
    }
  }

  drawPlayer(game, time) {
    const c = this.ctx;
    const p = game.player;
    const bob = p.moving ? Math.sin(p.walkAnim) * 2 : Math.sin(time * 2) * 0.8;
    const flash = p.hurtFlash > 0 && Math.floor(time * 14) % 2 === 0;
    // Shadow.
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.ellipse(p.x, p.y + 12, 12, 4, 0, 0, Math.PI * 2); c.fill();
    // Legs.
    c.fillStyle = flash ? '#e14b4b' : '#3a3a55';
    c.fillRect(p.x - 7, p.y + 4 + (p.moving ? bob : 0), 5, 9);
    c.fillRect(p.x + 2, p.y + 4 - (p.moving ? bob : 0), 5, 9);
    // Body: torn teal shirt.
    c.fillStyle = flash ? '#e14b4b' : '#2e8f86';
    this.rr(p.x - 10, p.y - 8, 20, 16, 6);
    c.fill();
    // Head + straw hat.
    c.fillStyle = flash ? '#e88a7a' : '#e8b98a';
    c.beginPath(); c.arc(p.x, p.y - 14, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#d9b45b';
    c.beginPath(); c.ellipse(p.x, p.y - 19, 13, 4, 0, 0, Math.PI * 2); c.fill();
    c.fillRect(p.x - 7, p.y - 26, 14, 7);
    // Axe in hand while swinging.
    if (p.swingAnim > 0 || p.hasAxe) {
      const ang = p.swingAnim > 0 ? -0.9 + (0.22 - p.swingAnim) * 9 : -0.4;
      c.save();
      c.translate(p.x + p.facing * 10, p.y - 2);
      c.rotate(ang * p.facing);
      c.strokeStyle = '#7a5a34';
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -18); c.stroke();
      c.fillStyle = '#b9c4cc';
      c.beginPath(); c.moveTo(0, -18); c.lineTo(10, -14); c.lineTo(0, -10); c.closePath(); c.fill();
      c.restore();
    }
    // Gather progress ring.
    if (p.gatherTarget) {
      c.strokeStyle = 'rgba(255,255,255,0.85)';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(p.x, p.y - 14, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.gatherProgress);
      c.stroke();
    }
  }

  // --- night and weather ---
  drawNight(game) {
    const c = this.ctx;
    const t = game.timeOfDay;
    // Daylight 0.06-0.55, dusk 0.55-0.72, night 0.72-0.95, dawn 0.95-1.0.
    let dark = 0;
    if (t > 0.55 && t < 0.72) dark = (t - 0.55) / 0.17 * 0.55;
    else if (t >= 0.72 && t < 0.95) dark = 0.55;
    else if (t >= 0.95) dark = 0.55 * (1 - (t - 0.95) / 0.05);
    if (dark <= 0) return;
    c.fillStyle = `rgba(8,16,48,${dark.toFixed(3)})`;
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    // Firelight punches a hole in the dark.
    const p = game.player;
    if (p.campfire) {
      const g = c.createRadialGradient(p.campfire.x, p.campfire.y, 10, p.campfire.x, p.campfire.y, CAMPFIRE_LIGHT + 30);
      g.addColorStop(0, 'rgba(255,180,80,0.28)');
      g.addColorStop(1, 'rgba(255,180,80,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(p.campfire.x, p.campfire.y, CAMPFIRE_LIGHT + 30, 0, Math.PI * 2); c.fill();
    }
    // Moon.
    if (t >= 0.72) {
      c.fillStyle = '#f4f1de';
      c.beginPath(); c.arc(1120, 90, 26, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(8,16,48,0.25)';
      c.beginPath(); c.arc(1112, 84, 7, 0, Math.PI * 2); c.arc(1128, 96, 5, 0, Math.PI * 2); c.fill();
    }
  }

  // --- HUD ---
  drawHUD(game) {
    const c = this.ctx;
    const p = game.player;
    // Top bar.
    c.fillStyle = 'rgba(12,26,20,0.78)';
    this.rr(10, 8, VIEW_W - 20, 56, 10);
    c.fill();
    c.fillStyle = '#ffd94d';
    c.font = 'bold 20px Trebuchet MS, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(`DAY ${game.day} / ${5}`, 24, 30);
    c.fillStyle = '#cfe8d8';
    c.font = '14px Trebuchet MS, sans-serif';
    const phase = game.isNight ? 'NIGHT — wolves hunt' : (game.timeOfDay > 0.55 ? 'DUSK — find firelight' : 'DAYLIGHT');
    c.fillText(phase, 24, 50);
    // Day clock.
    c.fillStyle = '#233028';
    this.rr(180, 20, 220, 12, 6); c.fill();
    const dayFrac = game.timeOfDay;
    c.fillStyle = game.isNight ? '#7a86c8' : '#ffd94d';
    this.rr(180, 20, Math.max(8, 220 * dayFrac), 12, 6); c.fill();
    // Sun / moon marker riding the day clock (drawn, not a font glyph).
    const sunX = 180 + 220 * Math.min(dayFrac, 0.98);
    c.fillStyle = game.isNight ? '#f4f1de' : '#ffd94d';
    c.beginPath(); c.arc(sunX, 26, 7, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.35)';
    c.lineWidth = 1.5;
    c.stroke();
    // Vital bars.
    this.bar(430, 16, 150, 18, p.hp / 100, '#e14b4b', '♥ HEALTH');
    this.bar(590, 16, 150, 18, p.hunger / 100, '#f08c2e', 'HUNGER');
    this.bar(750, 16, 150, 18, p.thirst / 100, '#3fa8d8', 'THIRST');
    // Score-ish: days survived + resources gathered, top right.
    c.textAlign = 'right';
    c.fillStyle = '#ffd94d';
    c.font = 'bold 16px Trebuchet MS, sans-serif';
    c.fillText(`Gathered ${game.gatheredTotal}`, 1256, 26);
    c.fillStyle = '#cfe8d8';
    c.font = '13px Trebuchet MS, sans-serif';
    c.fillText(game.signalLit ? 'RESCUE COMING' : 'Survive 5 days', 1256, 46);

    // Inventory chips, bottom left.
    const chips = [
      ['🪵 Wood', p.inv.wood],
      ['🪨 Stone', p.inv.stone],
      ['🍓 Food', p.inv.food],
      ['💧 Water', p.inv.water],
      ['🪓 Axe', p.hasAxe ? '✓' : '—'],
    ];
    let cx = 10;
    c.textAlign = 'left';
    for (const [label, n] of chips) {
      c.fillStyle = 'rgba(12,26,20,0.78)';
      this.rr(cx, VIEW_H - 44, 108, 34, 8); c.fill();
      c.fillStyle = '#fff';
      c.font = 'bold 14px Trebuchet MS, sans-serif';
      c.fillText(`${label}  ${n}`, cx + 10, VIEW_H - 26);
      cx += 116;
    }

    // Craft panel, bottom right — clickable.
    const keys = ['axe', 'campfire', 'shelter', 'signal'];
    game.craftRects = [];
    let px = VIEW_W - 10 - keys.length * 128;
    for (const kind of keys) {
      const r = RECIPES[kind];
      const afford = p.canAfford(r) && !(kind === 'signal' && !p.campfire) && !(kind === 'axe' && p.hasAxe) && !(kind === 'campfire' && p.campfire) && !(kind === 'shelter' && p.shelter);
      const owned = (kind === 'axe' && p.hasAxe) || (kind === 'campfire' && p.campfire) || (kind === 'shelter' && p.shelter);
      c.fillStyle = owned ? 'rgba(46,143,134,0.9)' : afford ? 'rgba(240,140,46,0.92)' : 'rgba(12,26,20,0.78)';
      this.rr(px, VIEW_H - 44, 120, 34, 8); c.fill();
      c.fillStyle = '#fff';
      c.font = 'bold 13px Trebuchet MS, sans-serif';
      c.textAlign = 'center';
      const cost = Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(' + ');
      c.fillText(`[${r.key}] ${r.label}`, px + 60, VIEW_H - 33);
      c.font = '11px Trebuchet MS, sans-serif';
      c.fillText(owned ? 'BUILT ✓' : cost, px + 60, VIEW_H - 18);
      game.craftRects.push({ kind, x: px, y: VIEW_H - 44, w: 120, h: 34 });
      px += 128;
    }
    c.textAlign = 'left';

    // Context hint near the player.
    const near = game.nearestInRange;
    c.font = 'bold 14px Trebuchet MS, sans-serif';
    c.textAlign = 'center';
    if (near) {
      const names = { tree: 'Chop tree [E]', palm: 'Shake palm [E]', rock: 'Mine stone [E]', bush: 'Pick berries [E]', spring: 'Fill water [E]' };
      c.fillStyle = 'rgba(12,26,20,0.8)';
      const label = names[near.type] || 'Gather [E]';
      const w = c.measureText(label).width + 20;
      this.rr(p.x - w / 2, p.y - 62, w, 24, 8); c.fill();
      c.fillStyle = '#fff';
      c.fillText(label, p.x, p.y - 50);
    }
    // Toasts.
    c.textAlign = 'center';
    let ty = 84;
    for (const t of game.toasts) {
      c.fillStyle = 'rgba(12,26,20,0.82)';
      const w = c.measureText(t.text).width + 24;
      this.rr(VIEW_W / 2 - w / 2, ty, w, 26, 8); c.fill();
      c.fillStyle = '#ffe9a8';
      c.font = 'bold 14px Trebuchet MS, sans-serif';
      c.fillText(t.text, VIEW_W / 2, ty + 13);
      ty += 32;
    }
    // Controls reminder, small.
    c.textAlign = 'left';
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.font = '12px Trebuchet MS, sans-serif';
    c.fillText('Move WASD/Arrows · Gather E or click · Swing Space/click wolf · Eat Q · Drink R · Craft 1-4 · M mute', 12, VIEW_H - 52);
  }

  // --- screens ---
  drawTitle(game, time) {
    const c = this.ctx;
    this.drawWorld(game, time);
    c.fillStyle = 'rgba(8,20,32,0.45)';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.textAlign = 'center';
    c.fillStyle = '#ffd94d';
    c.font = 'bold 72px Trebuchet MS, sans-serif';
    c.fillText('CASTAWAY ISLE', VIEW_W / 2, 200);
    c.fillStyle = '#fff';
    c.font = 'bold 22px Trebuchet MS, sans-serif';
    c.fillText('Shipwrecked. Alone. Five days to rescue — if the wolves let you.', VIEW_W / 2, 248);
    c.font = '17px Trebuchet MS, sans-serif';
    c.fillStyle = '#cfe8d8';
    c.fillText('Gather wood, stone, food and water · Craft an axe, a campfire, a shelter', VIEW_W / 2, 300);
    c.fillText('Light the signal fire to call the rescue ship — or survive all 5 days.', VIEW_W / 2, 326);
    c.fillText('Wolves hunt at night. Firelight keeps them back. Your axe does the rest.', VIEW_W / 2, 352);
    const pulse = 0.6 + Math.sin(time * 3) * 0.4;
    c.fillStyle = `rgba(255,217,77,${pulse.toFixed(2)})`;
    c.font = 'bold 24px Trebuchet MS, sans-serif';
    c.fillText('CLICK OR PRESS ENTER TO BEGIN', VIEW_W / 2, 430);
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.font = '15px Trebuchet MS, sans-serif';
    c.fillText('WASD / Arrows move · E gather · Space swing · Q eat · R drink · 1-4 craft · M mute', VIEW_W / 2, 480);
    c.fillText('A complete survival game: day & night, hunger, thirst, health, inventory, crafting, wolves.', VIEW_W / 2, 640);
    c.textAlign = 'left';
  }

  drawEnd(game, won) {
    const c = this.ctx;
    this.drawWorld(game, 0.3);
    c.fillStyle = won ? 'rgba(10,40,24,0.72)' : 'rgba(40,10,12,0.72)';
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.textAlign = 'center';
    c.fillStyle = won ? '#ffd94d' : '#ff7a6b';
    c.font = 'bold 64px Trebuchet MS, sans-serif';
    c.fillText(won ? 'RESCUED!' : 'THE ISLE CLAIMS YOU', VIEW_W / 2, 210);
    c.fillStyle = '#fff';
    c.font = 'bold 22px Trebuchet MS, sans-serif';
    c.fillText(won ? game.endReason : game.endReason, VIEW_W / 2, 262);
    c.font = '18px Trebuchet MS, sans-serif';
    c.fillStyle = '#cfe8d8';
    const p = game.player;
    c.fillText(`Survived ${game.day} of 5 days · Gathered ${game.gatheredTotal} resources · Wolves slain ${game.wolvesSlain}`, VIEW_W / 2, 320);
    c.fillText(`Inventory at the end — Wood ${p.inv.wood} · Stone ${p.inv.stone} · Food ${p.inv.food} · Water ${p.inv.water}`, VIEW_W / 2, 352);
    c.fillStyle = '#ffd94d';
    c.font = 'bold 24px Trebuchet MS, sans-serif';
    c.fillText('PRESS R OR CLICK TO PLAY AGAIN', VIEW_W / 2, 440);
    c.textAlign = 'left';
  }

  draw(game, time) {
    const c = this.ctx;
    c.clearRect(0, 0, VIEW_W, VIEW_H);
    if (game.state === 'title') { this.drawTitle(game, time); return; }
    if (game.state === 'won' || game.state === 'lost') { this.drawEnd(game, game.state === 'won'); return; }
    this.drawWorld(game, time);
    this.drawWolves(game, time);
    this.drawPlayer(game, time);
    this.drawNight(game);
    this.drawHUD(game);
  }
}
