// Boot and the one loop: input is read every step, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between title, fight, paused, round end and match end screens.
//
// ?seed=N fixes the fight's randomness. ?shot=title|fight|clash|ko (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { EVENT_BLOCK, EVENT_FIREBALL, EVENT_HIT, EVENT_KO, EVENT_MATCH, EVENT_ROUND, EVENT_TIMEOUT, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_MATCH_END, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screens
  // change and the big moments.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    audio.ensure();
    world.resetMatch();
    screen = SCREEN_PLAY;
    announce('Round 1. Kira versus Bram. Fight!');
  }

  function handleEvents(events) {
    if (events & EVENT_HIT) audio.sfx('hit');
    if (events & EVENT_BLOCK) audio.sfx('block');
    if (events & EVENT_FIREBALL) audio.sfx('fireball');
    if (events & EVENT_KO) {
      audio.sfx('ko');
      announce(`Knockout! ${world.state.roundWinner ? world.state.roundWinner.def.name : 'Nobody'} takes round ${world.state.round}.`);
    }
    if (events & EVENT_TIMEOUT) announce(`Time up! ${world.state.roundWinner ? world.state.roundWinner.def.name : 'Nobody'} takes the round.`);
    if (events & EVENT_ROUND) audio.sfx('round');
    if (events & EVENT_MATCH) {
      screen = SCREEN_MATCH_END;
      announce(`${world.state.winner ? world.state.winner.def.name : 'Nobody'} wins the match!`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const { p1, p2, actions } = input.takeInputs();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_MATCH_END) startMatch();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Fighting.');
      }
    }
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        handleEvents(world.step(p1, p2));
        accumulator -= STEP;
        if (world.state.phase === 'roundEnd') screen = SCREEN_ROUND_END;
        if (world.state.phase === 'matchEnd') screen = SCREEN_MATCH_END;
      }
    } else if (screen === SCREEN_ROUND_END) {
      while (accumulator >= STEP) {
        handleEvents(world.step(p1, p2));
        accumulator -= STEP;
        if (world.state.phase === 'fight') screen = SCREEN_PLAY;
        if (world.state.phase === 'matchEnd') screen = SCREEN_MATCH_END;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen);
  }

  // Leaving the tab pauses a running fight rather than letting it run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Press Enter or click to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
