// Ember Clash — keyboard and mouse input.
// Player 1 uses A/D/W/S to move, jump and block and F/G/H/J to strike.
// Player 2 uses the arrow keys and , . / ' to strike. The mouse clicks the
// menu buttons, the pause button and the on-screen punch pads, and starts
// a round from the title and rematch screens.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', uppercut: 'KeyH', fireball: 'KeyJ',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', uppercut: 'Slash', fireball: 'Quote',
};

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const input = {
    held,
    pressed,
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    buttons: [], // { id, x, y, w, h, onClick } registered each frame by the renderer
    attach(canvas) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        if (!e.repeat) pressed.add(e.code);
        held.add(e.code);
      });
      window.addEventListener('keyup', (e) => held.delete(e.code));
      window.addEventListener('blur', () => held.clear());
      canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        this.mouse.x = (e.clientX - rect.left) * scaleX;
        this.mouse.y = (e.clientY - rect.top) * scaleY;
        this.mouse.clicked = true;
        this.mouse.down = true;
        this.mouse.clickX = this.mouse.x;
        this.mouse.clickY = this.mouse.y;
      });
      canvas.addEventListener('pointerup', () => { this.mouse.down = false; });
    },
    // Edge-triggered keys: true only on the frame the key went down.
    wasPressed(code) {
      return pressed.has(code);
    },
    isHeld(code) {
      return held.has(code);
    },
    endFrame() {
      pressed.clear();
      this.mouse.clicked = false;
    },
    // Run a clicked button's handler, if the click landed inside it.
    dispatchClicks() {
      if (!this.mouse.clicked) return;
      for (const b of this.buttons) {
        if (this.mouse.clickX >= b.x && this.mouse.clickX <= b.x + b.w &&
            this.mouse.clickY >= b.y && this.mouse.clickY <= b.y + b.h) {
          b.onClick();
          break;
        }
      }
    },
    registerButton(id, x, y, w, h, onClick) {
      const existing = this.buttons.find((b) => b.id === id);
      if (existing) {
        existing.x = x; existing.y = y; existing.w = w; existing.h = h; existing.onClick = onClick;
      } else {
        this.buttons.push({ id, x, y, w, h, onClick });
      }
    },
    clearButtons() {
      this.buttons.length = 0;
    },
  };
  return input;
}

// Read one player's movement intent from the held keys: -1, 0 or 1, plus
// whether they are holding block or crouching this frame.
export function readMoveIntent(input, keys) {
  const left = input.isHeld(keys.left);
  const right = input.isHeld(keys.right);
  const move = (right ? 1 : 0) - (left ? 1 : 0);
  return {
    move,
    jump: input.wasPressed(keys.jump),
    block: input.isHeld(keys.block),
    crouch: input.isHeld(keys.block),
  };
}

// Edge-triggered attack keys for one player: at most one new attack a frame,
// in priority order jab, heavy, uppercut, fireball.
export function readAttackIntent(input, keys) {
  if (input.wasPressed(keys.jab)) return 'jab';
  if (input.wasPressed(keys.heavy)) return 'heavy';
  if (input.wasPressed(keys.uppercut)) return 'uppercut';
  if (input.wasPressed(keys.fireball)) return 'fireball';
  return null;
}
