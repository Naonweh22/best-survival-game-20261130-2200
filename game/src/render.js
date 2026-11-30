// Painting: the clearing, its trees and fires and wolves, the night that falls over it, and
// the HUD in the same art. The camera follows the player and shows a 720-unit-tall slice of
// the world, as wide as the window asks for.

import { FIELD, FONT, PALETTE, PLAYER, VIEW_HEIGHT } from './config.js';
import { daylight, phaseName } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Deterministic hash of a grid cell, so the grass tufts never move between runs. */
function cellHash(cx, cy) {
  let h = (cx * 374761393 + cy * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let camX = FIELD.width / 2;
  let camY = FIELD.height / 2;
  let scale = 1;

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function updateCamera(state) {
    resize();
    scale = canvas.height / VIEW_HEIGHT;
    const viewW = canvas.width / scale;
    const viewH = VIEW_HEIGHT;
    const px = state.player ? state.player.x : FIELD.width / 2;
    const py = state.player ? state.player.y : FIELD.height / 2;
    camX = Math.min(Math.max(px, viewW / 2), FIELD.width - viewW / 2);
    camY = Math.min(Math.max(py, viewH / 2), FIELD.height - viewH / 2);
    if (viewW >= FIELD.width) camX = FIELD.width / 2;
    if (viewH >= FIELD.height) camY = FIELD.height / 2;
  }

  /** Screen pixels to world units, for mouse clicks. Null when there is no player yet. */
  function toWorld(sx, sy) {
    if (!canvas.width) return null;
    return { x: camX - canvas.width / scale / 2 + sx / scale, y: camY - VIEW_HEIGHT / 2 + sy / scale };
  }

  function drawGround() {
    ctx.fillStyle = '#243d1e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const left = camX - canvas.width / scale / 2;
    const top = camY - VIEW_HEIGHT / 2;
    const right = left + canvas.width / scale;
    const bottom = top + VIEW_HEIGHT;
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(left, top, right - left, bottom - top);
    // Grass tufts and pale patches, one per 90-unit cell, placed by the cell hash.
    const cell = 90;
    const x0 = Math.max(0, Math.floor(left / cell));
    const x1 = Math.min(Math.ceil(FIELD.width / cell), Math.ceil(right / cell));
    const y0 = Math.max(0, Math.floor(top / cell));
    const y1 = Math.min(Math.ceil(FIELD.height / cell), Math.ceil(bottom / cell));
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) {
        const h1 = cellHash(cx, cy);
        const h2 = cellHash(cx + 31, cy + 17);
        if (h1 < 0.35) {
          ctx.fillStyle = h1 < 0.17 ? PALETTE.grassDark : PALETTE.grassLight;
          ctx.beginPath();
          ctx.ellipse(cx * cell + 20 + h2 * 50, cy * cell + 20 + h1 * 50, 26 + h2 * 22, 14 + h1 * 12, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (h2 > 0.82) {
          ctx.strokeStyle = 'rgba(38, 84, 32, 0.7)';
          ctx.lineWidth = 2;
          const bx = cx * cell + 30 + h1 * 30;
          const by = cy * cell + 30 + h2 * 30;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx - 5, by - 12);
          ctx.moveTo(bx + 6, by);
          ctx.lineTo(bx + 8, by - 13);
          ctx.moveTo(bx + 12, by);
          ctx.lineTo(bx + 16, by - 10);
          ctx.stroke();
        }
      }
    }
    // The clearing's edge: dark forest hems the field in.
    ctx.strokeStyle = '#1d3018';
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTree(res) {
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(res.x - 6, res.y - 8, 12, 22);
    ctx.fillStyle = res.hp < 3 ? PALETTE.treeDark : PALETTE.tree;
    ctx.beginPath();
    ctx.arc(res.x, res.y - 26, 30, 0, Math.PI * 2);
    ctx.arc(res.x - 20, res.y - 8, 20, 0, Math.PI * 2);
    ctx.arc(res.x + 20, res.y - 8, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.arc(res.x - 12, res.y - 34, 12, 0, Math.PI * 2);
    ctx.fill();
    if (res.hp < 3) {
      ctx.strokeStyle = '#f4ead2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(res.x - 18, res.y - 30);
      ctx.lineTo(res.x - 6, res.y - 14);
      ctx.moveTo(res.x - 8, res.y - 32);
      ctx.lineTo(res.x + 2, res.y - 16);
      ctx.stroke();
    }
  }

  function drawRock(res) {
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(res.x - 26, res.y + 12);
    ctx.lineTo(res.x - 18, res.y - 16);
    ctx.lineTo(res.x + 6, res.y - 24);
    ctx.lineTo(res.x + 26, res.y - 4);
    ctx.lineTo(res.x + 18, res.y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(res.x - 20, res.y + 8);
    ctx.lineTo(res.x - 14, res.y - 12);
    ctx.lineTo(res.x + 4, res.y - 18);
    ctx.lineTo(res.x + 18, res.y - 2);
    ctx.lineTo(res.x + 12, res.y + 10);
    ctx.closePath();
    ctx.fill();
    if (res.hp < 3) {
      ctx.strokeStyle = '#2c2c30';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(res.x - 8, res.y - 14);
      ctx.lineTo(res.x + 2, res.y + 2);
      ctx.moveTo(res.x + 10, res.y - 10);
      ctx.lineTo(res.x + 4, res.y + 6);
      ctx.stroke();
    }
  }

  function drawBush(res) {
    ctx.fillStyle = PALETTE.bush;
    ctx.beginPath();
    ctx.arc(res.x - 14, res.y, 16, 0, Math.PI * 2);
    ctx.arc(res.x + 14, res.y, 16, 0, Math.PI * 2);
    ctx.arc(res.x, res.y - 12, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.berry;
    const berries = [[-14, -4], [4, -16], [16, 2], [-2, 6]];
    for (const [bx, by] of berries) {
      ctx.beginPath();
      ctx.arc(res.x + bx, res.y + by, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCampfire(fire, elapsed) {
    ctx.fillStyle = '#7a7f8c';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fire.x + Math.cos(a) * 22, fire.y + Math.sin(a) * 16, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5d3d1e';
    ctx.fillRect(fire.x - 18, fire.y - 4, 36, 6);
    ctx.fillRect(fire.x - 16, fire.y + 2, 32, 6);
    const flick = Math.sin(elapsed * 9 + fire.x) * 0.5 + Math.sin(elapsed * 23 + fire.y) * 0.5;
    const flameH = 30 + flick * 5;
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.moveTo(fire.x - 13, fire.y);
    ctx.quadraticCurveTo(fire.x - 10, fire.y - flameH, fire.x, fire.y - flameH - 8);
    ctx.quadraticCurveTo(fire.x + 10, fire.y - flameH, fire.x + 13, fire.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.moveTo(fire.x - 7, fire.y);
    ctx.quadraticCurveTo(fire.x - 5, fire.y - flameH * 0.55, fire.x, fire.y - flameH * 0.6);
    ctx.quadraticCurveTo(fire.x + 5, fire.y - flameH * 0.55, fire.x + 7, fire.y);
    ctx.closePath();
    ctx.fill();
  }

  function drawWall(wall) {
    ctx.fillStyle = PALETTE.wallDark;
    ctx.fillRect(wall.x - 26, wall.y - 18, 52, 36);
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(wall.x - 22, wall.y - 14, 44, 28);
    ctx.strokeStyle = PALETTE.wallDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wall.x - 22, wall.y - 2);
    ctx.lineTo(wall.x + 22, wall.y - 2);
    ctx.moveTo(wall.x - 7, wall.y - 14);
    ctx.lineTo(wall.x - 7, wall.y + 14);
    ctx.moveTo(wall.x + 8, wall.y - 14);
    ctx.lineTo(wall.x + 8, wall.y + 14);
    ctx.stroke();
  }

  function drawWolf(wolf, elapsed) {
    const bob = Math.sin(elapsed * 10 + wolf.x) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(wolf.x, wolf.y + 14, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath();
    ctx.moveTo(wolf.x - 24, wolf.y + 2);
    ctx.lineTo(wolf.x - 34, wolf.y - 6 + bob);
    ctx.lineTo(wolf.x - 20, wolf.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wolf;
    ctx.beginPath();
    ctx.ellipse(wolf.x, wolf.y + bob, 26, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wolf.x + 20, wolf.y - 8 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wolf.x + 12, wolf.y - 18 + bob);
    ctx.lineTo(wolf.x + 16, wolf.y - 28 + bob);
    ctx.lineTo(wolf.x + 21, wolf.y - 18 + bob);
    ctx.moveTo(wolf.x + 24, wolf.y - 18 + bob);
    ctx.lineTo(wolf.x + 28, wolf.y - 28 + bob);
    ctx.lineTo(wolf.x + 32, wolf.y - 18 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath();
    ctx.moveTo(wolf.x + 30, wolf.y - 6 + bob);
    ctx.lineTo(wolf.x + 38, wolf.y - 2 + bob);
    ctx.lineTo(wolf.x + 30, wolf.y + 2 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath();
    ctx.arc(wolf.x + 24, wolf.y - 10 + bob, 2.6, 0, Math.PI * 2);
    ctx.fill();
    if (wolf.hp < 100) {
      ctx.fillStyle = 'rgba(20,20,20,0.6)';
      ctx.fillRect(wolf.x - 20, wolf.y - 36 + bob, 40, 5);
      ctx.fillStyle = '#e5484d';
      ctx.fillRect(wolf.x - 20, wolf.y - 36 + bob, 40 * (wolf.hp / 100), 5);
    }
  }

  function drawPlayer(player, elapsed) {
    const hurt = player.hurt > 0 && Math.floor(elapsed * 12) % 2 === 0;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 16, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const swing = player.swing > 0 ? 1 - player.swing / 0.32 : 0;
    if (swing > 0) {
      const angle = -1.9 + swing * 2.6;
      const ax = player.x + player.faceX * 26;
      const ay = player.y + player.faceY * 26;
      ctx.strokeStyle = '#8a6a30';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + Math.cos(angle) * 30, ay + Math.sin(angle) * 30);
      ctx.stroke();
      ctx.fillStyle = '#c8ccd4';
      ctx.beginPath();
      ctx.arc(ax + Math.cos(angle) * 34, ay + Math.sin(angle) * 34, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = hurt ? '#e5484d' : PALETTE.tunic;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c5a40';
    ctx.beginPath();
    ctx.arc(player.x, player.y + 4, PLAYER.radius - 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hurt ? '#ffb3b3' : '#f2c98a';
    ctx.beginPath();
    ctx.arc(player.x + player.faceX * 4, player.y - 6 + player.faceY * 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a2b';
    ctx.beginPath();
    ctx.arc(player.x + player.faceX * 4, player.y - 9 + player.faceY * 4, 11, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(player.x + player.faceX * 8, player.y - 7 + player.faceY * 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWorld(state) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-(camX - canvas.width / scale / 2), -(camY - VIEW_HEIGHT / 2));
    drawGround();
    const drawables = [];
    for (const res of state.resources) drawables.push({ y: res.y, fn: () => (res.kind === 'tree' ? drawTree(res) : res.kind === 'rock' ? drawRock(res) : drawBush(res)) });
    for (const wall of state.walls) drawables.push({ y: wall.y, fn: () => drawWall(wall) });
    for (const fire of state.campfires) drawables.push({ y: fire.y, fn: () => drawCampfire(fire, state.elapsed) });
    for (const wolf of state.wolves) drawables.push({ y: wolf.y, fn: () => drawWolf(wolf, state.elapsed) });
    drawables.push({ y: state.player.y, fn: () => drawPlayer(state.player, state.elapsed) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = `700 17px ${FONT}`;
    ctx.textAlign = 'center';
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawNight(state) {
    const light = daylight(state.time);
    const darkness = Math.min(0.78, (1 - light) * 0.85);
    if (darkness <= 0.02) return;
    ctx.fillStyle = `rgba(5, 9, 34, ${darkness})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lights = [];
    for (const fire of state.campfires) lights.push({ x: fire.x, y: fire.y, r: 300, a: 0.5 });
    if (state.player) {
      lights.push({ x: state.player.x, y: state.player.y, r: state.inv.torch > 0 ? 190 : 120, a: 0.28 });
    }
    for (const l of lights) {
      const sx = (l.x - (camX - canvas.width / scale / 2)) * scale;
      const sy = (l.y - (camY - VIEW_HEIGHT / 2)) * scale;
      const grad = ctx.createRadialGradient(sx, sy, 10, sx, sy, l.r * scale);
      grad.addColorStop(0, `rgba(255, 176, 80, ${l.a})`);
      grad.addColorStop(1, 'rgba(255, 176, 80, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, l.r * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function bar(x, y, w, h, frac, color, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, w, h, 5);
    ctx.fill();
    ctx.fillStyle = color;
    if (frac > 0) {
      roundRect(ctx, x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4, 4);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 ${Math.round(h * 0.62)}px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 8, y + h / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';
  }

  function drawHud(state, best) {
    const ui = Math.max(canvas.height / 720, 0.8);
    const pad = 14 * ui;
    const player = state.player;
    const panelW = 300 * ui;
    const panelH = 96 * ui;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, pad, pad, panelW, panelH, 10 * ui);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 ${19 * ui}px ${FONT}`;
    ctx.textAlign = 'left';
    const phase = phaseName(state.time);
    const clock = state.time < 0.55 ? '☀' : state.time < 0.9 ? '☾' : '☀';
    ctx.fillText(`EMBERWILD · Day ${state.day} ${clock} ${phase}`, pad + 12 * ui, pad + 22 * ui);
    bar(pad + 12 * ui, pad + 34 * ui, panelW - 24 * ui, 18 * ui, player.hp / PLAYER.maxHealth, PALETTE.health, `HP ${Math.ceil(player.hp)}`);
    bar(pad + 12 * ui, pad + 58 * ui, panelW - 24 * ui, 18 * ui, player.hunger / PLAYER.maxHunger, PALETTE.hunger, `Hunger ${Math.ceil(player.hunger)}`);

    // Top right: the run's tally.
    ctx.textAlign = 'right';
    ctx.font = `700 ${15 * ui}px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    const tally = `Wood ${state.score.wood} · Stone ${state.score.stone} · Berries ${state.score.berry}`;
    ctx.fillText(tally, canvas.width - pad, pad + 18 * ui);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Wolves driven off ${state.score.wolves} · Built ${state.score.built} · Nights ${state.survived}`, canvas.width - pad, pad + 40 * ui);
    if (best > 0) ctx.fillText(`Best: ${best} night${best === 1 ? '' : 's'}`, canvas.width - pad, pad + 62 * ui);

    // Messages under the top bar.
    ctx.textAlign = 'center';
    ctx.font = `700 ${16 * ui}px ${FONT}`;
    state.messages.forEach((m, i) => {
      ctx.globalAlpha = Math.min(1, m.life);
      ctx.fillStyle = PALETTE.text;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      const y = pad + panelH + 24 * ui + i * 22 * ui;
      ctx.strokeText(m.text, canvas.width / 2, y);
      ctx.fillText(m.text, canvas.width / 2, y);
    });
    ctx.globalAlpha = 1;

    // Hotbar: axe, wood, stone, berries, torch.
    const slot = 58 * ui;
    const gap = 8 * ui;
    const total = slot * 5 + gap * 4;
    let x = (canvas.width - total) / 2;
    const y = canvas.height - pad - slot;
    const slots = [
      { label: 'Axe', key: '1', count: '✕', icon: 'axe' },
      { label: 'Wood', key: '2', count: String(state.inv.wood), icon: 'wood' },
      { label: 'Stone', key: '3', count: String(state.inv.stone), icon: 'stone' },
      { label: 'Berry', key: '4', count: String(state.inv.berry), icon: 'berry' },
      { label: 'Torch', key: '5', count: String(state.inv.torch), icon: 'torch' },
    ];
    /** A tiny drawn icon, so the hotbar never depends on an emoji font. */
    function drawSlotIcon(icon, cx, cy, s) {
      ctx.save();
      ctx.translate(cx, cy);
      if (icon === 'axe') {
        ctx.strokeStyle = '#8a6a30';
        ctx.lineWidth = 3.5 * ui;
        ctx.beginPath();
        ctx.moveTo(-6 * ui, 8 * ui);
        ctx.lineTo(6 * ui, -8 * ui);
        ctx.stroke();
        ctx.fillStyle = '#c8ccd4';
        ctx.beginPath();
        ctx.arc(8 * ui, -8 * ui, 6 * ui, 0, Math.PI * 2);
        ctx.fill();
      } else if (icon === 'wood') {
        ctx.fillStyle = '#a9803e';
        ctx.fillRect(-10 * ui, -4 * ui, 20 * ui, 9 * ui);
        ctx.fillStyle = '#8a6a30';
        ctx.fillRect(-10 * ui, -4 * ui, 3 * ui, 9 * ui);
        ctx.fillRect(7 * ui, -4 * ui, 3 * ui, 9 * ui);
      } else if (icon === 'stone') {
        ctx.fillStyle = '#9a9aa2';
        ctx.beginPath();
        ctx.moveTo(-10 * ui, 7 * ui);
        ctx.lineTo(-6 * ui, -8 * ui);
        ctx.lineTo(6 * ui, -6 * ui);
        ctx.lineTo(10 * ui, 7 * ui);
        ctx.closePath();
        ctx.fill();
      } else if (icon === 'berry') {
        ctx.fillStyle = '#c23b5e';
        for (const [bx, by] of [[-6, -2], [5, -5], [0, 6]]) {
          ctx.beginPath();
          ctx.arc(bx * ui, by * ui, 4.5 * ui, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = '#8a6a30';
        ctx.lineWidth = 3 * ui;
        ctx.beginPath();
        ctx.moveTo(0, 2 * ui);
        ctx.lineTo(0, 10 * ui);
        ctx.stroke();
        ctx.fillStyle = '#ff9a2e';
        ctx.beginPath();
        ctx.moveTo(-6 * ui, 2 * ui);
        ctx.quadraticCurveTo(-4 * ui, -10 * ui, 0, -11 * ui);
        ctx.quadraticCurveTo(4 * ui, -10 * ui, 6 * ui, 2 * ui);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath();
        ctx.arc(0, -1 * ui, 2.5 * ui, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.textAlign = 'center';
    slots.forEach((s, i) => {
      const selected = player.selected === i;
      ctx.fillStyle = selected ? 'rgba(216, 192, 138, 0.92)' : PALETTE.panel;
      roundRect(ctx, x, y, slot, slot, 8 * ui);
      ctx.fill();
      ctx.strokeStyle = selected ? '#fff3c4' : PALETTE.panelEdge;
      ctx.lineWidth = selected ? 2.5 : 1.2;
      ctx.stroke();
      drawSlotIcon(s.icon, x + slot / 2, y + slot / 2 - 2 * ui, slot);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 ${12 * ui}px ${FONT}`;
      ctx.fillText(`${s.label} ${s.count}`, x + slot / 2, y + slot - 7 * ui);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `${11 * ui}px ${FONT}`;
      ctx.fillText(s.key, x + slot - 8 * ui, y + 13 * ui);
      x += slot + gap;
    });

    // Craft menu.
    if (state.craftOpen) {
      const cw = 300 * ui;
      const ch = 132 * ui;
      const cx = canvas.width - pad - cw;
      const cy = canvas.height - pad - slot - gap - ch;
      ctx.fillStyle = PALETTE.panel;
      roundRect(ctx, cx, cy, cw, ch, 10 * ui);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `800 ${16 * ui}px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText('Craft  (B to close)', cx + 12 * ui, cy + 22 * ui);
      const rows = [
        { key: '1', name: 'Campfire', cost: '5 wood · 3 stone', ok: state.inv.wood >= 5 && state.inv.stone >= 3 },
        { key: '2', name: 'Wooden wall', cost: '4 wood', ok: state.inv.wood >= 4 },
        { key: '3', name: 'Torch', cost: '2 wood · 1 berry', ok: state.inv.wood >= 2 && state.inv.berry >= 1 },
      ];
      ctx.font = `700 ${14 * ui}px ${FONT}`;
      rows.forEach((r, i) => {
        const ry = cy + 46 * ui + i * 26 * ui;
        ctx.fillStyle = r.ok ? PALETTE.text : PALETTE.muted;
        ctx.fillText(`${r.key}  ${r.name} — ${r.cost}`, cx + 12 * ui, ry);
      });
    }

    // Controls hint, bottom right.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(244, 234, 210, 0.75)';
    ctx.font = `${12 * ui}px ${FONT}`;
    ctx.fillText('WASD move · Click / E gather & fight · B craft · F eat berry · P pause', canvas.width - pad, canvas.height - pad - 4 * ui);
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(8, 12, 8, 0.72)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const ui = Math.max(canvas.height / 720, 0.8);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent ?? PALETTE.text;
    ctx.font = `800 ${54 * ui}px ${FONT}`;
    ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 66 * ui);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `${18 * ui}px ${FONT}`;
    lines.forEach((line, i) => {
      ctx.fillText(line, canvas.width / 2, canvas.height / 2 - 18 * ui + i * 28 * ui);
    });
  }

  function draw(state, screen, best) {
    updateCamera(state);
    if (screen === SCREEN_TITLE) {
      drawWorld(state);
      drawNight(state);
      overlay('EMBERWILD', [
        'Survive the clearing. Gather by day, build by dusk, hold the fire at night.',
        'WASD / Arrows — move · Click or E — chop, mine, pick, fight · B — craft · F — eat a berry',
        'Trees give wood, rocks give stone, bushes give berries. Wolves come when the sun goes down.',
        best > 0 ? `Best run: ${best} night${best === 1 ? '' : 's'} survived.` : 'How many nights can you last?',
        'Click or press Space to begin',
      ], '#ffd23e');
      return;
    }
    drawWorld(state);
    drawNight(state);
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      overlay('Paused', ['Press P or Space to keep playing.']);
    } else if (screen === SCREEN_OVER) {
      overlay('The clearing claims another…', [
        `You survived ${state.survived} night${state.survived === 1 ? '' : 's'} · gathered ${state.score.wood + state.score.stone + state.score.berry} resources`,
        `Drove off ${state.score.wolves} ${state.score.wolves === 1 ? 'wolf' : 'wolves'} · built ${state.score.built} thing${state.score.built === 1 ? '' : 's'}`,
        'Press Space to try again',
      ], '#ff9a7a');
    }
  }

  return { draw, toWorld };
}
