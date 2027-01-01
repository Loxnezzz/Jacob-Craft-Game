# Jacob Craft

An original voxel survival sandbox in the spirit of classic block games, rendered with a custom WebGL2 engine aimed at an "RTX / shader-pack" look: sun shadows, volumetric clouds, god rays, screen-space reflections on water and wet ground, bloom, sun glare, auto-exposure, biome-tinted fog and dynamic weather.

No external assets — every texture, item sprite, creature model and sound is generated procedurally in code.

Current version: **v1.4 "The Showtime Update"** (see `DEVLOG.md` for how it grew).

## Running

**The easy way:** open `JacobCraft.html` in Chrome, Edge or Firefox. The whole game is in that one file, so it needs no install, no server and no internet.

**For working on the code:** the game is plain ES modules, which browsers will not load straight from disk, so use the little server (Python 3):

```
python serve.py
```

Then open **http://localhost:8765**. After changing the code, rebuild the single file: `npm install --no-save esbuild@0.25 @fontsource/silkscreen @fontsource/vt323` once, then `node tools/build.mjs`.

## Playing together

One player opens their world from the pause menu (**Play With Friends**), and the others join from **Multiplayer** on the title screen.

- **Same computer:** open the game in another tab or window of the same browser. The world shows up in the list by itself.
- **Same Wi-Fi:** the host presses **Invite a Friend** and sends the code to the friend, the friend pastes it into **Join With a Code** and sends the reply code back. The two computers then talk directly to each other. School and guest networks often block that.
- Up to 8 players. The world is saved on the host's computer, including what each guest was carrying.
- The host decides whether players can hurt each other and whether guests may use commands.

## What's in the world

- **Survival**: mining with tool tiers, crafting with a searchable recipe book, smelting, farming, hunger, health, drowning, fall damage, day/night, sleeping, difficulty levels (Peaceful–Hard).
- **Biomes**: plains, forests (oak, birch, ancient elder groves), cherry groves, maple woods, lavender fields, flower meadows, mushroom glades, starlight groves, taiga and snowy taiga, tundra, snowy peaks, mountains, jungle, swamp, savanna, desert, badlands, volcanic wastes, beaches, rivers, oceans and frozen oceans.
- **Landmarks**: castles, pirate ships, lighthouses, windmills, treehouses, jungle temples, igloos, bandit camps, stone circles, pagodas, mushroom cottages, oases, dungeons and floating islands, next to the older villages, ruins, mineshafts, wizard towers and airstrips. `/locate castle` finds the nearest.
- **Weather**: clouds, rain, heavy rain, thunderstorms with lightning, snow in cold biomes, fog and dawn valley mist; ground gets wet and reflective.
- **Life**: farm animals (with coat variants), wildlife, birds, butterflies and fireflies, night monsters, villages in six regional styles with villagers who work, trade and greet you, and wizards who give quests.
- **Characters**: Jacob and the villagers have jointed arms and legs, hands, layered hair and clothes, and eyes that blink and glance around. Animals have fur, wool and proper faces; villagers take their hats off and sleep in their beds.
- **Journal** (J): a web of 73 goals in nine chapters with a story, rewards, a list view, drawings of every creature you meet, places you found, and notes. It ends with the Worldheart Keystone and a dragon egg.
- **People to talk to**: seventeen characters in the landmarks, airstrips and mineshafts, with questions to ask, jobs with rewards and small shops. A yellow `!` floats over anybody who still needs help.
- **Gear**: glasses and Night Vision Goggles (N) for the helmet slot, binoculars that zoom and measure, and six shields with their own slot and powers (hold F, or right click with a sword).
- **Food**: dozens of dishes, from pizza and sushi to a cake you put down and share.
- **Your character**: 56 ready-made looks, a deep character maker (face, hair, dye, clothes, hats, extras, height, and a Paint page for drawing on your skin), and Minecraft skins, dropped in as the skin file or as a picture of it.
- **Combat**: swords, daggers, axes, maces, spears (melee or thrown), bows, crossbows and two fictional flintlocks (Emberlock Pistol, Thunder Blunderbuss) that use Iron Shot and Gunpowder; TNT; hit feedback, stylised (non-graphic) damage effects that can be turned off.
- **Modern firearms**: the full-auto Ironstorm AR (30 rounds, headshots, red-dot sight) and the Skybreaker RPG, whose rockets blow craters in the world. Both are crafted, need ammo, and show an ammo counter, hit markers and kill streaks.
- **The Kaiju**: craft a Tide Horn and blow it under open sky to call Reefmaw, the Walking Reef, a 20-block-tall coral titan that flattens trees and houses. Shoot its glowing lure to stun it. Its pearl upgrades the AR into the Reefbreaker.
- **Stormjaw, the Thunder King**: the second giant, an original armoured lizard that walks inside its own thunderstorm. Call it with a Thunder Drum. It opens its glowing throat to charge its breath, and a hit there makes it backfire. Its Storm Heart forges the Thunderfang.
- **Magic**: brewing at the Alchemy Table (healing, swiftness, night vision, strength, fire resistance, water breathing), enchanting at the Runic Altar with XP and Glow Dust, Runic Tomes.
- **Bosses** (each with an intro, two phases, unique loot, a permanent Boss Blessing and boss-forged gear): the Woolly Mammoth, the Ancient Forest Warden, the Desert Titan, the Frost Wyrm and the Volcanic Behemoth.
- **Dragons**: find one at a roost, win its trust with Dragonfruit Treats, tame it, saddle it, then ride and fly it (Space rises, Shift descends, W flies, sprint boosts, attack breathes fire).
- **Planes**: the Skyhopper biplane and the Thunderjack warbird, built from parts or found at airstrips and crash sites. Boats, horses, furniture you can sit on, campfires you can cook on, and many decorative blocks.

## Controls

| Action | Key |
| --- | --- |
| Move | W A S D |
| Jump / swim up / rise (dragon) | Space (double-tap in Creative to fly) |
| Sneak / descend / dismount | Shift |
| Sprint | Ctrl or double-tap W |
| Mine / attack / fire breath | Left mouse (hold) |
| Place / use / interact / eat / draw bow / load crossbow or flintlock | Right mouse (hold to draw or load, click again to fire) |
| Guns: fire / aim / reload | Left mouse / Right mouse or C / R |
| Hotbar | 1–9 or mouse wheel |
| Inventory + recipe book | E |
| Journal (goals, story, creatures, places) | J |
| Drop item | Q (Ctrl+Q drops the stack) |
| Chat / commands | T  or  / |
| Debug info | F3 |
| Camera view | F5 |
| Hide HUD | F1 |
| Pause | Esc |

Every key can be rebound in **Settings → Controls**. Settings also cover display mode (windowed / borderless / fullscreen), UI scale, render scale, brightness, graphics quality, audio volumes, difficulty, captions, screen shake, flashes and damage effects.

Useful commands: `/help`, `/time set day|night|sunset`, `/weather clear|cloudy|rain|heavy|thunder|fog`, `/gamemode creative|survival`, `/give <item> [count]`, `/tp x y z`, `/locate <biome or structure>`, `/heal`, `/feed`, `/seed`, `/spawn <mob>`, `/kit` (AR, RPG, ammo and Tide Horn).

## Code layout

```
src/
  core/      math + seeded noise
  world/     blocks, biomes, terrain model, world generation, trees, structures,
             chunk mesher (runs in workers), world/chunk streaming + lighting + fluids
  workers/   generation and meshing workers
  gfx/       WebGL2 renderer + GLSL, procedural textures and item art, sky model, entities, held models
  net/       multiplayer: connections (links), host and guest sessions, copies of other players' things
  game/      game loop, player + player model, physics, interaction, combat, magic, items, recipes,
             inventory, weather, boats, furniture, wildlife, boss milestones, feedback, saves
  mobs/      creature and boss definitions, models, animation, AI, villagers, dragons
  ui/        HUD, inventory/crafting screens, menus, settings, icons
  audio/     procedural WebAudio sound + generative music
```

Saves are stored in the browser's IndexedDB (per browser profile).
