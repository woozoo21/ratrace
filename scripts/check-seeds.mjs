// Checks that no wall layout repeats across days or levels.
// Run: node scripts/check-seeds.mjs [days]
import { generateMaze, levelSeed, dateSeed } from '../core.js';

const DAYS = Number(process.argv[2]) || 90;
const seen = new Map();
let dupes = 0;
const start = Date.UTC(2027, 0, 1);
for (let i = 0; i < DAYS; i++) {
  const ymd = dateSeed(new Date(start + i * 864e5));
  for (const lvl of ['easy', 'medium', 'hard']) {
    const key = Buffer.from(generateMaze(6, 6, levelSeed(ymd, lvl)).wall).toString('base64');
    const id = `${ymd} ${lvl}`;
    if (seen.has(key)) { dupes++; console.log(`DUPLICATE: ${id} == ${seen.get(key)}`); }
    else seen.set(key, id);
  }
}
console.log(`${DAYS} days x 3 levels: ${dupes ? dupes + ' duplicates' : 'all unique'}`);
process.exit(dupes ? 1 : 0);
