// render.js — paints the lake at golden hour on a 2D canvas.
// Pure presentation: it reads a World and draws it. Sky, sun glitter,
// dock, angler, bending rod, line, bobber, the fish under the surface,
// splash rings and drifting birds — all shapes, no image files.

const W = 1180, H = 560;
const HORIZON = 300;              // where sky meets water
const DOCK_X = 150, DOCK_Y = 392; // end of the dock planks
const HAND = { x: 196, y: 318 };  // where the rod is held

function lerp(a, b, t) { return a + (b - a) * t; }

export function bobberPoint(world) {
  // Bobber sits on the water surface; while reeling it drags toward shore.
  const pull = world.phase === 'reeling' ? world.reelProgress * 0.45 : 0;
  const x = lerp(320, W - 70, Math.max(0.05, world.bobberX - pull));
  const bob = Math.sin(world.time * 2.2) * 3;
  const plunge = world.phase === 'bite' ? 13 : 0;
  return { x, y: HORIZON + 74 + bob + plunge };
}

function sky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, '#3b2a52');
  g.addColorStop(0.45, '#9c4a63');
  g.addColorStop(0.8, '#e8862e');
  g.addColorStop(1, '#ffc95e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON);

  // The sun, low and fat, with a halo.
  const sx = W * 0.68, sy = HORIZON - 46;
  const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 190);
  halo.addColorStop(0, 'rgba(255,214,120,.85)');
  halo.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(sx, sy, 44, 0, Math.PI * 2); ctx.fill();

  // Layered hills, far ridge paler than the near one.
  ridge(ctx, HORIZON - 64, 26, '#6b3a5e', 0.9);
  ridge(ctx, HORIZON - 26, 34, '#47284a', 2.4);

  // Birds heading home, simple two-stroke wings that flap.
  ctx.strokeStyle = 'rgba(43,26,40,.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = ((t * 14 + i * 230) % (W + 120)) - 60;
    const by = 66 + i * 22 + Math.sin(t + i) * 5;
    const flap = Math.sin(t * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function ridge(ctx, baseY, amp, colour, phase) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= W; x += 24) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + phase)) * amp
                    - Math.sin(x * 0.011 + phase * 2) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, HORIZON);
  ctx.closePath();
  ctx.fill();
}

function water(ctx, t) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, '#e89a4a');
  g.addColorStop(0.25, '#b45a4e');
  g.addColorStop(0.65, '#4a3a63');
  g.addColorStop(1, '#2c2748');
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Sun glitter: short bright dashes under the sun, jittering with time.
  ctx.fillStyle = 'rgba(255,220,140,.75)';
  for (let i = 0; i < 90; i++) {
    const row = i / 90;
    const y = HORIZON + 8 + row * (H - HORIZON - 20);
    const spread = 26 + row * 190;
    const x = W * 0.68 + Math.sin(i * 37.7 + Math.floor(t * 3)) * spread;
    const len = 8 + row * 34;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(i * 3.3 + t * 2));
    ctx.fillRect(x - len / 2, y, len, 2.4);
  }
  ctx.globalAlpha = 1;

  // Gentle wave lines across the whole lake.
  ctx.strokeStyle = 'rgba(255,235,200,.16)';
  ctx.lineWidth = 1.6;
  for (let r = 0; r < 7; r++) {
    const y = HORIZON + 26 + r * 34;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.02 + t * 1.6 + r) * 2.4;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function reeds(ctx, t) {
  // Cattails framing both edges of the scene.
  for (const side of [0, 1]) {
    for (let i = 0; i < 16; i++) {
      const baseX = side ? W - 8 - i * 7 : 8 + i * 7;
      const hgt = 96 + ((i * 53) % 70);
      const sway = Math.sin(t * 1.3 + i) * 5;
      ctx.strokeStyle = i % 3 ? '#2f4a34' : '#3d5c3a';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(baseX, H);
      ctx.quadraticCurveTo(baseX + sway * 0.4, H - hgt * 0.6, baseX + sway, H - hgt);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = '#6b4423';
        ctx.beginPath();
        ctx.ellipse(baseX + sway, H - hgt + 12, 4.6, 15, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function dockAndAngler(ctx, world) {
  // Planks and posts.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(0, DOCK_Y, DOCK_X + 66, 13);
  ctx.fillStyle = '#6e472a';
  for (let x = 6; x < DOCK_X + 60; x += 34) ctx.fillRect(x, DOCK_Y, 27, 5);
  ctx.fillStyle = '#46301e';
  for (const px of [26, 118, 196]) ctx.fillRect(px, DOCK_Y + 10, 13, 74);
  // Creel basket beside the angler; fish tails peek out as it fills.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(96, DOCK_Y - 2); ctx.lineTo(104, DOCK_Y - 30);
  ctx.lineTo(140, DOCK_Y - 30); ctx.lineTo(148, DOCK_Y - 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e451f'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(100 + i * 3, DOCK_Y - 9 - i * 8);
    ctx.lineTo(144 - i * 3, DOCK_Y - 9 - i * 8);
    ctx.stroke();
  }
  const tails = Math.min(4, world.creel.length);
  for (let i = 0; i < tails; i++) {
    ctx.fillStyle = `hsl(${world.creel[i].species.hue} 65% 55%)`;
    const tx = 110 + i * 9, ty = DOCK_Y - 32;
    ctx.beginPath();
    ctx.moveTo(tx, ty); ctx.lineTo(tx - 6, ty - 13); ctx.lineTo(tx + 7, ty - 12);
    ctx.closePath(); ctx.fill();
  }

  // The angler: hat, head, coat, legs — a patient silhouette.
  const breathe = Math.sin(world.time * 1.8) * 1.6;
  ctx.fillStyle = '#33415e';
  ctx.fillRect(168, DOCK_Y - 52, 15, 52);          // legs
  ctx.fillRect(187, DOCK_Y - 52, 15, 52);
  ctx.fillStyle = '#7a3b2e';
  ctx.beginPath();                                  // coat
  ctx.moveTo(160, DOCK_Y - 48);
  ctx.quadraticCurveTo(158, DOCK_Y - 104 + breathe, 182, DOCK_Y - 108 + breathe);
  ctx.quadraticCurveTo(208, DOCK_Y - 104 + breathe, 206, DOCK_Y - 48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b48a';                        // head
  ctx.beginPath(); ctx.arc(183, DOCK_Y - 122 + breathe, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c98f2e';                        // straw hat
  ctx.beginPath(); ctx.ellipse(183, DOCK_Y - 132 + breathe, 27, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(183, DOCK_Y - 140 + breathe, 15, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
  // Arm reaching to the rod handle.
  ctx.strokeStyle = '#7a3b2e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(196, DOCK_Y - 96 + breathe);
  ctx.lineTo(HAND.x + 14, HAND.y + 8);
  ctx.stroke();
}

function rodAndLine(ctx, world) {
  const bob = bobberPoint(world);
  const casting = world.phase === 'aiming';
  const bend = world.phase === 'reeling'
    ? 26 + world.tension * 60
    : world.phase === 'bite' ? 34 : casting ? world.power * 30 : 8;
  const tip = {
    x: HAND.x + 178 - bend * 0.55,
    y: HAND.y - 118 + bend * 0.8 + (casting ? Math.sin(world.time * 9) * 3 : 0),
  };
  // Rod: a quadratic curve that bows toward the fish under load.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(HAND.x - 22, HAND.y + 16);
  ctx.quadraticCurveTo(HAND.x + 96, HAND.y - 92 + bend * 0.35, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(HAND.x - 22, HAND.y + 16);
  ctx.lineTo(HAND.x + 12, HAND.y - 6);
  ctx.stroke();

  if (world.phase === 'idle' || world.phase === 'aiming') return;
  // Line from tip to bobber, sagging when slack, taut when reeling.
  const sag = world.phase === 'reeling' ? 6 : 42;
  ctx.strokeStyle = 'rgba(255,250,235,.85)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + bob.x) / 2, Math.max(tip.y, bob.y) + sag, bob.x, bob.y);
  ctx.stroke();
  // Bobber: red over white.
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath(); ctx.arc(bob.x, bob.y, 8, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.beginPath(); ctx.arc(bob.x, bob.y, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(bob.x - 1.4, bob.y - 15, 2.8, 8);
  if (world.phase === 'bite') {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', bob.x, bob.y - 34 + Math.sin(world.time * 14) * 4);
  }
}

function fishShape(ctx, x, y, size, hue, flip, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -size : size, size);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = `hsl(${hue} 70% 52%)`;
  ctx.beginPath();                                   // body
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-8, -17, 24, -6);
  ctx.quadraticCurveTo(38, 0, 24, 7);
  ctx.quadraticCurveTo(-8, 17, -34, 0);
  ctx.fill();
  ctx.beginPath();                                   // tail
  ctx.moveTo(-30, 0); ctx.lineTo(-50, -15); ctx.lineTo(-47, 0); ctx.lineTo(-50, 15);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = `hsl(${hue} 75% 66%)`;             // belly shine
  ctx.beginPath();
  ctx.ellipse(2, 5, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';                            // eye
  ctx.beginPath(); ctx.arc(24, -3, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(25.4, -3, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function underwater(ctx, world) {
  const t = world.time;
  // Ambient fish drifting in the warm dark.
  for (let i = 0; i < 4; i++) {
    const speed = 16 + i * 7;
    const x = ((t * speed + i * 340) % (W + 220)) - 110;
    const y = HORIZON + 120 + i * 36 + Math.sin(t * 1.4 + i * 2) * 9;
    fishShape(ctx, x, y, 0.62 + i * 0.13, 24 + i * 46, false, 0.34);
  }
  // The fish that matters: circling the bobber while waiting, thrashing
  // on the line while reeling.
  if (world.phase === 'waiting') {
    const bob = bobberPoint(world);
    const a = t * 1.7;
    fishShape(ctx, bob.x + Math.cos(a) * 58, bob.y + 44 + Math.sin(a * 2) * 8,
      0.8, 36, Math.sin(a) > 0, 0.55);
  }
  if ((world.phase === 'bite' || world.phase === 'reeling') && world.fish) {
    const bob = bobberPoint(world);
    const thrash = Math.sin(t * 11) * (world.phase === 'reeling' ? 13 : 5);
    fishShape(ctx, bob.x - 16, bob.y + 40 + thrash * 0.4,
      world.fish.species.size, world.fish.species.hue, true, 0.92);
  }
  // Splash rings where things broke the surface.
  for (const s of world.splashes) {
    const x = lerp(320, W - 70, s.x);
    const y = HORIZON + 74;
    ctx.strokeStyle = `rgba(255,240,210,${0.75 * (1 - s.age / 1.6)})`;
    ctx.lineWidth = 2.2;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.ellipse(x, y, 12 + s.age * 52 + r * 15, 4 + s.age * 13 + r * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function drawLake(canvas, world) {
  const ctx = canvas.getContext('2d');
  sky(ctx, world.time);
  water(ctx, world.time);
  underwater(ctx, world);
  dockAndAngler(ctx, world);
  rodAndLine(ctx, world);
  reeds(ctx, world.time);
}
