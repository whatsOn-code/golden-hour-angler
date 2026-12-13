// config.js — the lake's cast of characters and the shop's shelves.
// Everything the balance of Golden Hour Angler hangs on lives here, so the
// rest of the code can stay about behaviour instead of numbers.

// Rarity tiers, cheapest first. `minCast` is the cast power (0..1) a fish
// needs before it will even look at the bait: far casts reach deep water.
export const RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

// Eight species. weight is [minKg, maxKg]; value is coins per kilo, so a
// heavy rare fish is the day's payday. fight scales how hard it pulls the
// tension needle around while you reel.
export const SPECIES = [
  { id: 'minnow',  name: 'Sun Minnow',     rarity: 0, minCast: 0.00, weight: [0.05, 0.30], value: 6,   fight: 0.35, hue: 42,  size: 0.55 },
  { id: 'perch',   name: 'Amber Perch',    rarity: 0, minCast: 0.10, weight: [0.20, 0.90], value: 10,  fight: 0.55, hue: 28,  size: 0.75 },
  { id: 'bream',   name: 'Dusk Bream',     rarity: 1, minCast: 0.30, weight: [0.50, 1.80], value: 16,  fight: 0.80, hue: 210, size: 0.95 },
  { id: 'trout',   name: 'Ember Trout',    rarity: 1, minCast: 0.45, weight: [0.60, 2.40], value: 24,  fight: 1.05, hue: 12,  size: 1.00 },
  { id: 'pike',    name: 'Reed Pike',      rarity: 2, minCast: 0.60, weight: [1.20, 4.50], value: 38,  fight: 1.35, hue: 130, size: 1.25 },
  { id: 'catfish', name: 'Moon Catfish',   rarity: 2, minCast: 0.72, weight: [2.00, 7.00], value: 52,  fight: 1.55, hue: 258, size: 1.40 },
  { id: 'sturgeon',name: 'Old Sturgeon',   rarity: 3, minCast: 0.84, weight: [4.00, 12.0], value: 85,  fight: 1.90, hue: 190, size: 1.65 },
  { id: 'koi',     name: 'Golden Koi',     rarity: 4, minCast: 0.93, weight: [1.00, 3.00], value: 220, fight: 2.20, hue: 46,  size: 1.10 },
];

// The tackle shop. Each item has three tiers; buying raises the tier and
// the effect reads straight off the tier count in world.js.
export const SHOP = [
  { id: 'rod',  name: 'Longer rod',    blurb: 'Casts fly farther; deep water opens up.',
    prices: [40, 110, 260] },
  { id: 'line', name: 'Braided line',  blurb: 'The green zone widens; snaps get rare.',
    prices: [35, 95, 230] },
  { id: 'bait', name: 'Honey bait',    blurb: 'Fish bite sooner and rarer ones nose closer.',
    prices: [30, 85, 200] },
  { id: 'reel', name: 'Smooth reel',   blurb: 'Reeling fills faster, escapes get slower.',
    prices: [45, 120, 280] },
];

// Tuning for one cast of the whole loop. Level (every 4 catches) squeezes
// the forgiving numbers; shop tiers push back the other way.
export const TUNING = {
  powerSweepSeconds: 1.15,   // needle end to end while aiming a cast
  biteWait: [1.6, 4.2],      // seconds until a fish commits, before bait
  strikeWindow: 0.85,        // seconds to react once the bobber plunges
  reelSeconds: 3.4,          // clean reeling needed to land a fish
  tensionRise: 0.85,         // needle climb per second while holding
  tensionFall: 0.70,         // needle sink per second while released
  zoneHalfWidth: 0.16,       // green zone half-width on the 0..1 meter
  comboCap: 5,               // consecutive catches multiply score, to x5
  catchesPerLevel: 4,
};

// A tiny seeded RNG so ?seed=N replays the same lake — screenshots and
// smoke tests lean on it, and players can share a lucky seed.
export function makeRng(seed) {
  let s = (seed >>> 0) || 221;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function pickWeighted(rng, items, weightOf) {
  let total = 0;
  for (const item of items) total += weightOf(item);
  let roll = rng() * total;
  for (const item of items) {
    roll -= weightOf(item);
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}
