// Belt outline round pulleys on either side of the belt. Pulleys are listed in belt
// order, counter-clockwise from the timing end. `outside: true` marks a smooth roller
// that presses on the BACK of the belt and bends it inward, as both Honda tensioners do.
// Radii are to the toothed face; a roller's own radius grows by the belt thickness.
const TAU = Math.PI * 2;
export function routeBelt(pulleys, thickness = 0, step = Math.PI / 60) {
  const wheels = pulleys.map(({x, y, r, outside}) => ({x, y, r: outside ? -(r + thickness) : r}));
  // Common tangent leaving each wheel for the next, as the angle of its outward normal.
  const normals = wheels.map((a, i) => {
    const b = wheels[(i + 1) % wheels.length], dx = b.x - a.x, dy = b.y - a.y;
    return Math.atan2(dy, dx) - Math.acos((a.r - b.r) / Math.hypot(dx, dy));
  });
  const points = [];
  wheels.forEach((w, i) => {
    const from = normals[(i - 1 + wheels.length) % wheels.length], sign = Math.sign(w.r);
    const sweep = sign * ((((normals[i] - from) * sign) % TAU + TAU) % TAU);
    const n = Math.max(2, Math.ceil(Math.abs(sweep) / step));
    for (let k = 0; k <= n; k++) {
      const a = from + sweep * k / n;
      points.push([w.x + w.r * Math.cos(a), w.y + w.r * Math.sin(a)]);
    }
  });
  return points;
}
