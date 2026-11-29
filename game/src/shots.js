// The screenshot scenes behind ?shot=title|fight|clash|ko. Each one plays the
// real rules forward from a fresh world, steered by a simple autopilot, so the
// frame is what a short game really looks like and the same seed always gives
// the same frame.
import { STEP } from './config.js';
import { emptyInput } from './world.js';
import { SCREEN_MATCH_END, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './render.js';

/** A bot's input for one step: walk to the foe, strike in range, block an
// incoming attack, jump a fireball, and throw one when the meter allows. */
export function autopilot(state, index, rng) {
  const me = state.fighters[index];
  const foe = state.fighters[1 - index];
  const input = emptyInput();
  if (me.state === 'ko' || state.phase !== 'fight') return input;
  const dist = Math.abs(foe.x - me.x);
  const closing = foe.x > me.x ? 1 : -1;
  const foeAttacking = foe.state === 'attack';
  const incoming = state.projectiles.some((p) => p.owner !== index
    && Math.sign(p.vx) === Math.sign(me.x - p.x) && Math.abs(p.x - me.x) < 260);

  if (incoming && me.onGround && rng.next() < 0.6) {
    input.jump = true;
    return input;
  }
  if (foeAttacking && dist < 130 && rng.next() < 0.45) {
    input.block = true;
    return input;
  }
  if (dist > 95) {
    if (closing > 0) input.right = true;
    else input.left = true;
    if (me.meter >= 25 && dist > 200 && rng.next() < 0.06) input.special = true;
    return input;
  }
  const roll = rng.next();
  if (roll < 0.34) input.jab = true;
  else if (roll < 0.5) input.heavy = true;
  else if (roll < 0.62 && me.meter >= 25) input.special = true;
  else if (roll < 0.68) input.block = true;
  return input;
}

function runBots(world, seconds, stopWhen) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const rng = world.rng;
    world.step(autopilot(world.state, 0, rng), autopilot(world.state, 1, rng));
    if (stopWhen && stopWhen(world.state)) break;
  }
}

/** Step with no inputs until neither fighter is mid hit-flash (at most a
// dozen steps), so a screenshot never catches a fighter drawn all white. */
function clearFlash(world) {
  for (let i = 0; i < 12; i += 1) {
    if (world.state.fighters.every((f) => f.flash === 0)) break;
    world.step(emptyInput(), emptyInput());
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * title: both fighters idle on the stage. fight: a mid-match exchange.
 * clash: fireballs in the air and both fighters swinging. ko: the round
 * just ended on a knockout.
 */
export function stageShot(name, world) {
  world.resetMatch();
  if (name !== 'fight' && name !== 'clash' && name !== 'ko') {
    runBots(world, 3);
    clearFlash(world);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'ko') {
    runBots(world, 90, (s) => s.phase === 'roundEnd');
    clearFlash(world);
    return { screen: SCREEN_ROUND_END };
  }
  if (name === 'clash') {
    // A scripted exchange, so the frame always shows the fireball in the air:
    // Kira throws one while Bram steps in and winds up a heavy.
    world.resetMatch();
    const s = world.state;
    s.phase = 'fight';
    s.phaseT = 0;
    s.bannerT = 0;
    const [a, b] = s.fighters;
    a.x = 330;
    b.x = 640;
    a.facing = 1;
    b.facing = -1;
    a.meter = 100;
    b.meter = 100;
    const sp = emptyInput();
    sp.special = true;
    for (let i = 0; i < 60; i += 1) {
      const p2 = emptyInput();
      if (i < 14) p2.left = true;
      if (i === 14) p2.heavy = true;
      world.step(i === 0 ? sp : emptyInput(), p2);
      if (s.projectiles.length > 0 && b.attack) break;
    }
    return { screen: SCREEN_PLAY };
  }
  runBots(world, 9);
  clearFlash(world);
  return { screen: SCREEN_PLAY };
}
