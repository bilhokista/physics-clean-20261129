import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createRig } from '../game/src/physics/load-test.js';
import { routes, trussBlueprint, ballastBlueprint } from '../game/src/levels/canyons.js';
import { lastLoadPaths } from '../game/src/game/load-notes.js';
import { partError } from '../game/src/parts/catalog.js';
import { scoreRun, stockUsed } from '../game/src/game/dispatch.js';

const require = createRequire(import.meta.url);
globalThis.planck = require('../game/vendor/planck.min.js');
const cupola=routes[0];

function simulate(draft, route, ticks) {
  const validated=[];
  for(const p of draft){ assert.equal(partError(p,validated,route),'');validated.push(p); }
  const rig=createRig(draft,route,1), events=[];
  for(let i=0;i<ticks;i++) {
    rig.step();
    for(const e of rig.drain()) if(e.kind==='snap')events.push([rig.tick,e.x,e.y,e.force]);
  }
  const bodies=[];
  for(let body=rig.world.getBodyList();body;body=body.getNext()) {
    const p=body.getPosition();
    const v=body.getLinearVelocity();
    for(const n of [p.x,p.y,v.x,v.y,body.getAngle()])assert.ok(Number.isFinite(n));
    bodies.push([p.x,p.y,body.getAngle()]);
  }
  const review=[...lastLoadPaths(draft,rig)].map(([p,entry])=>[draft.indexOf(p),entry]);
  return { score:scoreRun(route,draft,rig), status:rig.status, bodies, events, review };
}
const weak=trussBlueprint(cupola,'weak'), reliable=trussBlueprint(cupola);
const wreck=simulate(weak,cupola,650);
assert.equal(wreck.status,'lost');
assert.ok(wreck.events.length>=4);
assert.equal(wreck.review[0][1].label,'FIRST SNAP');
assert.deepEqual(wreck,simulate(weak,cupola,650));
const shipped=simulate(reliable,cupola,650);
assert.equal(shipped.status,'delivered');
assert.equal(shipped.score.stars,3);
assert.ok(stockUsed(reliable)<=cupola.budget);
assert.equal(simulate(trussBlueprint(routes[1]),routes[1],700).score.stars,3);
assert.equal(simulate(trussBlueprint(routes[2]),routes[2],850).score.stars,3);

const spare=routes[3];
assert.ok(simulate(ballastBlueprint(spare),spare,250).events.length>0);
const free=trussBlueprint(spare);
free.push({kind:'cable',mat:'steel',a:[7.5,6.65],b:[11,9.65]}, {kind:'spring',mat:'alloy',a:[11,9.65],b:[11,6.65]});
for(let i=0;i<60;i++)free.push({kind:'crate',mat:i%2?'steel':'spruce',a:[8.5+i%16,1.15+Math.floor(i/16)*.5]});
const chaos=simulate(free,spare,2400);
assert.equal(chaos.status,'rolling');
assert.ok(chaos.bodies.length>80);
assert.ok(chaos.events.length>5);
const nudged = createRig([{kind:'crate',mat:'steel',a:[16,3.15]}],spare);
const block = nudged.members[0].body;
nudged.nudge(15,3.15);
assert.ok(block.getLinearVelocity().x > 3);
assert.equal(nudged.drain().length,1);
console.log(`Physics: weak truss lost (${wreck.score.snaps} snaps), all three route examples earned 3 stars, repeat matched exactly, ${chaos.bodies.length} bodies stayed finite under 20 seconds of sandbox load.`);
