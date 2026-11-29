function crossing(info) {
  const road = 6.5;
  const left = 7.5, right = info.right;
  return { ...info, left, road, anchors: [
    [left, 6.65], [right, 6.65], [left, 9.15], [right, 9.15],
    [left - 1.5, 6.65], [right + 1.5, 6.65]
  ] };
}

export const routes = [
  crossing({ id:'cupola', name:'Cupola Gap', number:'01', right:24.5, budget:160, cargo:2.2, wind:0, detail:'17 m / Standard mail', note:'Carry the mail to the orange flag.', tint:'#ffb78f', sky:['#416974','#819c97','#d5b79a'], sun:[858,124,84] }),
  crossing({ id:'switchback', name:'Switchback', number:'02', right:22.5, budget:158, cargo:5.6, wind:0, detail:'15 m / Heavy freight', note:'Carry the heavier parcel to the relay.', tint:'#ffcd8d', sky:['#536466','#a29375','#d5b688'], sun:[477,136,71] }),
  crossing({ id:'highwind', name:'Kestrel Reach', number:'03', right:26.5, budget:222, cargo:3.4, wind:17, detail:'19 m / Crosswind', note:'Brace for wind once the cart leaves the depot.', tint:'#f6c89a', sky:['#36566b','#768da0','#a8b7ab'], sun:[740,102,75] }),
  crossing({ id:'free', name:'Open Cut', number:'∞', right:24.5, budget:Infinity, cargo:2.2, wind:0, detail:'17 m / Free build', note:'No stock cap. Drop ballast and shove the rig.', tint:'#f6bc99', sky:['#514e66','#9c7f8b','#d6a990'], sun:[621,118,92] })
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
  if(route.id==='highwind' && style==='reliable')return draft.map(p=>p.kind==='brace'?{...p,mat:'steel'}:p);
  return draft;
}

export function ballastBlueprint(route) {
  const draft=trussBlueprint(route);
  const member=(kind,mat,a,b)=>draft.push({kind,mat,a,b});
  const bottom=[[10,9.65],[13.5,10.15],[17,10.15],[20.5,9.65]];
  for(let i=0;i<bottom.length-1;i++)member('deck','alloy',bottom[i],bottom[i+1]);
  member('cable','steel',route.anchors[2],bottom[0]);
  member('cable','steel',route.anchors[3],bottom[3]);
  member('spring','steel',[11,6.65],bottom[0]);
  member('spring','steel',[21,6.65],bottom[3]);
  member('cable','steel',[12.5,4.15],bottom[1]);
  member('cable','steel',[19.5,4.15],bottom[2]);
  for(let i=0;i<8;i++)member('crate',i%3===0?'alloy':'steel',[12.5+i*.78,1.65+(i%3)*.75]);
  return draft;
}
