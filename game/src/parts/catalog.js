export const materials = {
  spruce: { label: 'Larch', color: '#d48847', light: '#ffd494', shade: '#803f29', density: 0.75, strength: 0.8, price: 1 },
  alloy: { label: 'Alloy', color: '#51b7ad', light: '#b9f4d6', shade: '#246762', density: 1.15, strength: 1.2, price: 2 },
  steel: { label: 'Steel', color: '#8c9db8', light: '#e1eafb', shade: '#424f69', density: 2.3, strength: 2.2, price: 3 }
};

export const catalog = {
  deck:   { key: '1', label: 'Deck',   advice: 'Road surface. Wheels can roll on it.', limit: 5.5, thickness: 0.32, load: 480, factor: 1.4 },
  brace:  { key: '2', label: 'Brace',  advice: 'Rigid support. Connect triangles to the cliff pins.', limit: 7, thickness: 0.22, load: 375, factor: 1 },
  cable:  { key: '3', label: 'Cable',  advice: 'Carries tension but folds when slack.', limit: 11, load: 280, factor: 0.7 },
  spring: { key: '4', label: 'Spring', advice: 'Stretches and absorbs shock; not a road surface.', limit: 6, load: 175, factor: 1.2 },
  crate:  { key: '5', label: 'Weight', advice: 'Drop a loose ballast block into the simulation.', factor: 2 },
  erase:  { key: '6', label: 'Remove', advice: 'Click a member or weight to remove it.' }
};

export function lengthOf(part) {
  return part.b ? Math.hypot(part.b[0] - part.a[0], part.b[1] - part.a[1]) : 1;
}

export function priceOf(part) {
  return Math.ceil(lengthOf(part) * catalog[part.kind].factor) * materials[part.mat].price;
}

export function segmentDistance(x, y, a, b) {
  if (!b) return Math.hypot(x - a[0], y - a[1]);
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}

export const pointKey = ([x, y]) => `${x}:${y}`;
export const samePoint = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

export function partError(part, draft, route) {
  if (draft.length >= 110) return '110-part workshop limit reached.';
  if (!part.b) return '';
  const len = lengthOf(part);
  if (len < 0.45) return 'Choose two different pins.';
  if (len > catalog[part.kind].limit) return `Maximum span: ${catalog[part.kind].limit} m.`;
  if (draft.some(p => p.kind === part.kind && (samePoint(p.a, part.a) && samePoint(p.b, part.b) || samePoint(p.a, part.b) && samePoint(p.b, part.a)))) return 'That member already exists.';
  for (const p of [part.a, part.b]) {
    const insideRock = p[1] > route.road - 0.13 && (p[0] < route.left || p[0] > route.right);
    if (insideRock && !route.anchors.some(a => samePoint(a, p))) return 'Use a survey pin to attach to the cliff.';
  }
  return '';
}
