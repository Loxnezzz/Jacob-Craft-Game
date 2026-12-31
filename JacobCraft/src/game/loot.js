// Loot tables for generated chests: [item, min, max, chance]
import { I } from './items.js';

export const LOOT = {
  village_farmer: [['wheat_item', 2, 6, 0.6], ['seeds', 3, 8, 0.6], ['carrot', 2, 5, 0.5], ['bread', 1, 3, 0.5], ['apple', 1, 2, 0.3], ['stone_hoe', 1, 1, 0.12], ['hay_bale', 1, 2, 0.2]],
  village_fisher: [['raw_fish', 2, 5, 0.6], ['cooked_fish', 1, 3, 0.4], ['string', 1, 4, 0.4], ['fishing_rod', 1, 1, 0.2], ['oak_boat', 1, 1, 0.08], ['emerald', 1, 1, 0.15]],
  village_librarian: [['book', 1, 3, 0.6], ['paper', 2, 6, 0.6], ['candle', 1, 3, 0.4], ['compass', 1, 1, 0.1], ['runic_tome', 1, 1, 0.04], ['emerald', 1, 2, 0.2]],
  village_healer: [['berries', 2, 6, 0.6], ['glass_bottle', 1, 3, 0.5], ['healing_potion', 1, 1, 0.12], ['mushroom_red', 1, 3, 0.4], ['glowcap', 1, 2, 0.2], ['emerald', 1, 1, 0.15]],
  village_builder: [['oak_planks', 4, 12, 0.6], ['stone_bricks', 4, 10, 0.5], ['ladder', 2, 6, 0.4], ['torch', 3, 8, 0.5], ['bricks', 2, 6, 0.3], ['iron_ingot', 1, 2, 0.15]],
  village_hunter: [['arrow', 3, 10, 0.6], ['leather', 1, 3, 0.5], ['raw_venison', 1, 3, 0.4], ['feather', 2, 5, 0.4], ['bow', 1, 1, 0.1], ['flint', 1, 3, 0.3]],
  village_merchant: [['emerald', 1, 4, 0.55], ['gold_ingot', 1, 2, 0.2], ['wool_white', 1, 4, 0.4], ['bread', 1, 2, 0.4], ['apple', 1, 3, 0.4], ['iron_nugget', 2, 6, 0.3]],
  village_apprentice: [['glowdust', 1, 3, 0.4], ['book', 1, 2, 0.4], ['candle', 1, 2, 0.4], ['sunstone_shard', 1, 2, 0.2], ['bread', 1, 2, 0.4]],
  pyramid: [['gold_ingot', 1, 4, 0.55], ['bone', 2, 5, 0.5], ['emerald', 1, 2, 0.35], ['sunstone_shard', 1, 3, 0.4], ['paper', 1, 3, 0.3], ['bread', 1, 2, 0.25], ['healing_potion', 1, 1, 0.15], ['golden_sword', 1, 1, 0.1], ['diamond', 1, 1, 0.06], ['clay_urn', 1, 2, 0.2]],
  pyramid_secret: [['gold_ingot', 4, 8, 0.9], ['diamond', 1, 3, 0.55], ['emerald', 3, 6, 0.7], ['sunstone_shard', 3, 6, 0.6], ['gold_helmet', 1, 1, 0.3], ['gold_chestplate', 1, 1, 0.25], ['runic_tome', 1, 1, 0.25], ['gold_block', 1, 1, 0.3]],
  pyramid_tomb: [['gold_ingot', 5, 10, 0.95], ['diamond', 2, 4, 0.6], ['emerald', 4, 8, 0.8], ['wayfinder_shard', 1, 1, 0.5], ['runic_tome', 1, 1, 0.35], ['sunstone_shard', 4, 8, 0.6], ['healing_potion', 1, 2, 0.5]],
  village: [['bread', 1, 3, 0.6], ['apple', 1, 3, 0.5], ['wheat_item', 2, 6, 0.4], ['iron_ingot', 1, 2, 0.25], ['emerald', 1, 3, 0.35], ['seeds', 2, 5, 0.4], ['torch', 2, 6, 0.4], ['leather', 1, 3, 0.2], ['carrot', 1, 4, 0.3]],
  smithy: [['iron_ingot', 1, 4, 0.7], ['iron_pickaxe', 1, 1, 0.2], ['iron_sword', 1, 1, 0.2], ['iron_helmet', 1, 1, 0.15], ['coal', 2, 6, 0.6], ['gold_ingot', 1, 2, 0.2], ['diamond', 1, 1, 0.06], ['copper_ingot', 2, 6, 0.4], ['emerald', 1, 2, 0.3], ['rifle_rounds', 8, 24, 0.2]],
  ruins: [['gold_ingot', 1, 3, 0.4], ['emerald', 1, 2, 0.3], ['iron_ingot', 1, 3, 0.4], ['bone', 1, 4, 0.5], ['book', 1, 2, 0.3], ['saddle', 1, 1, 0.15], ['diamond', 1, 1, 0.08], ['arrow', 2, 8, 0.4], ['flint', 1, 3, 0.3]],
  ancient: [['emerald', 1, 3, 0.5], ['book', 1, 3, 0.5], ['frostite_shard', 1, 2, 0.3], ['sunstone_shard', 1, 3, 0.4], ['diamond', 1, 2, 0.15], ['healing_potion', 1, 2, 0.4], ['magic_wand', 1, 1, 0.12], ['glowdust', 2, 5, 0.4]],
  wizard: [['magic_wand', 1, 1, 0.3], ['healing_potion', 1, 2, 0.6], ['swift_potion', 1, 2, 0.4], ['night_potion', 1, 1, 0.3], ['frostite_shard', 1, 3, 0.5], ['sunstone_shard', 1, 4, 0.5], ['book', 1, 3, 0.6], ['glowdust', 2, 6, 0.5], ['emerald', 1, 4, 0.4]],
  shipwreck: [['emerald', 1, 3, 0.5], ['gold_ingot', 1, 4, 0.5], ['iron_ingot', 1, 5, 0.6], ['diamond', 1, 2, 0.15], ['compass', 1, 1, 0.3], ['raw_fish', 1, 4, 0.4], ['paper', 1, 4, 0.4], ['saddle', 1, 1, 0.15], ['spyglass', 1, 1, 0.1], ['rocket', 1, 3, 0.2]],
  mineshaft: [['coal', 2, 8, 0.7], ['iron_ingot', 1, 4, 0.5], ['torch', 4, 12, 0.5], ['bread', 1, 3, 0.4], ['gold_ingot', 1, 2, 0.3], ['diamond', 1, 2, 0.1], ['raw_copper', 2, 6, 0.5], ['iron_pickaxe', 1, 1, 0.08], ['rifle_rounds', 8, 20, 0.25]],
  temple: [['gold_ingot', 2, 6, 0.7], ['emerald', 2, 5, 0.6], ['diamond', 1, 3, 0.3], ['sunstone_shard', 3, 8, 0.6], ['bone', 2, 6, 0.5], ['golden_sword', 1, 1, 0.3], ['saddle', 1, 1, 0.2], ['healing_potion', 1, 2, 0.3]],
  airstrip: [['propeller', 1, 1, 0.7], ['plane_engine', 1, 1, 0.5], ['plane_wing', 1, 2, 0.8], ['iron_ingot', 3, 8, 0.9], ['rifle_rounds', 16, 48, 0.8], ['coal', 3, 9, 0.5], ['leather', 1, 4, 0.5], ['bread', 1, 4, 0.5], ['compass', 1, 1, 0.3], ['wool_red', 2, 5, 0.3], ['wool_blue', 2, 5, 0.3]],
  plane_wreck: [['propeller', 1, 1, 0.85], ['iron_ingot', 3, 7, 0.95], ['plane_engine', 1, 1, 0.3], ['plane_wing', 1, 1, 0.45], ['rifle_rounds', 8, 24, 0.5], ['leather', 1, 3, 0.4], ['bread', 1, 2, 0.4], ['compass', 1, 1, 0.25], ['spyglass', 1, 1, 0.25]],
  castle: [['iron_ingot', 3, 8, 0.8], ['gold_ingot', 2, 5, 0.6], ['emerald', 1, 4, 0.5], ['diamond', 1, 2, 0.25], ['iron_sword', 1, 1, 0.3], ['iron_chestplate', 1, 1, 0.25], ['arrow', 6, 16, 0.6], ['bread', 2, 5, 0.5], ['saddle', 1, 1, 0.25], ['book', 1, 3, 0.4]],
  royal: [['diamond', 2, 5, 0.85], ['emerald', 4, 9, 0.9], ['gold_ingot', 4, 10, 0.9], ['knight_blade', 1, 1, 0.5], ['magic_wand', 1, 1, 0.2], ['healing_potion', 1, 3, 0.6], ['sunstone_shard', 2, 5, 0.4], ['frostite_shard', 2, 5, 0.4]],
  pirate: [['gold_ingot', 4, 12, 0.95], ['emerald', 2, 7, 0.8], ['diamond', 1, 3, 0.4], ['cutlass', 1, 1, 0.45], ['compass', 1, 1, 0.4], ['spyglass', 1, 1, 0.35], ['gunpowder', 2, 8, 0.6], ['cooked_fish', 1, 5, 0.5], ['rocket', 1, 3, 0.25], ['rifle_rounds', 8, 24, 0.3]],
  lighthouse: [['spyglass', 1, 1, 0.6], ['compass', 1, 1, 0.6], ['cooked_fish', 2, 5, 0.7], ['emerald', 1, 3, 0.5], ['oak_boat', 1, 1, 0.4], ['fishing_rod', 1, 1, 0.5], ['iron_ingot', 2, 5, 0.6], ['sunstone_shard', 1, 3, 0.4], ['book', 1, 2, 0.4]],
  treehouse: [['apple', 2, 6, 0.8], ['berries', 2, 6, 0.6], ['bow', 1, 1, 0.4], ['arrow', 6, 14, 0.6], ['emerald', 1, 3, 0.45], ['leather', 1, 4, 0.5], ['iron_ingot', 1, 4, 0.5], ['spyglass', 1, 1, 0.2], ['book', 1, 2, 0.4]],
  jungle: [['emerald', 2, 6, 0.8], ['gold_ingot', 2, 7, 0.7], ['diamond', 1, 2, 0.3], ['bone', 2, 5, 0.5], ['sunstone_shard', 1, 4, 0.4], ['golden_sword', 1, 1, 0.25], ['healing_potion', 1, 2, 0.35], ['saddle', 1, 1, 0.2]],
  igloo: [['cooked_fish', 2, 5, 0.7], ['coal', 3, 8, 0.7], ['frostite_shard', 1, 4, 0.6], ['snowball', 4, 12, 0.6], ['emerald', 1, 3, 0.4], ['healing_potion', 1, 2, 0.4], ['iron_ingot', 1, 4, 0.5], ['leather', 1, 4, 0.5]],
  camp: [['bread', 1, 4, 0.7], ['arrow', 6, 18, 0.7], ['bow', 1, 1, 0.3], ['emerald', 1, 5, 0.6], ['gold_ingot', 1, 4, 0.5], ['iron_ingot', 1, 5, 0.6], ['rifle_rounds', 8, 20, 0.35], ['leather', 1, 4, 0.5], ['diamond', 1, 1, 0.12]],
  shrine: [['emerald', 2, 5, 0.7], ['sapling_cherry', 1, 3, 0.7], ['book', 1, 3, 0.5], ['swift_potion', 1, 2, 0.45], ['healing_potion', 1, 2, 0.45], ['gold_ingot', 2, 5, 0.6], ['diamond', 1, 2, 0.25], ['glowdust', 2, 5, 0.4]],
  cottage: [['mushroom_red', 2, 6, 0.8], ['mushroom_brown', 2, 6, 0.8], ['glowdust', 2, 6, 0.6], ['healing_potion', 1, 2, 0.5], ['night_potion', 1, 2, 0.4], ['emerald', 1, 3, 0.5], ['book', 1, 2, 0.4], ['magic_wand', 1, 1, 0.12]],
  dungeon: [['bone', 2, 6, 0.7], ['iron_ingot', 2, 6, 0.7], ['gold_ingot', 1, 5, 0.5], ['diamond', 1, 2, 0.3], ['emerald', 1, 4, 0.45], ['saddle', 1, 1, 0.3], ['arrow', 4, 14, 0.6], ['torch', 4, 12, 0.6], ['healing_potion', 1, 1, 0.3], ['iron_pickaxe', 1, 1, 0.2], ['niter', 2, 6, 0.3]],
  sky: [['diamond', 3, 6, 1], ['emerald', 4, 9, 1], ['frostite_shard', 2, 6, 0.7], ['sunstone_shard', 2, 6, 0.7], ['magic_wand', 1, 1, 0.4], ['swift_potion', 1, 2, 0.6], ['propeller', 1, 1, 0.4], ['plane_engine', 1, 1, 0.4]],
};

// update 1.1: glasses, goggles, shields and treats turn up in the same chests
const MORE = {
  village: [['cookie', 2, 6, 0.4], ['cheese', 1, 2, 0.3], ['round_glasses', 1, 1, 0.1], ['wooden_shield', 1, 1, 0.12], ['tomato', 1, 3, 0.35], ['corn', 1, 3, 0.35], ['potato', 1, 3, 0.35]],
  smithy: [['iron_shield', 1, 1, 0.22]], ruins: [['iron_shield', 1, 1, 0.12]], mineshaft: [['night_goggles', 1, 1, 0.12], ['lollipop', 1, 3, 0.2]],
  shipwreck: [['binoculars', 1, 1, 0.15], ['chocolate', 1, 3, 0.25]], pirate: [['binoculars', 1, 1, 0.25], ['iron_shield', 1, 1, 0.2]], lighthouse: [['binoculars', 1, 1, 0.5], ['sunglasses', 1, 1, 0.3]],
  castle: [['iron_shield', 1, 1, 0.5]], royal: [['mirror_shield', 1, 1, 0.3], ['golden_apple', 1, 2, 0.5]], airstrip: [['binoculars', 1, 1, 0.3], ['sunglasses', 1, 1, 0.35], ['night_goggles', 1, 1, 0.2]],
  plane_wreck: [['sunglasses', 1, 1, 0.3], ['binoculars', 1, 1, 0.2]], temple: [['golden_apple', 1, 1, 0.3], ['ember_shield', 1, 1, 0.1]], jungle: [['golden_apple', 1, 1, 0.25], ['banana', 1, 4, 0.5]],
  igloo: [['frost_shield', 1, 1, 0.3], ['ice_cream', 1, 2, 0.4]], camp: [['wooden_shield', 1, 1, 0.3], ['night_goggles', 1, 1, 0.12]], cottage: [['heart_glasses', 1, 1, 0.3], ['cookie', 2, 5, 0.4]],
  dungeon: [['iron_shield', 1, 1, 0.25], ['night_goggles', 1, 1, 0.2], ['golden_apple', 1, 1, 0.2]], sky: [['storm_shield', 1, 1, 0.35], ['star_glasses', 1, 1, 0.5], ['golden_apple', 1, 2, 0.6]], shrine: [['cotton_candy', 1, 3, 0.4], ['star_glasses', 1, 1, 0.12]],
  treehouse: [['binoculars', 1, 1, 0.25], ['cookie', 2, 5, 0.4]], ancient: [['round_glasses', 1, 1, 0.2]], wizard: [['round_glasses', 1, 1, 0.3], ['glasses_3d', 1, 1, 0.12]],
};
for (const k in MORE) LOOT[k].push(...MORE[k]);
for (const k in LOOT) if (k.startsWith('village_')) LOOT[k].push(...MORE.village.slice(0, 3)); // every household likes a treat
LOOT.dungeon.push(['wayfinder_shard', 1, 1, 0.08]); LOOT.royal.push(['wayfinder_shard', 1, 1, 0.35]); LOOT.sky.push(['wayfinder_shard', 1, 2, 0.4]);

export function rollLoot(table, inv) {
  const t = LOOT[table] || LOOT.village;
  const slots = [...Array(inv.size).keys()].sort(() => Math.random() - 0.5);
  let k = 0;
  for (const [name, mn, mx, ch] of t) {
    if (Math.random() > ch) continue;
    const id = I[name];
    if (id === undefined) continue;
    const n = mn + Math.floor(Math.random() * (mx - mn + 1));
    inv.slots[slots[k++ % slots.length]] = { id, count: n, dmg: 0 };
  }
  if (k === 0) inv.slots[slots[0]] = { id: I.bread, count: 2, dmg: 0 };
  inv.changed();
}
