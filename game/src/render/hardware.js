import { materials, catalog } from '../parts/catalog.js';
import { SCALE as S, dot, line, polygon, words } from './ink.js';

const iron = '#1b3335';
const heat = stress => stress > 0.96 ? '#ff713d' : stress > 0.77 ? '#ffbb63' : null;

export function paintPin(c, x, y, fixed = false, marked = false) {
  if (fixed) {
    dot(c,x,y,11,'#223b37','#f4ca85',1.6);
    polygon(c,[[x-5,y-3],[x,y-6],[x+5,y-3],[x+5,y+3],[x,y+6],[x-5,y+3]], '#f0b36f');
    dot(c,x,y,2.4,iron);
    if (marked) dot(c,x,y,16,null,'#fff0bc76');
  } else {
    dot(c,x,y,6.1,iron,'#e5cf9a',1.2);
    dot(c,x,y,2.6,'#e9c481');
  }
}

function flexible(c, kind, a, b, length, m, stress) {
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  if (len<1) return;
  const text = heat(stress) ?? m.light;
  c.save(); c.translate(a[0],a[1]); c.rotate(Math.atan2(dy,dx));
  if(kind==='cable') {
    const sag=Math.sqrt(Math.max(0,length*length-len*len))*.32;
    c.beginPath(); c.moveTo(0,0);c.quadraticCurveTo(len*.5,sag,len,0);
    c.lineWidth=5;c.strokeStyle=iron;c.stroke();
    c.lineWidth=2;c.strokeStyle=text;c.stroke();
    c.setLineDash([3,5]);c.strokeStyle=m.shade;c.lineWidth=1;c.stroke();c.setLineDash([]);
  } else {
    const points=[[0,0],[7,0]];
    for (let i=0;i<19;i++) points.push([8+(len-16)*(i/18),i%2 ? 6 : -6]);
    points.push([len-7,0],[len,0]);
    line(c,points,iron,6);line(c,points,text,2.6);
  }
  c.restore();
}

function beam(c, kind, len, mat, stress, broken) {
  const m=materials[mat], deck=kind==='deck';
  const h=catalog[kind].thickness*S/2, half=len/2+(deck?1:0), tint=heat(stress);
  polygon(c,[[-half,-h],[-half+3,-h-2],[half-3,-h-2],[half,-h],[half,h],[-half,h]],broken?'#a46145':tint??m.color,iron,2.8);
  line(c,[[-half+3,-h-0.6],[half-3,-h-0.6]],m.light,deck?2.4:1.5);
  line(c,[[-half+4,h-1.2],[half-4,h-1.2]],m.shade,2.4);
  if (mat === 'spruce') {
    for (let j=0;j<3;j++) {
      const y=-h+2.5+j*(h*2-4)/3;
      line(c,[[-half+7,y],[-half*.36,y+j%2-1],[half*.19,y+.7],[half-8,y+.1]],j%2?m.shade+'8c':m.light+'9b',0.9);
    }
  } else {
    for(let x=-half+15;x<half-7;x+=18) polygon(c,[[x-3,-h+2],[x+4,0],[x-3,h-1]],m.shade+'85');
  }
  if(deck) for(let x=-half+13;x<half-8;x+=13) line(c,[[x,-h+0.7],[x-3,h-0.7]],m.shade,1);
  for(const x of [-half+6,half-6]) {
    c.fillStyle='#273d3c'; c.fillRect(x-3,-h,6,h*2);
    dot(c,x,0,1.8,m.light);
  }
  if (broken) {
    line(c,[[-7,-h-1],[1,-2],[-2,1],[7,h+1]],'#281f25',3);
    line(c,[[-5,-h-1],[3,-2],[0,1],[9,h+1]],'#ffc182',1);
  }
}

export function paintMember(c, p, live) {
  const m=materials[p.mat];
  if(p.kind==='crate') {
    const pos=live?p.body.getPosition():{x:p.a[0],y:p.a[1]};
    c.save(); c.translate(pos.x*S,pos.y*S);
    if(live)c.rotate(p.body.getAngle());
    polygon(c,[[-14,-14],[14,-14],[14,14],[-14,14]],m.color,iron,3);
    polygon(c,[[-10,-10],[10,-10],[10,10],[-10,10]],m.shade,m.light,1.4);
    line(c,[[-9,9],[9,-9]],m.color,4);c.restore();return;
  }
  const rigid = p.kind==='deck'||p.kind==='brace';
  if(live && p.broken && !rigid)return;
  let a = p.a.map(v=>v*S), b=p.b.map(v=>v*S);
  if(!rigid) {
    if(live) {
      const u=p.pinA.getPosition(),v=p.pinB.getPosition();
      a=[u.x*S,u.y*S];b=[v.x*S,v.y*S];
    }
    flexible(c,p.kind,a,b,p.len*S||Math.hypot(b[0]-a[0],b[1]-a[1]),m,p.stress||0);
    return;
  }
  c.save();
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(live) {
    const pos=p.body.getPosition();c.translate(pos.x*S,pos.y*S);c.rotate(p.body.getAngle());
  } else {c.translate((a[0]+b[0])/2,(a[1]+b[1])/2);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));}
  beam(c,p.kind,len,p.mat,live?p.stress:0,p.broken);
  c.restore();
}

export function paintCart(c, rig, road) {
  const frame=rig?.chassis.getPosition() ?? {x:3.75,y:road-0.78};
  const angle=rig?.chassis.getAngle() ?? 0;
  const parcel=rig?.cargo.getPosition() ?? {x:4.02,y:road-1.38};
  c.save();c.translate(parcel.x*S,parcel.y*S);c.rotate(rig?.cargo.getAngle() ?? 0);
  polygon(c,[[-24,-16],[-16,-22],[18,-22],[27,-15],[26,15],[-24,15]],'#e28047','#293738',3);
  polygon(c,[[-24,-16],[-16,-22],[18,-22],[27,-15]],'#ffb66e',iron,1.3);
  line(c,[[-18,-15],[22,-15]],'#ffd493',1.8);
  line(c,[[-19,12],[-19,-16],[-14,-22]],'#f6c986',4);
  line(c,[[19,13],[19,-17],[14,-22]],'#763e31',4);
  polygon(c,[[-10,-10],[13,-10],[13,5],[-10,5]],'#ffe2a0','#774633',1.4);
  line(c,[[-8,-8],[1.5,-2],[11,-8]],'#a65739',1.8);
  c.restore();
  c.save(); c.translate(frame.x*S,frame.y*S);c.rotate(angle);
  polygon(c,[[-55,-7],[-45,-14],[-32,-15],[-29,-22],[-15,-22],[-12,-12],[37,-12],[47,-7],[53,-3],[57,6],[46,12],[-52,12],[-57,5]],'#dd8c51',iron,3);
  polygon(c,[[-55,-4],[-36,-8],[-11,-8],[37,-8],[47,0],[47,8],[-55,8]],'#ad553a');
  polygon(c,[[-51,-5],[-36,-11],[37,-11],[47,-5],[21,0],[-52,0]],'#f9b367');
  line(c,[[-45,-10],[-33,-13],[-27,-20],[-16,-20]],'#ffd995',2);
  line(c,[[-53,8],[54,8]],'#493e35',4);
  c.fillStyle='#274042';c.fillRect(-13,0,29,7);
  words(c,'P–01',1,5,{align:'center',font:'bold 7px monospace',color:'#f9ddb0'});
  c.fillStyle='#ffdb85'; c.fillRect(45,-1,10,5);
  c.fillStyle='#ec603d'; c.fillRect(-56,-1,6,5);
  for(const x of [-42,31])dot(c,x,-5,2,'#523c38','#edbd7a');
  c.restore();
  for (const [i,off] of [-0.83,0.8].entries()) {
    const w=rig?.wheels[i].body, p=w?.getPosition()??{x:frame.x+off,y:road-0.42};
    c.save();c.translate(p.x*S,p.y*S);c.rotate(w?.getAngle()??0);
    dot(c,0,0,16.8,'#263839','#16282c',3);
    for(let t=0;t<14;t++) {
      c.rotate(Math.PI/7);
      line(c,[[13,1],[16,-1]], t%2?'#58605a':'#45524d',2.5);
    }
    dot(c,0,0,10.5,'#a78262','#111f26',1.5);
    dot(c,0,0,7.4,'#454e49','#d1aa77',1.3);
    for(let t=0;t<5;t++){c.rotate(Math.PI*2/5);dot(c,5,0,1.05,'#e9c58c');}
    dot(c,0,0,2.6,'#f5c783');
    c.restore();
  }
}
