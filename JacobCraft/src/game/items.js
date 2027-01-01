// Item registry. Block items share ids with blocks (0..250, and from FAR_BLOCKS on); other items start at 256.
// Only APPEND new items to keep save files valid.
import { BLOCKS, BLOCK_LIST, B, SHAPE } from '../world/blocks.js';
import { FOODS, MEATS, LEAF_FRUIT } from './foods.js';
import { GEAR } from './gearData.js';

export const ITEMS = [];
export const I = {};
const byName = Object.create(null);

// Tool tiers: harvest level, speed, durability, base damage
export const TIERS = {
  wood: { level: 0, speed: 2, dur: 59, dmg: 0, color: 'wood', label: 'Wooden' },
  stone: { level: 1, speed: 4, dur: 131, dmg: 1, color: 'stone', label: 'Stone' },
  copper: { level: 2, speed: 5, dur: 190, dmg: 1.5, color: 'copper', label: 'Copper' },
  iron: { level: 3, speed: 6, dur: 250, dmg: 2, color: 'iron', label: 'Iron' },
  gold: { level: 0, speed: 12, dur: 32, dmg: 0, color: 'gold', label: 'Golden' },
  diamond: { level: 4, speed: 8, dur: 1561, dmg: 3, color: 'diamond', label: 'Diamond' },
  emberite: { level: 5, speed: 10, dur: 2500, dmg: 4.5, color: 'emberite', label: 'Emberite' },
};
export const ARMOR_TIERS = {
  leather: { pts: [1, 3, 2, 1], dur: 5, label: 'Leather', color: 'leather' },
  copper: { pts: [2, 4, 3, 1], dur: 11, label: 'Copper', color: 'copper' },
  iron: { pts: [2, 6, 5, 2], dur: 15, label: 'Iron', color: 'iron' },
  gold: { pts: [2, 5, 3, 1], dur: 7, label: 'Golden', color: 'gold' },
  diamond: { pts: [3, 8, 6, 3], dur: 33, label: 'Diamond', color: 'diamond', tough: 2 },
  emberite: { pts: [3, 8, 6, 3], dur: 40, label: 'Emberite', color: 'emberite', tough: 3, fireRes: true },
};
const ARMOR_SLOTS = ['helmet', 'chestplate', 'leggings', 'boots'];
const ARMOR_DUR_BASE = [11, 16, 15, 13];

function reg(id, name, label, props = {}) {
  const it = Object.assign({ id, name, label, stack: 64, block: -1 }, props);
  ITEMS[id] = it; I[name] = id; byName[name] = it;
  return it;
}

// ---- block items ----
const NOT_ITEMS = new Set(['air', 'water', 'lava', 'fire', 'wheat', 'carrots', 'potatoes', 'tomatoes', 'corn_crop', 'snowy_pine_leaves']);
for (const b of BLOCK_LIST) {
  if (NOT_ITEMS.has(b.name)) continue;
  const flat = [SHAPE.CROSS, SHAPE.TORCH, SHAPE.LADDER, SHAPE.DOOR, SHAPE.FLAT, SHAPE.LANTERN, SHAPE.WATER_PLANT, SHAPE.CROP, SHAPE.BED, SHAPE.PANE].includes(b.shape);
  reg(b.id, b.name, b.label, { block: b.id, flatIcon: flat, stack: b.shape === SHAPE.BED ? 1 : 64 });
}

// ---- other items ----
let nid = 256;
function item(name, label, props) { return reg(nid++, name, label, props); }

item('stick', 'Stick', { art: 'stick', fuel: 5 });
item('coal', 'Coal', { art: 'coal', fuel: 80 });
item('charcoal', 'Charcoal', { art: 'charcoal', fuel: 80 });
item('raw_copper', 'Raw Copper', { art: 'raw', pal: 'copper' });
item('raw_iron', 'Raw Iron', { art: 'raw', pal: 'iron_raw' });
item('raw_gold', 'Raw Gold', { art: 'raw', pal: 'gold' });
item('raw_emberite', 'Raw Emberite', { art: 'raw', pal: 'emberite' });
item('copper_ingot', 'Copper Ingot', { art: 'ingot', pal: 'copper' });
item('iron_ingot', 'Iron Ingot', { art: 'ingot', pal: 'iron' });
item('gold_ingot', 'Gold Ingot', { art: 'ingot', pal: 'gold' });
item('emberite_ingot', 'Emberite Ingot', { art: 'ingot', pal: 'emberite' });
item('diamond', 'Diamond', { art: 'gem', pal: 'diamond' });
item('emerald', 'Emerald', { art: 'emerald', pal: 'emerald' });
item('sunstone_shard', 'Sunstone Shard', { art: 'shard', pal: 'sunstone', glow: true });
item('frostite_shard', 'Frostite Shard', { art: 'shard', pal: 'frostite', glow: true });
item('clay_ball', 'Clay Ball', { art: 'ball', pal: 'clay' });
item('brick', 'Brick', { art: 'brick' });
item('flint', 'Flint', { art: 'flint' });
item('string', 'String', { art: 'string' });
item('feather', 'Feather', { art: 'feather' });
item('leather', 'Leather', { art: 'leather' });
item('bone', 'Bone', { art: 'bone' });
item('wheat_item', 'Wheat', { art: 'wheat' });
item('seeds', 'Seeds', { art: 'seeds', places: 'wheat' });
item('carrot', 'Carrot', { art: 'carrot', food: [3, 3.6], places: 'carrots' });
item('snowball', 'Snowball', { art: 'ball', pal: 'snow', stack: 16, throwable: true });
item('apple', 'Apple', { art: 'apple', food: [4, 2.4] });
item('berries', 'Wild Berries', { art: 'berries', food: [2, 1.2] });
item('bread', 'Bread', { art: 'bread', food: [5, 6] });
item('raw_beef', 'Raw Beef', { art: 'meat', pal: 'raw_red', food: [3, 1.8] });
item('steak', 'Steak', { art: 'meat', pal: 'cooked', food: [8, 12.8] });
item('raw_pork', 'Raw Pork', { art: 'chop', pal: 'raw_pink', food: [3, 1.8] });
item('cooked_pork', 'Cooked Pork', { art: 'chop', pal: 'cooked', food: [8, 12.8] });
item('raw_mutton', 'Raw Mutton', { art: 'raw_mutton', food: [2, 1.2] });
item('cooked_mutton', 'Cooked Mutton', { art: 'cooked_mutton', food: [6, 9.6] });
item('raw_chicken', 'Raw Chicken', { art: 'drumstick', pal: 'raw_pink', food: [2, 1.2], poison: 0.3 });
item('cooked_chicken', 'Cooked Chicken', { art: 'drumstick', pal: 'cooked', food: [6, 7.2] });
item('raw_fish', 'Raw Fish', { art: 'fish', pal: 'fish_raw', food: [2, 0.4] });
item('cooked_fish', 'Cooked Fish', { art: 'fish', pal: 'fish_cooked', food: [5, 6] });
item('raw_venison', 'Raw Venison', { art: 'raw_venison', food: [3, 1.8] });
item('cooked_venison', 'Cooked Venison', { art: 'cooked_venison', food: [8, 12] });
item('mushroom_stew', 'Mushroom Stew', { art: 'stew', food: [6, 7.2], stack: 1, returns: 'bowl' });
item('bowl', 'Bowl', { art: 'bowl', fuel: 5 });
item('bucket', 'Bucket', { art: 'bucket', stack: 16 });
item('water_bucket', 'Water Bucket', { art: 'bucket', fill: 'water', stack: 1 });
item('lava_bucket', 'Lava Bucket', { art: 'bucket', fill: 'lava', stack: 1, fuel: 1000 });
item('milk_bucket', 'Milk Bucket', { art: 'bucket', fill: 'milk', stack: 1, drink: true });
item('bow', 'Bow', { art: 'bow', stack: 1, tool: { type: 'bow', dur: 384 } });
item('arrow', 'Arrow', { art: 'arrow' });
item('fishing_rod', 'Fishing Rod', { art: 'rod', stack: 1, tool: { type: 'rod', dur: 64 } });
item('shears', 'Shears', { art: 'shears', stack: 1, tool: { type: 'shears', dur: 238, speed: 6, level: 0 } });
item('flint_and_steel', 'Flint and Steel', { art: 'flint_steel', stack: 1, tool: { type: 'igniter', dur: 64 } });
item('oak_boat', 'Boat', { art: 'boat', stack: 1 });
item('saddle', 'Saddle', { art: 'saddle', stack: 1 });
item('paper', 'Paper', { art: 'paper' });
item('book', 'Book', { art: 'book' });
item('sugar_reed', 'Reed Fiber', { art: 'fiber' });
item('gunpowder', 'Gunpowder', { art: 'gunpowder' });
item('glowdust', 'Glow Dust', { art: 'dust', pal: 'sunstone', glow: true });
item('mammoth_tusk', 'Mammoth Tusk', { art: 'tusk', rare: true });
item('warden_heart', 'Heartwood Core', { art: 'core', pal: 'elder', rare: true });
item('titan_shard', 'Titan Sandstone Shard', { art: 'shard', pal: 'sand', rare: true });
item('wyrm_scale', 'Frost Wyrm Scale', { art: 'scale', pal: 'frostite', rare: true });
item('behemoth_horn', 'Behemoth Horn', { art: 'tusk', pal: 'emberite', rare: true });
item('dragon_egg', 'Dragon Egg', { art: 'egg', rare: true, stack: 1, special: true, desc: 'Warm, and it knocks. Put it on the ground and stay close until it hatches.' });
item('magic_wand', 'Apprentice Wand', { art: 'wand', stack: 1, tool: { type: 'wand', dur: 200 } });
item('frost_staff', 'Frost Staff', { art: 'staff', pal: 'frostite', stack: 1, tool: { type: 'wand', dur: 400, spell: 'frost' } });
item('ember_staff', 'Ember Staff', { art: 'staff', pal: 'emberite', stack: 1, tool: { type: 'wand', dur: 400, spell: 'fire' } });
item('healing_potion', 'Healing Draught', { art: 'potion', pal: 'heal', stack: 1, drink: true, potion: 'healing' });
item('swift_potion', 'Swiftness Draught', { art: 'potion', pal: 'swift', stack: 1, drink: true, potion: 'swift' });
item('night_potion', 'Owl-Eye Draught', { art: 'potion', pal: 'night', stack: 1, drink: true, potion: 'night' });
item('dragon_treat', 'Dragonfruit Treat', { art: 'treat', stack: 16 });
item('compass', 'Compass', { art: 'compass', stack: 1, desc: 'Hold it: it points home, to your bed or to where you first woke up.' });
item('spyglass', 'Spyglass', { art: 'spyglass', stack: 1, optic: { lenses: 1, min: 3, max: 8, start: 4 }, desc: 'Hold right click to look. Scroll to zoom in and out.' });

// tools for each tier
const TOOL_TYPES = [
  ['pickaxe', 'Pickaxe', 1, 1.2],
  ['axe', 'Axe', 5, 0.9],
  ['shovel', 'Shovel', 1.5, 1.0],
  ['hoe', 'Hoe', 0, 2.0],
  ['sword', 'Sword', 3, 1.6],
];
for (const tn in TIERS) {
  const t = TIERS[tn];
  for (const [type, lab, dmgBase, atkSpeed] of TOOL_TYPES) {
    const mat = tn === 'wood' ? 'wooden' : tn === 'gold' ? 'golden' : tn;
    item(mat + '_' + type, t.label + ' ' + lab, {
      art: type, pal: tn, stack: 1,
      tool: { type, tier: tn, level: t.level, speed: t.speed, dur: t.dur, dmg: 1 + dmgBase + t.dmg, atkSpeed },
      fuel: tn === 'wood' ? 10 : 0,
    });
  }
}
// armor
for (const an in ARMOR_TIERS) {
  const a = ARMOR_TIERS[an];
  ARMOR_SLOTS.forEach((slot, si) => {
    item(an + '_' + slot, a.label + ' ' + slot[0].toUpperCase() + slot.slice(1), {
      art: slot, pal: an, stack: 1,
      armor: { slot: si, pts: a.pts[si], dur: ARMOR_DUR_BASE[si] * a.dur, tough: a.tough || 0, fireRes: !!a.fireRes },
    });
  });
}

// ---- appended in phase 6 (keep order!) ----
// ranged & melee weapons
item('crossbow', 'Crossbow', { art: 'crossbow', stack: 1, tool: { type: 'crossbow', dur: 465, dmg: 1 }, desc: 'Hold use to crank a bolt, then use to loose it. Hits hard and flat.' });
item('flint_spear', 'Flint Spear', { art: 'spear', pal: 'stone', stack: 1, tool: { type: 'spear', dur: 131, dmg: 5, atkSpeed: 1.2, reach: 5.2 }, desc: 'Long reach. Hold use to throw.' });
item('iron_spear', 'Iron Spear', { art: 'spear', pal: 'iron', stack: 1, tool: { type: 'spear', dur: 280, dmg: 7, atkSpeed: 1.2, reach: 5.2 }, desc: 'Long reach. Hold use to throw.' });
item('iron_dagger', 'Iron Dagger', { art: 'dagger', pal: 'iron', stack: 1, tool: { type: 'dagger', dur: 220, dmg: 4, atkSpeed: 3.2 }, desc: 'Very fast. Double damage from behind.' });
item('iron_mace', 'Iron Mace', { art: 'mace', pal: 'iron', stack: 1, tool: { type: 'mace', dur: 320, dmg: 10, atkSpeed: 0.75 }, desc: 'Slow, crushing blows. Pierces armor and staggers.' });
item('emberlock_pistol', 'Emberlock Pistol', { art: 'pistol', stack: 1, tool: { type: 'gun', gun: 'pistol', dur: 160, dmg: 16 }, desc: 'Hold use to load (Iron Shot + Gunpowder). Use to fire.' });
item('thunder_blunderbuss', 'Thunder Blunderbuss', { art: 'blunderbuss', stack: 1, tool: { type: 'gun', gun: 'blunderbuss', dur: 120, dmg: 5 }, desc: 'Fires a wide spray of shot. Devastating up close.' });
item('iron_shot', 'Iron Shot', { art: 'shot' });
item('brimstone', 'Brimstone', { art: 'brimstone' });
item('niter', 'Niter Crystals', { art: 'niter' });
item('iron_nugget', 'Iron Nugget', { art: 'nugget', pal: 'iron' });
// alchemy
item('glass_bottle', 'Glass Bottle', { art: 'bottle', stack: 16 });
item('water_bottle', 'Water Bottle', { art: 'potion', pal: 'water', stack: 1, drink: true, potion: 'water' });
item('base_tonic', 'Murky Tonic', { art: 'potion', pal: 'murky', stack: 1, drink: true, potion: 'base', desc: 'A base for stronger draughts.' });
item('strength_potion', 'Ogre Strength Draught', { art: 'potion', pal: 'strength', stack: 1, drink: true, potion: 'strength' });
item('fireward_potion', 'Emberward Draught', { art: 'potion', pal: 'fireward', stack: 1, drink: true, potion: 'fireward' });
item('gill_potion', 'Gillweed Draught', { art: 'potion', pal: 'gill', stack: 1, drink: true, potion: 'gill' });
// enchanting
item('runic_tome', 'Runic Tome', { art: 'tome', stack: 1, desc: 'Holds a rune. Combine with gear on the Runic Altar.' });
// boss milestone gear (each needs the boss's trophy)
item('tuskbreaker', 'Tuskbreaker', { art: 'mace', pal: 'bone', stack: 1, rare: true, tool: { type: 'mace', dur: 900, dmg: 13, atkSpeed: 0.8, frost: true }, desc: 'Carved from a mammoth tusk. Crushing blows chill and stagger.' });
item('mammoth_cloak', 'Mammoth Fur Cloak', { art: 'chestplate', pal: 'leather', stack: 1, rare: true, armor: { slot: 1, pts: 7, dur: 600, tough: 2, fireRes: false, warm: true }, desc: 'Warm as a hearth. Immune to chilling slowness.' });
item('heartwood_bow', 'Heartwood Bow', { art: 'bow', stack: 1, rare: true, glow: true, tool: { type: 'bow', dur: 900, draw: 1.5, root: true }, desc: 'Draws fast. Its arrows root what they strike.' });
item('verdant_crown', 'Verdant Crown', { art: 'helmet', pal: 'elder', stack: 1, rare: true, glow: true, armor: { slot: 0, pts: 3, dur: 500, tough: 1, regen: true }, desc: 'Living leaves slowly mend your wounds.' });
item('sunforged_blade', 'Sunforged Blade', { art: 'sword', pal: 'sunstone', stack: 1, rare: true, glow: true, tool: { type: 'sword', dur: 1200, dmg: 10, atkSpeed: 1.6, ignite: true }, desc: 'Forged in the Titan\'s heat. Sets foes ablaze.' });
item('sandwalker_boots', 'Sandwalker Boots', { art: 'boots', pal: 'sand', stack: 1, rare: true, armor: { slot: 3, pts: 3, dur: 600, tough: 1, swift: true }, desc: 'Light as the desert wind. Move faster, fastest on sand.' });
item('glacier_spear', 'Glacier Spear', { art: 'spear', pal: 'frostite', stack: 1, rare: true, glow: true, tool: { type: 'spear', dur: 1000, dmg: 10, atkSpeed: 1.2, reach: 5.6, frost: true }, desc: 'Freezes whatever it pierces.' });
item('wyrmscale_chestplate', 'Wyrmscale Chestplate', { art: 'chestplate', pal: 'frostite', stack: 1, rare: true, armor: { slot: 1, pts: 9, dur: 800, tough: 3, warm: true }, desc: 'Scales of the Frost Wyrm. Nearly impenetrable.' });
item('inferno_crossbow', 'Inferno Crossbow', { art: 'crossbow', stack: 1, rare: true, glow: true, tool: { type: 'crossbow', dur: 1000, dmg: 1, infernal: true }, desc: 'Bolts burst into flame on impact.' });
item('behemoth_helm', 'Behemoth Helm', { art: 'helmet', pal: 'emberite', stack: 1, rare: true, armor: { slot: 0, pts: 4, dur: 800, tough: 3, fireRes: true, emberHalf: true }, desc: 'Halves all fire and lava damage.' });
// render-only helpers (never obtainable)
item('bow_pulling', 'Bow', { art: 'bow_nostring', stack: 1, hidden: true });
// ---- appended in phase 7 (keep order!) ----
// modern firearms: left click fires, right click aims, R reloads. The magazine count travels on the stack as `ammo`.
item('assault_rifle', 'Ironstorm AR', { art: 'rifle', stack: 1, tool: { type: 'gun', gun: 'rifle', modern: true, mag: 30, rate: 9.5, reload: 1.9, ammo: 'rifle_rounds', dur: 2400, dmg: 4 }, desc: 'Fully automatic. Left click to fire, right click to aim, R to reload.' });
item('rocket_launcher', 'Skybreaker RPG', { art: 'launcher', stack: 1, tool: { type: 'gun', gun: 'launcher', modern: true, mag: 1, rate: 1.4, reload: 1.7, ammo: 'rocket', dur: 260, dmg: 45 }, desc: 'Fires explosive rockets that blow up blocks. Stand well back!' });
item('rifle_rounds', 'Rifle Rounds', { art: 'rounds' });
item('rocket', 'Rocket', { art: 'rocket', stack: 16 });
item('tide_horn', 'Tide Horn', { art: 'tide_horn', stack: 1, horn: true, desc: 'Sound it under open sky to call Reefmaw, the Walking Reef. Do NOT do this next to your house.' });
item('reef_pearl', 'Reefmaw Pearl', { art: 'pearl', rare: true, glow: true });
item('reefbreaker', 'Reefbreaker AR', { art: 'rifle', pal: 'gill', stack: 1, rare: true, glow: true, tool: { type: 'gun', gun: 'rifle', modern: true, reef: true, mag: 45, rate: 11, reload: 1.5, ammo: 'rifle_rounds', dur: 6000, dmg: 7 }, desc: 'Grown from a Reefmaw Pearl. Bigger magazine, harder hits.' });
// ---- appended in phase 10 (keep order!) ----
// spawn eggs: right click the ground to hatch the creature. [kind, name, shell colour, spot colour, big and dangerous]
for (const [kind, label, c1, c2, boss] of [
  ['cow', 'Cow', '#4a3424', '#d8d0c4'], ['pig', 'Pig', '#eaa0a0', '#c86464'], ['boar', 'Forest Boar', '#5c4030', '#2c1c14'], ['sheep', 'Sheep', '#f0ece4', '#d0a088'],
  ['chicken', 'Chicken', '#f6f4ee', '#d83a2a'], ['horse', 'Horse', '#a06a3c', '#3a2414'], ['rabbit', 'Rabbit', '#b49470', '#f0e4d4'], ['deer', 'Deer', '#a8703c', '#f2e4cc'],
  ['wolf', 'Wolf', '#8a8a90', '#e4e0d8'], ['cat', 'Cat', '#e09a48', '#5a3014'], ['arctic_fox', 'Arctic Fox', '#f4f8fc', '#a8c0d4'], ['snow_yak', 'Snow Yak', '#e8e4dc', '#6a5a4a'],
  ['capybara', 'Capybara', '#9a6a3c', '#5e3c20'], ['chicken_jungle', 'Jungle Fowl', '#b4481c', '#1e6a4a'], ['toucan', 'Toucan', '#16161c', '#f8a020'], ['penguin', 'Penguin', '#20242e', '#f4f6fa'],
  ['monkey', 'Monkey', '#6e4526', '#e0b488'], ['frog', 'Frog', '#4e9a34', '#e8d84a'], ['fish', 'Fish', '#4a9ac8', '#f08a3a'], ['bat', 'Gloom Bat', '#3a2c4a', '#8a5ab0'],
  ['shambler', 'Shambler', '#4c7a3c', '#2c4a7a'], ['gloomstalker', 'Gloomstalker', '#1c1828', '#b04af0'], ['cave_crawler', 'Cave Crawler', '#3c322c', '#d82a2a'], ['thornling', 'Thornling', '#3e6a2a', '#c04a7a'],
  ['mire_lurker', 'Mire Lurker', '#46542c', '#b8d04a'], ['dune_scorpion', 'Dune Scorpion', '#d0a052', '#5a2c14'], ['frost_wraith', 'Frost Wraith', '#bfe4ff', '#3a78c0'], ['ember_fiend', 'Ember Fiend', '#3a100a', '#ff8a1e'],
  ['jaguar', 'Shadow Jaguar', '#1e1c22', '#d8b040'], ['moss_golem', 'Moss Golem', '#7a7a74', '#5a9a3a'], ['rootling', 'Rootling', '#6a4a2a', '#7ac04a'],
  ['villager', 'Villager', '#c08a5a', '#5a3a24'], ['wizard', 'Wizard', '#4a2c8a', '#f0c84a'],
  ['dragon', 'Dragon', '#8a1a1a', '#f0b040', 1], ['woolly_mammoth', 'Woolly Mammoth', '#6a4020', '#f4ecd8', 1], ['forest_warden', 'Forest Warden', '#2e5a2a', '#9affa0', 1],
  ['desert_titan', 'Desert Titan', '#d8b060', '#3ad0c8', 1], ['frost_wyrm', 'Frost Wyrm', '#7ac8f4', '#f4fcff', 1], ['volcanic_behemoth', 'Volcanic Behemoth', '#241814', '#ff5a10', 1], ['reefmaw', 'Reefmaw', '#0e5a66', '#ff6a8a', 1],
]) item('spawn_egg_' + kind, label + ' Spawn Egg', { art: 'spawn_egg', egg: kind, eggCol: [c1, c2], rare: !!boss, desc: boss ? 'Right click the ground to hatch it. It is huge and angry!' : 'Right click the ground to hatch it.' });
// planes
item('propeller', 'Propeller', { art: 'propeller', stack: 16, desc: 'A plane part.' });
item('plane_engine', 'Plane Engine', { art: 'engine', stack: 16, desc: 'A plane part.' });
item('plane_wing', 'Plane Wing', { art: 'wing', stack: 16, desc: 'A plane part.' });
item('biplane', 'Skyhopper Biplane', { art: 'plane', plane: 'biplane', stack: 1, desc: 'Right click the ground to set it down. Right click with wool to paint it.' });
item('warbird', 'Thunderjack Warbird', { art: 'plane', plane: 'warbird', stack: 1, rare: true, desc: 'Fast, tough and armed. Fires Rifle Rounds.' });

// ---- appended in phase 12 (keep order!) ----
[['helmet', 'Helmet', 3], ['chestplate', 'Chestplate', 8], ['leggings', 'Leggings', 6], ['boots', 'Boots', 3]].forEach(([slot, label, pts], si) => {
  item('emerald_' + slot, 'Emerald ' + label, { art: slot, pal: 'emerald', stack: 1, armor: { slot: si, pts, dur: ARMOR_DUR_BASE[si] * 36, tough: 2.5, lucky: true }, desc: 'Lucky: each piece gives ores a better chance to drop extra.' });
});
item('thunder_drum', 'Thunder Drum', { art: 'thunder_drum', stack: 1, horn: 'stormjaw', desc: 'Beat it under open sky to wake Stormjaw, the Thunder King. Do NOT do this next to your house.' });
item('storm_heart', 'Storm Heart', { art: 'storm_heart', rare: true, glow: true });
item('thunderfang', 'Thunderfang', { art: 'sword', pal: 'storm', stack: 1, rare: true, glow: true, tool: { type: 'sword', dur: 2400, dmg: 12, atkSpeed: 1.6, storm: true }, desc: 'Lightning leaps from whatever it hits to the monsters nearby.' });
item('spawn_egg_stormjaw', 'Stormjaw Spawn Egg', { art: 'spawn_egg', egg: 'stormjaw', eggCol: ['#23263e', '#a884ff'], rare: true, desc: 'Right click the ground to hatch it. It is huge and angry!' });
// ---- appended with the big landmarks (keep order!) ----
item('raw_crab', 'Raw Crab', { art: 'crab', pal: 'crab_raw', food: [2, 0.4] });
item('cooked_crab', 'Cooked Crab', { art: 'crab', pal: 'crab_cooked', food: [6, 7] });
item('cutlass', 'Cutlass', { art: 'sword', pal: 'gold', stack: 1, tool: { type: 'sword', dur: 700, dmg: 7, atkSpeed: 2.1 }, desc: 'Taken from a pirate. Quick and light.' });
item('knight_blade', "Cursed Knight's Blade", { art: 'sword', pal: 'knight', stack: 1, rare: true, tool: { type: 'sword', dur: 1500, dmg: 10, atkSpeed: 1.3 }, desc: 'Heavy, cold, and it hums a little.' });
for (const [kind, label, c1, c2] of [
  ['bear', 'Bear', '#6b4327', '#b48a5e'], ['polar_bear', 'Polar Bear', '#f3f1e8', '#5a5e66'], ['elephant', 'Elephant', '#8d8a92', '#f6efdc'], ['giraffe', 'Giraffe', '#e6b765', '#8f5426'], ['fox', 'Fox', '#d9692a', '#f6efe4'],
  ['red_panda', 'Red Panda', '#b8542a', '#2b1a14'], ['crab', 'Crab', '#de5a34', '#f2d2a8'], ['turtle', 'Sea Turtle', '#5c7d3a', '#e2d29c'], ['butterfly', 'Butterfly', '#f08a24', '#3a7af0'], ['glowmoth', 'Glowmoth', '#3a4a78', '#7af0ff'],
  ['shark', 'Reef Shark', '#6d7f90', '#e6eef2'], ['bonewalker', 'Bonewalker', '#e6dec8', '#17120f'], ['mummy', 'Tomb Walker', '#d9caa2', '#2ab0a4'], ['cursed_knight', 'Cursed Knight', '#4d5464', '#8a1f3a'], ['sporeling', 'Sporeling', '#c8353a', '#fff3e2'],
  ['shardling', 'Shardling', '#5b5f6e', '#69dcff'], ['pirate', 'Pirate', '#26202a', '#d8b040'], ['bandit', 'Bandit', '#4c5238', '#8a2c24'],
]) item('spawn_egg_' + kind, label + ' Spawn Egg', { art: 'spawn_egg', egg: kind, eggCol: [c1, c2], desc: 'Right click the ground to hatch it.' });
// ---- appended for 1.1 (keep order!) ----
for (const [name, label, food, extra] of FOODS) item(name, label, { art: name, ...(food ? { food } : {}), ...extra });
for (const [name, label, extra] of GEAR) item(name, label, { art: name, ...extra });
item('worldheart_keystone', 'Worldheart Keystone', { art: 'keystone', rare: true, glow: true, stack: 1, special: true, desc: 'Five colours, one heartbeat. Free all five great beasts, then use it on a Runic Altar under open sky.' });

// ---- appended when the older version was joined in (keep order!) ----
item('wayfinder_shard', 'Wayfinder Shard', { art: 'shard', pal: 'wayfinder', glow: true, rare: true, desc: 'Dropped by champion monsters. It hums when turned toward something ancient.' });
item('lair_compass', 'Lair Compass', { art: 'lair_compass', stack: 1, rare: true, glow: true, desc: 'Hold it: it points to the nearest great beast you have not freed yet.' });
item('pale_wick', 'Pale Wick', { art: 'wick', stack: 16, rare: true, glow: true, desc: 'Left behind where the Wickwalker stood. Still warm, though nothing burns it.' });
item('tnt_launcher', 'TNT Launcher', { art: 'tnt_launcher', stack: 1, tool: { type: 'gun', gun: 'lobber', dur: 90, dmg: 0 }, desc: 'Hold right click to load a TNT, then click to lob it.' });
item('double_shotgun', 'Double-Barrel Shotgun', { art: 'shotgun', stack: 1, tool: { type: 'gun', gun: 'shotgun', dur: 260, dmg: 4.2 }, desc: 'Hold right click to load two shells. Deadly up close.' });
for (const [kind, label, c1, c2] of [
  ['songbird', 'Songbird', '#3f6fae', '#e08a4a'], ['owl', 'Owl', '#7a5c40', '#f0c040'], ['parrot', 'Parrot', '#d83a2a', '#2a7ad8'], ['vulture', 'Vulture', '#3a2e28', '#d88a7a'], ['eagle', 'Eagle', '#4a3626', '#f4f0e6'],
  ['goat', 'Mountain Goat', '#e8e2d4', '#7a6a54'], ['lynx', 'Lynx', '#b8946a', '#4a3828'], ['camel', 'Camel', '#c89a5c', '#8a6438'], ['tapir', 'Tapir', '#2e2a2c', '#c8c4c0'], ['lizard', 'Sun Lizard', '#c8a04a', '#4a8a6a'],
  ['snow_hare', 'Snow Hare', '#f4f6fa', '#c8d0dc'], ['glimmerstag', 'Glimmerstag', '#8ac8e8', '#f0fcff'], ['magma_beetle', 'Magma Beetle', '#2a1a18', '#ff7a1e'], ['dragonfly', 'Dragonfly', '#2a8ad0', '#a0f0ff'], ['dolphin', 'Dolphin', '#6a8aa8', '#e8f0f6'],
  ['jellyfish', 'Jellyfish', '#e88ad0', '#ffd8f4'], ['lanternfish', 'Lanternfish', '#1a2a4a', '#7af0d0'], ['frostfang', 'Frostfang', '#dfe8ee', '#5ab8f0'], ['cinder_hound', 'Cinder Hound', '#2a2422', '#e05a18'], ['bog_wisp', 'Bog Wisp', '#2a4a3a', '#9affb0'],
  ['boomcap', 'Kabloo', '#2f74ee', '#ff9a1e'], ['hearthwarden', 'Hearthwarden', '#8a8a84', '#ffa040'],
]) item('spawn_egg_' + kind, label + ' Spawn Egg', { art: 'spawn_egg', egg: kind, eggCol: [c1, c2], desc: 'Right click the ground to hatch it.' });
for (const [kind, label, c1, c2] of [['grave_lord', 'Grave Lord', '#2c4a38', '#e8c050'], ['broodmother', 'Broodmother', '#4a2a4c', '#c070ff'], ['mire_matriarch', 'Mire Matriarch', '#2c4a34', '#a8e060'], ['sandstalker_alpha', 'Sandstalker Alpha', '#a8583a', '#ffcc40'], ['wraith_queen', 'Wraith Queen', '#d8ecff', '#9ae8ff'], ['cinder_tyrant', 'Cinder Tyrant', '#3a1410', '#ff8a2a']])
  item('spawn_egg_' + kind, label + ' Spawn Egg', { art: 'spawn_egg', egg: kind, eggCol: [c1, c2], rare: true, desc: 'A champion: crowned, clever and dangerous. Right click the ground to hatch it.' });
item('spawn_egg_husk_king', 'Ankhuret Spawn Egg', { art: 'spawn_egg', egg: 'husk_king', eggCol: ['#d8cdb0', '#e0b030'], rare: true, desc: 'The buried king of the Sunken Pyramid. Right click the ground to hatch him, then step back!' });
item('spawn_egg_scarab', 'Tomb Scarab Spawn Egg', { art: 'spawn_egg', egg: 'scarab', eggCol: ['#1a5a5a', '#d8a830'], desc: 'Right click the ground to hatch it.' });
item('shotgun_shell', 'Shotgun Shell', { art: 'shell', stack: 32, desc: 'For the double-barrel shotgun.' });
item('flint_knife', 'Flint Knife', { art: 'knife', pal: 'stone', stack: 1, tool: { type: 'knife', dur: 90, dmg: 3, atkSpeed: 2.6 }, desc: 'Small, but quick.' });
item('iron_knife', 'Iron Knife', { art: 'knife', pal: 'iron', stack: 1, tool: { type: 'knife', dur: 200, dmg: 4.5, atkSpeed: 2.6 }, desc: 'Small, but quick.' });
item('diamond_knife', 'Diamond Knife', { art: 'knife', pal: 'diamond', stack: 1, tool: { type: 'knife', dur: 1000, dmg: 5.5, atkSpeed: 2.6 }, desc: 'Small, but quick.' });
item('gilded_khopesh', 'Gilded Khopesh', { art: 'khopesh', pal: 'gold', stack: 1, rare: true, glow: true, tool: { type: 'sword', dur: 1100, dmg: 9, atkSpeed: 1.7, sand: true }, desc: "Ankhuret's curved blade. Its sand slows whatever it hits." });
item('scarab_shield', 'Scarab Shield', { art: 'scarab_shield', stack: 1, rare: true, glow: true, shield: { dur: 1300, guard: 1, power: 'sand' }, desc: 'A block bursts into sand that staggers everyone in front of you.' });
item('husk_crown', "Husk-King's Crown", { art: 'nemes', stack: 1, rare: true, armor: { slot: 0, pts: 3, dur: 600, tough: 1, sight: true }, desc: 'The striped headdress of a buried king. Its wearer sees in the dark.' });

// ---- appended for 1.4 (keep order!) ----
for (const [name, label, food, extra] of MEATS) item(name, label, { art: name, food, ...extra });

export const NUM_ITEMS = nid;
export function itemByName(n) { return byName[n]; }
export function enchLevel(s, key) { return s && s.ench ? (s.ench[key] || 0) : 0; }
export function itemDef(id) { return ITEMS[id]; }
export function isBlockItem(id) { return !!ITEMS[id] && ITEMS[id].block >= 0; }
export function maxStack(id) { const it = ITEMS[id]; return it ? it.stack : 64; }

// Fuel values in "items smelted * 10" units (MC: coal = 8 items)
export function fuelValue(id) {
  const it = ITEMS[id];
  if (!it) return 0;
  if (it.fuel) return it.fuel;
  if (it.block >= 0) {
    const b = BLOCKS[id];
    if (b.name.endsWith('_planks') || b.name.endsWith('_slab') && b.sound === 'wood') return 15;
    if (b.name.endsWith('_log')) return 15;
    if (b.name === 'coal_block') return 800;
    if (b.name.startsWith('sapling')) return 5;
    if (b.sound === 'wood' && b.flammable) return 15;
    if (b.name.startsWith('wool')) return 5;
  }
  return 0;
}

// Drops for breaking block `id` with `toolItem` (stack or null). Returns array of [itemId, count].
export function blockDrops(id, meta, toolStack, rng = Math.random) {
  const b = BLOCKS[id];
  const tool = toolStack ? ITEMS[toolStack.id].tool : null;
  if (b.tier >= 0 && b.tool === 'pickaxe') {
    if (!tool || tool.type !== 'pickaxe' || tool.level < b.tier) return [];
  }
  if (b.tool === 'pickaxe' && b.tier >= 0 && !tool) return [];
  if (tool && tool.type === 'shears' && (b.name.endsWith('_leaves') || b.name === 'vines' || b.name === 'cobweb' || b.name === 'tall_grass' || b.name === 'fern')) {
    return [[id === B.snowy_pine_leaves ? B.pine_leaves : id, 1]];
  }
  const d = b.drop;
  if (d === null) return [];
  if (d === undefined) {
    if (b.shape === SHAPE.BED) return [[id, 1]];
    return [[id, 1]];
  }
  if (typeof d === 'string') {
    if (d.startsWith('leafdrop_')) {
      const w = d.slice(9);
      const out = [];
      if (I['sapling_' + w] && rng() < 0.05) out.push([I['sapling_' + w], 1]);
      const fruit = LEAF_FRUIT[w];
      if (fruit && rng() < 0.06) out.push([I[fruit[(rng() * fruit.length) | 0]], 1]);
      if (rng() < 0.02) out.push([I.stick, 1 + (rng() < 0.5 ? 1 : 0)]);
      return out;
    }
    if (d === 'seeds_chance') { const q = rng(); return q < 0.125 ? [[I.seeds, 1]] : q < 0.2 ? [[I[['potato', 'tomato', 'corn'][(rng() * 3) | 0]], 1]] : []; }
    if (d.startsWith('crop_')) return [[I[d.slice(5)], (meta & 7) >= 7 ? 2 + Math.floor(rng() * 3) : 1]];
    if (d === 'cake') return meta ? [] : [[B.cake, 1]];
    if (d === 'clay_ball') return [[I.clay_ball, 4]];
    if (d === 'snowball') return [[I.snowball, id === B.snow_block ? 4 : 1]];
    if (d === 'berries') return [[I.berries, 1 + Math.floor(rng() * 3)]];
    if (d === 'wheat_crop') return (meta & 7) >= 7 ? [[I.wheat_item, 1], [I.seeds, 1 + Math.floor(rng() * 3)]] : [[I.seeds, 1]];
    if (d === 'carrot_crop') return (meta & 7) >= 7 ? [[I.carrot, 2 + Math.floor(rng() * 3)]] : [[I.carrot, 1]];
    if (d === 'coal') return [[I.coal, 1]];
    if (d === 'diamond' || d === 'emerald') return [[I[d], 1]];
    if (d === 'sunstone_shard') return [[I.sunstone_shard, 2 + Math.floor(rng() * 3)]];
    if (d === 'frostite_shard') return [[I.frostite_shard, 1 + Math.floor(rng() * 2)]];
    if (d === 'string') return [[I.string, 1]];
    if (d === 'kelp') return [[B.kelp, 1]];
    if (d === 'oak_door') return [[B.oak_door, 1]];
    const it = byName[d];
    if (it) return [[it.id, 1]];
  }
  return [];
}

// Break time in seconds for block with given tool stack (null = hand)
export function breakTime(id, toolStack, ctx = {}) {
  const b = BLOCKS[id];
  if (b.hardness < 0) return Infinity;
  if (b.hardness === 0) return 0.05;
  const tool = toolStack ? ITEMS[toolStack.id].tool : null;
  let speed = 1;
  const correct = tool && b.tool && (tool.type === b.tool || (b.tool === 'shears' && tool.type === 'sword' && b.name === 'cobweb'));
  if (correct) speed = (tool.speed || 1) * (1 + enchLevel(toolStack, 'efficiency') * 0.35);
  if (tool && tool.type === 'shears' && (b.name.endsWith('_leaves') || b.name === 'cobweb' || b.name.startsWith('wool'))) speed = b.name === 'cobweb' ? 15 : 5;
  if (tool && (tool.type === 'sword' || tool.type === 'knife') && b.name === 'cobweb') speed = 15;
  const canHarvest = !(b.tier >= 0 && b.tool === 'pickaxe') || (tool && tool.type === 'pickaxe' && tool.level >= b.tier);
  let t = b.hardness * (canHarvest ? 1.5 : 5) / speed;
  if (ctx.underwater) t *= 5;
  if (ctx.airborne) t *= 5;
  if (ctx.haste) t /= ctx.haste;
  return Math.max(0.05, t);
}
