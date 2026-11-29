import { catalog, materials } from './parts/catalog.js';
import { routes, trussBlueprint, ballastBlueprint } from './levels/canyons.js';
import { DT, createRig } from './physics/load-test.js';
import { createHistory, createPlacement } from './tools/draft.js';
import { createWorkbench } from './render/workbench.js';
import { createTraces } from './render/force-traces.js';
import { CLOSE_VIEW, SCALE } from './render/ink.js';
import { lastLoadPaths } from './game/load-notes.js';
import { workshopAudio } from './audio/shop-sounds.js';
import { stockUsed, scoreRun, retainBest, readLocal, writeLocal, savedDraft } from './game/dispatch.js';
import { shotDirection } from './game/shot-director.js';
import { mountInventory } from './ui/inventory.js';

const $ = id => document.getElementById(id);
const params=new URLSearchParams(location.search), shot=shotDirection(params);
const seed=(Number(params.get('seed'))||1)>>>0;
const canvas=$('world'), bench=createWorkbench(canvas), sound=workshopAudio(), book=$('route-book');
const bests=shot?{}:readLocal('records',{}) || {};
const routeSheets=new Map();
let route=shot?.route??routes[0], history=createHistory(shot?.draft??trussBlueprint(route,'partial'));
let rig=null,traces=null,paused=false,rate=1,stressView=true,focus=false,result=null,notes=new Map();
let mark=true, id=0, last=0, remainder=0, invalidate=0, toastTimer=0;
const tool=createPlacement(canvas,{ route:()=>route,draft:()=>history.draft,building:()=>!rig,put:replace,toast,dirty:dirtyView,nudge });
const inventory=mountInventory($('tools'),$('materials'),routes,$('route-list'),{ tool:setTool,material:setMaterial,route:switchRoute });

function dirtyView() {
  mark=true;
  if(!id)id=requestAnimationFrame(frame);
}
function toast(text) {
  $('status-line').textContent=text;
  clearTimeout(toastTimer);
  if(text&&!shot)toastTimer=setTimeout(()=>{$('status-line').textContent=modeHint();},3400);
}
function modeHint() {
  if(result)return `${result.sent?'RECEIPT':'REPORT'} FILED  /  R: revise  ·  Space: retest`;
  if(rig && paused)return 'TEST PAUSED  /  Space: resume  ·  . : step  ·  R: rewind';
  if(rig)return route.id==='free'?'OPEN CUT  /  Click to shove parts  ·  R: rewind':'SPACE  Pause  ·  .  Single step  ·  R  Rewind';
  if(history.draft.some(p=>notes.has(p)))return 'LAST TEST MARKED  /  Shift-click to replace the highlighted material';
  return 'Drag or click pin → pin  ·  Alt: free placement  ·  Esc: cancel';
}
function replace(next) {history.put(next);sound.ping();sync();dirtyView();}
function setTool(kind){tool.select(kind);sync();}
function setMaterial(id){tool.use(id);sync();}
function nudge(x,y) {
  if(!rig||paused)return;
  if(!focus){rig.nudge(x,y);return;}
  const view=CLOSE_VIEW, px=view.x/SCALE, py=view.y/SCALE;
  rig.nudge(px+(x-px)/view.zoom,py+(y-py)/view.zoom);
}
function selectRoute(next) {
  if(next.id===route.id)return;
  rewind();
  routeSheets.set(route.id,{history,notes});
  route=next;
  const sheet=routeSheets.get(route.id);
  history=sheet?.history??createHistory(trussBlueprint(route,'partial'));
  notes=sheet?.notes??new Map();
  toast(modeHint());sync();dirtyView();
}
function switchRoute(next) {
  selectRoute(next);book.close();
  toast(`LINE ${route.number}  /  ${route.name}`);
}
function rewind() {
  if(rig)notes=lastLoadPaths(history.draft,rig);
  rig=null;traces=null;paused=false;result=null;remainder=0;focus=false;
  sound.drive(0);tool.clear();toast(modeHint());sync();dirtyView();
}
function begin() {
  tool.clear();rig=createRig(history.draft,route,seed);traces=createTraces(seed);paused=false;
  result=null;remainder=0;last=0;invalidate=0;
  toast(modeHint());sound.ping(370);sync();dirtyView();
}
function toggleRun() {
  if(!rig){begin();return;}
  if(result&&paused){begin();return;}
  paused=!paused;last=0;remainder=0;if(paused)sound.drive(0);
  toast(modeHint());sync();dirtyView();
}
function advance() {
  rig.step();
  const events=rig.drain();traces.advance(rig,events);
  for(const e of events)sound.impact(e);
  if(!result&&rig.finishTick&&rig.tick-rig.finishTick>(rig.status==='delivered'?33:15)) {
    result=scoreRun(route,history.draft,rig);
    if(!shot)retainBest(bests,route,result);
    if(result.sent)sound.ping(760);
    paused=true;sound.drive(0);toast(modeHint());sync();
  }
}
function hop() {
  if(!rig){begin();paused=true;}
  paused=true;sound.drive(0);advance();toast(modeHint());sync();dirtyView();
}
function openBook() {
  if(rig&&!paused){paused=true;sound.drive(0);toast(modeHint());sync();}
  if(!book.open)book.showModal();
}
function showReceipt() {
  const pane=$('receipt');pane.hidden=!result;
  if(!result)return;
  pane.classList.toggle('failure',!result.sent);
  $('receipt-code').textContent=`LINE ${route.number} / DISPATCH ${result.sent?'RECEIPT':'REPORT'}`;
  $('receipt-seal').textContent=result.sent?'✓':'×';
  $('receipt-heading').textContent=result.sent?'Mail delivered.':'Delivery lost.';
  $('stars').textContent='★'.repeat(result.stars)+'☆'.repeat(3-result.stars);
  $('stars').setAttribute('aria-label',`${result.stars} of 3 stars`);
  $('receipt-copy').textContent=result.sent?result.stars===3?'On budget, parcel intact, no members snapped.':result.stock>route.budget?'The parcel arrived. Spend less stock for another star.':'The parcel arrived, but a member snapped. Reinforce it for another star.':result.span<12?'Join the road deck to the cliff pins before testing again.':'Rewind and support the deck where the load concentrates.';
  $('receipt-stats').textContent=`${result.time.toFixed(2)} s   /   ${result.stock} stock   /   ${result.peak}% peak`;
}
function sync() {
  const build=!rig, stock=stockUsed(history.draft), peak=Math.round((rig?.peak??0)*100), snaps=rig?.broken??0;
  $('workshop').dataset.mode=build?'build':route.id==='free'?'free':'test';
  $('station').textContent=`LINE ${route.number}`;$('route-name').textContent=route.name;$('route-note').textContent=route.note;
  $('sample').textContent=route.id==='free'?'Load ballast rig':'Load example truss';
  const delivered=rig?.status==='delivered', dropped=rig?.status==='lost';
  $('mode').textContent=build?'ASSEMBLY':delivered?'DELIVERED':dropped?'DROPPED':snaps?'LINE FAILURE':paused?'PAUSED':'LIVE TEST';
  $('mode').dataset.state=delivered?'success':snaps||dropped?'failure':build?'build':'live';
  const span=Math.round((rig?.travel??0)*100);
  $('journey').textContent=route.id==='free'?'SANDBOX / NO LIMIT':'DEPOT A → RELAY B';
  $('distance').textContent=route.id==='free'?`${history.draft.length} PARTS`:`${span}% ACROSS`;
  $('travel-bar').style.width=`${span}%`;
  $('stock').innerHTML=Number.isFinite(route.budget)?`${stock}<span>/${route.budget}</span>`:`${stock}<span>/∞</span>`;
  $('stock').classList.toggle('hot',stock>route.budget);
  $('load').innerHTML=`${peak}<span>%</span>`;$('load').classList.toggle('hot',peak>95);
  $('breaks').textContent=snaps;$('breaks').classList.toggle('hot',snaps>0);$('signal').classList.toggle('hot',peak>95);
  $('recorder-text').textContent=delivered?'RELAY CONFIRMED':snaps?'FRACTURE DETECTED':build?'READY FOR SURVEY':paused?'TEST PAUSED':'READING LOADS';
  $('time').textContent=`${((rig?.tick??0)*DT).toFixed(2).padStart(5,'0')} s`;
  $('test-label').textContent=build?'Test run':result&&paused?'Retest':paused?'Resume':'Pause';
  $('test-symbol').textContent=!build&&!paused?'Ⅱ':'▶';$('test').classList.toggle('running',!build&&!paused);
  $('rewind').disabled=build;
  $('step').disabled=!!result;
  $('speed').textContent=rate===1?'1×':'¼×';
  $('stress').textContent=stressView?'HEAT ON':'HEAT OFF';$('stress').setAttribute('aria-pressed',stressView);
  $('focus-view').hidden=build;$('focus-view').textContent=focus?'⌖  CLOSE VIEW':'⌖  1× VIEW';$('focus-view').setAttribute('aria-pressed',focus);
  $('undo').disabled=!history.canUndo||!build;$('redo').disabled=!history.canRedo||!build;
  $('tool-hint').textContent=catalog[tool.tool].advice;
  $('material-hint').textContent=`${materials[tool.material].price}× STOCK`;
  inventory.sync(tool.tool,tool.material,route,build,bests);showReceipt();
}
function frame(now) {
  id=0;
  if(rig&&!paused) {
    if(last)remainder+=Math.min(.05,(now-last)/1000)*rate;
    last=now;
    let steps=0;
    while(remainder>=DT&&!paused&&steps++<8){advance();remainder-=DT;}
    if(now-invalidate>85){sync();invalidate=now;}
    if(!paused)sound.drive(Math.min(9,Math.abs(rig.chassis.getLinearVelocity().x)));
    mark=true;
  }
  if(mark){bench.render({ route,draft:history.draft,rig,traces,preview:tool.preview,seed,stressView,focus,notes });mark=false;}
  if(rig&&!paused&&!id)id=requestAnimationFrame(frame);
}

function seekHistory(redo=false) {
  if(rig)return;
  redo?history.redo():history.undo();tool.clear();sync();dirtyView();
}
function loadDraft() {
  const saved=readLocal('draft',null), items=savedDraft(saved?.items);
  const next=routes.find(r=>r.id===saved?.route);
  if(!items||!next){toast('No draft saved in this browser.');return;}
  selectRoute(next);rewind();replace(items);toast('Saved build sheet loaded.');
}
$('test').onclick=toggleRun;$('rewind').onclick=rewind;$('step').onclick=hop;$('revise').onclick=rewind;
$('undo').onclick=()=>seekHistory();$('redo').onclick=()=>seekHistory(true);
$('save').onclick=()=>toast(writeLocal('draft',{route:route.id,items:history.draft})?'Build sheet saved in this browser.':'Storage is unavailable in this browser.');
$('load-file').onclick=loadDraft;
$('audio').onclick=async()=>{const on=await sound.toggle();$('audio').textContent=on?'Sound on':'Sound off';$('audio').setAttribute('aria-pressed',on);if(on)sound.ping();};
$('speed').onclick=()=>{rate=rate===1?.25:1;sync();};
$('stress').onclick=()=>{stressView=!stressView;sync();dirtyView();};
$('focus-view').onclick=()=>{if(rig){focus=!focus;sync();dirtyView();}};
$('routes').onclick=openBook;$('close-book').onclick=() => book.close();$('resume-book').onclick=()=>book.close();
$('sample').onclick=()=>{
  rewind();replace(route.id==='free'?ballastBlueprint(route):trussBlueprint(route));book.close();
  toast(route.id==='free'?'Ballast rig loaded. Space to drop the weights.':'Example truss loaded. Space to test its load path.');
};
$('blank').onclick=()=>{rewind();replace([]);book.close();toast('Blank sheet. Start with the gold pins at the cliff edges.');};
book.addEventListener('click',e=>{if(e.target===book)book.close();});
window.addEventListener('keydown',e=>{
  if(book.open||e.repeat)return;
  const k=e.key.toLowerCase(), command=e.ctrlKey||e.metaKey;
  if(command&&(k==='z'||k==='y')){e.preventDefault();seekHistory(e.shiftKey||k==='y');return;}
  if(command||e.altKey)return;
  const kind=Object.keys(catalog).find(id=>catalog[id].key===k);
  if(kind&&!rig){e.preventDefault();setTool(kind);}
  else if(k===' '){e.preventDefault();toggleRun();}
  else if(k==='r')rewind();else if(k==='.'&&!result)hop();else if(k==='t')$('speed').click();
  else if(k==='h')$('stress').click();else if(k==='m')$('audio').click();else if(k==='v')$('focus-view').click();
  else if(k==='escape')tool.clear();
});
window.addEventListener('blur',()=>{if(rig&&!paused&&!shot){paused=true;last=0;sound.drive(0);toast(modeHint());sync();dirtyView();}});

if(shot) {
  if(shot.tool)setTool(shot.tool);
  if(shot.pose)tool.pose(...shot.pose);
  if(shot.tick){begin();for(let i=0;i<shot.tick;i++)advance();paused=true;focus=!!shot.focus;}
  if(shot.book){openBook();document.activeElement.blur();}
} else if(!readLocal('seen',false)) {
  writeLocal('seen',true);openBook();
}
toast(modeHint());sync();dirtyView();
