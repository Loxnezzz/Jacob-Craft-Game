# Jacob Craft — development log

## Architecture notes
- Custom WebGL2 engine, ES modules, no build step. Dev server: `python serve.py` (forces JS MIME types, no-cache).
- World: 16x16x192 chunk columns, sea level 63. Block ids are Uint8 (order in `world/blocks.js` = save format; only append).
- Generation runs in `workers/genWorker.js` (terrain/caves/ores/trees/plants/snow + local light).
  Cross-chunk light merge + edits use BFS in `world/world.js`.
- Meshing runs in `workers/meshWorker.js` on padded 18x18 copies; vertex = 20 bytes
  (int16 pos/128, uv/32, uint16 layer, sky/block light, AO, emissive, tint rgb, material|reflect<<3).
- Renderer passes: shadow (distorted ortho) → sky LUT → env map → clouds (low-res raymarch) → sky →
  opaque chunks + entities (MRT color+normal/reflectivity) → SSR (wet/polished) → water (refraction+SSR) →
  particles/precip/overlays/hand → volumetric light → bloom → auto exposure → ACES composite → FXAA.
- Textures: 32x32 procedural (`gfx/texgen.js`), albedo SRGB array + normal/tintmask/smoothness array.
  NOTE: no anisotropic filtering (it forces linear filtering on ANGLE → blurry pixel art).
- Entities: instanced box models with procedural pixel patterns (`gfx/entityRenderer.js`), extruded item meshes.
- Items: ids 0-255 = blocks, 256+ = items (`game/items.js`, append only).
- Saves: IndexedDB `jacobcraft` (worlds store + RLE chunks store).
- Hidden preview panes throttle rAF → main loop has a setInterval fallback.
- `jc` (window) = App debug handle; `jc.game.debugActive = true` lets scripts drive the player without pointer lock.
- Phase 6 systems install as hook chains from `game/extensions.js` (`installExtensions`): each wraps the previous
  `game.extUpdate`, `ui.updateHUD`, `game.onPlayerHurt`, `game.restoreSpecial`, `game.onPickup`. New systems should
  follow the same pattern instead of editing the core loop.
- Item stacks are `{id, count, dmg}` plus optional extras (`ench`, `loaded`, `name`) — always copy them with
  `stackExtra()` when moving/dropping stacks.
- World generation ends with a cleanup pass (`world/worldgen.js`): lone terrain/leaf voxels and detached clumps of up
  to 12 natural blocks are removed; anything touching a log, a structure block, liquid below, or the chunk border is
  kept. Tree generators must stay face-connected (step one axis at a time) (to verify a new type:
  grow it in an empty grid and flood-fill from the base; nothing may be left over).
- Player saves remember a persistent mount (dragon/horse/boat); on load the player is held in place until the mount's
  chunk restores it, then remounted (or set down on the ground if it is gone).

## Status
- Phase 1: DONE (movement, mining/tool tiers, placement, inventory, crafting + recipe book, furnace, chest, save/load, menus).
- Phase 2: DONE (health/hunger/air/damage/death/respawn, day/night, sleeping, animals, monsters, AI, spawning,
  taming wolves/cats/horses, horse riding, breeding, shearing, bows/arrows, projectiles).
- Phase 3: DONE (weather system + lightning + snow + wetness, SSR water, villages in 6 biome styles with villagers on
  daily schedules, A* pathing, doors, farming, trading, dialogue/lore hints; ruins, wizard towers, shipwrecks,
  mineshafts, loot chests; rowable boats).
- Phase 4: DONE. Five bosses (Woolly Mammoth, Forest Warden, Desert Titan, Frost Wyrm, Volcanic Behemoth) with lairs,
  wake-up, attack sets, phase 2, boss bar; wizard quests.
- Phase 5: DONE. Dragons at roosts: befriend with Dragonfruit Treats (trust 3 = friend, 6 = tamed), saddle, ride, fly,
  boost, fire breath.
- Phase 6 ("The Frontier Update"): DONE. First-person hands/swing keyframes and 3D held models; player model ("Jacob")
  with armor; reworked animals/monsters/villagers (person models, hats, props, greeting wave); swords, daggers, spears
  (thrown), maces, crossbows, Emberlock Pistol, Thunder Blunderbuss, gunpowder, TNT; brewing (Alchemy Table) and
  enchanting (Runic Altar, Runic Tomes, XP); 56 new blocks (building, decor, ores, stations) incl. sit-able furniture, campfire cooking;
  stylised damage feedback (splats, vignette, flinch, hit-stop, captions); birds/butterflies/fireflies; biome fog
  tints, dawn mist, sun glare; display modes, UI/render scale, key rebinding, accessibility toggles; title screen
  redesign; boss intros, per-boss music, loot fountains with beams, Boss Blessings and boss-forged gear.
- Phase 7 (QA + polish): DONE — see below.

## Phase 7 QA log (2026-10)
- Core loop harness (punch tree, craft, place, eat, melee kill, die/respawn, swim, bow, potion, trade): pass.
- Save/quit/reload keeps position, inventory extras (enchantments, loaded crossbow), XP, blessings, and now the mount.
- Worldgen: 20 spots across 4 fresh seeds (all major biomes) scanned for floating blocks — 0 after fixes. Fixed:
  trunk vines punching holes in canopies, detached willow strands, diagonal palm trunks/fronds, diagonal elder roots,
  a cleanup bookkeeping bug that deleted attached fronds, lone border terrain voxels. Tree unit check: all 15 types
  fully face-connected.
- Bosses: all five fought in sequence — intro card + letterbox, 2–4 attack types each, phase 2, death sequence,
  loot fountain, blessing; no errors. Fixed: summoned rootlings/scorpions now crumble with their boss; a pending
  blessing subtitle no longer overlaps the next boss card.
- Weather: storm, lightning bolts, rain, heavy rain, snow transition in tundra, fog — visually checked.
- Dragon: tame (6 treats), saddle gate, mount, take-off, ~13 b/s cruise, ~23 b/s boost, fire breath.
- Boats: float, paddle, steer. Crossbow/pistol/blunderbuss load+ammo+damage, TNT crater and falloff damage.
- Brewing (water → tonic → healing, fuel charges) and enchanting (offers, XP + dust cost) end to end; wizard quest.
- UI at 375×812, 700×500, 1280×600, 1920×1080: title (splash no longer covers the tagline), all settings tabs (key
  binds go single-column when narrow), HUD, inventory (auto UI scale now also follows window width). Inventory
  preview box now draws a live portrait of Jacob with his armor, head following the mouse.
- Sky: below-horizon haze no longer darkens into khaki when seen from the air.
- Performance (hidden-pane measurements): ~1.4 ms update + ~2.4 ms render submit per frame on CPU; chunk generation
  ~5 ms per chunk in the worker.

## Phase 8: firearms, kaiju, sound (2026-12)
- `game/firearms.js`: Ironstorm AR, Skybreaker RPG, Reefbreaker. `Interaction.update` hands both mouse buttons to
  `game.firearms.control` while an item with `tool.modern` is held. Rounds in the magazine are `stack.ammo` (in
  `EXTRA_KEYS`; undefined = new gun = full). Bullets are hitscan, ignore non-solid blocks, clear the mob hurt cooldown and
  restore `vy` so rapid fire does not juggle targets. Rockets are entities that call `game.explode` with `mobMul`.
- Weak points: an entity may define `weakPoint()` -> `{x,y,z,r}` and `weakHit(dmg)`. Guns and rockets check it first.
- `mobs/kaiju.js`: Reefmaw. Extends `Boss` but has its own `update`: no collision, follows sampled ground height, `crush()`
  clears trees/buildings around its feet (capped per step), fights in creative too, leaves if the player is gone 14 s.
  Summoned with the Tide Horn (`game.blowTideHorn`) or `/spawn reefmaw`. Any boss without a lair marker now registers in
  `game.bossAlive` under a `free:` key, so spawned bosses get the health bar and music.
- `audio/synth.js`: renders one-shots to Float32Arrays (gun/blast layers, a formant throat model for voices, per-material
  impacts). Pure JS, so levels can be checked in Node. `Audio.sample` plays them with take rotation, a voice cap, distance
  muffling, speed-of-sound lag and room-dependent echo. Add effects to `FX`/`VOICES` in synth.js and `BAKED`/`VOX` in audio.js.
- World ray callbacks must return `{t, face}` with the true distance: wrap `interaction.selectFn(false)` to filter blocks.
- `type: 'decor'` entities (splat and shot layers) always update and are never distance culled.
- Fixed: the creative trash slot crashed `refreshSlots`; Delete World now confirms on the button (no `confirm()`).
- Checked headless: fire rate, reload, ammo use, save of magazines, rocket group kill and self damage, all five kaiju
  attacks (hit when standing still, miss when dodged), lure stun, phase 2, loot, blessing, house crushing, old weapons.

## Phase 9: character overhaul (2026-12)
- Box shader (`gfx/entityRenderer.js`): cubes have rounded edges (`cubeGeometry()`, the first 36 indices are the plain cube used
  for shadows), crease shading, rim and bounce light. New patterns: `skin`, `hair`, `eye`, `wool`, `leather`; fur and cloth redone.
  Per-box varyings must stay `flat`, or patterns turn into static.
- `PAT.eye`: |param| 1 = person, 2 = animal, 3 = glowing, sign = side, +10 = shut. It is drawn on the wide face of the eye box
  (the side of the head when z is the long axis, otherwise the front). Both eyes need the same seed so they blink together.
- `mobs/people.js`: `personModel` has knees and elbows (`shinL/R`, `foreL/R`), hands, tilted hair locks, jackets, vests, robes. Boxes
  marked `awake` (hats, tools) are hidden while sleeping, `asleep` ones only show then.
- **Pose convention**: in every `set()`/`S()` helper rx > 0 tips a part forward and down and swings a limb back, rx < 0 raises it
  forward. The matrix maths is the opposite, so the helpers subtract. Before this, arms reached and aimed backwards, grazing animals
  looked at the sky and rearing bosses nose-dived. `rest` angles, `mobs/kaiju.js` and the wyrm use the raw matrix sign.
- Beast ear pivots are relative to the head (they used to float by the front feet).
- `World.bedAt(x, y, z)` gives the middle and direction of a bed; villagers and the player lie along it. Bed pillows now face the
  right way on south and west beds.
- `gfx/portrait.js` paints the inventory portrait from the same model, in software.
- Checked headless: line-ups of every villager job, 16 animals, 11 monsters; walk, run, sneak, jump, ride, swing, aim, sleep; four
  armour sets; all bosses rearing/slamming; kaiju fight, firearms and old weapons re-run. A crowd of 40 costs about 5% more frame time.

## Phase 10: planes, eggs, customizer, Chromebook speed, one file (2026-12)
- Blocky pixel-skin players and hand (`gfx/skin.js`, `gfx/human.js`), look chosen in `ui/customize.js` and kept in `settings.look`.
- `gfx/armorLooks.js` gives each armour set its own boxes. Spawn eggs (`spawn_egg_<kind>`) and planes (`game/planes.js`).
- `gfx/lite.js`: the Chromebook quality level, one forward pass. `renderer.js` skips chunk sections that cannot be seen through caves and
  reuses the shadow map while nothing moved. `game/perf.js` changes the sharpness to hold the frame rate.
- `tools/build.mjs` packs everything into `JacobCraft.html`; workers start from text inside the page.
- Fixed: roofs missing on some village houses, a world that stopped saving after using an alchemy table or a campfire (functions and a canvas
  were being stored with the tile; see `tileData` in `game/tiles.js`).

## Phase 11: multiplayer (2026-12)
- `net/links.js` has three kinds of connection with one interface: `LocalNet` (BroadcastChannel, tabs of one browser), WebRTC with
  hand-carried codes (same Wi-Fi, no server), and `RoomNet` (a shared game page that offers a room; lossy, 4 KB, 40 messages a second).
- `net/session.js`: star shape, the host runs the real world. `HostSession` and `ClientSession` put wrappers in front of game functions with
  `wrap()` and take them away again in `end()`, so single player has none of this code in its way.
- **Whose turn is it**: creatures are written for one `game.player`. On the host, `as(player, fn)` makes a guest "the player" while a creature
  that is dealing with them runs. `RemotePlayer` answers like `Player` and passes damage, pushes, items and XP on to that guest. Code that
  must reach everybody uses `net.eachPlayer`, `net.alive()` or `net.nearDist` (see `aoe`, rings, explosions, spawning).
- Guests build the land from the seed and only ask for changed chunks (`mod`). Their own building shows at once; the host answers with how
  things ended up. Edits that arrive while a chunk is on its way wait in `late`.
- Copies on the guest are real creature objects whose `update` only glides. Anything `render` reads that is not worked out locally has to be
  in `KEYS` in `net/remote.js`.
- Chests and furnaces are lent to one player at a time; boats, planes, horses and dragons are handed to the rider's computer and back.
- Hidden tabs keep going through `beat`, a worker timer, because browsers stop drawing them.
- Checked headless with two pages: building, chests, smelting, campfires, fights, loot, XP, blasts, arrows, rifle, death, riding, flying, PvP,
  sleeping, commands, villagers, shearing, a boss, Reefmaw, far-apart players, rejoining, host leaving, codes, and a lossy fake room.

## Phase 12: giants, landmarks, biomes, skins (2026-12)
- **World versions**: `gen.ver`. Worlds made before this are 1 and keep their land block for block; new ones are 2. Anything that changes the
  land must ask for `ver >= 2`, and new noise fields go after the old ones, because chunks nobody touched are built again from the seed.
- `world/landmarks.js`: `planLandmarks` picks the spots (own random stream, never overlapping older structures), `LANDMARKS` has one builder each.
  A builder runs once per chunk it touches, so it may depend only on the plan and on `h()`, never on call order or on the chunk. `LB.level` clears
  and fills the ground. People and animals go in with `who()`, which `extensions.js` turns into creatures that stay near home.
- `mobs/wildModels.js` and `mobs/wild.js`: the eighteen creatures of this phase. `PETS` in `mobs.js` lists what follows and sits.
- `mobs/kaiju.js` is now a base class, `Kaiju`; `Reefmaw` is in the same file and `mobs/stormjaw.js` holds Stormjaw. One giant at a time.
- `gfx/photoSkin.js` turns a Minecraft skin file, or a photo or screenshot of one, into a look.
- Title screen: `ui/backdrop.js` plays `assets/title.webm`, recorded with `tools/film.mjs` (see `tools/film.md`).
- Sky: the one-bounce air model had a khaki horizon. `SKYLUT_FS` now puts back the colour that repeated scattering gives: blue by day, rosy at
  dawn. Fog reads the same table, so land and sky still meet.
- Sound settings: footsteps and mobs have their own buses. Hands no longer poke through sleeves. Fast plane crashes explode.
- Fixed: village roofs with gaps, windmill door onto a wall, buildings with chests nobody could reach (checked with a path-finder).
- **Speed**: `mesher.js` sorts opaque faces of each 16-high slice into `DIR_GROUPS`; `renderer._drawFacing` leaves out groups that face away from the
  camera, or from the sun in the lite shadow map. `fast` meshing (lite only) drops faces between touching leaves, and `lite.js` draws leaves solid.
  Switching graphics rebuilds the chunks (`world.setFastLeaves`).
- Sounds are rendered by `workers/soundWorker.js`; `audio.take` hands them over. Without workers it renders on the main thread as before.
- Creatures out of view are not drawn, and calm far ones update every second or third frame (`entities.js`, `e.owed`). Bosses, giants and planes always do.
- `game.safeSpot` finds open ground near a point. New worlds and respawning use it, because the terrain height alone can sit over a cave.
- Measured with Chromebook graphics, distance 5: 20 to 44 % less drawing time and 22 to 52 % fewer triangles in five places.

## Phase 13: update 1.1, "The Adventurer Update" (2026-12)
- `game/gearData.js` lists glasses, goggles, optics and shields; `game/gear.js` runs them (blocking, shield powers, zoom, night vision). Shapes are in
  `gfx/eyewear.js` and `gfx/shieldModels.js`, item pictures in `gfx/gearArt.js`. The shield slot is `player.off`, saved next to the armour.
- Night vision is `u_nv` in both renderers plus more exposure, so really dark places still show their shapes.
- `mobs/npcs.js` holds the seventeen people: clothes, words, jobs (`need` items or `clear` enemies) and shops. `Villager` plays them when `data.role`
  is set (`npcBrain`), and `ui/talk.js` is their window. Builders place them with `b.npc(role, x, y, z)`; `settleNPC` finds a free spot next to it.
  They only appear in chunks that were never generated before. `/summon pilot` and the other role names also work.
- Foods are appended at the end of `items.js` (item ids must never move). Cake is a block with slices.
- Multiplayer sends the shield, the optic and blocking with the armour; `PROTO` is 2, so both players need the same version.
- Start screen: bigger title and buttons that shrink only when the window is small.

## Phase 14: update 1.2, "The Journal Update" (2026-12)
- `game/story.js` is only data: chapters, the 67 goals (`after` draws the web, `do` lists the tasks, `get` the rewards), the old tale, creature lore and places.
- `game/journal.js` keeps the progress in `player.journey` (saved with the player, cleaned by `cleanJournal` on load) and checks open goals once a second.
  The rest of the game reports through hooks such as `game.onCraft`, `onEaten`, `onMet` and `onTamed`. A goal that is done stays done.
  Looking for the nearest place is spread over many frames, because searching all at once took over 100 ms.
- `ui/journal.js` is the book: Web, List, Story, Creatures, Places, Notes. `gfx/sketch.js` draws the creatures from their models.
- `game/finale.js`: the Keystone on a Runic Altar, the ending, and the dragon egg. A hatchling is small and grows for eight minutes (`Dragon.grow`), faster with treats.
- In single player the world waits while the journal is open, and its picture is not drawn again. With friends the world goes on.
- The story, the creature drawings and the idea of the ending come from the older `Jacob-Craft-update-3` version of the game.
- The big text at the start of a new world is gone; one chat line names the keys instead.

## Phase 15: update 1.3, "The Big Merge" (2026-12)
The two versions of the game became one. This one is the base; everything `Jacob-Craft-update-3` had that was missing here was ported or rebuilt.
- **Worlds**: new worlds are version 3. `world/deep.js` adds the Sunken Pyramid, the Broodmother's den, spawner rooms, rails and dripstone; old worlds (1 and 2) generate exactly as before.
- **Blocks**: ids can go past 255. Later blocks start at `FAR_BLOCKS` (2048), so every item number from 1.2 stays the same.
- **Creatures**: `mobs/wildlife.js`, `champions.js`, `guardian.js`, `stalkers.js`, `boomcap.js`, `pets.js`, `pyramid.js`, `deep.js`. The Kabloo (id `boomcap`, which saves and spawn eggs rely on) replaces the older version's exploding monster with an original one: blue, three feet, mismatched eyes, zigzag grin, a lid that lifts as it boils. Keep its silhouette and face the same everywhere; it is the game's mascot.
- **Looks**: `mobs/remodel.js` redraws the plainest creatures before anything recolours them. `front()` makes eyes that look ahead. The Behemoth is molten rock under cooled plates (`plated`), the Mammoth hangs with locks of hair.
- **People and comfort**: emotes (`game/emotes.js`, key B), recipes that unlock as you find things (`game/recipeUnlock.js`, "Show all" in the book), a smelting page, creative tabs, dragging a stack to share it, villagers with errands and chats, waking up beside the bed.
- **Light**: a torch or lantern in the hand shines (`game.handLight`, `u_handLight` in both renderers).
- **Story**: `ui/intro.js` paints the opening while the very first world loads; the journal's Story page plays it again. Six more goals.
- Fewer monsters at once (8), like in the older version. `PROTO` is 4, so friends need the same version.

## Phase 16: update 1.4, "The Showtime Update" (2027-01)
- **Kabloo**: a walk of its own (planted feet, lean, nod, loose lid and fuse).
- **Farm animals**: herds of pigs and sheep walk in when none are around; nine new cuts of meat (raw and cooked) plus sausages, all appended at the end of `items.js`.
- **Fire and smoke**: particle layer `-4` is pixel fire that cools from yellow to dull red; big `-1` puffs are pixel smoke. Both fade close to the eye.
  `Particles.lightOn` takes the light around a block, because a solid block is dark inside (its dust used to be black).
- **Light**: brighter moon, deep blue night sky, full moon on the first nights. Haze below the skyline mirrors the sky above it when the sun is low
  (`applyFog`, the sky shader and `lite.js` must use the same formula), so a sunset does not glow through hillsides.
- **Speed**: cloud noise and item pictures are made when needed, chunk lookups without text keys, meshing and place searches spread over frames, shaders built behind the loading screen.
- New worlds start facing an open view.
- `PROTO` is 5, so friends need the same version.

### Character maker and bug reports (also 1.4)
- `ui/customize.js` is rebuilt: ten pages, picture buttons drawn a few per frame and only while visible (IntersectionObserver), undo, saved looks, outfits, "Mix This Page".
- New look fields in `gfx/skin.js`: `eyes2, dye, hairColor2, beardColor, ears, nose, pattern, sleeves, letter, hands, neck, waist, shoeStyle, height, stance, paint` (plus colours). Unknown or missing fields fall back to `DEFAULT_LOOK`, so old saves and friends still work.
- `paint` is a compact text of hand-painted pixels (5 letters each), drawn over the finished skin, so clothes can change underneath.
- `settings.metPlayer` is set the first time the game opens; only that first time goes straight to the character maker.
- "Report a Bug" on the title screen and pause menu opens a GitHub form with the game details filled in (`.github/ISSUE_TEMPLATE`).
