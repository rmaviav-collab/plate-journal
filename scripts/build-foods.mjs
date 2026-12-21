// Builds src/data/foods.json from data/foods.tsv and checks the data.
// Run: npm run foods
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const NUTRIENTS = [
  'kcal',
  'protein',
  'carbs',
  'fat',
  'sugar',
  'fiber',
  'sodium',
  'calcium',
  'iron',
  'potassium',
  'vitaminC',
  'b12',
];
const CATEGORIES = [
  'bread',
  'grains',
  'dairy',
  'eggs',
  'meat',
  'fish',
  'legumes',
  'vegetables',
  'fruits',
  'nuts',
  'spreads',
  'fats',
  'condiments',
  'soups',
  'dishes',
  'snacks',
  'sweets',
  'drinks',
  'alcohol',
];
const QUALITIES = ['good', 'ok', 'treat'];

const errors = [];
const warnings = [];
const foods = [];
const ids = new Set();
const names = new Map();

const lines = readFileSync(`${root}data/foods.tsv`, 'utf8').split('\n');
lines.forEach((line, i) => {
  if (!line.trim() || line.startsWith('#')) return;
  const where = `line ${i + 1}`;
  const cols = line.split('|');
  if (cols.length !== 9) return errors.push(`${where}: expected 9 columns, got ${cols.length}`);
  const [id, name, aliases, category, unit, grams, quality, produce, values] = cols.map((c) =>
    c.trim(),
  );
  const nums = values.split(/\s+/).map(Number);

  if (!/^[a-z0-9-]+$/.test(id)) errors.push(`${where}: bad id "${id}"`);
  if (ids.has(id)) errors.push(`${where}: duplicate id "${id}"`);
  ids.add(id);
  if (!name) errors.push(`${where}: missing name`);
  if (names.has(name)) errors.push(`${where}: duplicate name "${name}" (also ${names.get(name)})`);
  names.set(name, id);
  if (!CATEGORIES.includes(category)) errors.push(`${where}: unknown category "${category}"`);
  if (!QUALITIES.includes(quality)) errors.push(`${where}: unknown quality "${quality}"`);
  if (produce !== '0' && produce !== '1') errors.push(`${where}: produce must be 0 or 1`);
  if (!(Number(grams) > 0)) errors.push(`${where}: grams must be positive`);
  if (nums.length !== 12 || nums.some((n) => !Number.isFinite(n) || n < 0))
    errors.push(`${where}: need 12 non-negative numbers, got "${values}"`);

  const [kcal, p, c, f, sugar, fiber] = nums;
  if (sugar > c + 0.5) errors.push(`${where} ${id}: sugar ${sugar} > carbs ${c}`);
  if (p + c + f > 100.5) errors.push(`${where} ${id}: protein+carbs+fat over 100 g per 100 g`);
  // Energy check (Atwater). Alcohol adds 7 kcal/g, so alcoholic drinks are skipped.
  if (category !== 'alcohol') {
    const atwater = 4 * p + 4 * (c - fiber * 0.5) + 9 * f;
    const diff = Math.abs(atwater - kcal);
    if (diff > Math.max(25, kcal * 0.2))
      errors.push(`${where} ${id}: ${kcal} kcal vs ~${Math.round(atwater)} from macros`);
    else if (diff > Math.max(15, kcal * 0.12))
      warnings.push(`${id}: ${kcal} kcal vs ~${Math.round(atwater)} from macros`);
  }

  foods.push({
    id,
    name,
    aliases: aliases
      ? aliases
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean)
      : [],
    category,
    unit,
    grams: Number(grams),
    quality,
    produce: produce === '1',
    per100: Object.fromEntries(NUTRIENTS.map((k, j) => [k, nums[j]])),
  });
});

// An alias must not equal another food's name.
for (const food of foods)
  for (const a of food.aliases)
    if (names.has(a) && names.get(a) !== food.id)
      errors.push(`${food.id}: alias "${a}" is the name of ${names.get(a)}`);

if (warnings.length)
  console.warn(`⚠ ${warnings.length} soft warnings:\n  ${warnings.join('\n  ')}`);
if (errors.length) {
  console.error(`✗ ${errors.length} errors:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}

const out = {
  note: 'ערכים משוערים למזונות נפוצים בישראל, לפי ערכים מקובלים ממאגר FoodData Central (USDA) וממאגר התזונה של משרד הבריאות. ערכי מוצרים ומתכונים בפועל משתנים.',
  version: 1,
  count: foods.length,
  foods,
};
writeFileSync(`${root}src/data/foods.json`, JSON.stringify(out) + '\n');
console.log(`✓ ${foods.length} foods written to src/data/foods.json`);
