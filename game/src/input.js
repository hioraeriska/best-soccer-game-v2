// Harbour Lights Cup — keyboard + mouse input.
// Produces one input frame per tick: movement vector, edge-triggered
// shoot/pass, and click-to-switch. Also tracks menu keys (start/restart).

export function createInput() {
  return {
    keys: new Set(),
    moveX: 0,
    moveY: 0,
    shoot: false,
    pass: false,
    startPressed: false,
    restartPressed: false,
    click: null,
    switchTo: -1,
  };
}

const MOVE_KEYS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

export function attachInput(input, canvas, callbacks) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    if (event.code === 'Space') {
      input.shoot = true;
      event.preventDefault();
    }
    if (event.code === 'KeyX') input.pass = true;
    if (event.code === 'Enter') input.startPressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'Tab') {
      callbacks.cyclePlayer();
      event.preventDefault();
    }
    if (MOVE_KEYS[event.code]) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.click = { x, y };
    callbacks.clickAt(x, y);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });
}

export function pollInput(input) {
  let mx = 0;
  let my = 0;
  for (const code of input.keys) {
    const dir = MOVE_KEYS[code];
    if (dir) {
      mx += dir[0];
      my += dir[1];
    }
  }
  input.moveX = mx;
  input.moveY = my;
  const frame = {
    moveX: input.moveX,
    moveY: input.moveY,
    shoot: input.shoot,
    pass: input.pass,
    switchTo: input.switchTo,
  };
  input.shoot = false;
  input.pass = false;
  input.switchTo = -1;
  input.startPressed = false;
  input.restartPressed = false;
  input.click = null;
  return frame;
}
