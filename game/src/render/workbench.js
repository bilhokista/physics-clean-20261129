import { pointKey, partError } from '../parts/catalog.js';
import { paintCanyon, paintRelay } from './canyon-print.js';
import { paintCart, paintMember, paintPin } from './hardware.js';
import { SCALE as S, WIDTH as W, HEIGHT as H, CLOSE_VIEW, dot, line, words } from './ink.js';

function surveyGrid(c, route) {
  const l=route.left*S,r=route.right*S;
  for(let x=l;x<=r+1;x+=20)for(let y=126;y<500;y+=20) {
    c.fillStyle=(x-l)%80===0&&(y-126)%80===0?'#fff0b961':'#fff0b932';
    c.fillRect(x-1,y-1,2,2);
  }
  c.setLineDash([5,7]);
  line(c,[[l,266],[r,266]],'#fff0bf79',1);
  line(c,[[l,365.9],[r,365.9]],'#fff0bf45',1);
  c.setLineDash([]);
  for(let i=0;i<=r-l;i+=80)line(c,[[l+i,266-4],[l+i,266+4]],'#fff0bf9c',1);
}

function meter(c, y, route) {
  const a=route.left*S+2,b=route.right*S-2,mid=(a+b)/2;
  c.setLineDash([2,5]);line(c,[[a,y],[b,y]],'#e6e4b473',1);c.setLineDash([]);
  for(const x of [a,b])line(c,[[x,y-5],[x,y+5]],'#e6e4b4a2',1);
  c.fillStyle='#294d47';c.fillRect(mid-46,y-9,92,19);
  words(c,`${route.right-route.left}.0 m SPAN`,mid,y+4,{align:'center',font:'bold 11px monospace',color:'#dfd5ac'});
}

function loadTag(c, x, y, label, align = 1) {
  const color='#ffd090', left=align<0, edge=x+align*45, w=label.length*7+14, box=left?edge-w:edge;
  c.setLineDash([3,3]);line(c,[[x,y],[x+align*18,y+24],[edge,y+24]],color,1.25);c.setLineDash([]);
  dot(c,x,y,10,null,color,1.6);dot(c,x,y,2.8,'#e2754f');
  c.fillStyle='#233c37';c.fillRect(box,y+13,w,22);
  line(c,[[box,y+13],[box+w,y+13]],'#e69060',1.5);
  words(c,label,box+7,y+28,{color,font:'bold 11px monospace'});
}

function loadSheet(c, draft, notes) {
  for(const p of draft) {
    const note=notes.get(p);
    if(!note || !p.b)continue;
    const x=(p.a[0]+p.b[0])*S/2,y=(p.a[1]+p.b[1])*S/2;
    line(c,[p.a.map(v=>v*S),p.b.map(v=>v*S)],note.first?'#e36943bd':'#ffd4837c',12);
    if(note.first)loadTag(c,x,y,`${note.label}  /  ${note.peak}%`,x<W*.5?-1:1);
    else dot(c,x,y,5,'#ffe2a4','#a5583c',2);
  }
}

function guide(c, route, draft, preview) {
  if(!preview?.cursor)return;
  const p=preview.cursor,x=p[0]*S,y=p[1]*S;
  if(preview.erasing) {
    const a=preview.erasing.a.map(v=>v*S),b=preview.erasing.b?.map(v=>v*S)??a;
    line(c,[a,b],'#fb775e88',15);dot(c,x,y,9,null,'#ffb997',2);return;
  }
  const part=preview.part;
  const error=part&&partError(part,draft,route);
  const accent=error?'#ff8b70':'#fff2ba';
  if(part) {
    c.globalAlpha=.62;paintMember(c,part,false);c.globalAlpha=1;
    const a=part.a.map(v=>v*S);
    c.setLineDash([6,5]);line(c,[a,[x,y]],accent,1.7);line(c,[[a[0],y],a],'#fff4be81',1);line(c,[[a[0],y],[x,y]],'#fff4be81',1);c.setLineDash([]);
    dot(c,a[0],a[1],11,null,accent,1.5);
    const len=Math.hypot(x-a[0],y-a[1])/S;
    const label=`${len.toFixed(2)} m  /  ${preview.quote}`;
    const bx=Math.min(W-10-label.length*7.7,x+13),by=y<95?y+20:y-26;
    c.fillStyle='#183e3c';c.fillRect(bx,by-11,label.length*7.5+14,22);
    line(c,[[bx,by-11],[bx,by+11]],accent,2);
    words(c,label,bx+7,by+4,{color:accent,font:'bold 12px monospace'});
  }
  line(c,[[x-21,y],[x+21,y]],accent,1);line(c,[[x,y-21],[x,y+21]],accent,1);
  dot(c,x,y,8,'#173f3c55',accent,2);dot(c,x,y,2,accent);
}

export function createWorkbench(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const plate=document.createElement('canvas');plate.width=W;plate.height=H;
  let scene;
  function render({ route, draft, rig, traces, preview, seed, stressView, focus, notes }) {
    const scenery=`${route.id}/${seed}`;
    if(scene!==scenery) {paintCanyon(plate.getContext('2d'),route,seed);scene=scenery;}
    const t=rig?.tick/120||0;
    const shake=rig?traces.shake:0;
    c.save();
    c.drawImage(plate,0,0);
    const zoom=rig&&focus?CLOSE_VIEW.zoom:1;
    c.translate(Math.sin(t*113)*shake-(zoom-1)*CLOSE_VIEW.x,Math.cos(t*177)*shake*.6-(zoom-1)*CLOSE_VIEW.y);
    c.scale(zoom,zoom);
    if(shake>.15||zoom!==1)c.drawImage(plate,0,0);
    paintRelay(c,route,t,rig?.status==='delivered');
    if(!rig)surveyGrid(c,route);
    if(zoom===1)meter(c,497,route);
    const drawn=rig?rig.members:draft;
    for(const kind of ['cable','spring','brace','deck','crate'])for(const p of drawn)if(p.kind===kind) {
      paintMember(c,rig&&!stressView?{...p,stress:0}:p,!!rig);
    }
    const fixed=new Set(route.anchors.map(pointKey));
    if(rig) {
      for(const {body,fixed:isFixed} of rig.pins.values()){
        if(isFixed)continue;
        const {x,y}=body.getPosition();paintPin(c,x*S,y*S);
      }
    } else {
      const points=new Map(draft.flatMap(p=>p.b?[p.a,p.b]:[]).map(p=>[pointKey(p),p]));
      for(const [key,p] of points)if(!fixed.has(key))paintPin(c,p[0]*S,p[1]*S);
    }
    for(const a of route.anchors)paintPin(c,a[0]*S,a[1]*S,true,!rig);
    if(rig)traces.behind(c,rig);
    paintCart(c,rig,route.road);
    if(rig) {
      traces.paint(c);
      const report=rig.firstBreak;
      if(stressView && report && rig.tick-report.tick<125 && report.y<10.05) loadTag(c,report.x*S,report.y*S,'FIRST SNAP',report.x<16?-1:1);
    } else {
      if(stressView&&notes?.size)loadSheet(c,draft,notes);
      guide(c,route,draft,preview);
    }
    c.restore();
  }
  return {render};
}
