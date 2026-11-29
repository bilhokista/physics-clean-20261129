export const SCALE = 40;
export const WIDTH = 1280;
export const HEIGHT = 534;
export const CLOSE_VIEW = { zoom:1.18, x:WIDTH*.5, y:HEIGHT*.56 };

export function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function polygon(c, coordinates, fill, stroke, width = 1) {
  c.beginPath();
  coordinates.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.closePath();
  if (fill) { c.fillStyle=fill; c.fill(); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}

export function line(c, coordinates, color, width = 1) {
  c.beginPath();
  coordinates.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.strokeStyle=color;
  c.lineWidth=width;
  c.stroke();
}

export function dot(c, x, y, radius, color, stroke, width = 1) {
  c.beginPath(); c.arc(x,y,radius,0,Math.PI*2);
  if (color) { c.fillStyle=color; c.fill(); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}

export function words(c, text, x, y, options = {}) {
  c.font = options.font ?? 'bold 12px monospace';
  c.fillStyle = options.color ?? '#f8edd1';
  c.textAlign = options.align ?? 'left';
  c.fillText(text,x,y);
}
