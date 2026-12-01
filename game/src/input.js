// Keyboard and mouse state: arrows / A-D steer, Space or click fires the pulse,
// P or Escape pauses, R restarts, M mutes. The mouse steers the skiff directly
// toward the pointer's x while the pointer is down or moving over the canvas.
export function createInput(canvas, onAction) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    up: false,
    down: false,
    mouseX: null,
    mouseActive: false,
    fireQueued: false,
  };

  function refreshDirections() {
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.up = keys.has('ArrowUp') || keys.has('KeyW');
    state.down = keys.has('ArrowDown') || keys.has('KeyS');
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    refreshDirections();
    if (event.code === 'Space') {
      state.fireQueued = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') onAction('pause');
    if (event.code === 'KeyR') onAction('restart');
    if (event.code === 'KeyM') onAction('mute');
    if (event.code === 'Enter') onAction('confirm');
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refreshDirections();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refreshDirections();
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    state.mouseActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    state.mouseActive = true;
    state.fireQueued = true;
    event.preventDefault();
  });

  return {
    state,
    consumeFire() {
      const fired = state.fireQueued;
      state.fireQueued = false;
      return fired;
    },
  };
}
