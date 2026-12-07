// Keyboard and mouse input: WASD or arrows move, Space shoots or passes,
// Shift sprints, and a mouse click aims a pass or a shot at that spot.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this.shootPressed = false;
    this.passPressed = false;
    this.restartPressed = false;
    this._canvas = canvas;
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      this.keys.add(e.key.toLowerCase());
      if (e.key === ' ') this.shootPressed = true;
      if (e.key.toLowerCase() === 'x') this.passPressed = true;
      if (e.key.toLowerCase() === 'r') this.restartPressed = true;
    };
    this._onKeyUp = (e) => this.keys.delete(e.key.toLowerCase());
    this._onMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouse.clicked = true;
      this.mouse.clickX = this.mouse.x;
      this.mouse.clickY = this.mouse.y;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
  }

  // Movement vector from WASD or the arrow keys, normalised to length 1.
  moveVector() {
    let dx = 0;
    let dy = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (dx === 0 && dy === 0) return { x: 0, y: 0 };
    const len = Math.hypot(dx, dy);
    return { x: dx / len, y: dy / len };
  }

  sprinting() {
    return this.keys.has('shift');
  }

  consumeShoot() {
    const v = this.shootPressed;
    this.shootPressed = false;
    return v;
  }

  consumePass() {
    const v = this.passPressed;
    this.passPressed = false;
    return v;
  }

  consumeClick() {
    const v = this.mouse.clicked;
    this.mouse.clicked = false;
    return v ? { x: this.mouse.clickX, y: this.mouse.clickY } : null;
  }

  consumeRestart() {
    const v = this.restartPressed;
    this.restartPressed = false;
    return v;
  }
}
