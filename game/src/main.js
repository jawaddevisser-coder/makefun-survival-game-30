// Castaway Isle — the game itself: state machine, clock, day/night rhythm,
// wolf nights, win and loss, and the frame loop. Everything else is a
// module this file wires together.
import { VIEW_W, VIEW_H, DAY_LENGTH, TOTAL_DAYS, GATHER_RANGE, RECIPES } from './config.js';
import { generateWorld, spawnWolf, updateWolves, nearestResource } from './world.js';
import { Player } from './player.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';
import { applyShot } from './shots.js';
import { makeRng } from './rng.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.renderer = new Renderer(this.canvas);
    this.input = new Input(this.canvas);
    this.sound = new SoundEngine();
    this.rng = makeRng(20261130);
    this.state = 'title'; // title | playing | won | lost
    this.day = 1;
    this.timeOfDay = 0.12; // 0..1 across one day
    this.isNight = false;
    this.wasNight = false;
    this.nightSpawned = 0;
    this.toasts = [];
    this.gatheredTotal = 0;
    this.wolvesSlain = 0;
    this.signalTimer = 0;
    this.endReason = '';
    this.craftRects = [];
    this.nearestInRange = null;
    this.time = 0;
    this.last = performance.now();
    this.newGame();
    const params = new URLSearchParams(location.search);
    const seed = Number(params.get('seed') || '20261130');
    if (!Number.isNaN(seed)) this.rng = makeRng(seed);
    applyShot(this, params);
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  newGame() {
    this.world = generateWorld(20261130);
    this.player = new Player(this.world);
    this.day = 1;
    this.timeOfDay = 0.12;
    this.isNight = false;
    this.wasNight = false;
    this.nightSpawned = 0;
    this.toasts = [];
    this.gatheredTotal = 0;
    this.wolvesSlain = 0;
    this.signalTimer = 0;
    this.endReason = '';
  }

  toast(text) {
    this.toasts.push({ text, t: 4 });
    if (this.toasts.length > 3) this.toasts.shift();
  }

  damagePlayer(amount, reason) {
    const p = this.player;
    p.hp -= amount;
    p.hurtFlash = 0.35;
    if (reason) this.toast(reason);
    if (p.hp <= 0) {
      p.hp = 0;
      this.lose(reason || 'Your strength gave out on Castaway Isle.');
    }
  }

  win(reason) {
    if (this.state !== 'playing') return;
    this.state = 'won';
    this.endReason = reason;
    this.sound.win();
    this.updateStatus(`Rescued! ${reason}`);
  }

  lose(reason) {
    if (this.state !== 'playing') return;
    this.state = 'lost';
    this.endReason = reason;
    this.sound.lose();
    this.updateStatus(`Game over. ${reason}`);
  }

  updateStatus(text) {
    const el = document.getElementById('status');
    if (el) el.textContent = text;
  }

  startPlaying() {
    this.sound.ensure();
    this.state = 'playing';
    this.toast('Day 1 — gather wood and stone before dark.');
    this.updateStatus('Playing Castaway Isle. Gather, craft, survive five days.');
  }

  handleClicks() {
    const input = this.input;
    if (!input.clicked) return;
    this.sound.ensure();
    if (this.state === 'title') { this.startPlaying(); return; }
    if (this.state === 'won' || this.state === 'lost') { this.newGame(); this.startPlaying(); return; }
    // Craft panel buttons.
    for (const r of this.craftRects) {
      if (input.mouseX >= r.x && input.mouseX <= r.x + r.w && input.mouseY >= r.y && input.mouseY <= r.y + r.h) {
        this.player.craft(r.kind, this);
        return;
      }
    }
    // Click a wolf to swing at it; click a resource to walk-gather it.
    const p = this.player;
    const wolf = this.world.wolves.find((w) => !w.dead && Math.hypot(w.x - input.mouseX, w.y - input.mouseY) < 40);
    if (wolf) { p.swing(this); return; }
    const res = nearestResource(this.world, input.mouseX, input.mouseY, 40);
    if (res) {
      // Step toward it: the gather key does the rest once in range.
      const dx = res.x - p.x;
      const dy = res.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      p.x += (dx / d) * Math.min(24, d);
      p.y += (dy / d) * Math.min(24, d);
    }
  }

  update(dt) {
    // Toasts age out.
    for (const t of this.toasts) t.t -= dt;
    this.toasts = this.toasts.filter((t) => t.t > 0);

    if (this.state === 'title') {
      this.handleClicks();
      if (this.input.wasPressed('enter') || this.input.wasPressed(' ')) this.startPlaying();
      return;
    }
    if (this.state === 'won' || this.state === 'lost') {
      this.handleClicks();
      if (this.input.wasPressed('r') || this.input.wasPressed('enter')) { this.newGame(); this.startPlaying(); }
      return;
    }

    // --- the clock: days roll on, dusk warns, night hunts ---
    const prevDay = this.day;
    this.timeOfDay += dt / DAY_LENGTH;
    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      this.day += 1;
      this.nightSpawned = 0;
      if (this.day > TOTAL_DAYS) {
        this.win(`You survived all ${TOTAL_DAYS} days on Castaway Isle!`);
        return;
      }
      this.toast(`Day ${this.day} — the sun rises over the isle.`);
      this.sound.daybreak();
    }
    this.isNight = this.timeOfDay >= 0.72 || this.timeOfDay < 0.05;
    if (this.isNight && !this.wasNight) {
      this.toast('Night falls — wolves are coming. Stay near firelight!');
      this.sound.growl();
    }
    this.wasNight = this.isNight;
    if (this.isNight && this.nightSpawned < 1 + this.day) {
      this.nightSpawned += 1;
      spawnWolf(this.world, this.rng, this.day);
    }
    if (prevDay !== this.day) this.updateStatus(`Day ${this.day} of ${TOTAL_DAYS}.`);

    // --- player, wolves, signal ---
    this.player.update(dt, this.input, this);
    updateWolves(this.world, dt, this);
    this.nearestInRange = nearestResource(this.world, this.player.x, this.player.y, GATHER_RANGE);

    if (this.input.wasPressed(' ')) this.player.swing(this);
    if (this.input.wasPressed('q')) this.player.eat(this);
    if (this.input.wasPressed('r')) this.player.drink(this);
    if (this.input.wasPressed('m')) { this.sound.muted = !this.sound.muted; this.toast(this.sound.muted ? 'Sound muted.' : 'Sound on.'); }
    for (const [kind, recipe] of Object.entries(RECIPES)) {
      if (this.input.wasPressed(recipe.key)) this.player.craft(kind, this);
    }
    if (this.player.signalLit) {
      this.signalTimer -= dt;
      if (this.signalTimer <= 0) this.win('The signal fire was seen — the rescue ship is here!');
    }
    this.handleClicks();
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    this.update(dt);
    this.renderer.draw(this, this.time);
    this.input.endFrame();
    requestAnimationFrame(this.loop);
  }
}

new Game();
