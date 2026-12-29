/** a very fine grain, made once, so the flat colours look like paper or matte paint */
export function grain(el) {
  const c = document.createElement('canvas'), g = c.getContext('2d');c.width = c.height = 256;const d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < .5 ? 0 : 255;d.data[i + 3] = Math.random() * 20; }
  g.putImageData(d, 0, 0);el.style.backgroundImage = `url(${c.toDataURL()})`;
}
