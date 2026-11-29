// Ember Clash: the numbers every other module shares. One place to tune the
// fight — the stage, the clock, the physics and the feel (hitstop, slow-mo).
export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 470;
export const STAGE_LEFT = 46;
export const STAGE_RIGHT = 914;
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 2400;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 25;
export const COMBO_WINDOW = 75; // frames a combo stays open after a hit
export const KO_SLOWMO_FRAMES = 75;
export const SLOWMO_SCALE = 0.22;
export const INTRO_FRAMES = 95;
export const FIGHT_BANNER_FRAMES = 32;
export const ROUND_END_FRAMES = 150;
export const HITSTOP_JAB = 3;
export const HITSTOP_HEAVY = 5;
export const HITSTOP_SPECIAL = 4;
export const HITSTOP_KO = 8;

// Event bits a world step returns, so the loop knows what to announce or play.
export const EVENT_HIT = 1;
export const EVENT_FIREBALL = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_MATCH = 16;
export const EVENT_BLOCK = 32;
export const EVENT_TIMEOUT = 64;
