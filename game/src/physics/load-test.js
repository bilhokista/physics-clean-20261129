import { catalog, materials, lengthOf, pointKey } from '../parts/catalog.js';

export const DT = 1 / 120;
const GROUND = 1, ROAD = 2, CART = 4, RUBBLE = 8;
const mix = (a, b, t) => a+(b-a)*t;

export function createRig(draft, route, seed = 1) {
  const P = globalThis.planck;
  const vec = (x, y) => P.Vec2(x, y);
  const from = p => vec(p[0], p[1]);
  const world = new P.World({ gravity:vec(0, 15), allowSleep:true });
  const ground = world.createBody();
  const fixture = (body, shape, category, mask, opts) => body.createFixture(shape, { filterCategoryBits:category, filterMaskBits:mask, ...opts });
  const terrain = (l, r) => fixture(ground, P.Box((r-l)/2, 4, vec((l+r)/2, route.road+4)), GROUND, ROAD|CART|RUBBLE, { friction:0.86 });
  terrain(-3, route.left);
  terrain(route.right, 36);

  const pins = new Map(), fixed = new Set(route.anchors.map(pointKey));
  function pin(p) {
    const key = pointKey(p);
    if (!pins.has(key)) {
      const body = world.createBody({ type: fixed.has(key) ? 'static' : 'dynamic', position:from(p), linearDamping:0.22, fixedRotation:true });
      fixture(body, P.Circle(0.117), 16, 0, { density:6 });
      pins.set(key, { body, fixed:fixed.has(key) });
    }
    return pins.get(key).body;
  }

  const members = draft.map((part, index) => {
    const { kind, mat, a, b } = part, spec = catalog[kind], material = materials[mat];
    const len = lengthOf(part);
    const item = { ...part, index, len, joints:[], stress:0, peak:0, fatigue:0, broken:false, loose:false };
    if (kind === 'crate') {
      item.body = world.createDynamicBody({position:from(a), bullet:true});
      fixture(item.body, P.Box(0.37, 0.37), RUBBLE, GROUND|ROAD|CART|RUBBLE, { density:5*material.density, friction:0.65 });
      return item;
    }
    const aPin = pin(a), bPin = pin(b);
    item.pinA = aPin; item.pinB = bPin;
    if (kind === 'cable') item.joints.push(world.createJoint(P.RopeJoint({maxLength:len}, aPin, bPin, from(a), from(b))));
    else if (kind === 'spring') item.joints.push(world.createJoint(P.DistanceJoint({length:len, frequencyHz:2.15, dampingRatio:0.38}, aPin, bPin, from(a), from(b))));
    else {
      item.body = world.createDynamicBody({position:vec((a[0]+b[0])/2, (a[1]+b[1])/2), angle:Math.atan2(b[1]-a[1], b[0]-a[0]), angularDamping:0.18});
      const overlaps = kind === 'deck' ? 0.026 : -0.033;
      fixture(item.body, P.Box(len/2+overlaps, spec.thickness/2), kind === 'deck' ? ROAD : 16, kind === 'deck' ? CART|RUBBLE : 0, { density:material.density, friction:0.92 });
      item.joints.push(world.createJoint(P.RevoluteJoint({}, aPin, item.body, from(a))));
      item.joints.push(world.createJoint(P.RevoluteJoint({}, bPin, item.body, from(b))));
    }
    return item;
  });

  const start = vec(3.75, route.road-0.78);
  const chassis = world.createDynamicBody({position:start, bullet:true, angularDamping:0.38});
  fixture(chassis, P.Box(1.16, 0.23), CART, GROUND|ROAD|RUBBLE, { density:2.6, friction:0.36 });
  const cargo = world.createDynamicBody({position:vec(start.x+0.27, start.y-0.60), bullet:true});
  fixture(cargo, P.Box(0.61, 0.43), CART, GROUND|ROAD|RUBBLE, { density:route.cargo, friction:0.55 });
  let latch = world.createJoint(P.WeldJoint({}, chassis, cargo, cargo.getPosition()));
  const wheels = [-0.83, 0.8].map(offset => {
    const hub = vec(start.x+offset, route.road-0.42);
    const body = world.createDynamicBody({position:hub, bullet:true});
    fixture(body, P.Circle(0.42), CART, GROUND|ROAD|RUBBLE, { density:1.5, friction:1.24 });
    const motor = world.createJoint(P.RevoluteJoint({enableMotor:true, motorSpeed:0, maxMotorTorque:18}, chassis, body, hub));
    return {body,motor};
  });

  let tick = 0, broken = 0, peak = 0, travel = 0, status = 'rolling', finishTick = 0, lastHit = -99, lastNudge = -99;
  let firstBreak = null;
  const events = [];
  let hit;
  world.on('post-solve', (contact, impulse) => {
    const f = contact.getFixtureA(), g = contact.getFixtureB();
    if (!(f.getFilterCategoryBits() & (CART|RUBBLE) || g.getFilterCategoryBits() & (CART|RUBBLE))) return;
    const force = Math.max(...impulse.normalImpulses);
    if (force < 2 || hit && force <= hit.force) return;
    const point = contact.getWorldManifold(null).points[0];
    hit = { kind:'hit', x:point.x, y:point.y, force };
  });

  function snap(item) {
    const pos = item.body ? item.body.getPosition() : item.pinB.getPosition();
    const point = vec(pos.x, pos.y);
    if (item.body && item.joints.length > 1) {
      const drop = (item.index*7 + seed) % 3 !== 0 ? 1 : 0;
      const [lost] = item.joints.splice(drop, 1);
      const peg = lost.getAnchorB();
      point.set(peg.x, peg.y);
      world.destroyJoint(lost);
      item.body.applyAngularImpulse((drop ? 1 : -1) * item.body.getInertia() * 0.75, true);
    } else {
      for (const joint of item.joints) world.destroyJoint(joint);
      item.joints = [];
    }
    item.broken = true;
    if (!item.joints.length) loosen(item);
    broken++;
    const event = { kind:'snap', x:point.x, y:point.y, force:Math.max(8, item.stress*9), mat:item.mat, member:item.index };
    if (!firstBreak) firstBreak = { ...event, tick };
    events.push(event);
  }

  function loosen(item) {
    item.loose = true;
    if (!item.body) return;
    const f = item.body.getFixtureList();
    f.setFilterData({categoryBits:RUBBLE, maskBits:GROUND|CART|ROAD|RUBBLE, groupIndex:0});
  }

  function step() {
    tick++;
    hit = null;
    const seconds = tick*DT;
    const driving = seconds > 0.46 && status === 'rolling';
    for (const {motor} of wheels) motor.setMotorSpeed(driving ? 12.6 : 0);
    if (route.wind && seconds > 0.7) {
      const gust = route.wind*(0.62 + 0.38*Math.cos(seconds*3.2+seed));
      if (chassis.getPosition().x > route.left-0.5 && chassis.getPosition().x < route.right+0.5) chassis.applyForceToCenter(vec(-gust, 0), true);
      for (const part of members) if (part.body && part.kind !== 'crate') part.body.applyForceToCenter(vec(gust*0.1, 0), false);
    }
    world.step(DT, 12, 7);
    if (hit && tick - lastHit > 7) { events.push(hit); lastHit = tick; }
    for (const item of members) {
      if (item.loose || !item.joints.length) continue;
      const load = Math.max(...item.joints.map(j => j.getReactionForce(120).length()));
      const spec = catalog[item.kind], mat = materials[item.mat];
      const strength = spec.load * mat.strength / Math.sqrt(Math.max(2, item.len)/2.6);
      item.stress = mix(item.stress, load/strength, 0.13);
      if (tick < 32) continue;
      if (!item.broken) {
        item.peak = Math.max(item.peak, item.stress);
        peak = Math.max(peak, item.stress);
        item.fatigue = Math.max(0, item.fatigue + (item.stress > 0.97 ? (item.stress-0.75)*DT : -0.34*DT));
        if (item.fatigue > 0.08 || item.stress > 2.75) snap(item);
      } else if (item.stress > 0.85 || item.body && item.body.getPosition().y > 10.25) {
        for (const joint of item.joints) world.destroyJoint(joint);
        item.joints = [];
        loosen(item);
      }
    }
    if (latch && tick > 45 && latch.getReactionForce(120).length() > 1450) {
      world.destroyJoint(latch);
      latch = null;
      const pos = cargo.getPosition();
      events.push({kind:'snap', x:pos.x, y:pos.y, force:9, mat:'spruce'});
    }
    const pos = chassis.getPosition(), box = cargo.getPosition();
    travel = Math.max(travel, Math.max(0, Math.min(1, (box.x-route.left)/(route.right+2-route.left))));
    if (status === 'rolling' && route.id !== 'free') {
      if (box.x > route.right+2 && box.y < route.road && pos.x > route.right+1) status = 'delivered';
      else if (box.y > 11.25 || pos.y > 11.7 || seconds > 13) status = 'lost';
      if (status !== 'rolling') finishTick = tick;
    }
  }

  function nudge(x, y) {
    if (route.id !== 'free' || tick - lastNudge < 12) return;
    lastNudge = tick;
    const bodies = [chassis, cargo, ...members.map(p => p.body).filter(Boolean)];
    for (const body of bodies) {
      const p = body.getPosition(), dx = p.x-x, dy = p.y-y, len = Math.hypot(dx, dy);
      if (len < 3.1) {
        const v = (3.1-len)*body.getMass()*2;
        body.applyLinearImpulse(vec(v*dx/(len||1), v*(dy-0.5)/(len||1)), p, true);
      }
    }
    events.push({kind:'snap', x, y, force:9, mat:'alloy'});
  }

  return { world, pins, members, chassis, cargo, wheels, step, nudge,
    drain:() => events.splice(0),
    get tick(){ return tick; }, get finishTick(){ return finishTick; }, get status(){ return status; },
    get firstBreak(){ return firstBreak; }, get broken(){ return broken; }, get peak(){ return peak; }, get travel(){ return travel; } };
}
