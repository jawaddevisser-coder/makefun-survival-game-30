# Castaway Isle — a survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/jawaddevisser-coder/makefun-survival-game-30/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/jawaddevisser-coder/makefun-survival-game-30/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Shipwrecked on a lonely isle. Gather wood, stone, food and water, craft a
stone axe, a campfire and a shelter, and survive five days while wolves hunt
at night. Light the signal fire and the rescue ship comes for you — or hold
out until day five and win by endurance.

## How to play

Serve `game/` and open it in a desktop browser:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

- **Move** — WASD or arrow keys (mouse clicks nudge you toward a resource)
- **Gather** — hold **E** near a tree, palm, rock, berry bush or the spring
  (or hold the mouse on it); an axe chops twice as fast
- **Fight** — **Space** or click a wolf to swing your axe
- **Eat / Drink** — **Q** eats food, **R** drinks water
- **Craft** — **1** Stone Axe (2 wood + 1 stone), **2** Campfire (3 wood + 2 stone),
  **3** Shelter (5 wood), **4** Signal Fire (5 wood + 3 stone, needs a campfire)
- **Mute** — **M**

## The survival loop

Hunger and thirst drain steadily; an empty belly or dry throat costs
health. Berries, coconuts and wolf meat restore hunger, the spring refills
water. Days last 90 seconds: daylight is for gathering and building, dusk
warns you to get back to firelight, and at night wolves spawn at the
treeline and chase you — campfire light keeps them at bay, a shelter heals
you through the night, and your axe turns a hunt into dinner.

**Win** by lighting the signal fire (the ship arrives a few seconds later)
or by surviving all five days. **Lose** when your health reaches zero.

## Screenshots

`1-start.jpg` is the title screen, `2-play.jpg` is day two at dusk with a
campfire, a shelter and a wolf closing in, and `3-end.jpg` is the rescue
ending with the signal fire lit.

## Structure

- `game/index.html` — the page, canvas only
- `game/style.css` — page chrome
- `game/src/main.js` — state machine, clock, day/night rhythm, frame loop
- `game/src/config.js` — every tuning number in one place
- `game/src/world.js` — island generation, resources, wolf spawning and AI
- `game/src/player.js` — movement, gathering, crafting, eating, fighting
- `game/src/render.js` — canvas drawing: world, creatures, HUD, screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — procedural WebAudio: waves, chops, growls, jingles
- `game/src/rng.js` — seeded randomness
- `game/src/shots.js` — `?shot=start|play|end` screenshot staging

All art is drawn in code and all sound is synthesised — no assets, no
network requests. The game runs entirely offline from static files.
