// Keyboard (and mouse) for two players on one keyboard. Each step the loop
// takes one input object per player: held directions and block, and edges for
// jump and attacks, so a tap never fires twice and a hold never repeats.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const P1 = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
const P2 = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', special: 'Slash',
};
const GAME_KEYS = new Set([
  ...Object.values(P1), ...Object.values(P2), 'Space', 'Enter', 'Escape', 'KeyP',
]);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let clicked = false;

  function onKeyDown(event) {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onPointerDown() {
    clicked = true;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  function playerInput(map) {
    return {
      left: held.has(map.left),
      right: held.has(map.right),
      jump: pressed.has(map.jump),
      block: held.has(map.block),
      jab: pressed.has(map.jab),
      heavy: pressed.has(map.heavy),
      special: pressed.has(map.special),
    };
  }

  return {
    /** One input object per player plus action edges; consumes the edges. */
    takeInputs() {
      const out = {
        p1: playerInput(P1),
        p2: playerInput(P2),
        actions: 0,
      };
      if (pressed.has('Enter') || pressed.has('Space') || clicked) out.actions |= ACTION_CONFIRM;
      if (pressed.has('Escape') || pressed.has('KeyP')) out.actions |= ACTION_PAUSE;
      pressed.clear();
      clicked = false;
      return out;
    },
  };
}
