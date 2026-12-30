// A hand on something in the picture: turns the movement of a finger or the mouse into 0..1.
// A tap, a click, Enter or a screen reader's press does the whole move.
const TAP = 6, ENOUGH = .45;
export const WAYS = {
  /** round the middle of the button, clockwise; dragging to the right or down turns it too */
  turn: (s, x, y) => {
    let a = Math.atan2(y - s.cy, x - s.cx) - Math.atan2(s.y - s.cy, s.x - s.cx);a = Math.atan2(Math.sin(a), Math.cos(a));
    return Math.max(Math.hypot(s.x - s.cx, s.y - s.cy) > 24 ? a / 1.5 : 0, (x - s.x + Math.max(0, y - s.y)) / 150);
  },
  /** straight up */
  up: (s, x, y) => (s.y - y) / 110,
};
/** grab() when it is taken, move(k) while it moves, release(done, k) at the end */
export function hand(button, way, {grab, move, release}) {
  let start = null, k = 0, far = 0, late = -1e9;
  button.addEventListener('pointerdown', e => {
    if (e.button) return;button.setPointerCapture(e.pointerId);const r = button.getBoundingClientRect();
    start = {x: e.clientX, y: e.clientY, cx: r.left + r.width / 2, cy: r.top + r.height / 2};k = far = 0;button.classList.add('held');grab?.();
  });
  button.addEventListener('pointermove', e => {
    if (!start) return;far = Math.max(far, Math.hypot(e.clientX - start.x, e.clientY - start.y));if (far < TAP) return;
    move(k = Math.min(1, Math.max(0, way(start, e.clientX, e.clientY))));
  });
  const end = e => { if (!start) return;start = null;late = performance.now();button.classList.remove('held');release(far < TAP && e.type === 'pointerup' || k > ENOUGH, k); };
  button.addEventListener('pointerup', end);button.addEventListener('pointercancel', end);
  button.addEventListener('click', () => { if (performance.now() - late < 500) return;k = 0;grab?.();release(true, 0); });
}
