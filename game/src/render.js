// Everything the eye sees: the ember valley stage, the two fighters drawn
// from paths (no image files), the health bars, the banners and the screens.
// It only reads world state, so a screenshot scene and a live fight draw the
// same way.
import { GROUND_Y, MAX_HEALTH, MAX_METER, ROUND_TIME, STAGE_LEFT, STAGE_RIGHT, VIEW_H, VIEW_W } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  const shownHp = [MAX_HEALTH, MAX_HEALTH];

  function drawStage(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#1d1033');
    sky.addColorStop(0.45, '#57203a');
    sky.addColorStop(0.72, '#a03d24');
    sky.addColorStop(1, '#2a140f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Low ember sun and drifting glow.
    const sunX = 700;
    const sunY = 150;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255, 190, 90, 0.85)');
    glow.addColorStop(0.4, 'rgba(255, 110, 40, 0.35)');
    glow.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 190, sunY - 190, 380, 380);
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, TAU);
    ctx.fill();

    // Mountain ridges, far and near.
    ctx.fillStyle = '#3a1f3d';
    ctx.beginPath();
    ctx.moveTo(0, 330);
    for (let x = 0; x <= VIEW_W; x += 60) ctx.lineTo(x, 300 - Math.sin(x * 0.011 + 1.7) * 46 - Math.sin(x * 0.004) * 30);
    ctx.lineTo(VIEW_W, 470);
    ctx.lineTo(0, 470);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#241226';
    ctx.beginPath();
    ctx.moveTo(0, 380);
    for (let x = 0; x <= VIEW_W; x += 48) ctx.lineTo(x, 360 - Math.sin(x * 0.017 + 4.2) * 30);
    ctx.lineTo(VIEW_W, 470);
    ctx.lineTo(0, 470);
    ctx.closePath();
    ctx.fill();

    // Torches at both ends, flames flickering with time.
    for (const tx of [90, VIEW_W - 90]) {
      const flick = Math.sin(t * 0.35 + tx) * 3 + Math.sin(t * 0.9 + tx * 2) * 1.5;
      ctx.fillStyle = '#4a2c14';
      ctx.fillRect(tx - 4, 400, 8, 70);
      const fg = ctx.createRadialGradient(tx, 392, 2, tx, 392, 42);
      fg.addColorStop(0, 'rgba(255, 200, 90, 0.8)');
      fg.addColorStop(1, 'rgba(255, 120, 20, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(tx - 42, 350, 84, 84);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(tx - 9, 402);
      ctx.quadraticCurveTo(tx - 12, 384 + flick, tx, 372 + flick);
      ctx.quadraticCurveTo(tx + 12, 384 + flick, tx + 9, 402);
      ctx.closePath();
      ctx.fill();
    }

    // The fighting ground: packed earth over dark rock.
    ctx.fillStyle = '#241a12';
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
    ctx.fillStyle = '#6d4a2c';
    for (let x = 20; x < VIEW_W; x += 74) {
      ctx.fillRect(x, GROUND_Y + 22 + (x % 3) * 4, 34, 4);
    }
    ctx.strokeStyle = 'rgba(255, 170, 80, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(STAGE_LEFT, GROUND_Y);
    ctx.lineTo(STAGE_RIGHT, GROUND_Y);
    ctx.stroke();
  }

  function drawShadow(f) {
    const squash = f.onGround ? 1 : 0.45;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 8, f.def.width * 0.62 * squash + 8, 7, 0, 0, TAU);
    ctx.fill();
  }

  function drawKira(f, t) {
    const d = f.def;
    const bob = f.state === 'idle' || f.state === 'block' ? Math.sin(t * 0.11) * 2 : 0;
    const lean = f.state === 'hit' ? -0.22 * f.facing : f.state === 'attack' ? 0.16 * f.facing : 0;
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    if (f.state === 'ko') {
      ctx.rotate(-Math.PI / 2 * f.facing);
      ctx.translate(0, -6);
    } else {
      ctx.rotate(lean * 0.4);
      ctx.scale(f.facing, 1);
    }
    const flash = f.flash > 0;
    ctx.fillStyle = flash ? '#ffffff' : d.fur;
    // Tail, sweeping back with an ember tip.
    ctx.beginPath();
    ctx.moveTo(-14, -58);
    ctx.quadraticCurveTo(-52, -66 + Math.sin(t * 0.16) * 5, -58, -34);
    ctx.quadraticCurveTo(-34, -26, -16, -34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.glow;
    ctx.beginPath();
    ctx.arc(-56, -42 + Math.sin(t * 0.16) * 4, 7, 0, TAU);
    ctx.fill();
    // Legs.
    ctx.fillStyle = flash ? '#ffffff' : d.dark;
    const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 7 : 0;
    ctx.fillRect(-14, -26, 9, 26 + (step > 0 ? step * 0.4 : 0));
    ctx.fillRect(4, -26, 9, 26 + (step < 0 ? -step * 0.4 : 0));
    // Body and cream belly.
    ctx.fillStyle = flash ? '#ffffff' : d.fur;
    rr(ctx, -20, -72, 40, 50, 14);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : d.belly;
    rr(ctx, -12, -66, 24, 38, 10);
    ctx.fill();
    // Attacking arm, reaching out with the phase.
    const reach = f.attack && f.attack.phase === 'active' ? 30 : f.attack ? 14 : 8;
    ctx.fillStyle = flash ? '#ffffff' : d.fur;
    ctx.beginPath();
    ctx.arc(16 + reach * 0.5, -56, 8, 0, TAU);
    ctx.fill();
    ctx.fillRect(12, -62, reach, 11);
    // Head, ears, snout and eye.
    ctx.fillStyle = flash ? '#ffffff' : d.fur;
    ctx.beginPath();
    ctx.arc(6, -82, 17, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, -94);
    ctx.lineTo(-2, -110);
    ctx.lineTo(4, -94);
    ctx.closePath();
    ctx.moveTo(10, -96);
    ctx.lineTo(16, -110);
    ctx.lineTo(20, -94);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.belly;
    ctx.beginPath();
    ctx.moveTo(16, -80);
    ctx.lineTo(30, -74);
    ctx.lineTo(16, -68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d1033';
    ctx.beginPath();
    ctx.arc(12, -86, 2.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawBram(f, t) {
    const d = f.def;
    const bob = f.state === 'idle' || f.state === 'block' ? Math.sin(t * 0.09 + 2) * 1.5 : 0;
    const lean = f.state === 'hit' ? -0.2 * f.facing : f.state === 'attack' ? 0.18 * f.facing : 0;
    ctx.save();
    ctx.translate(f.x, f.y + bob);
    if (f.state === 'ko') {
      ctx.rotate(-Math.PI / 2 * f.facing);
      ctx.translate(0, -8);
    } else {
      ctx.rotate(lean * 0.35);
      ctx.scale(f.facing, 1);
    }
    const flash = f.flash > 0;
    // Bristle ridge along the back.
    ctx.fillStyle = flash ? '#ffffff' : d.dark;
    for (let i = 0; i < 5; i += 1) {
      const bx = -26 + i * 11;
      ctx.beginPath();
      ctx.moveTo(bx, -88);
      ctx.lineTo(bx + 6, -102 - (i % 2) * 4);
      ctx.lineTo(bx + 12, -88);
      ctx.closePath();
      ctx.fill();
    }
    // Heavy legs.
    ctx.fillStyle = flash ? '#ffffff' : d.dark;
    const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 6 : 0;
    ctx.fillRect(-24, -30, 13, 30 + (step > 0 ? step * 0.4 : 0));
    ctx.fillRect(10, -30, 13, 30 + (step < 0 ? -step * 0.4 : 0));
    // Bulky body and pale belly.
    ctx.fillStyle = flash ? '#ffffff' : d.fur;
    rr(ctx, -30, -88, 60, 60, 18);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : d.belly;
    rr(ctx, -20, -80, 40, 44, 12);
    ctx.fill();
    // Shoulder and a heavy arm.
    const reach = f.attack && f.attack.phase === 'active' ? 34 : f.attack ? 16 : 8;
    ctx.fillStyle = flash ? '#ffffff' : d.dark;
    ctx.beginPath();
    ctx.arc(24 + reach * 0.5, -62, 11, 0, TAU);
    ctx.fill();
    ctx.fillRect(18, -70, reach, 15);
    // Head: broad snout, tusks, small ears, angry eye.
    ctx.fillStyle = flash ? '#ffffff' : d.fur;
    ctx.beginPath();
    ctx.arc(14, -92, 20, 0, TAU);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : d.belly;
    rr(ctx, 22, -88, 22, 16, 7);
    ctx.fill();
    ctx.fillStyle = '#f5ead6';
    ctx.beginPath();
    ctx.moveTo(28, -74);
    ctx.lineTo(32, -86);
    ctx.lineTo(36, -74);
    ctx.closePath();
    ctx.moveTo(38, -74);
    ctx.lineTo(42, -86);
    ctx.lineTo(46, -74);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : d.fur;
    ctx.beginPath();
    ctx.moveTo(-2, -104);
    ctx.lineTo(2, -118);
    ctx.lineTo(8, -104);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d1033';
    ctx.beginPath();
    ctx.arc(18, -98, 3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawFighter(f, t) {
    drawShadow(f);
    if (f.id === 'kira') drawKira(f, t);
    else drawBram(f, t);
    if (f.state === 'block') {
      ctx.strokeStyle = 'rgba(159, 196, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(f.x + f.facing * (f.def.width / 2 + 4), f.y - f.def.height * 0.6, 26, -1.2, 1.2);
      ctx.stroke();
    }
  }

  function drawProjectiles(state) {
    for (const p of state.projectiles) {
      if (p.kind === 'kira') {
        const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.size + 12);
        g.addColorStop(0, 'rgba(255, 220, 140, 0.95)');
        g.addColorStop(0.5, 'rgba(255, 120, 26, 0.8)');
        g.addColorStop(1, 'rgba(255, 80, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + 12, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fff3c9';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.55, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = '#8d7d6b';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#c9b8a3';
        ctx.beginPath();
        ctx.arc(p.x - 4, p.y - 5, p.size * 0.45, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(201, 168, 106, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + 4, 0, TAU);
        ctx.stroke();
      }
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBar(x, y, w, h, frac, lagFrac, fill, flip) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    rr(ctx, x - 2, y - 2, w + 4, h + 4, 4);
    ctx.fill();
    ctx.fillStyle = '#f5ead6';
    const lagW = Math.max(0, w * lagFrac);
    if (flip) ctx.fillRect(x + w - lagW, y, lagW, h);
    else ctx.fillRect(x, y, lagW, h);
    ctx.fillStyle = fill;
    const fw = Math.max(0, w * frac);
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
  }

  function drawHud(state) {
    const [a, b] = state.fighters;
    for (let i = 0; i < 2; i += 1) {
      const f = state.fighters[i];
      shownHp[i] += (f.hp - shownHp[i]) * 0.18;
      if (Math.abs(f.hp - shownHp[i]) < 0.4) shownHp[i] = f.hp;
    }
    ctx.textBaseline = 'alphabetic';
    // Names and round pips.
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.textAlign = 'left';
    ctx.fillText(`${a.def.name} · ${a.def.title}`, 30, 34);
    ctx.textAlign = 'right';
    ctx.fillText(`${b.def.name} · ${b.def.title}`, VIEW_W - 30, 34);
    for (let i = 0; i < 2; i += 1) {
      for (let p = 0; p < 2; p += 1) {
        ctx.fillStyle = p < state.fighters[i].roundsWon ? '#ffb347' : 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(i === 0 ? 40 + p * 22 : VIEW_W - 40 - p * 22, 52, 6, 0, TAU);
        ctx.fill();
      }
    }
    // Health bars with a pale lagging bar.
    drawBar(30, 62, 380, 18, a.hp / MAX_HEALTH, shownHp[0] / MAX_HEALTH, '#ff5a3c', false);
    drawBar(VIEW_W - 410, 62, 380, 18, b.hp / MAX_HEALTH, shownHp[1] / MAX_HEALTH, '#ff5a3c', true);
    // Meter bars.
    drawBar(30, 86, 220, 8, a.meter / MAX_METER, a.meter / MAX_METER, '#ffb347', false);
    drawBar(VIEW_W - 250, 86, 220, 8, b.meter / MAX_METER, b.meter / MAX_METER, '#ffb347', true);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 217, 160, 0.8)';
    ctx.textAlign = 'left';
    ctx.fillText('EMBER', 30, 106);
    ctx.textAlign = 'right';
    ctx.fillText('EMBER', VIEW_W - 30, 106);
    // Timer in the middle.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, 74, 30, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, 74, 30, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const left = Math.max(0, Math.ceil(ROUND_TIME - state.timerFrames / 60));
    ctx.fillText(String(left), VIEW_W / 2, 83);
    // Combo callout.
    if (state.combo.count >= 2) {
      const att = state.fighters[state.combo.attacker];
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillStyle = '#ffb347';
      ctx.textAlign = att.facing === 1 ? 'left' : 'right';
      ctx.fillText(`${state.combo.count} HITS!`, att.facing === 1 ? 40 : VIEW_W - 40, 170);
    }
  }

  function drawBanner(state) {
    if (state.bannerT <= 0 || !state.banner) return;
    const pop = state.bannerT > 120 ? 1 : 0.7 + 0.3 * Math.sin((state.bannerT / 120) * Math.PI);
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.bannerT / 24 + 0.4);
    ctx.translate(VIEW_W / 2, 220);
    ctx.scale(pop, pop);
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20, 8, 4, 0.9)';
    ctx.strokeText(state.banner, 0, 0);
    ctx.fillStyle = state.banner === 'K.O.!' ? '#ff5a3c' : '#ffd9a0';
    ctx.fillText(state.banner, 0, 0);
    ctx.restore();
  }

  function drawTitle(state, t) {
    ctx.fillStyle = 'rgba(15, 6, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(20, 8, 4, 0.9)';
    ctx.strokeText('EMBER CLASH', VIEW_W / 2, 170);
    const grad = ctx.createLinearGradient(0, 110, 0, 175);
    grad.addColorStop(0, '#ffe1a8');
    grad.addColorStop(1, '#ff7a1a');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', VIEW_W / 2, 170);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Kira the Ember Fox  vs  Bram the Stone Boar', VIEW_W / 2, 210);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 233, 200, 0.9)';
    ctx.fillText('First to 2 rounds takes the match. Fireballs cost ember — build it by landing hits.', VIEW_W / 2, 246);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    if (Math.floor(t / 30) % 2 === 0) ctx.fillText('Press Enter or click to fight', VIEW_W / 2, 300);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 233, 200, 0.75)';
    ctx.textAlign = 'left';
    ctx.fillText('P1 — Kira:  A / D move · W jump · S block · F jab · G heavy · H fireball', 150, 360);
    ctx.fillText('P2 — Bram:  ← / → move · ↑ jump · ↓ block · , jab · . heavy · / stone', 150, 386);
    ctx.textAlign = 'center';
    ctx.fillText('Esc pauses · First to 2 rounds wins · 60 second rounds', VIEW_W / 2, 424);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 5, 12, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('PAUSED', VIEW_W / 2, 260);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Esc to keep fighting', VIEW_W / 2, 296);
  }

  function drawMatchEnd(state) {
    ctx.fillStyle = 'rgba(15, 6, 20, 0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20, 8, 4, 0.9)';
    const text = `${state.winner ? state.winner.def.name : 'Nobody'} WINS!`;
    ctx.strokeText(text, VIEW_W / 2, 240);
    ctx.fillStyle = '#ffb347';
    ctx.fillText(text, VIEW_W / 2, 240);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Press Enter or click for a rematch', VIEW_W / 2, 288);
  }

  function draw(state, screen) {
    const t = state.frame;
    drawStage(t);
    if (screen === SCREEN_TITLE) {
      drawFighter(state.fighters[0], t);
      drawFighter(state.fighters[1], t);
      drawParticles(state);
      drawTitle(state, t);
      return;
    }
    drawFighter(state.fighters[0], t);
    drawFighter(state.fighters[1], t);
    drawProjectiles(state);
    drawParticles(state);
    drawHud(state);
    drawBanner(state);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_MATCH_END) drawMatchEnd(state);
  }

  return { draw };
}
