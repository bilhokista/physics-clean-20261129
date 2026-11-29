import { catalog, materials, priceOf } from '../parts/catalog.js';

const localKey='knot-atlas/v1/';
export const stockUsed = draft => draft.reduce((total,part)=>total+priceOf(part),0);

export function scoreRun(route, draft, rig) {
  const sent=rig.status==='delivered';
  const stock=stockUsed(draft);
  return { sent, stock, stars:sent ? 1+Number(stock<=route.budget)+Number(rig.broken===0) : 0,
    time:rig.finishTick/120, snaps:rig.broken, peak:Math.round(rig.peak*100), span:Math.round(rig.travel*100) };
}

export function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(localKey+key)) ?? fallback; } catch { return fallback; }
}
export function writeLocal(key, value) {
  try { localStorage.setItem(localKey+key,JSON.stringify(value));return true; } catch { return false; }
}

export function savedDraft(value) {
  const point = p => Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=32&&p[1]>=0&&p[1]<=13.35;
  if(!Array.isArray(value)||value.length>110)return null;
  for(const p of value) {
    if(!p || !Object.hasOwn(catalog,p.kind) || !Object.hasOwn(materials,p.mat) || p.kind==='erase'||!point(p.a))return null;
    if(p.kind!=='crate'&&(!point(p.b)||Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1])<0.45||Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1])>catalog[p.kind].limit))return null;
    if(p.kind==='crate'&&p.b)return null;
  }
  return value;
}

export function retainBest(bests, route, result) {
  const old=bests[route.id];
  if(result.sent&&(!old||result.stars>old.stars||result.stars===old.stars&&result.stock<old.stock)) {
    bests[route.id]=result;
    writeLocal('records',bests);
  }
}
