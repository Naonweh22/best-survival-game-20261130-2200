// Keyboard and pointer input. Held keys steer the player; one-shot presses (interact, craft,
// eat, pause) are queued as flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice. Mouse clicks arrive in world coordinates through
// `setWorldPoint`, which the renderer supplies each frame.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas, toWorld) {
  const keys = new Set();
  let actions = 0;
  let click = null;
  let interact = false;
  let craftToggle = false;
  let craftChoice = null;
  let eat = false;
  let select = null;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code) || DOWN.has(event.code) || LEFT.has(event.code) || RIGHT.has(event.code)) {
      keys.add(event.code);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyE') {
      if (!event.repeat) interact = true;
    } else if (event.code === 'KeyB') {
      if (!event.repeat) craftToggle = true;
    } else if (event.code === 'KeyF' || event.code === 'KeyQ') {
      if (!event.repeat) eat = true;
    } else if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
      if (!event.repeat) craftChoice = event.code === 'Digit1' ? 'campfire' : event.code === 'Digit2' ? 'wall' : 'torch';
    } else if (event.code === 'Digit4' || event.code === 'Digit5') {
      if (!event.repeat) select = event.code === 'Digit4' ? 3 : 4;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const point = toWorld(event.clientX - rect.left, event.clientY - rect.top);
    if (point) click = point;
    else actions |= ACTION_CONFIRM;
  });

  return {
    /** Movement -1..1 on each axis, from the held keys. */
    movement() {
      const left = [...LEFT].some((code) => keys.has(code));
      const right = [...RIGHT].some((code) => keys.has(code));
      const up = [...UP].some((code) => keys.has(code));
      const down = [...DOWN].some((code) => keys.has(code));
      return { mx: (right ? 1 : 0) - (left ? 1 : 0), my: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The frame's world input: click point, interact, craft, eat and hotbar selection. */
    takeFrame() {
      const frame = {
        click,
        interact,
        craftToggle,
        craftChoice,
        eat,
        select,
      };
      click = null;
      interact = false;
      craftToggle = false;
      craftChoice = null;
      eat = false;
      select = null;
      return frame;
    },
  };
}
