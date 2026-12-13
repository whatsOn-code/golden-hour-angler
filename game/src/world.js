// world.js — the rules of the lake, with no drawing in sight.
// A World walks one cast through its phases:
//   idle -> aiming -> waiting -> bite -> reeling -> idle (caught or lost)
// main.js feeds it button presses and frame ticks; render.js only reads.

import { SPECIES, SHOP, TUNING, makeRng, pickWeighted } from './config.js';

export class World {
  constructor(seed = 221) {
    this.rng = makeRng(seed);
    this.day = 1;
    this.coins = 0;
    this.score = 0;
    this.combo = 0;
    this.bestCast = 0;
    this.gear = { rod: 0, line: 0, bait: 0, reel: 0 };
    this.resetDay();
  }

  resetDay() {
    this.phase = 'idle';
    this.catchesToday = 0;
    this.creel = [];            // fish in the basket, unsold
    this.log = [];              // newest first, for the catch log card
    this.speciesStats = new Map(SPECIES.map(s => [s.id, { count: 0, best: 0 }]));
    this.power = 0;             // cast needle, 0..1
    this.powerDir = 1;
    this.castPower = 0;         // locked-in cast strength
    this.bobberX = 0;           // 0..1 across the water, for the renderer
    this.waitLeft = 0;
    this.strikeLeft = 0;
    this.fish = null;           // the one on the line: {species, weightKg}
    this.tension = 0.5;
    this.reelProgress = 0;
    this.holding = false;
    this.splashes = [];         // {x, age} rings the renderer draws
    this.message = null;        // {title, sub, until} banner text
    this.time = 0;
  }

  get level() {
    return 1 + Math.floor(this.totalCatches() / TUNING.catchesPerLevel);
  }

  totalCatches() {
    let n = 0;
    for (const s of this.speciesStats.values()) n += s.count;
    return n;
  }

  creelValue() {
    return this.creel.reduce((sum, f) => sum + f.coins, 0);
  }

  // --- derived difficulty, level squeezes, gear loosens -----------------
  powerSweep() {
    return TUNING.powerSweepSeconds / (1 + 0.07 * (this.level - 1));
  }
  strikeWindow() {
    return Math.max(0.42, TUNING.strikeWindow - 0.045 * (this.level - 1));
  }
  zoneHalfWidth() {
    const base = TUNING.zoneHalfWidth + 0.035 * this.gear.line;
    return Math.max(0.075, base - 0.011 * (this.level - 1));
  }
  castReach() {
    return 1 + 0.13 * this.gear.rod;   // multiplies locked power
  }

  say(title, sub = '', seconds = 1.6) {
    this.message = { title, sub, until: this.time + seconds };
  }

  // --- the one button ----------------------------------------------------
  press() {
    if (this.phase === 'idle') {
      this.phase = 'aiming';
      this.power = 0;
      this.powerDir = 1;
    } else if (this.phase === 'aiming') {
      this.castPower = Math.min(1, this.power * this.castReach());
      this.bestCast = Math.max(this.bestCast, this.castPower);
      this.bobberX = 0.18 + 0.78 * this.castPower;
      this.phase = 'waiting';
      const [lo, hi] = TUNING.biteWait;
      const baitSpeed = 1 - 0.16 * this.gear.bait;
      this.waitLeft = (lo + this.rng() * (hi - lo)) * baitSpeed;
      this.splash(this.bobberX);
    } else if (this.phase === 'bite') {
      this.phase = 'reeling';
      this.tension = 0.5;
      this.reelProgress = 0;
      this.say('Hooked!', `${this.fish.species.name} on the line — keep the needle green`, 1.1);
      this.splash(this.bobberX);
    } else if (this.phase === 'waiting') {
      this.loseFish('Too soon!', 'You struck at shadows. Wait for the plunge.');
    }
  }

  setHolding(held) {
    this.holding = held;
  }

  splash(x) {
    this.splashes.push({ x, age: 0 });
    if (this.splashes.length > 14) this.splashes.shift();
  }

  chooseFish() {
    const reachable = SPECIES.filter(s => this.castPower >= s.minCast - 0.05 * this.gear.bait);
    const pool = reachable.length ? reachable : [SPECIES[0]];
    const species = pickWeighted(this.rng, pool, s =>
      Math.pow(0.55, s.rarity) * (1 + 0.35 * this.gear.bait * s.rarity));
    const [lo, hi] = species.weight;
    const weightKg = lo + Math.pow(this.rng(), 1.6) * (hi - lo);
    return { species, weightKg };
  }

  landFish() {
    const { species, weightKg } = this.fish;
    const coins = Math.max(1, Math.round(weightKg * species.value));
    this.combo = Math.min(TUNING.comboCap, this.combo + 1);
    const points = coins * this.combo;
    this.score += points;
    this.catchesToday += 1;
    this.creel.push({ species, weightKg, coins });
    const stats = this.speciesStats.get(species.id);
    stats.count += 1;
    stats.best = Math.max(stats.best, weightKg);
    this.log.unshift({ species, weightKg, coins, points });
    this.say(`🎉 ${species.name}!`,
      `${weightKg.toFixed(2)} kg · worth ${coins} coins · +${points} pts (combo x${this.combo})`, 2.2);
    this.fish = null;
    this.phase = 'idle';
  }

  loseFish(title, sub) {
    this.combo = 0;
    this.say(title, sub, 1.8);
    this.fish = null;
    this.phase = 'idle';
  }

  // --- shop & dusk --------------------------------------------------------
  priceOf(item) {
    const tier = this.gear[item.id];
    return tier >= item.prices.length ? null : item.prices[tier];
  }

  buy(itemId) {
    const item = SHOP.find(i => i.id === itemId);
    const price = item && this.priceOf(item);
    if (price === null || price === undefined || this.coins < price) return false;
    this.coins -= price;
    this.gear[itemId] += 1;
    this.say(`🛖 ${item.name} Mk ${this.gear[itemId]}`, item.blurb, 1.8);
    return true;
  }

  sellAtDusk() {
    const earned = this.creelValue();
    this.coins += earned;
    const caught = this.catchesToday;
    this.day += 1;
    const keep = {
      day: this.day, coins: this.coins, score: this.score,
      gear: this.gear, bestCast: this.bestCast,
    };
    const stats = this.speciesStats;
    this.resetDay();
    Object.assign(this, keep);
    this.speciesStats = stats;   // the log remembers every species, all days
    this.say('🌇 Dusk settles',
      caught ? `Sold ${caught} fish for ${earned} coins. Day ${this.day} dawns gold.`
             : `An empty creel. Day ${this.day} dawns gold anyway.`, 2.4);
    return earned;
  }

  // --- frame tick ---------------------------------------------------------
  tick(dt) {
    this.time += dt;
    for (const s of this.splashes) s.age += dt;
    this.splashes = this.splashes.filter(s => s.age < 1.6);
    if (this.message && this.time > this.message.until) this.message = null;

    if (this.phase === 'aiming') {
      this.power += this.powerDir * dt / this.powerSweep();
      if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
      if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
    } else if (this.phase === 'waiting') {
      this.waitLeft -= dt;
      if (this.waitLeft <= 0) {
        this.fish = this.chooseFish();
        this.phase = 'bite';
        this.strikeLeft = this.strikeWindow();
        this.splash(this.bobberX);
      }
    } else if (this.phase === 'bite') {
      this.strikeLeft -= dt;
      if (this.strikeLeft <= 0) {
        this.loseFish('It spat the hook…', 'Strike the instant the bobber plunges.');
      }
    } else if (this.phase === 'reeling') {
      const fight = this.fish.species.fight * (1 + 0.06 * (this.level - 1));
      const wobble = Math.sin(this.time * 3.1) * 0.22 * fight;
      const drift = this.holding ? TUNING.tensionRise : -TUNING.tensionFall;
      this.tension += (drift + wobble) * dt;
      const half = this.zoneHalfWidth();
      const inZone = Math.abs(this.tension - 0.5) <= half;
      const reelRate = (1 + 0.22 * this.gear.reel) / TUNING.reelSeconds;
      if (inZone) {
        this.reelProgress += reelRate * dt;
      } else {
        this.reelProgress -= reelRate * 0.45 * dt / (1 + 0.3 * this.gear.reel);
      }
      this.reelProgress = Math.max(0, this.reelProgress);
      if (this.tension >= 1) {
        this.loseFish('💥 The line snapped!', 'Ease off before the needle kisses the red.');
      } else if (this.tension <= 0) {
        this.loseFish('It shook free…', 'Keep some tension on, always.');
      } else if (this.reelProgress >= 1) {
        this.landFish();
      }
    }
  }
}
