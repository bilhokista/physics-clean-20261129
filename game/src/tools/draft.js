import { samePoint, priceOf, partError, segmentDistance } from '../parts/catalog.js';
import { HEIGHT, SCALE, WIDTH } from '../render/ink.js';

export function createHistory(initial) {
  let change = 0, pages = [initial];
  return {
    get draft(){ return pages[change]; }, get canUndo(){return change>0;}, get canRedo(){return change<pages.length-1;},
    put(draft) { pages=[...pages.slice(Math.max(0,change-47),change+1),draft]; change=pages.length-1; },
    undo(){ if(change>0)change--; }, redo(){ if(change<pages.length-1)change++; }
  };
}

export function snapPoint(x, y, route, draft, bypass = false) {
  const all = [...route.anchors,...draft.flatMap(p=>p.b?[p.a,p.b]:[])];
  let min=0.36, target;
  for(const p of all) {
    const dist=Math.hypot(x-p[0],y-p[1]);
    if(dist<min){min=dist;target=p;}
  }
  if(target)return target;
  if(bypass)return [x,y].map(n=>Math.round(n*100)/100);
  return [Math.round(x*2)/2, Math.round((y-0.15)*2)/2+0.15];
}

export function createPlacement(canvas, api) {
  let tool='deck', material='spruce', anchor=null, cursor=null, press=null;
  function info(ev) {
    const rect=canvas.getBoundingClientRect();
    const x=(ev.clientX-rect.left)/rect.width*WIDTH/SCALE;
    const y=(ev.clientY-rect.top)/rect.height*HEIGHT/SCALE;
    return {x,y,p:snapPoint(x,y,api.route(),api.draft(),ev.altKey)};
  }
  function nearest(x,y) {
    let dist=0.31, item=null;
    for(const p of api.draft()) {
      const d=segmentDistance(x,y,p.a,p.b);
      if(d<dist){dist=d;item=p;}
    }
    return item;
  }
  function place(a,b) {
    const part={kind:tool,mat:material,a,b};
    const error=partError(part,api.draft(),api.route());
    if(error){api.toast(error);return false;}
    api.put([...api.draft(),part]);
    return true;
  }
  canvas.addEventListener('pointermove',ev=>{cursor=info(ev);api.dirty();});
  canvas.addEventListener('pointerleave',()=>{if(!press)cursor=null;api.dirty();});
  canvas.addEventListener('pointerdown',ev=>{
    if(ev.button!==0)return;
    cursor=info(ev);
    if(!api.building()){api.nudge(cursor.x,cursor.y);return;}
    press=cursor;
    canvas.setPointerCapture(ev.pointerId);
    api.dirty();
  });
  canvas.addEventListener('pointerup',ev=>{
    if(ev.button!==0 || !press || !api.building()){press=null;return;}
    const target=info(ev);
    const outside=target.x<0||target.x>WIDTH/SCALE||target.y<0||target.y>HEIGHT/SCALE;
    if (!outside) {
      if(ev.shiftKey && tool!=='erase') {
        const item=nearest(target.x,target.y);
        if(item && item.mat!==material) {
          api.put(api.draft().map(p=>p===item?{...p,mat:material}:p));
          api.toast('Material replaced. Test again to compare the load.');
        }
        anchor=null;
      } else if(tool==='erase'){
        const item=nearest(target.x,target.y);
        if(item)api.put(api.draft().filter(p=>p!==item));
      } else if(tool==='crate')place(target.p);
      else if(anchor) {
        if(samePoint(anchor,target.p)||place(anchor,target.p))anchor=null;
      } else if (Math.hypot(target.x-press.x,target.y-press.y)>.22 && !samePoint(press.p,target.p)) {
        if(!place(press.p,target.p))anchor=press.p;
      } else anchor=target.p;
    }
    press=null;cursor=outside?null:target;
    api.dirty();
  });
  canvas.addEventListener('pointercancel',()=>{press=null;api.dirty();});
  canvas.addEventListener('contextmenu',ev=>{ev.preventDefault();anchor=null;press=null;api.dirty();});
  return {
    select(t) {tool=t;anchor=null;press=null;api.dirty();},
    use(m) {material=m;api.dirty();},
    clear() {anchor=null;press=null;cursor=null;api.dirty();},
    pose(a,p) {anchor=a;cursor={x:p[0],y:p[1],p};api.dirty();},
    get tool(){return tool;},get material(){return material;},
    get preview(){
      const from=anchor??press?.p;
      const part=from&&cursor&&!samePoint(from,cursor.p)&&tool!=='erase'&&tool!=='crate'?{kind:tool,mat:material,a:from,b:cursor.p}:null;
      return { cursor:cursor?.p, anchor:from, part, erasing:tool==='erase'&&cursor?nearest(cursor.x,cursor.y):null,
        quote:part?partError(part,api.draft(),api.route())||`${priceOf(part)} STOCK`:'' };
    }
  };
}
