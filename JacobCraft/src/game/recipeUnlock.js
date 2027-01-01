// Recipe discovery: the recipe book fills in as you go. A recipe is found the first time you hold any of its ingredients
// (or the thing it makes), with a quiet line above the hotbar. "Show all" in the book turns this off; creative shows everything.
import { ITEMS, I } from './items.js';
import { RECIPES, recipeIngredients, ingredientMatches } from './recipes.js';

export function installRecipeUnlocks(game) {
  const ui = game.ui;
  game.freshRecipes = new Set(); // found since the book was last looked at

  const holds = (ing, S) => {
    if (!ing.startsWith('#')) return S.has(I[ing]);
    for (const id of S) if (ingredientMatches(ing, id)) return true;
    return false;
  };
  game.recipeUnlocked = (r) => {
    const p = game.player, S = p && p.seen;
    if (!S || p.creative || game.settings.bookAll) return true;
    const memo = p._recipes || (p._recipes = new Map()), at = memo.get(r); // true, or how much had been seen when it was last checked
    if (at === true) return true;
    if (at === S.size) return false;
    let ok = S.has(r.result);
    if (!ok) for (const ing of recipeIngredients(r).keys()) if (holds(ing, S)) { ok = true; break; }
    memo.set(r, ok || S.size); return ok;
  };
  game.smeltUnlocked = (name) => { const p = game.player; return !p || !p.seen || p.creative || !!game.settings.bookAll || p.seen.has(I[name]); };

  // look through everything the player carries for things never held before
  const scan = () => {
    const p = game.player; let quiet = p.creative || !!game.settings.bookAll;
    if (!p.seen) { p.seen = new Set(); quiet = true; } // a world from before this update starts with what is in the bags
    const S = p.seen, found = [], look = (s) => { if (s && !S.has(s.id)) found.push(s.id); };
    p.inventory.slots.forEach(look); p.armor.slots.forEach(look); p.off.slots.forEach(look); look(p.cursor);
    if (!found.length) return;
    const locked = quiet ? [] : RECIPES.filter(r => !game.recipeUnlocked(r));
    for (const id of found) S.add(id);
    const known = new Set(RECIPES.filter(r => !locked.includes(r)).map(r => r.result)), gained = [];
    for (const r of locked) if (!known.has(r.result) && !gained.includes(r.result) && game.recipeUnlocked(r)) gained.push(r.result);
    if (!gained.length) return;
    for (const id of gained) game.freshRecipes.add(id);
    const more = gained.length - 2;
    if (!ui.isOpen) ui.notice(`New recipe${gained.length > 1 ? 's' : ''}: ${gained.slice(0, 2).map(id => ITEMS[id].label).join(', ')}${more > 0 ? ` and ${more} more` : ''}`);
    if (ui.screen && ui.bookGrid) ui.renderBook();
  };
  game.scanSeen = scan;
  let t = 0;
  const prev = game.extUpdate;
  game.extUpdate = (dt) => { prev(dt); t += dt; if (t >= 0.4 && game.player) { t = 0; scan(); } };
}
