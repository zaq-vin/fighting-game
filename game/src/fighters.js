// The two fighters: their look, their reach and their moves. The numbers are
// the match-up — Kira is quick and throws fire, Bram is slow, heavy and hard
// to move — and moves are data, so the world runs either fighter the same way.
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'Kira',
    title: 'the Ember Fox',
    width: 52,
    height: 92,
    walkSpeed: 265,
    jumpSpeed: 800,
    fur: '#e8702a',
    belly: '#ffd9a0',
    dark: '#8a3c12',
    accent: '#ffb347',
    glow: '#ff7a1a',
    moves: {
      jab: { startup: 4, active: 3, recovery: 9, range: 68, damage: 4, chip: 1, hitstun: 11, blockstun: 8, knock: 90, lunge: 70 },
      heavy: { startup: 11, active: 4, recovery: 17, range: 82, damage: 9, chip: 2, hitstun: 17, blockstun: 12, knock: 260, lunge: 100 },
      special: { startup: 15, active: 1, recovery: 21, cost: 25, speed: 430, damage: 7, chip: 2, hitstun: 13, blockstun: 10, knock: 150, size: 14 },
    },
  },
  bram: {
    id: 'bram',
    name: 'Bram',
    title: 'the Stone Boar',
    width: 66,
    height: 104,
    walkSpeed: 205,
    jumpSpeed: 740,
    fur: '#8d7d6b',
    belly: '#c9b8a3',
    dark: '#4c4238',
    accent: '#d8c08a',
    glow: '#c9a86a',
    moves: {
      jab: { startup: 5, active: 3, recovery: 11, range: 72, damage: 5, chip: 1, hitstun: 12, blockstun: 8, knock: 110, lunge: 60 },
      heavy: { startup: 13, active: 5, recovery: 20, range: 86, damage: 11, chip: 3, hitstun: 19, blockstun: 13, knock: 320, lunge: 80 },
      special: { startup: 18, active: 1, recovery: 24, cost: 25, speed: 330, damage: 10, chip: 2, hitstun: 14, blockstun: 11, knock: 200, size: 17 },
    },
  },
};

/** A fresh fighter standing at `x`, facing `facing` (1 right, -1 left). */
export function createFighter(def, x, facing) {
  return {
    def,
    id: def.id,
    x,
    y: 0, // feet; set to the ground by resetFighter
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    state: 'idle', // idle | walk | jump | attack | hit | blockstun | block | ko | win
    stateT: 0,
    attack: null, // { move, phase, t, hasHit } while attacking
    blocking: false,
    onGround: true,
    roundsWon: 0,
    flash: 0,
    walkPhase: 0,
  };
}

/** Put a fighter back on the ground at `x`, facing `facing`, full health. */
export function resetFighter(fighter, x, facing, groundY) {
  fighter.x = x;
  fighter.y = groundY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.hp = 100;
  fighter.meter = 0;
  fighter.state = 'idle';
  fighter.stateT = 0;
  fighter.attack = null;
  fighter.blocking = false;
  fighter.onGround = true;
  fighter.flash = 0;
  fighter.walkPhase = 0;
}

/** The fighter's body box, for hits and separation: { x, y, w, h }, y is top. */
export function bodyBox(fighter) {
  return {
    x: fighter.x - fighter.def.width / 2,
    y: fighter.y - fighter.def.height,
    w: fighter.def.width,
    h: fighter.def.height,
  };
}

/** The box a melee attack threatens while it is active, or null. */
export function attackBox(fighter) {
  if (!fighter.attack || fighter.attack.phase !== 'active') return null;
  const move = fighter.def.moves[fighter.attack.move];
  const front = fighter.x + fighter.facing * (fighter.def.width / 2);
  return {
    x: fighter.facing === 1 ? front : front - move.range,
    y: fighter.y - fighter.def.height + 8,
    w: move.range,
    h: fighter.def.height - 18,
  };
}
