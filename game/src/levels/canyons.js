function crossing(info) {
  const road = 6.5;
  const left = 7.5, right = info.right;
  return { ...info, left, road, anchors: [
    [left, 6.65], [right, 6.65], [left, 9.15], [right, 9.15],
    [left - 1.5, 6.65], [right + 1.5, 6.65]
  ] };
}

export const routes = [
  crossing({ id:'cupola', name:'Cupola Gap', number:'01', right:24.5, budget:160, cargo:2.2, wind:0, detail:'17 m / Standard mail', note:'Carry the mail to the orange flag.', tint:'#ffb78f' }),
  crossing({ id:'switchback', name:'Switchback', number:'02', right:22.5, budget:186, cargo:5.6, wind:0, detail:'15 m / Heavy freight', note:'The heavier parcel needs a stronger truss.', tint:'#ffcc92' }),
  crossing({ id:'highwind', name:'Kestrel Reach', number:'03', right:26.5, budget:230, cargo:3.4, wind:17, detail:'19 m / Crosswind', note:'A crosswind rocks the cart and exposed members.', tint:'#f1c8a3' }),
  crossing({ id:'free', name:'Open Cut', number:'∞', right:24.5, budget:Infinity, cargo:2.2, wind:0, detail:'17 m / Free build', note:'No budget and no dispatcher. Try anything.', tint:'#f3ba9b' })
];

export function trussBlueprint(route, style = 'reliable') {
  const count = 5, low = [], high = [], draft = [];
  const round = x => Math.round(x * 2) / 2;
  const spacing = (route.right - route.left) / count;
  for (let i = 0; i <= count; i++) low.push([round(route.left+i*spacing), 6.65]);
  for (let i = 0; i < count; i++) high.push([round(route.left+(i+0.5)*spacing), 4.15]);
  const add = (kind, mat, a, b) => draft.push({ kind, mat, a, b });
  for (let i = 0; i < count; i++) {
    if (style === 'partial' && i >= 2 && i !== count - 1) continue;
    add('deck', 'spruce', low[i], low[i+1]);
    if (style === 'weak' && i === 3) {
      add('brace', 'spruce', low[i+1], high[i]);
    } else {
      add('brace', i === 2 || style === 'weak' ? 'spruce' : 'alloy', low[i], high[i]);
      add('brace', i === 2 || style === 'weak' ? 'spruce' : 'alloy', high[i], low[i+1]);
    }
    if (i > 0 && !(style === 'partial' && i === count - 1)) add('brace', 'alloy', high[i-1], high[i]);
  }
  add('brace', 'alloy', route.anchors[2], low[1]);
  add('brace', 'alloy', route.anchors[3], low[count-1]);
  return draft;
}
