// main.js — wires the lake to the page: input, HUD, log, shop, banner.
// The rules live in world.js and the painting in render.js; this file is
// the glue a player actually touches.

import { SPECIES, RARITIES, SHOP } from './config.js';
import { World } from './world.js';
import { drawLake } from './render.js';

const params = new URLSearchParams(location.search);
const world = new World(Number(params.get('seed')) || 221);

const el = id => document.getElementById(id);
const canvas = el('lake');
const btnAction = el('btnAction');
const banner = el('banner');
const needle = el('needle');
const meterZone = el('meterZone');
const meterLabel = el('meterLabel');

const ACTION_TEXT = {
  idle: '🎣 Cast!',
  aiming: '💨 Let it fly!',
  waiting: '…wait for the plunge…',
  bite: '⚡ STRIKE!',
  reeling: 'Hold to reel — release to ease',
};

// --- input: one button, the canvas, Space, and hold-to-reel --------------
function press() {
  if (world.phase !== 'reeling') world.press();
  sync();
}
btnAction.addEventListener('pointerdown', e => {
  e.preventDefault();
  world.setHolding(true);
  press();
});
addEventListener('pointerup', () => world.setHolding(false));
canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  world.setHolding(true);
  press();
});
addEventListener('keydown', e => {
  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault();
    world.setHolding(true);
    press();
  }
});
addEventListener('keyup', e => {
  if (e.code === 'Space') world.setHolding(false);
});
el('btnDusk').addEventListener('click', () => { world.sellAtDusk(); sync(); });
el('btnRestart').addEventListener('click', () => {
  const keep = { coins: world.coins, score: world.score, gear: world.gear, day: world.day };
  world.resetDay();
  Object.assign(world, keep);
  world.say('🌅 A fresh morning', 'The lake is glass. Cast when ready.', 1.8);
  sync();
});

// --- DOM sync: HUD chips, meter, log table, shop shelves ------------------
function sync() {
  el('hudScore').textContent = world.score;
  el('hudCombo').textContent = world.combo > 1 ? `· combo x${world.combo}` : '';
  el('hudDay').textContent = world.day;
  el('hudLevel').textContent = world.level;
  el('hudCreel').textContent = world.creelValue();
  el('hudCoins').textContent = world.coins;
  el('shopPurse').textContent = `${world.coins} coins`;
  btnAction.textContent = ACTION_TEXT[world.phase];

  const discovered = SPECIES.filter(s => world.speciesStats.get(s.id).count > 0).length;
  el('logSummary').textContent =
    `${world.totalCatches()} caught · ${discovered}/${SPECIES.length} species`;
  el('speciesRows').innerHTML = SPECIES.map(s => {
    const st = world.speciesStats.get(s.id);
    const known = st.count > 0;
    return `<tr class="${known ? '' : 'undiscovered'}">
      <td>${known ? s.name : '???'} <span class="rarity r${s.rarity}">${RARITIES[s.rarity]}</span></td>
      <td class="num">${known ? st.count : '—'}</td>
      <td class="num">${known ? st.best.toFixed(2) + ' kg' : '—'}</td>
      <td class="num">${s.value}/kg</td></tr>`;
  }).join('');
  el('logList').innerHTML = world.log.slice(0, 5).map(f =>
    `<li><b>${f.species.name}</b> — ${f.weightKg.toFixed(2)} kg, worth ${f.coins} coins (+${f.points} pts)</li>`
  ).join('') || '<li style="opacity:.6">The creel is empty. The fish are waiting.</li>';

  el('shopRows').innerHTML = SHOP.map(item => {
    const tier = world.gear[item.id];
    const price = world.priceOf(item);
    const pips = '●'.repeat(tier) + '○'.repeat(item.prices.length - tier);
    const button = price === null
      ? '<button disabled>Maxed</button>'
      : `<button data-buy="${item.id}" ${world.coins < price ? 'disabled' : ''}>Buy · ${price}</button>`;
    return `<div class="shopRow"><div class="what">
      <b>${item.name} <span style="color:#c45f14">${pips}</span></b>
      <small>${item.blurb}</small></div>${button}</div>`;
  }).join('');
  for (const b of document.querySelectorAll('[data-buy]')) {
    b.addEventListener('click', () => { world.buy(b.dataset.buy); sync(); });
  }
}

function syncMeterAndBanner() {
  if (world.phase === 'aiming') {
    meterLabel.textContent = 'POWER — press again to let fly. Farther = deeper = rarer.';
    needle.style.left = `${world.power * 100}%`;
    meterZone.style.display = 'none';
  } else if (world.phase === 'reeling') {
    const half = world.zoneHalfWidth();
    meterLabel.textContent =
      `TENSION — hold & release, keep the needle green. Reel-in ${Math.round(world.reelProgress * 100)}%`;
    needle.style.left = `${world.tension * 100}%`;
    meterZone.style.display = 'block';
    meterZone.style.left = `${(0.5 - half) * 100}%`;
    meterZone.style.width = `${half * 200}%`;
  } else if (world.phase === 'bite') {
    meterLabel.textContent = '⚡ THE BOBBER PLUNGED — STRIKE NOW!';
    needle.style.left = '50%';
    meterZone.style.display = 'none';
  } else if (world.phase === 'waiting') {
    meterLabel.textContent = 'The bobber drifts… something is circling below.';
    needle.style.left = `${world.castPower * 100}%`;
    meterZone.style.display = 'none';
  } else {
    meterLabel.textContent = 'POWER — press Cast, press again to let fly. Farther = deeper = rarer.';
    needle.style.left = '0%';
    meterZone.style.display = 'none';
  }
  if (world.message) {
    banner.innerHTML = `${world.message.title}<span class="sub">${world.message.sub}</span>`;
    banner.classList.add('show');
  } else {
    banner.classList.remove('show');
  }
  if (btnAction.textContent !== ACTION_TEXT[world.phase]) sync();
}

// --- screenshot staging: ?shot=cast|reel|catch|log freezes a lively state -
function stageShot(mode) {
  // A believable mid-game: some coins, gear, a log with history.
  world.coins = 145;
  world.score = 612;
  world.gear = { rod: 1, line: 1, bait: 1, reel: 0 };
  const demo = [
    ['perch', 0.72], ['bream', 1.35], ['trout', 1.90],
    ['pike', 3.10], ['minnow', 0.21], ['catfish', 4.60],
  ];
  for (const [id, kg] of demo) {
    const species = SPECIES.find(s => s.id === id);
    const coins = Math.round(kg * species.value);
    world.creel.push({ species, weightKg: kg, coins });
    world.log.unshift({ species, weightKg: kg, coins, points: coins * 2 });
    const st = world.speciesStats.get(id);
    st.count += 1; st.best = Math.max(st.best, kg);
  }
  world.catchesToday = demo.length;
  world.combo = 3;
  if (mode === 'cast') {
    world.phase = 'waiting';
    world.castPower = 0.82;
    world.bobberX = 0.82;
    world.waitLeft = 99;
    world.splash(0.82);
    world.say('🎣 Cast away…', 'Deep water. Something rare circles below.', 99);
  } else if (mode === 'reel') {
    world.phase = 'reeling';
    world.castPower = 0.9;
    world.bobberX = 0.88;
    world.fish = { species: SPECIES[6], weightKg: 8.4 };
    world.tension = 0.56;
    world.reelProgress = 0.62;
    world.splash(0.88);
    world.say('Hooked!', 'Old Sturgeon on the line — keep the needle green', 99);
  } else if (mode === 'catch') {
    world.phase = 'idle';
    world.castPower = 0.95;
    world.bobberX = 0.92;
    world.say('🎉 Golden Koi!', '2.41 kg · worth 530 coins · +2650 pts (combo x5)', 99);
  } else {
    world.phase = 'idle';
    world.say('🌇 Dusk settles', 'Sold 6 fish for 388 coins. Day 2 dawns gold.', 99);
  }
  world.time = 7.3;   // a photogenic moment for birds and glitter
  sync();
  drawLake(canvas, world);
  syncMeterAndBanner();
  window.__shotReady = true;
}

const shot = params.get('shot');
if (shot) {
  stageShot(shot);
} else {
  sync();
  let last = performance.now();
  let domClock = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    world.tick(dt);
    drawLake(canvas, world);
    syncMeterAndBanner();
    domClock += dt;
    if (domClock > 0.4) { domClock = 0; sync(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
