// The fight itself, as pure simulation: no DOM, no canvas, so the same code
// runs in the browser and in a headless test. Two fighters, projectiles and
// particles advance in fixed 1/60 s steps; rounds, the timer, combos, hitstop
// and KO slow-mo all live here.
import {
  COMBO_WINDOW,
  EVENT_BLOCK,
  EVENT_FIREBALL,
  EVENT_HIT,
  EVENT_KO,
  EVENT_MATCH,
  EVENT_ROUND,
  EVENT_TIMEOUT,
  FIGHT_BANNER_FRAMES,
  GRAVITY,
  GROUND_Y,
  HITSTOP_HEAVY,
  HITSTOP_JAB,
  HITSTOP_KO,
  HITSTOP_SPECIAL,
  INTRO_FRAMES,
  KO_SLOWMO_FRAMES,
  MAX_HEALTH,
  MAX_METER,
  ROUND_END_FRAMES,
  ROUND_TIME,
  ROUNDS_TO_WIN,
  SPECIAL_COST,
  STAGE_LEFT,
  STAGE_RIGHT,
  STEP,
} from './config.js';
import { FIGHTERS, attackBox, bodyBox, createFighter, resetFighter } from './fighters.js';

/** A neutral input object: nothing held, nothing pressed. */
export function emptyInput() {
  return { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(rng) {
  const state = {
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    round: 1,
    timerFrames: 0,
    hitstop: 0,
    slowmo: 0,
    slowmoTick: 0,
    banner: '',
    bannerT: 0,
    roundWinner: null,
    winner: null,
    fighters: [
      createFighter(FIGHTERS.kira, 300, 1),
      createFighter(FIGHTERS.bram, 660, -1),
    ],
    projectiles: [],
    particles: [],
    combo: { attacker: -1, count: 0, timer: 0 },
    frame: 0,
  };

  function spawnParticle(x, y, vx, vy, life, size, color, grav) {
    if (state.particles.length > 220) return;
    state.particles.push({ x, y, vx, vy, life, maxLife: life, size, color, grav });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng.next() * Math.PI * 2;
      const v = speed * (0.4 + rng.next() * 0.8);
      spawnParticle(x, y, Math.cos(angle) * v, Math.sin(angle) * v - 60, 14 + rng.int(14), 2 + rng.next() * 3, color, 500);
    }
  }

  function spawnEmber() {
    spawnParticle(
      STAGE_LEFT + rng.next() * (STAGE_RIGHT - STAGE_LEFT),
      GROUND_Y - rng.next() * 30,
      rng.range(-8, 8), rng.range(-46, -18),
      90 + rng.int(90), 1.5 + rng.next() * 2,
      rng.pick(['#ff9a3c', '#ffb347', '#ff6a00']), 0,
    );
  }

  function resetRound() {
    resetFighter(state.fighters[0], 300, 1, GROUND_Y);
    resetFighter(state.fighters[1], 660, -1, GROUND_Y);
    state.projectiles = [];
    state.particles = [];
    state.combo = { attacker: -1, count: 0, timer: 0 };
    state.timerFrames = 0;
    state.hitstop = 0;
    state.slowmo = 0;
    state.phase = 'intro';
    state.phaseT = 0;
    state.roundWinner = null;
    state.banner = `ROUND ${state.round}`;
    state.bannerT = INTRO_FRAMES;
  }

  function resetMatch() {
    state.round = 1;
    state.winner = null;
    state.fighters[0].roundsWon = 0;
    state.fighters[1].roundsWon = 0;
    resetRound();
  }

  function startAttack(fighter, moveName) {
    const move = fighter.def.moves[moveName];
    if (moveName === 'special') {
      if (fighter.meter < (move.cost ?? SPECIAL_COST)) return false;
      fighter.meter -= move.cost ?? SPECIAL_COST;
    }
    fighter.attack = { move: moveName, phase: 'startup', t: 0, hasHit: false };
    fighter.state = 'attack';
    fighter.stateT = 0;
    fighter.blocking = false;
    fighter.vx = fighter.facing * (move.lunge ?? 0);
    return true;
  }

  function endRound(winnerIndex, reason) {
    const winner = winnerIndex === null ? null : state.fighters[winnerIndex];
    const loser = winnerIndex === null ? null : state.fighters[1 - winnerIndex];
    state.roundWinner = winner;
    state.projectiles = [];
    if (winner) {
      winner.roundsWon += 1;
      winner.state = 'win';
      winner.attack = null;
    }
    if (loser) {
      loser.attack = null;
      if (loser.hp <= 0) loser.state = 'ko';
    }
    state.banner = reason === 'ko' ? 'K.O.!' : 'TIME UP';
    state.bannerT = ROUND_END_FRAMES;
    state.phase = 'roundEnd';
    state.phaseT = 0;
    if (reason === 'ko') {
      state.slowmo = KO_SLOWMO_FRAMES;
      state.hitstop = HITSTOP_KO;
    }
    return reason === 'ko' ? EVENT_KO : EVENT_TIMEOUT;
  }

  function applyHit(attIndex, defIndex, move, isProjectile, hitX, hitY) {
    const att = state.fighters[attIndex];
    const def = state.fighters[defIndex];
    if (def.hp <= 0 || def.state === 'ko' || state.phase !== 'fight') return 0;
    const blocking = def.blocking && def.onGround && def.state === 'block';
    let events = 0;
    if (blocking) {
      def.hp = Math.max(0, def.hp - move.chip);
      def.state = 'blockstun';
      def.stateT = move.blockstun;
      def.vx = att.facing * 50;
      def.meter = Math.min(MAX_METER, def.meter + 2);
      burst(hitX, hitY, '#9fc4ff', 6, 160);
      events |= EVENT_BLOCK;
    } else {
      def.hp = Math.max(0, def.hp - move.damage);
      def.state = 'hit';
      def.stateT = move.hitstun;
      def.attack = null;
      def.vx = att.facing * (move.knock ?? 120);
      def.flash = 4;
      att.meter = Math.min(MAX_METER, att.meter + move.damage);
      def.meter = Math.min(MAX_METER, def.meter + 4);
      burst(hitX, hitY, att.def.glow, 12, 260);
      burst(hitX, hitY, '#ffffff', 5, 180);
      const stop = isProjectile ? HITSTOP_SPECIAL : move.damage >= 9 ? HITSTOP_HEAVY : HITSTOP_JAB;
      state.hitstop = Math.max(state.hitstop, stop);
      if (state.combo.attacker === attIndex && state.combo.timer > 0) state.combo.count += 1;
      else state.combo = { attacker: attIndex, count: 1, timer: 0 };
      state.combo.timer = COMBO_WINDOW;
      events |= EVENT_HIT;
    }
    return events;
  }

  function stepFighter(index, input, foe) {
    const f = state.fighters[index];
    if (f.state === 'ko' || f.state === 'win') {
      f.vx *= 0.86;
      return 0;
    }
    if (f.state === 'hit' || f.state === 'blockstun') {
      f.stateT -= 1;
      f.vx *= 0.86;
      if (f.stateT <= 0) {
        f.state = 'idle';
        f.stateT = 0;
      }
      return 0;
    }
    if (f.state === 'attack' && f.attack) {
      const move = f.def.moves[f.attack.move];
      f.attack.t += 1;
      f.vx *= 0.8;
      if (f.attack.phase === 'startup' && f.attack.t >= move.startup) {
        f.attack.phase = 'active';
        f.attack.t = 0;
        if (f.attack.move === 'special') {
          state.projectiles.push({
            x: f.x + f.facing * (f.def.width / 2 + 16),
            y: f.y - f.def.height * 0.55,
            vx: f.facing * move.speed,
            owner: index,
            move,
            size: move.size,
            kind: f.id,
            trail: 0,
          });
          f.attack.hasHit = true;
          return EVENT_FIREBALL;
        }
      } else if (f.attack.phase === 'active') {
        if (!f.attack.hasHit && f.attack.move !== 'special') {
          const box = attackBox(f);
          if (box && boxesOverlap(box, bodyBox(foe))) {
            f.attack.hasHit = true;
            const hitX = foe.x - foe.facing * (foe.def.width / 2);
            return applyHit(index, 1 - index, move, false, hitX, foe.y - foe.def.height * 0.55);
          }
        }
        if (f.attack.t >= move.active) {
          f.attack.phase = 'recovery';
          f.attack.t = 0;
        }
      } else if (f.attack.phase === 'recovery' && f.attack.t >= move.recovery) {
        f.attack = null;
        f.state = 'idle';
      }
      return 0;
    }

    // Idle, walking, jumping or blocking: read the input.
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (input.block && f.onGround) {
      f.state = 'block';
      f.blocking = true;
      f.vx = 0;
    } else {
      f.blocking = false;
      if (input.jump && f.onGround) {
        f.vy = -f.def.jumpSpeed;
        f.onGround = false;
        f.state = 'jump';
      } else if (input.jab && f.onGround) {
        startAttack(f, 'jab');
      } else if (input.heavy && f.onGround) {
        startAttack(f, 'heavy');
      } else if (input.special && f.onGround) {
        startAttack(f, 'special');
      } else if (dir !== 0 && f.onGround) {
        f.state = 'walk';
        f.vx = dir * f.def.walkSpeed;
        f.walkPhase += STEP * 10;
      } else if (f.onGround) {
        f.state = 'idle';
        f.vx = 0;
      }
    }
    return 0;
  }

  function integrate(f) {
    f.x += f.vx * STEP;
    f.y += f.vy * STEP;
    if (!f.onGround) {
      f.vy += GRAVITY * STEP;
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
        f.onGround = true;
        if (f.state === 'jump') f.state = 'idle';
      }
    }
    f.x = Math.max(STAGE_LEFT + f.def.width / 2, Math.min(STAGE_RIGHT - f.def.width / 2, f.x));
  }

  function step(p1, p2) {
    let events = 0;
    state.frame += 1;
    for (const f of state.fighters) if (f.flash > 0) f.flash -= 1;

    if (state.hitstop > 0) {
      state.hitstop -= 1;
      return 0;
    }
    if (state.slowmo > 0) {
      state.slowmo -= 1;
      state.slowmoTick = (state.slowmoTick + 1) % 4;
      if (state.slowmoTick !== 0) return 0;
    }

    if (state.bannerT > 0) state.bannerT -= 1;

    if (state.phase === 'intro') {
      state.phaseT += 1;
      if (state.phaseT >= INTRO_FRAMES) {
        state.phase = 'fight';
        state.phaseT = 0;
        state.banner = 'FIGHT!';
        state.bannerT = FIGHT_BANNER_FRAMES;
      }
      return 0;
    }

    if (state.phase === 'roundEnd') {
      state.phaseT += 1;
      updateParticles();
      if (state.phaseT >= ROUND_END_FRAMES) {
        events |= EVENT_ROUND;
        if (state.roundWinner && state.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
          state.winner = state.roundWinner;
          state.phase = 'matchEnd';
          state.banner = `${state.winner.def.name} WINS!`;
          state.bannerT = 600;
          events |= EVENT_MATCH;
        } else if (state.roundWinner) {
          state.round += 1;
          resetRound();
        } else {
          resetRound();
        }
      }
      return events;
    }

    if (state.phase === 'matchEnd') {
      updateParticles();
      return 0;
    }

    // phase === 'fight'
    state.timerFrames += 1;
    if (state.combo.timer > 0) {
      state.combo.timer -= 1;
      if (state.combo.timer === 0) state.combo = { attacker: -1, count: 0, timer: 0 };
    }
    if (rng.next() < 0.1) spawnEmber();

    // Face each other while both are free on the ground.
    const [a, b] = state.fighters;
    const free = (f) => f.onGround && (f.state === 'idle' || f.state === 'walk' || f.state === 'block');
    if (free(a) && free(b)) {
      a.facing = b.x >= a.x ? 1 : -1;
      b.facing = a.x >= b.x ? 1 : -1;
    }

    events |= stepFighter(0, p1, b);
    events |= stepFighter(1, p2, a);
    integrate(a);
    integrate(b);

    // Bodies cannot pass through each other.
    const minGap = (a.def.width + b.def.width) / 2 - 6;
    const gap = Math.abs(a.x - b.x);
    if (gap < minGap && a.y > GROUND_Y - 120 && b.y > GROUND_Y - 120) {
      const push = (minGap - gap) / 2;
      const dir = a.x < b.x ? -1 : 1;
      a.x = Math.max(STAGE_LEFT + a.def.width / 2, a.x + dir * push);
      b.x = Math.min(STAGE_RIGHT - b.def.width / 2, b.x - dir * push);
    }

    // Projectiles fly, leave a trail and burst on a hit.
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const p = state.projectiles[i];
      p.x += p.vx * STEP;
      p.trail += 1;
      if (p.trail % 2 === 0) {
        spawnParticle(p.x, p.y, -p.vx * 0.08, rng.range(-14, 14), 12, 3, p.kind === 'kira' ? '#ff8a2a' : '#c9a86a', 0);
      }
      const foe = state.fighters[1 - p.owner];
      const box = bodyBox(foe);
      const hit = foe.hp > 0 && foe.state !== 'ko'
        && p.x + p.size > box.x && p.x - p.size < box.x + box.w
        && p.y + p.size > box.y && p.y - p.size < box.y + box.h;
      if (hit) {
        events |= applyHit(p.owner, 1 - p.owner, p.move, true, p.x, p.y);
        state.projectiles.splice(i, 1);
      } else if (p.x < STAGE_LEFT - 60 || p.x > STAGE_RIGHT + 60) {
        burst(p.x, Math.max(80, p.y), p.kind === 'kira' ? '#ff8a2a' : '#c9a86a', 6, 140);
        state.projectiles.splice(i, 1);
      }
    }

    updateParticles();

    // A KO or the clock ends the round.
    if (state.phase === 'fight') {
      if (a.hp <= 0 || b.hp <= 0) {
        events |= endRound(a.hp <= 0 ? 1 : 0, 'ko');
      } else if (state.timerFrames >= ROUND_TIME * 60) {
        const winner = a.hp === b.hp ? null : a.hp > b.hp ? 0 : 1;
        events |= endRound(winner, 'timeout');
      }
    }
    return events;
  }

  function updateParticles() {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= 1;
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
      p.vy += (p.grav ?? 0) * STEP;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  resetRound();

  return { state, step, resetMatch, resetRound, rng };
}
