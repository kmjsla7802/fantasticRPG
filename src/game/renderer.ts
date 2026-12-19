import {
  Enemy,
  FloatingText,
  GroundBurst,
  NpcEntity,
  OrbitShield,
  Particle,
  Pickup,
  Projectile,
  RectObstacle,
  SlashEffect,
  SpeechBubble,
  WorldProp,
} from './types';
import {
  ALTAR_POS,
  BASE_SKILLS,
  BOSS_ARENA_CENTER,
  BOSS_ARENA_RADIUS,
  BOSS_GATE_RECT,
  BUILDING_LIST,
  CAMPFIRE_POS,
  HIDDEN_SEALS,
  HUNTING_GROUNDS,
  JOB_SANCTUARIES,
  VILLAGE_CENTER,
  WORLD_HEIGHT,
  WORLD_OBSTACLES,
  WORLD_ROADS,
  WORLD_WIDTH,
} from './worldData';

const INK = '#2A241E';

export interface RenderState {
  time: number;
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  player: {
    name: string;
    level: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    facing: number;
    walkPhase: number;
    hitFlash: number;
    dashTimer: number;
    invulnTimer: number;
    squash: number;
    restBuffTimer: number;
    elixirBuffTimer: number;
    swordSwingTimer: number;
    swordSwingAngle: number;
  };
  npcs: NpcEntity[];
  nearbyNpcId: string | null;
  nearbyBuildingId: string | null;
  enemies: Enemy[];
  projectiles: Projectile[];
  slashes: SlashEffect[];
  bursts: GroundBurst[];
  orbitShield: OrbitShield | null;
  pickups: Pickup[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  speechBubbles: SpeechBubble[];
  props: WorldProp[];
  showWorldArrowTarget: { x: number; y: number; label: string; color: string } | null;
  showBossOnMap: boolean;
  bossGateOpen: boolean;
  activatedSeals: number[];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
) {
  ctx.save();

  // Base sunlit meadow background
  ctx.fillStyle = '#6C8E56';
  ctx.fillRect(0, 0, width, height);

  const offsetX = Math.round(width / 2 - state.camX + state.shakeX);
  const offsetY = Math.round(height / 2 - state.camY + state.shakeY);
  ctx.translate(offsetX, offsetY);

  // 1. World terrain zones
  drawTerrain(ctx, state.time);

  // 2. Ground props (flowers, grass tufts, bone piles)
  for (const prop of state.props) {
    if (
      prop.x < state.camX - width / 2 - 120 ||
      prop.x > state.camX + width / 2 + 120 ||
      prop.y < state.camY - height / 2 - 120 ||
      prop.y > state.camY + height / 2 + 120
    ) {
      continue;
    }
    if (prop.kind === 'tuft' || prop.kind === 'flower' || prop.kind === 'bone_pile') {
      drawGroundProp(ctx, prop, state.time);
    }
  }

  // 3. Campfire glow & fusion altar rune pad
  drawCampfireGround(ctx, state.time);
  drawFusionAltarGround(ctx, state.time);

  // 4. Enemy telegraphs (drawn on ground beneath characters for clarity)
  for (const enemy of state.enemies) {
    if (enemy.state === 'windup' && enemy.telegraphType !== 'none') {
      drawEnemyTelegraph(ctx, enemy, state.time);
    }
  }

  // 5. Ground bursts / AoE explosions
  for (const b of state.bursts) {
    const ratio = 1 - b.life / b.maxLife;
    const alpha = Math.max(0, b.life / b.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    if (b.ringOnly) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = Math.max(2, 10 * (1 - ratio));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.82, 0, Math.PI * 2);
      ctx.strokeStyle = b.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = b.color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.65, 0, Math.PI * 2);
      ctx.fillStyle = b.accent;
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Pickups (shadow + bobbing)
  for (const p of state.pickups) {
    drawPickup(ctx, p, state.time);
  }

  // 7. Y-sorted entities (obstacles, tall props, NPCs, enemies, player)
  interface Sortable {
    sortY: number;
    draw: () => void;
  }
  const sortList: Sortable[] = [];

  for (const obs of WORLD_OBSTACLES) {
    sortList.push({
      sortY: obs.y + obs.h,
      draw: () =>
        drawObstacle(
          ctx,
          obs,
          state.time,
          Boolean(obs.buildingId && state.nearbyBuildingId === obs.buildingId)
        ),
    });
  }

  // Sealed ancient stone gate guarding the hidden canyon entrance
  if (!state.bossGateOpen) {
    sortList.push({
      sortY: BOSS_GATE_RECT.y + BOSS_GATE_RECT.h,
      draw: () => drawSealedGate(ctx, state.activatedSeals.length, state.time),
    });
  }

  // 3 silent hidden ancient seal monoliths (no minimap markers)
  for (const seal of HIDDEN_SEALS) {
    const active = state.activatedSeals.includes(seal.id);
    sortList.push({
      sortY: seal.y + 20,
      draw: () => drawSealMonolith(ctx, seal.x, seal.y, active, state.time),
    });
  }

  for (const prop of state.props) {
    if (
      prop.kind === 'sign' ||
      prop.kind === 'lantern' ||
      prop.kind === 'stump' ||
      prop.kind === 'scarecrow' ||
      prop.kind === 'banner'
    ) {
      sortList.push({
        sortY: prop.y + 8,
        draw: () => drawTallProp(ctx, prop, state.time),
      });
    }
  }

  for (const npc of state.npcs) {
    sortList.push({
      sortY: npc.y + npc.radius * 0.6,
      draw: () => drawNpc(ctx, npc, state.time, state.nearbyNpcId === npc.id),
    });
  }

  for (const enemy of state.enemies) {
    sortList.push({
      sortY: enemy.y + enemy.radius * 0.65,
      draw: () => drawEnemy(ctx, enemy, state.time),
    });
  }

  sortList.push({
    sortY: state.player.y + state.player.radius * 0.65,
    draw: () => drawPlayer(ctx, state.player, state.time),
  });

  // Campfire logs + flames
  sortList.push({
    sortY: CAMPFIRE_POS.y + 12,
    draw: () => drawCampfireFlame(ctx, state.time),
  });

  sortList.sort((a, b) => a.sortY - b.sortY);
  for (const item of sortList) {
    item.draw();
  }

  // 8. Orbit shield around player
  if (state.orbitShield) {
    const sh = state.orbitShield;
    const count = 3;
    for (let i = 0; i < count; i++) {
      const a = sh.angle + (i * Math.PI * 2) / count;
      const sx = state.player.x + Math.cos(a) * sh.radius;
      const sy = state.player.y + Math.sin(a) * sh.radius;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fillStyle = sh.fiery ? '#E66B22' : '#3374B8';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -1, 7, 0, Math.PI * 2);
      ctx.fillStyle = sh.fiery ? '#FFE08A' : '#C4E4FF';
      ctx.fill();
      ctx.restore();
    }
  }

  // 9. Slash arcs
  for (const s of state.slashes) {
    drawSlashEffect(ctx, s);
  }

  // 10. Projectiles
  for (const proj of state.projectiles) {
    drawProjectile(ctx, proj, state.time);
  }

  // 11. Particles
  for (const pt of state.particles) {
    if (!pt.active) continue;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
    ctx.fill();
    if (pt.size >= 4) {
      ctx.stroke();
    }
    ctx.restore();
  }

  // 12. Speech bubbles above NPCs & hero
  for (const bubble of state.speechBubbles) {
    let bx = state.player.x;
    let by = state.player.y - 52;
    if (bubble.entityId !== 'player') {
      const npc = state.npcs.find((n) => n.id === bubble.entityId);
      if (npc) {
        bx = npc.x;
        by = npc.y - 58;
      }
    }
    drawSpeechBubble(ctx, bx, by, bubble.text, bubble.life / bubble.maxLife);
  }

  // 13. Floating comic damage / EXP / gag texts
  for (const ft of state.floatingTexts) {
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${ft.size}px "Bagel Fat One", "Jua", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (ft.stroke !== false) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK;
      ctx.strokeText(ft.text, ft.x, ft.y);
    }
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  // 14. Screen-edge directional quest pointer (never blocks center playfield)
  if (state.showWorldArrowTarget) {
    const target = state.showWorldArrowTarget;
    const dx = target.x - state.camX;
    const dy = target.y - state.camY;
    const halfW = width / 2 - 70;
    const halfH = height / 2 - 90;
    if (Math.abs(dx) > halfW || Math.abs(dy) > halfH) {
      const angle = Math.atan2(dy, dx);
      const padX = Math.max(-halfW, Math.min(halfW, Math.cos(angle) * (Math.min(width, height) * 0.42)));
      const padY = Math.max(-halfH, Math.min(halfH, Math.sin(angle) * (Math.min(width, height) * 0.36)));
      const px = width / 2 + padX;
      const py = height / 2 + padY;
      ctx.save();
      ctx.translate(px, py);
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = target.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.font = '700 12px "Jua", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = INK;
      ctx.strokeText(target.label, 0, 22);
      ctx.fillStyle = '#F4ECD8';
      ctx.fillText(target.label, 0, 22);
      ctx.restore();
    }
  }

  // 15. Clean parchment-framed continent minimap (bottom-right)
  drawMinimap(ctx, width, height, state);
}

function drawMinimap(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
) {
  const mw = 216;
  const mh = 156;
  const mx = width - mw - 14;
  const my = height - mh - 14;
  if (mx < 220 || my < 140) return;

  const sx = mw / WORLD_WIDTH;
  const sy = mh / WORLD_HEIGHT;

  ctx.save();
  // Frame shadow
  ctx.fillStyle = 'rgba(26, 20, 14, 0.35)';
  drawRoundedRect(ctx, mx + 2, my + 3, mw, mh, 10);
  ctx.fill();

  // Parchment outer border
  ctx.fillStyle = '#F4ECD8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  drawRoundedRect(ctx, mx, my, mw, mh, 10);
  ctx.fill();
  ctx.stroke();

  // Clip inner map
  ctx.save();
  drawRoundedRect(ctx, mx + 4, my + 4, mw - 8, mh - 8, 7);
  ctx.clip();

  // Base meadow
  ctx.fillStyle = '#6A8D55';
  ctx.fillRect(mx, my, mw, mh);

  // Biome washes aligned with the expanded 9000×6600 continent
  ctx.fillStyle = '#527347';
  ctx.fillRect(mx, my + mh * 0.72, mw * 0.72, mh * 0.28);
  ctx.fillStyle = '#6C7582';
  ctx.fillRect(mx + mw * 0.72, my + mh * 0.14, mw * 0.28, mh * 0.36);
  ctx.fillStyle = '#6D3F31';
  ctx.fillRect(mx + mw * 0.72, my + mh * 0.48, mw * 0.28, mh * 0.24);

  // Main road network across the continent (synced with WORLD_ROADS)
  ctx.strokeStyle = '#C7A777';
  ctx.lineWidth = 1.8;
  const vx = mx + VILLAGE_CENTER.x * sx;
  const vy = my + VILLAGE_CENTER.y * sy;
  ctx.beginPath();
  for (const r of WORLD_ROADS) {
    ctx.moveTo(mx + r.x1 * sx, my + r.y1 * sy);
    ctx.lineTo(mx + r.x2 * sx, my + r.y2 * sy);
  }
  ctx.stroke();

  // 6 Hunting Ground clearly outlined zones + tiny level badges on minimap
  for (const hg of HUNTING_GROUNDS) {
    const hx = mx + hg.x * sx;
    const hy = my + hg.y * sy;
    const hr = hg.radius * sx;
    ctx.save();
    ctx.fillStyle = hg.groundColor;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = hg.accentColor;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.font = '700 8px "Jua", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    const lvLabel = `${hg.minLv}~${hg.maxLv}`;
    ctx.strokeText(lvLabel, hx, hy);
    ctx.fillStyle = '#FFFDF7';
    ctx.fillText(lvLabel, hx, hy);
    ctx.restore();
  }

  // Village hub circle + buildings
  ctx.fillStyle = '#E8DEC5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(vx, vy, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (const b of BUILDING_LIST) {
    ctx.fillStyle = b.roofColor;
    ctx.fillRect(mx + b.x * sx - 1.5, my + b.y * sy - 1.5, 4, 3);
  }

  // 12 Job Master Sanctuary dots
  for (const s of JOB_SANCTUARIES) {
    ctx.fillStyle = s.accentColor;
    ctx.strokeStyle = '#2A241E';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mx + s.x * sx, my + s.y * sy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Boss icon ONLY once discovered or under guild bounty
  if (state.showBossOnMap) {
    ctx.fillStyle = '#D94A38';
    ctx.strokeStyle = '#FFE08A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(mx + BOSS_ARENA_CENTER.x * sx, my + BOSS_ARENA_CENTER.y * sy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Player dot
  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = '#D94A38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mx + state.player.x * sx, my + state.player.y * sy, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function drawTerrain(ctx: CanvasRenderingContext2D, time: number) {
  // Base sunlit continent grass
  ctx.fillStyle = '#6C8E56';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Regional biome washes so every direction on the 9000×6600 continent feels distinct
  // Northern highlands (cool misty sage)
  ctx.fillStyle = '#6E856B';
  ctx.fillRect(0, 0, WORLD_WIDTH, 1980);
  // Southern deep forest (rich lush emerald)
  ctx.fillStyle = '#4F7043';
  ctx.fillRect(0, 4760, WORLD_WIDTH, WORLD_HEIGHT - 4760);
  // Southeast cursed ashland tint (around warlock sanctuary 6620, 5120)
  const ashGrad = ctx.createRadialGradient(6620, 5120, 160, 6620, 5120, 1080);
  ashGrad.addColorStop(0, '#5B4D5B');
  ashGrad.addColorStop(1, 'rgba(79, 112, 67, 0)');
  ctx.fillStyle = ashGrad;
  ctx.beginPath();
  ctx.arc(6620, 5120, 1080, 0, Math.PI * 2);
  ctx.fill();
  // Northeast bamboo slate terrace (around assassin sanctuary 6620, 960)
  const bamGrad = ctx.createRadialGradient(6620, 960, 140, 6620, 960, 1020);
  bamGrad.addColorStop(0, '#52605C');
  bamGrad.addColorStop(1, 'rgba(110, 133, 107, 0)');
  ctx.fillStyle = bamGrad;
  ctx.beginPath();
  ctx.arc(6620, 960, 1020, 0, Math.PI * 2);
  ctx.fill();
  // Far-east volcanic badlands glow (around lava wastes 7480, 3880)
  const lavaGrad = ctx.createRadialGradient(7480, 3880, 220, 7480, 3880, 1180);
  lavaGrad.addColorStop(0, '#6A3B2D');
  lavaGrad.addColorStop(1, 'rgba(108, 142, 86, 0)');
  ctx.fillStyle = lavaGrad;
  ctx.beginPath();
  ctx.arc(7480, 3880, 1180, 0, Math.PI * 2);
  ctx.fill();

  // 6 Clearly Distinguished Tiered Hunting Grounds across the continent
  for (const hg of HUNTING_GROUNDS) {
    // Solid distinct biome ground fill with subtle feathered outer edge
    const hGrad = ctx.createRadialGradient(hg.x, hg.y, hg.radius * 0.72, hg.x, hg.y, hg.radius);
    hGrad.addColorStop(0, hg.groundColor);
    hGrad.addColorStop(0.86, hg.groundColor);
    hGrad.addColorStop(1, 'rgba(108, 142, 86, 0)');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.arc(hg.x, hg.y, hg.radius, 0, Math.PI * 2);
    ctx.fill();

    // Crisp double-stroked boundary ring so hunting zone separation is unmistakable
    ctx.save();
    ctx.beginPath();
    ctx.arc(hg.x, hg.y, hg.radius * 0.91, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(26, 20, 14, 0.55)';
    ctx.lineWidth = 10;
    ctx.setLineDash([20, 14]);
    ctx.stroke();
    ctx.strokeStyle = hg.accentColor;
    ctx.lineWidth = 5;
    ctx.setLineDash([20, 14]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Painted ground zone emblem in center (zero clutter, crisp readability)
    ctx.font = '700 20px "Jua", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = '#1E1A16';
    ctx.lineWidth = 4;
    ctx.strokeText(`${hg.name}`, hg.x, hg.y - 12);
    ctx.fillText(`${hg.name}`, hg.x, hg.y - 12);
    ctx.font = '700 15px "Jua", sans-serif';
    ctx.strokeText(`Lv.${hg.minLv} ~ ${hg.maxLv}`, hg.x, hg.y + 12);
    ctx.fillText(`Lv.${hg.minLv} ~ ${hg.maxLv}`, hg.x, hg.y + 12);
    ctx.restore();
  }

  // Hidden canyon weathered stone floor (strictly contained inside the walled labyrinth)
  const grad = ctx.createRadialGradient(
    BOSS_ARENA_CENTER.x,
    BOSS_ARENA_CENTER.y,
    80,
    BOSS_ARENA_CENTER.x,
    BOSS_ARENA_CENTER.y,
    BOSS_ARENA_RADIUS + 80
  );
  grad.addColorStop(0, '#6B7075');
  grad.addColorStop(0.75, '#54595F');
  grad.addColorStop(1, 'rgba(79, 112, 67, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(BOSS_ARENA_CENTER.x, BOSS_ARENA_CENTER.y, BOSS_ARENA_RADIUS + 80, 0, Math.PI * 2);
  ctx.fill();

  // Canyon inner stone circle
  ctx.save();
  ctx.strokeStyle = '#3D3B38';
  ctx.lineWidth = 6;
  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  ctx.arc(BOSS_ARENA_CENTER.x, BOSS_ARENA_CENTER.y, BOSS_ARENA_RADIUS * 0.85, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Road network fanning outward from Starting Village (synced with WORLD_ROADS)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const r of WORLD_ROADS) {
    ctx.strokeStyle = '#A8895D';
    ctx.lineWidth = r.w + 10;
    ctx.beginPath();
    ctx.moveTo(r.x1, r.y1);
    ctx.lineTo(r.x2, r.y2);
    ctx.stroke();
    ctx.strokeStyle = '#C7A777';
    ctx.lineWidth = r.w;
    ctx.beginPath();
    ctx.moveTo(r.x1, r.y1);
    ctx.lineTo(r.x2, r.y2);
    ctx.stroke();
  }
  ctx.restore();

  // Village cobblestone plaza
  ctx.fillStyle = '#D6CEBE';
  ctx.beginPath();
  ctx.ellipse(VILLAGE_CENTER.x, VILLAGE_CENTER.y, 320, 250, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9F9686';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Subtle individual village cobbles
  ctx.fillStyle = '#C8BFAF';
  for (let i = -4; i <= 4; i++) {
    for (let j = -3; j <= 3; j++) {
      if (Math.abs(i) + Math.abs(j) > 5) continue;
      ctx.beginPath();
      ctx.ellipse(
        VILLAGE_CENTER.x + i * 54 + (j % 2) * 18,
        VILLAGE_CENTER.y + j * 48,
        14,
        9,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // 12 Custom-Themed Job Master Sanctuary Grounds
  for (const s of JOB_SANCTUARIES) {
    ctx.save();
    ctx.translate(s.x, s.y);

    // Base themed floor
    ctx.fillStyle = s.groundColor;
    ctx.strokeStyle = s.rimColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner themed motif per class
    if (s.theme === 'arena' || s.theme === 'dojo') {
      ctx.strokeStyle = s.accentColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(42, 36, 30, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.82, 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.theme === 'bastion' || s.theme === 'chapel') {
      // Sunlit golden / teal cross emblem
      ctx.fillStyle = `${s.accentColor}38`;
      ctx.fillRect(-30, -s.radius * 0.72, 60, s.radius * 1.44);
      ctx.fillRect(-s.radius * 0.72, -30, s.radius * 1.44, 60);
    } else if (s.theme === 'arcane' || s.theme === 'cursed') {
      // Slow-rotating rune ring
      ctx.save();
      ctx.rotate(time * (s.theme === 'arcane' ? 0.18 : -0.14));
      ctx.strokeStyle = s.accentColor;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * s.radius * 0.66;
        const py = Math.sin(a) * s.radius * 0.66;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } else if (s.theme === 'stage') {
      // Wooden amphitheater planks
      ctx.strokeStyle = 'rgba(74, 48, 28, 0.32)';
      ctx.lineWidth = 2;
      for (let y = -160; y <= 160; y += 36) {
        ctx.beginPath();
        ctx.moveTo(-Math.sqrt(Math.max(0, 220 * 220 - y * y)), y);
        ctx.lineTo(Math.sqrt(Math.max(0, 220 * 220 - y * y)), y);
        ctx.stroke();
      }
    } else if (s.theme === 'archery') {
      // Shooting lanes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      for (const laneY of [-60, 0, 60]) {
        ctx.beginPath();
        ctx.moveTo(-180, laneY);
        ctx.lineTo(180, laneY);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    } else if (s.theme === 'grove') {
      // Fairy mossy ring
      ctx.strokeStyle = 'rgba(123, 224, 160, 0.48)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.theme === 'alley' || s.theme === 'bamboo') {
      // Stone tiles / slate squares
      ctx.strokeStyle = 'rgba(20, 24, 26, 0.28)';
      ctx.lineWidth = 2;
      for (let tx = -140; tx <= 140; tx += 70) {
        for (let ty = -140; ty <= 140; ty += 70) {
          ctx.strokeRect(tx, ty, 66, 66);
        }
      }
    }

    ctx.restore();
  }

  // World border timber fence / cliff framing
  ctx.strokeStyle = '#3C3226';
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, WORLD_WIDTH - 48, WORLD_HEIGHT - 48);
  ctx.strokeStyle = '#7A5D3E';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, WORLD_WIDTH - 48, WORLD_HEIGHT - 48);

  // Faint drifting cloud shadows across continent
  ctx.save();
  ctx.fillStyle = 'rgba(28, 38, 22, 0.08)';
  const drift = (time * 18) % (WORLD_WIDTH + 600);
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 1150 + drift) % (WORLD_WIDTH + 600)) - 300;
    const cy = 480 + (i % 4) * 960;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 220, 90, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCampfireGround(ctx: CanvasRenderingContext2D, time: number) {
  const pulse = 1 + Math.sin(time * 7) * 0.06;
  const g = ctx.createRadialGradient(
    CAMPFIRE_POS.x,
    CAMPFIRE_POS.y,
    8,
    CAMPFIRE_POS.x,
    CAMPFIRE_POS.y,
    92 * pulse
  );
  g.addColorStop(0, 'rgba(255, 190, 90, 0.45)');
  g.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(CAMPFIRE_POS.x, CAMPFIRE_POS.y, 92 * pulse, 0, Math.PI * 2);
  ctx.fill();
}

function drawCampfireFlame(ctx: CanvasRenderingContext2D, time: number) {
  const { x, y } = CAMPFIRE_POS;
  // Stone ring
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.fillStyle = '#8C857A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 18, y + Math.sin(a) * 13, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Logs
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5E3D22';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.rotate(0.35);
  ctx.fillRect(-13, -3, 26, 6);
  ctx.strokeRect(-13, -3, 26, 6);
  ctx.rotate(-0.7);
  ctx.fillRect(-13, -3, 26, 6);
  ctx.strokeRect(-13, -3, 26, 6);
  ctx.restore();

  // Animated flame
  const h = 24 + Math.sin(time * 14) * 5;
  ctx.save();
  ctx.translate(x, y - 2);
  ctx.fillStyle = '#E65C22';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.quadraticCurveTo(-8, -h * 0.7, Math.sin(time * 11) * 3, -h);
  ctx.quadraticCurveTo(9, -h * 0.7, 10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFE066';
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.quadraticCurveTo(-4, -h * 0.45, Math.cos(time * 13) * 2, -h * 0.62);
  ctx.quadraticCurveTo(5, -h * 0.45, 5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFusionAltarGround(ctx: CanvasRenderingContext2D, time: number) {
  const { x, y } = ALTAR_POS;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.35);
  ctx.strokeStyle = 'rgba(229, 163, 46, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(51, 116, 184, 0.7)';
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawGroundProp(ctx: CanvasRenderingContext2D, prop: WorldProp, time: number) {
  const s = prop.scale ?? 1;
  ctx.save();
  ctx.translate(prop.x, prop.y);
  if (prop.kind === 'tuft') {
    const sway = Math.sin(time * 2.5 + prop.x * 0.05) * 2;
    ctx.strokeStyle = '#3F5C30';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4 * s, 0);
    ctx.quadraticCurveTo(-6 * s + sway, -9 * s, -8 * s + sway, -12 * s);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway, -11 * s, sway, -15 * s);
    ctx.moveTo(4 * s, 0);
    ctx.quadraticCurveTo(6 * s + sway, -8 * s, 8 * s + sway, -11 * s);
    ctx.stroke();
  } else if (prop.kind === 'flower') {
    ctx.fillStyle = '#3F5C30';
    ctx.beginPath();
    ctx.arc(0, 2, 4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = prop.color ?? '#F7D65A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -2, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7A834';
    ctx.beginPath();
    ctx.arc(0, -2, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'bone_pile') {
    ctx.fillStyle = '#E8DFC8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.rotate(0.4);
    ctx.fillRect(-10 * s, -3 * s, 20 * s, 6 * s);
    ctx.strokeRect(-10 * s, -3 * s, 20 * s, 6 * s);
    ctx.rotate(-0.9);
    ctx.fillRect(-8 * s, -3 * s, 16 * s, 5 * s);
    ctx.strokeRect(-8 * s, -3 * s, 16 * s, 5 * s);
  }
  ctx.restore();
}

function drawTallProp(ctx: CanvasRenderingContext2D, prop: WorldProp, time: number) {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  if (prop.kind === 'sign') {
    const lines = (prop.text ?? '').split('\n').filter((l) => l.length > 0);
    ctx.font = '700 12px "Jua", sans-serif';
    let maxW = 68;
    for (const line of lines) {
      const w = ctx.measureText(line).width;
      if (w > maxW) maxW = w;
    }
    const boardW = Math.ceil(maxW + 24);
    const boardH = lines.length > 1 ? 42 : 26;
    const boardY = -20 - boardH;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden post
    ctx.fillStyle = '#6B4829';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-5, -24, 10, 32);
    ctx.strokeRect(-5, -24, 10, 32);

    // Dynamic wide wooden plaque framing warm parchment interior
    ctx.fillStyle = '#8C5F36';
    drawRoundedRect(ctx, -boardW / 2 - 2, boardY - 2, boardW + 4, boardH + 4, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F2E3C2';
    drawRoundedRect(ctx, -boardW / 2 + 2, boardY + 2, boardW - 4, boardH - 4, 4);
    ctx.fill();

    if (lines.length > 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (lines.length === 1) {
        ctx.font = '700 12px "Jua", sans-serif';
        ctx.fillStyle = '#2A241E';
        ctx.fillText(lines[0], 0, boardY + boardH / 2 + 0.5);
      } else {
        ctx.font = '700 12px "Jua", sans-serif';
        ctx.fillStyle = '#2A241E';
        ctx.fillText(lines[0], 0, boardY + 13);
        ctx.font = '700 11px "Jua", sans-serif';
        ctx.fillStyle = '#9C3B2B';
        ctx.fillText(lines[1], 0, boardY + 29);
      }
    }
  } else if (prop.kind === 'lantern') {
    ctx.fillStyle = '#4A3828';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-4, -36, 8, 42);
    ctx.strokeRect(-4, -36, 8, 42);
    const glow = 0.8 + Math.sin(time * 6 + prop.x) * 0.2;
    ctx.fillStyle = `rgba(255, 224, 115, ${0.28 * glow})`;
    ctx.beginPath();
    ctx.arc(0, -40, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE08A';
    drawRoundedRect(ctx, -8, -48, 16, 16, 4);
    ctx.fill();
    ctx.stroke();
  } else if (prop.kind === 'stump') {
    ctx.fillStyle = '#755233';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -12, -10, 24, 18, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B59062';
    ctx.beginPath();
    ctx.ellipse(0, -10, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop.kind === 'scarecrow') {
    ctx.fillStyle = '#6B4829';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-4, -42, 8, 50);
    ctx.strokeRect(-4, -42, 8, 50);
    ctx.fillRect(-24, -32, 48, 7);
    ctx.strokeRect(-24, -32, 48, 7);
    ctx.fillStyle = '#C9A86A';
    ctx.beginPath();
    ctx.arc(0, -48, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(-5, -51, 3, 4);
    ctx.fillRect(3, -51, 3, 4);
  } else if (prop.kind === 'banner') {
    ctx.fillStyle = '#4D453B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-4, -64, 8, 72);
    ctx.strokeRect(-4, -64, 8, 72);
    const wave = Math.sin(time * 4 + prop.y) * 3;
    ctx.fillStyle = prop.color ?? '#8C352B';
    ctx.beginPath();
    ctx.moveTo(4, -62);
    ctx.lineTo(34, -56 + wave);
    ctx.lineTo(28, -42 + wave);
    ctx.lineTo(36, -32 + wave);
    ctx.lineTo(4, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: RectObstacle,
  time: number,
  isNearbyBuilding: boolean
) {
  ctx.save();
  if (obs.kind === 'house') {
    // Ground contact shadow
    ctx.fillStyle = 'rgba(20, 18, 12, 0.25)';
    drawRoundedRect(ctx, obs.x + 8, obs.y + obs.h - 14, obs.w, 26, 10);
    ctx.fill();

    // Plaster walls
    ctx.fillStyle = '#EAE0C9';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, obs.x, obs.y + 34, obs.w, obs.h - 34, 6);
    ctx.fill();
    ctx.stroke();

    // Timber door (glows subtly when player stands nearby)
    ctx.fillStyle = isNearbyBuilding ? '#8C5B32' : '#6E4C2E';
    ctx.fillRect(obs.x + obs.w / 2 - 15, obs.y + obs.h - 38, 30, 38);
    ctx.strokeRect(obs.x + obs.w / 2 - 15, obs.y + obs.h - 38, 30, 38);
    ctx.fillStyle = '#F7D65A';
    ctx.beginPath();
    ctx.arc(obs.x + obs.w / 2 + 8, obs.y + obs.h - 18, 3, 0, Math.PI * 2);
    ctx.fill();

    // Warm lit windows
    ctx.fillStyle = '#F7C96B';
    ctx.fillRect(obs.x + 18, obs.y + 52, 22, 20);
    ctx.strokeRect(obs.x + 18, obs.y + 52, 22, 20);
    ctx.fillRect(obs.x + obs.w - 40, obs.y + 52, 22, 20);
    ctx.strokeRect(obs.x + obs.w - 40, obs.y + 52, 22, 20);

    // Pitched cozy roof
    ctx.fillStyle = obs.roofColor ?? (obs.label === '잡화점' ? '#4F7A61' : '#9C4B38');
    ctx.beginPath();
    ctx.moveTo(obs.x - 14, obs.y + 42);
    ctx.lineTo(obs.x + obs.w / 2, obs.y - 16);
    ctx.lineTo(obs.x + obs.w + 14, obs.y + 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (obs.label) {
      ctx.font = '700 12px "Jua", sans-serif';
      const tw = ctx.measureText(obs.label).width;
      const pw = Math.max(54, tw + 16);
      ctx.fillStyle = '#F4ECD8';
      drawRoundedRect(ctx, obs.x + obs.w / 2 - pw / 2, obs.y + 18, pw, 20, 4);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.fillText(obs.label, obs.x + obs.w / 2, obs.y + 32);
    }

    if (isNearbyBuilding) {
      const floatY = obs.y + obs.h + 18 + Math.sin(time * 8) * 2.5;
      ctx.fillStyle = '#F4ECD8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      drawRoundedRect(ctx, obs.x + obs.w / 2 - 42, floatY - 12, 84, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 12px "Jua", sans-serif';
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.fillText('[F] 들어가기', obs.x + obs.w / 2, floatY + 3);
    }
  } else if (obs.kind === 'tree') {
    const cx = obs.x + obs.w / 2;
    const cy = obs.y + obs.h / 2;
    ctx.fillStyle = 'rgba(20, 30, 14, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, obs.y + obs.h, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6B492D';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.fillRect(cx - 10, cy + 4, 20, 34);
    ctx.strokeRect(cx - 10, cy + 4, 20, 34);
    ctx.fillStyle = '#3D6A3B';
    ctx.beginPath();
    ctx.arc(cx, cy - 8, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4E8047';
    ctx.beginPath();
    ctx.arc(cx - 14, cy - 16, 20, 0, Math.PI * 2);
    ctx.arc(cx + 14, cy - 14, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (obs.kind === 'rock') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.w / 2, obs.y + obs.h + 2, obs.w / 2, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8C887E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    drawRoundedRect(ctx, obs.x, obs.y + 8, obs.w, obs.h - 8, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ABA69B';
    ctx.beginPath();
    ctx.ellipse(obs.x + obs.w * 0.4, obs.y + 20, obs.w * 0.28, 9, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (obs.kind === 'ruin') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(obs.x + 6, obs.y + obs.h - 6, obs.w, 12);
    ctx.fillStyle = obs.color ?? '#9BA0A6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
    ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(obs.x - 6, obs.y, obs.w + 12, 14);
    ctx.strokeRect(obs.x - 6, obs.y, obs.w + 12, 14);
    ctx.fillRect(obs.x - 5, obs.y + obs.h - 14, obs.w + 10, 14);
    ctx.strokeRect(obs.x - 5, obs.y + obs.h - 14, obs.w + 10, 14);
  } else if (obs.kind === 'fence') {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(obs.x + 4, obs.y + obs.h - 4, obs.w, 8);
    ctx.fillStyle = '#8C6239';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, obs.x, obs.y + 8, obs.w, obs.h - 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6B4829';
    ctx.fillRect(obs.x + 6, obs.y, 10, obs.h);
    ctx.strokeRect(obs.x + 6, obs.y, 10, obs.h);
    ctx.fillRect(obs.x + obs.w - 16, obs.y, 10, obs.h);
    ctx.strokeRect(obs.x + obs.w - 16, obs.y, 10, obs.h);
  } else if (obs.kind === 'well') {
    const cx = obs.x + obs.w / 2;
    const cy = obs.y + obs.h / 2;
    ctx.fillStyle = '#8D877F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 26, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3F7EA6';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 18, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawNpc(ctx: CanvasRenderingContext2D, npc: NpcEntity, time: number, isNearby: boolean) {
  ctx.save();
  ctx.translate(npc.x, npc.y);

  if (npc.id === 'altar') {
    const pulse = Math.sin(time * 3) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8C6239';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -22, -16, 44, 30, 6);
    ctx.fill();
    ctx.stroke();
    // Floating fusion crystal
    ctx.fillStyle = '#E5A32E';
    ctx.beginPath();
    ctx.moveTo(0, -48 + pulse);
    ctx.lineTo(13, -32 + pulse);
    ctx.lineTo(0, -16 + pulse);
    ctx.lineTo(-13, -32 + pulse);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const bob = Math.sin(time * 3 + npc.bobPhase) * 2.5;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = npc.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    drawRoundedRect(ctx, -14, -8 + bob, 28, 24, 9);
    ctx.fill();
    ctx.stroke();

    // Head
    ctx.fillStyle = '#F6D8BC';
    ctx.beginPath();
    ctx.arc(0, -16 + bob, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Distinct character headwear / accessories
    if (npc.id === 'chief') {
      ctx.fillStyle = '#EFE9DD';
      ctx.beginPath();
      ctx.arc(0, -9 + bob, 8, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#9C4B38';
      drawRoundedRect(ctx, -16, -32 + bob, 32, 9, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillRect(-5, -18 + bob, 3, 3);
      ctx.fillRect(3, -18 + bob, 3, 3);
    } else if (npc.jobId === 'mage' || npc.jobId === 'warlock') {
      ctx.fillStyle = npc.color;
      ctx.beginPath();
      ctx.moveTo(-18, -24 + bob);
      ctx.lineTo(0, -48 + bob);
      ctx.lineTo(18, -24 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillRect(-5, -17 + bob, 3, 3);
      ctx.fillRect(3, -17 + bob, 3, 3);
    } else if (npc.jobId === 'warrior' || npc.jobId === 'paladin' || npc.jobId === 'monk') {
      ctx.fillStyle = npc.color;
      ctx.beginPath();
      ctx.arc(0, -21 + bob, 13, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      if (npc.jobId === 'warrior' || npc.jobId === 'paladin') {
        ctx.fillStyle = '#CFD6DC';
        ctx.fillRect(10, -34 + bob, 6, 36);
        ctx.strokeRect(10, -34 + bob, 6, 36);
      } else {
        // Headband tails for monk
        ctx.fillStyle = '#F7D65A';
        ctx.fillRect(-13, -24 + bob, 26, 5);
        ctx.strokeRect(-13, -24 + bob, 26, 5);
      }
      ctx.fillStyle = INK;
      ctx.fillRect(-5, -17 + bob, 3, 3);
      ctx.fillRect(3, -17 + bob, 3, 3);
    } else if (npc.jobId === 'archer' || npc.jobId === 'hunter' || npc.jobId === 'druid') {
      ctx.fillStyle = npc.color;
      drawRoundedRect(ctx, -15, -31 + bob, 30, 10, 5);
      ctx.fill();
      ctx.stroke();
      // Feather / leaf accent
      ctx.fillStyle = '#FFE08A';
      ctx.beginPath();
      ctx.ellipse(12, -35 + bob, 4, 8, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillRect(-5, -17 + bob, 3, 3);
      ctx.fillRect(3, -17 + bob, 3, 3);
    } else if (npc.jobId === 'rogue' || npc.jobId === 'assassin') {
      ctx.fillStyle = npc.color;
      ctx.beginPath();
      ctx.arc(0, -18 + bob, 14, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.stroke();
      // Face scarf
      ctx.fillStyle = '#332C26';
      ctx.fillRect(-11, -13 + bob, 22, 7);
      ctx.fillStyle = '#F4ECD8';
      ctx.fillRect(-5, -18 + bob, 3, 3);
      ctx.fillRect(3, -18 + bob, 3, 3);
    } else {
      // Cleric / Bard crest hat
      ctx.fillStyle = npc.color;
      ctx.beginPath();
      ctx.arc(0, -21 + bob, 13, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F8E7B4';
      ctx.beginPath();
      ctx.arc(0, -28 + bob, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillRect(-5, -17 + bob, 3, 3);
      ctx.fillRect(3, -17 + bob, 3, 3);
    }
  }

  const bob = Math.sin(time * 3 + npc.bobPhase) * 2.5;
  const labelY =
    npc.id === 'altar'
      ? -60 + Math.sin(time * 3) * 3
      : npc.jobId === 'mage' || npc.jobId === 'warlock'
        ? -58 + bob
        : -46 + bob;

  // Yellow bracketed NPC name tag cleanly above head
  const bracketName = `[${npc.name}]`;
  ctx.font = '700 13px "Jua", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#181410';
  ctx.strokeText(bracketName, 0, labelY);
  ctx.fillStyle = '#FFE066';
  ctx.fillText(bracketName, 0, labelY);

  // Interactive [F] prompt ring above name tag
  if (isNearby) {
    const floatY = labelY - 26 + Math.sin(time * 8) * 3;
    ctx.fillStyle = '#F4ECD8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -32, floatY - 12, 64, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.font = '700 12px "Jua", sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText('[F] 대화', 0, floatY - 1);
  }
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: RenderState['player'], time: number) {
  ctx.save();
  ctx.translate(p.x, p.y);

  // Rest / Elixir buff aura
  if (p.restBuffTimer > 0 || p.elixirBuffTimer > 0) {
    ctx.save();
    ctx.strokeStyle = p.elixirBuffTimer > 0 ? 'rgba(224, 83, 31, 0.78)' : 'rgba(245, 184, 46, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 28 + Math.sin(time * 10) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const walkBob = Math.abs(Math.sin(p.walkPhase)) * 4;
  const scaleX = 1 + p.squash * 0.2;
  const scaleY = 1 - p.squash * 0.16;
  ctx.scale(scaleX, scaleY);

  if (p.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0 && p.dashTimer <= 0) {
    ctx.globalAlpha = 0.55;
  }

  const flip = Math.cos(p.facing) < -0.1 ? -1 : 1;

  // Tunic body
  ctx.fillStyle = p.hitFlash > 0 ? '#FFFFFF' : '#F4ECD8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  drawRoundedRect(ctx, -13, -7 - walkBob, 26, 22, 8);
  ctx.fill();
  ctx.stroke();

  // Crossbody strap
  if (p.hitFlash <= 0) {
    ctx.strokeStyle = '#7A5438';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-10, -5 - walkBob);
    ctx.lineTo(10, 12 - walkBob);
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = p.hitFlash > 0 ? '#FFFFFF' : '#F6D6B8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, -16 - walkBob, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Messy brown hair
  if (p.hitFlash <= 0) {
    ctx.fillStyle = '#5C4028';
    ctx.beginPath();
    ctx.arc(0, -21 - walkBob, 14, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();
    ctx.stroke();
    // Determined headband
    ctx.fillStyle = '#9C623B';
    ctx.fillRect(-13, -24 - walkBob, 26, 5.5);
    ctx.strokeRect(-13, -24 - walkBob, 26, 5.5);
    // Eyes facing direction
    ctx.fillStyle = INK;
    ctx.fillRect(flip * 2 - 5, -16 - walkBob, 3.2, 4);
    ctx.fillRect(flip * 2 + 2, -16 - walkBob, 3.2, 4);
  }

  // Wooden beginner sword in hand
  ctx.save();
  const baseAngle = p.swordSwingTimer > 0 ? p.swordSwingAngle : p.facing + 0.5 * flip;
  ctx.translate(flip * 10, 0 - walkBob);
  ctx.rotate(baseAngle);
  ctx.fillStyle = '#A67846';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.fillRect(4, -3.5, 22, 7);
  ctx.strokeRect(4, -3.5, 22, 7);
  ctx.fillStyle = '#6B4829';
  ctx.fillRect(2, -7, 4, 14);
  ctx.strokeRect(2, -7, 4, 14);
  ctx.restore();

  ctx.restore();

  // Player overhead Level & Name tag
  const pLabel = `Lv.${p.level} ${p.name}`;
  ctx.save();
  ctx.font = '700 13px "Jua", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pw = ctx.measureText(pLabel).width + 14;
  const py = p.y - 46 - walkBob;
  ctx.fillStyle = 'rgba(24, 20, 16, 0.58)';
  drawRoundedRect(ctx, p.x - pw / 2, py - 10, pw, 20, 6);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#181410';
  ctx.strokeText(pLabel, p.x, py + 0.5);
  ctx.fillStyle = '#FFFDF7';
  ctx.fillText(pLabel, p.x, py + 0.5);
  ctx.restore();
}

function drawEnemyTelegraph(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number) {
  const pulse = 0.72 + Math.sin(time * 24) * 0.28;
  ctx.save();
  ctx.globalAlpha = 0.35 + pulse * 0.22;
  ctx.fillStyle = '#D94A38';
  ctx.strokeStyle = '#912316';
  ctx.lineWidth = 3;

  if (enemy.telegraphType === 'circle' || enemy.telegraphType === 'ring') {
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.telegraphRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.telegraphType === 'line') {
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(enemy.telegraphAngle);
    ctx.fillRect(0, -enemy.radius * 0.9, enemy.telegraphRadius, enemy.radius * 1.8);
    ctx.strokeRect(0, -enemy.radius * 0.9, enemy.telegraphRadius, enemy.radius * 1.8);
  } else if (enemy.telegraphType === 'cone') {
    ctx.translate(enemy.x, enemy.y);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, enemy.telegraphRadius, enemy.telegraphAngle - 0.55, enemy.telegraphAngle + 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
  ctx.save();
  ctx.translate(e.x, e.y);

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, e.radius * 0.72, e.radius * 0.92, e.radius * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  const wobble = Math.sin(time * 5 + e.wobblePhase) * 2.5;
  const vScale = e.kind === 'bone_dragon' ? 1 : (e.visualScale ?? 1);
  const sx = (1 + e.squash * 0.25) * vScale;
  const sy = (1 - e.squash * 0.2) * vScale;
  ctx.scale(sx, sy);

  const flash = e.hitFlash > 0;
  const bodyColor = e.bodyColor ?? (e.kind === 'slime' ? '#58B4D1' : e.kind === 'rabbit' ? '#ECE3D8' : e.kind === 'boar' ? '#7A543E' : '#EAE3D2');
  const accentColor = e.accentColor ?? (e.kind === 'slime' ? '#A8E6F5' : e.kind === 'rabbit' ? '#F5D2D2' : e.kind === 'boar' ? '#B8846D' : '#7C8288');
  const eyeColor = e.eyeColor ?? (e.kind === 'rabbit' ? '#D94A38' : INK);
  const acc = e.accessory ?? 'none';

  ctx.strokeStyle = INK;
  ctx.lineWidth = e.kind === 'bone_dragon' ? 3.5 : 2.5;

  // Cape behind body for elite monsters
  if (e.kind !== 'bone_dragon' && acc === 'cape' && !flash) {
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(-16, -6 + wobble * 0.5);
    ctx.lineTo(-24, 14 + wobble * 0.7);
    ctx.lineTo(24, 14 + wobble * 0.7);
    ctx.lineTo(16, -6 + wobble * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (e.kind === 'slime') {
    ctx.fillStyle = flash ? '#FFFFFF' : bodyColor;
    ctx.beginPath();
    ctx.moveTo(-20, 10);
    ctx.quadraticCurveTo(-22, -18 + wobble, 0, -20 + wobble);
    ctx.quadraticCurveTo(22, -18 + wobble, 20, 10);
    ctx.quadraticCurveTo(0, 16, -20, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.ellipse(-7, -9 + wobble, 5, 3, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.fillRect(-7, -3 + wobble, 3.5, 4.5);
      ctx.fillRect(4, -3 + wobble, 3.5, 4.5);
    }
  } else if (e.kind === 'rabbit') {
    // Level-themed wild rabbit
    ctx.fillStyle = flash ? '#FFFFFF' : bodyColor;
    ctx.beginPath();
    ctx.ellipse(-7, -26 + wobble, 4.5, 11, -0.25, 0, Math.PI * 2);
    ctx.ellipse(7, -26 + wobble, 4.5, 11, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -4 + wobble, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.ellipse(-7, -26 + wobble, 2.2, 6, -0.25, 0, Math.PI * 2);
      ctx.ellipse(7, -26 + wobble, 2.2, 6, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColor;
      ctx.fillRect(-7, -8 + wobble, 4, 4);
      ctx.fillRect(3, -8 + wobble, 4, 4);
      // Angry brows
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, -11 + wobble);
      ctx.lineTo(-2, -9 + wobble);
      ctx.moveTo(9, -11 + wobble);
      ctx.lineTo(2, -9 + wobble);
      ctx.stroke();
    }
  } else if (e.kind === 'boar') {
    ctx.fillStyle = flash ? '#FFFFFF' : bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, -4 + wobble * 0.6, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      // Snout & tusks
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.ellipse(14, 0, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F4ECD8';
      ctx.beginPath();
      ctx.moveTo(16, 4);
      ctx.lineTo(25, -4);
      ctx.lineTo(20, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.fillRect(4, -10, 4.5, 4.5);
    }
  } else if (e.kind === 'skeleton') {
    ctx.fillStyle = flash ? '#FFFFFF' : bodyColor;
    drawRoundedRect(ctx, -12, -4 + wobble, 24, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -16 + wobble, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.fillStyle = eyeColor;
      ctx.fillRect(-6, -18 + wobble, 4, 5);
      ctx.fillRect(2, -18 + wobble, 4, 5);
      ctx.fillStyle = accentColor;
      ctx.fillRect(-20, -14 + wobble, 9, 24);
      ctx.strokeRect(-20, -14 + wobble, 9, 24);
    }
  }

  // Per-level storybook accessories so every level looks unmistakably distinct
  if (e.kind !== 'bone_dragon' && !flash && acc !== 'none' && acc !== 'cape') {
    const topY = e.kind === 'rabbit' ? -22 + wobble : e.kind === 'skeleton' ? -28 + wobble : e.kind === 'boar' ? -22 + wobble * 0.6 : -19 + wobble;
    if (acc === 'sprout') {
      ctx.strokeStyle = '#3D7A2E';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, topY);
      ctx.lineTo(0, topY - 10);
      ctx.stroke();
      ctx.fillStyle = '#6BCB5F';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-5, topY - 11, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.ellipse(5, topY - 11, 5, 3, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'bandana') {
      ctx.fillStyle = '#D94A38';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.fillRect(-13, topY + 6, 26, 6);
      ctx.strokeRect(-13, topY + 6, 26, 6);
    } else if (acc === 'crown') {
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-9, topY + 1);
      ctx.lineTo(-10, topY - 10);
      ctx.lineTo(-3, topY - 4);
      ctx.lineTo(0, topY - 13);
      ctx.lineTo(3, topY - 4);
      ctx.lineTo(10, topY - 10);
      ctx.lineTo(9, topY + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'horns') {
      ctx.fillStyle = '#F4ECD8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-8, topY + 3);
      ctx.lineTo(-15, topY - 10);
      ctx.lineTo(-3, topY + 1);
      ctx.closePath();
      ctx.moveTo(8, topY + 3);
      ctx.lineTo(15, topY - 10);
      ctx.lineTo(3, topY + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'helmet') {
      ctx.fillStyle = '#7E8894';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, topY + 5, 13, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'halo') {
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, topY - 8, 12, 4.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (acc === 'flames') {
      const flicker = Math.sin(time * 12 + e.wobblePhase) * 3;
      ctx.fillStyle = '#FF6B26';
      ctx.beginPath();
      ctx.moveTo(-8, topY + 2);
      ctx.lineTo(-4, topY - 13 + flicker);
      ctx.lineTo(1, topY - 4);
      ctx.lineTo(5, topY - 15 - flicker);
      ctx.lineTo(9, topY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(0, topY - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (acc === 'spikes') {
      ctx.fillStyle = accentColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      for (const ox of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.moveTo(ox - 4, topY + 3);
        ctx.lineTo(ox, topY - 9);
        ctx.lineTo(ox + 4, topY + 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  if (e.kind === 'bone_dragon') {
    // Imposing comedic skeletal boss!
    const bob = Math.sin(time * 3.5) * 6;
    const wingFlap = Math.sin(time * 5.2) * 0.16;

    // Wings
    ctx.save();
    ctx.rotate(-0.2 + wingFlap);
    ctx.fillStyle = flash ? '#FFFFFF' : '#CFC7B4';
    ctx.beginPath();
    ctx.moveTo(-18, -18 + bob);
    ctx.lineTo(-96, -58 + bob);
    ctx.lineTo(-78, 8 + bob);
    ctx.lineTo(-22, 6 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.rotate(0.2 - wingFlap);
    ctx.fillStyle = flash ? '#FFFFFF' : '#CFC7B4';
    ctx.beginPath();
    ctx.moveTo(18, -18 + bob);
    ctx.lineTo(96, -58 + bob);
    ctx.lineTo(78, 8 + bob);
    ctx.lineTo(22, 6 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Ribcage torso
    ctx.fillStyle = flash ? '#FFFFFF' : '#EAE3CF';
    ctx.beginPath();
    ctx.ellipse(0, -6 + bob, 42, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!flash) {
      ctx.strokeStyle = '#6E6659';
      ctx.lineWidth = 3;
      for (let r = -1; r <= 1; r++) {
        ctx.beginPath();
        ctx.arc(0, -6 + r * 11 + bob, 26, 0.3, Math.PI - 0.3);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
    }

    // Skull head
    ctx.fillStyle = flash ? '#FFFFFF' : '#F2ECE0';
    drawRoundedRect(ctx, -32, -62 + bob, 64, 44, 16);
    ctx.fill();
    ctx.stroke();

    // Horns
    ctx.beginPath();
    ctx.moveTo(-22, -60 + bob);
    ctx.lineTo(-38, -86 + bob);
    ctx.lineTo(-10, -62 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(22, -60 + bob);
    ctx.lineTo(38, -86 + bob);
    ctx.lineTo(10, -62 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing fiery eyes
    if (!flash) {
      ctx.fillStyle = '#1E1A16';
      ctx.beginPath();
      ctx.ellipse(-12, -42 + bob, 8, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(12, -42 + bob, 8, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF5A26';
      ctx.beginPath();
      ctx.arc(-12, -41 + bob, 4.5, 0, Math.PI * 2);
      ctx.arc(12, -41 + bob, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // Monster overhead Level & Name tag (+ status & HP bar cleanly above accessories/ears)
  const accPad =
    e.kind === 'bone_dragon'
      ? 54
      : (e.kind === 'rabbit' ? 18 : e.kind === 'skeleton' ? 14 : 6) +
        (e.accessory && e.accessory !== 'none' && e.accessory !== 'cape' ? 12 : 0);
  const hpBarY = e.y - e.radius - accPad + 10;
  const labelY = e.kind === 'bone_dragon' ? e.y - e.radius - 54 : hpBarY - 12;
  const mLabel = `Lv.${e.level} ${e.name}`;
  ctx.save();
  ctx.font = e.kind === 'bone_dragon' ? '700 15px "Jua", sans-serif' : '700 12px "Jua", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#181410';
  ctx.strokeText(mLabel, e.x, labelY);
  ctx.fillStyle = e.kind === 'bone_dragon' ? '#FFD27D' : '#FFF7E6';
  ctx.fillText(mLabel, e.x, labelY);
  ctx.restore();

  // Status indicators (burn/stun) & mini HP bar for damaged non-boss enemies
  if (e.burnTimer > 0) {
    ctx.font = '700 13px "Jua", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FF7A26';
    ctx.fillText('화상', e.x, labelY - 16);
  }
  if (e.stunTimer > 0) {
    ctx.font = '700 13px "Jua", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F7D65A';
    ctx.fillText('기절!', e.x, labelY - 30);
  }

  if (e.kind !== 'bone_dragon' && e.hp < e.maxHp) {
    const bw = 46;
    const bh = 6;
    const bx = e.x - bw / 2;
    const by = hpBarY;
    ctx.fillStyle = '#2A241E';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#D94A38';
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  }
}

function drawPickup(ctx: CanvasRenderingContext2D, p: Pickup, time: number) {
  const bob = Math.sin(time * 5 + p.bobPhase) * 3.5;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 7, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (p.kind === 'scroll' && p.skillId) {
    const sk = BASE_SKILLS[p.skillId];
    // Radiant beacon halo so players never miss a skill scroll!
    ctx.fillStyle = `${sk.accent}88`;
    ctx.beginPath();
    ctx.arc(0, -4 + bob, 22 + Math.sin(time * 7) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F4ECD8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, -12, -14 + bob, 24, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sk.color;
    ctx.fillRect(-12, -6 + bob, 24, 5);
    ctx.font = '700 12px "Jua", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.strokeText(`스킬: ${sk.name}`, 0, -24 + bob);
    ctx.fillStyle = '#FFE08A';
    ctx.fillText(`스킬: ${sk.name}`, 0, -24 + bob);
  } else if (p.kind === 'exp') {
    ctx.fillStyle = '#53B7D9';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -2 + bob, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'gold') {
    ctx.fillStyle = '#E5A32E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -2 + bob, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'potion') {
    ctx.fillStyle = '#D94A38';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -1 + bob, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F4ECD8';
    ctx.fillRect(-3, -11 + bob, 6, 4);
    ctx.strokeRect(-3, -11 + bob, 6, 4);
  } else if (p.kind === 'item') {
    const color = p.itemColor || '#FFD700';
    const isHighTier =
      p.itemRarity === 'rare' || p.itemRarity === 'epic' || p.itemRarity === 'legendary';

    // Glowing aura beacon
    ctx.fillStyle = `${color}44`;
    ctx.beginPath();
    ctx.arc(0, -3 + bob, 15 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
    ctx.fill();

    if (isHighTier) {
      // Radiant pillar beacon for rare/epic/legendary drops
      ctx.fillStyle = `${color}30`;
      ctx.fillRect(-3, -26 + bob, 6, 23);
    }

    // Loot gem / treasure shape
    ctx.fillStyle = color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -10 + bob);
    ctx.lineTo(7, -3 + bob);
    ctx.lineTo(5, 5 + bob);
    ctx.lineTo(-5, 5 + bob);
    ctx.lineTo(-7, -3 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Specular glint
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(-2, -2 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Floating item name tag above drop
    if (p.itemName) {
      ctx.font = '700 11px "Jua", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.strokeText(p.itemName, 0, -17 + bob);
      ctx.fillStyle = isHighTier ? '#FFF275' : '#FFFDF7';
      ctx.fillText(p.itemName, 0, -17 + bob);
    }
  }
  ctx.restore();
}

function drawSlashEffect(ctx: CanvasRenderingContext2D, s: SlashEffect) {
  const alpha = Math.max(0, s.life / s.maxLife);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.globalAlpha = alpha;
  const start = s.angle - s.arc / 2;
  const end = s.angle + s.arc / 2;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius, start, end);
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.spin ? 22 : 16;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, s.radius * 0.94, start + 0.08, end - 0.08);
  ctx.strokeStyle = s.accent;
  ctx.lineWidth = s.spin ? 8 : 6;
  ctx.stroke();
  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile, time: number) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const angle = Math.atan2(p.vy, p.vx);
  ctx.rotate(angle);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;

  if (p.kind === 'arrow') {
    ctx.fillStyle = '#6E4C2E';
    ctx.fillRect(-14, -2.5, 24, 5);
    ctx.strokeRect(-14, -2.5, 24, 5);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(4, -6);
    ctx.lineTo(4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'sword_beam' || p.kind === 'fire_wave') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(-4, 0, p.radius, -1.05, 1.05);
    ctx.quadraticCurveTo(p.radius * 0.4, 0, -4 + Math.cos(-1.05) * p.radius, Math.sin(-1.05) * p.radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(-2, 0, p.radius * 0.55, -0.8, 0.8);
    ctx.fill();
  } else if (p.kind === 'bone') {
    ctx.rotate(time * 12);
    ctx.fillStyle = '#EFE9D8';
    ctx.fillRect(-12, -4, 24, 8);
    ctx.strokeRect(-12, -4, 24, 8);
  } else {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(2, -1, p.radius * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  lifeRatio: number
) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, lifeRatio * 3.2);
  ctx.font = '700 13px "Jua", sans-serif';
  const metrics = ctx.measureText(text);
  const w = Math.max(76, metrics.width + 22);
  const h = 30;
  ctx.fillStyle = '#F4ECD8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, x - w / 2, y - h, w, h, 8);
  ctx.fill();
  ctx.stroke();
  // Little tail
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 1);
  ctx.lineTo(x, y + 7);
  ctx.lineTo(x + 6, y - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - h / 2);
  ctx.restore();
}

function drawSealedGate(ctx: CanvasRenderingContext2D, activeCount: number, time: number) {
  const { x, y, w, h } = BOSS_GATE_RECT;
  ctx.save();
  // Contact shadow
  ctx.fillStyle = 'rgba(22, 18, 14, 0.35)';
  drawRoundedRect(ctx, x - 4, y + h - 10, w + 8, 22, 8);
  ctx.fill();

  // Heavy ancient stone slab
  ctx.fillStyle = '#4A494B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, x, y - 22, w, h + 22, 10);
  ctx.fill();
  ctx.stroke();

  // Carved horizontal band
  ctx.fillStyle = '#36353A';
  ctx.fillRect(x + 8, y + 6, w - 16, 22);

  // 3 circular rune sockets showing seal progress (0..3)
  const pulse = 0.72 + Math.sin(time * 3.5) * 0.25;
  for (let i = 0; i < 3; i++) {
    const cx = x + w * (0.28 + i * 0.22);
    const cy = y + 17;
    const lit = i < activeCount;
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fillStyle = lit ? `rgba(114, 217, 240, ${pulse})` : '#222124';
    ctx.fill();
    ctx.strokeStyle = lit ? '#E8FCFF' : '#646268';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Subtle carved seal label above gate
  ctx.font = '700 12px "Jua", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#D9D4C8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeText(`봉인된 석문 (${activeCount}/3)`, x + w / 2, y - 30);
  ctx.fillText(`봉인된 석문 (${activeCount}/3)`, x + w / 2, y - 30);
  ctx.restore();
}

function drawSealMonolith(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  active: boolean,
  time: number
) {
  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(22, 18, 14, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 24, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft aura if activated
  if (active) {
    const pulse = 0.26 + Math.sin(time * 3) * 0.1;
    ctx.fillStyle = `rgba(114, 217, 240, ${pulse})`;
    ctx.beginPath();
    ctx.arc(x, y - 10, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tapered weathered stone obelisk
  ctx.fillStyle = active ? '#63767E' : '#58565A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 16);
  ctx.lineTo(x - 11, y - 34);
  ctx.lineTo(x, y - 48);
  ctx.lineTo(x + 11, y - 34);
  ctx.lineTo(x + 16, y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Carved rune line
  ctx.strokeStyle = active ? '#B5F3FF' : '#35343A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 32);
  ctx.lineTo(x, y + 2);
  ctx.moveTo(x - 6, y - 20);
  ctx.lineTo(x + 6, y - 20);
  ctx.stroke();
  ctx.restore();
}

