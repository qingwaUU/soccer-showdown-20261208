// Soccer Showdown — input. Keyboard state plus mouse clicks on the pitch,
// with edge-triggered actions (pressed once, not held) for shoot/pass/switch.
window.SS = window.SS || {};
SS.input = (function () {
  const keys = {};
  const pressed = {}; // keys pressed since the last frame was consumed
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let canvas = null;

  function attach(canvasEl) {
    canvas = canvasEl;
    window.addEventListener('keydown', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
        e.preventDefault();
      }
      if (!keys[k]) pressed[k] = true;
      keys[k] = true;
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      keys[k] = false;
    });
    canvasEl.addEventListener('mousedown', (e) => {
      const rect = canvasEl.getBoundingClientRect();
      const scaleX = canvasEl.width / rect.width;
      const scaleY = canvasEl.height / rect.height;
      mouse.x = (e.clientX - rect.left) * scaleX;
      mouse.y = (e.clientY - rect.top) * scaleY;
      mouse.clicked = true;
      mouse.clickX = mouse.x;
      mouse.clickY = mouse.y;
    });
    window.addEventListener('blur', () => {
      for (const k in keys) keys[k] = false;
    });
  }

  function isDown() {
    for (let i = 0; i < arguments.length; i++) {
      if (keys[arguments[i]]) return true;
    }
    return false;
  }

  function wasPressed() {
    for (let i = 0; i < arguments.length; i++) {
      if (pressed[arguments[i]]) return true;
    }
    return false;
  }

  // Movement vector from WASD / arrows, normalised.
  function moveVector() {
    let x = 0;
    let y = 0;
    if (isDown('a', 'ArrowLeft')) x -= 1;
    if (isDown('d', 'ArrowRight')) x += 1;
    if (isDown('w', 'ArrowUp')) y -= 1;
    if (isDown('s', 'ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.sqrt(2);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  function sprinting() {
    return isDown('Shift');
  }

  // Consume the edge-triggered state at the end of each frame.
  function endFrame() {
    for (const k in pressed) pressed[k] = false;
    mouse.clicked = false;
  }

  function getMouse() {
    return mouse;
  }

  return { attach, isDown, wasPressed, moveVector, sprinting, endFrame, getMouse };
})();
