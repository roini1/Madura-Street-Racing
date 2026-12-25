export class Input {
  constructor() {
    this.left = false;
    this.right = false;
    this.gas = false;
    this.brake = false;
    this.nitro = false;
    this.setupButtons();
    this.setupKeyboard();
  }

  bindButton(id, prop) {
    const el = document.getElementById(id);
    if (!el) return;
    const on = (e) => { e.preventDefault(); this[prop] = true; el.classList.add('active'); };
    const off = (e) => { e.preventDefault(); this[prop] = false; el.classList.remove('active'); };
    el.addEventListener('touchstart', on, { passive: false });
    el.addEventListener('touchend', off, { passive: false });
    el.addEventListener('touchcancel', off, { passive: false });
    el.addEventListener('mousedown', on);
    el.addEventListener('mouseup', off);
    el.addEventListener('mouseleave', off);
  }

  setupButtons() {
    this.bindButton('btn-left', 'left');
    this.bindButton('btn-right', 'right');
    this.bindButton('btn-gas', 'gas');
    this.bindButton('btn-brake', 'brake');
    this.bindButton('btn-nitro', 'nitro');
  }

  setupKeyboard() {
    const map = {
      ArrowLeft: 'left', a: 'left', A: 'left',
      ArrowRight: 'right', d: 'right', D: 'right',
      ArrowUp: 'gas', w: 'gas', W: 'gas',
      ArrowDown: 'brake', s: 'brake', S: 'brake',
      ' ': 'nitro'
    };
    window.addEventListener('keydown', (e) => {
      if (map[e.key]) this[map[e.key]] = true;
    });
    window.addEventListener('keyup', (e) => {
      if (map[e.key]) this[map[e.key]] = false;
    });
  }

  get steer() { return (this.right ? 1 : 0) - (this.left ? 1 : 0); }
  get throttle() { return (this.gas ? 1 : 0) - (this.brake ? 1 : 0); }
}
