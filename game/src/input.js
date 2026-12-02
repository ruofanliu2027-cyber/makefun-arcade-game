// Keyboard and mouse state for the game. Modules read the shared `keys`
// set and the pointer position; edge-triggered presses (pause, restart)
// are tracked separately so one tap fires once.

export const keys = new Set();
export const pointer = { x: 480, y: 600, down: false, inside: false };
const pressedOnce = new Set();

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!keys.has(event.key)) pressedOnce.add(event.key);
    keys.add(event.key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key));
  window.addEventListener('blur', () => {
    keys.clear();
    pointer.down = false;
  });

  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    pressedOnce.add('pointer');
  });
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });
}

// True once per physical press of the named key (' ' for Space, 'p', ...).
export function wasPressed(key) {
  if (pressedOnce.has(key)) {
    pressedOnce.delete(key);
    return true;
  }
  return false;
}

export function clearPresses() {
  pressedOnce.clear();
}
