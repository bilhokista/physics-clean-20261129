import { materials } from '../parts/catalog.js';
import { DT } from '../physics/load-test.js';
import { SCALE as S, dot, line, polygon, rng } from './ink.js';

export function createTraces(seed) {
  const random = rng(seed*191+27), particles=[], flashes=[], trail=[];
  let shake = 0;
  function advance(rig, events) {
    const p=rig.chassis.getPosition();
    if(rig.tick%4===0){trail.push({x:p.x*S,y:p.y*S,t:rig.tick}); if(trail.length>23)trail.shift();}
    for (const e of events) {
      const fracture=e.kind==='snap';
      const x=e.x*S,y=e.y*S;
      shake=Math.max(shake,fracture?3.1:Math.min(2,e.force*.18));
      const duration=fracture?.74:.27;
      if(fracture||e.force>5)flashes.push({x,y,life:duration,duration,size:fracture?56:28,fracture});
      for(let i=0; i<(fracture?34:8); i++) {
        const angle=random()*Math.PI*2, speed=(.25+random())*(fracture?155:67);
        const glint=fracture&&i<12, dust=!glint&&i%3!==0;
        particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-(dust?31:10), life:(fracture?.32:.18)+random()*(dust?.68:.58), age:0, color:glint?'#ffe18d':dust?'#f1be87':materials[e.mat]?.light??'#f0d8ad', r:dust?4+random()*12:1+random()*4.2, angle, glint, dust});
      }
    }
    for(let i=particles.length-1;i>=0;i--) {
      const q=particles[i];q.age+=DT;
      if(q.age>q.life){particles.splice(i,1);continue;}
      q.x+=q.vx*DT;q.y+=q.vy*DT;q.vy+=(q.dust?23:270)*DT;q.angle+=DT*4;
    }
    for(let i=flashes.length-1;i>=0;i--){flashes[i].life-=DT;if(flashes[i].life<=0)flashes.splice(i,1);}
    if(particles.length>550)particles.splice(0,particles.length-550);
    shake*=0.93;
  }

  function behind(c, rig) {
    if (trail.length<3 || rig.chassis.getLinearVelocity().length()<1.9) return;
    c.save();
    for(let i=2;i<trail.length-1;i++) {
      const a=trail[i-2],b=trail[i];
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
      if (i%3) continue;
      c.globalAlpha=i/trail.length*.57;
      line(c,[[a.x-dy/len*12,a.y+dx/len*12],[b.x-dy/len*12,b.y+dx/len*12]],'#ffe6a3',1.6);
    }
    c.restore();
  }

  function paint(c) {
    c.save();
    for(const q of particles) {
      const fade=1-q.age/q.life;
      c.globalAlpha=fade*(q.dust?.31:.99);
      if(q.dust) {
        const r=q.r*(.6+q.age*2.6);
        dot(c,q.x,q.y,r,q.color);
      } else if(q.glint) {
        line(c,[[q.x-q.vx*.032,q.y-q.vy*.032],[q.x,q.y]],q.color,1.3+q.r*.54);
      } else {
        const u=Math.cos(q.angle)*q.r, v=Math.sin(q.angle)*q.r;
        polygon(c,[[q.x+u,q.y+v],[q.x-u,q.y-v],[q.x+v*.8,q.y-u*.8]],q.color,'#91462a',.7);
      }
    }
    for(const f of flashes) {
      const t=f.life/f.duration, r=f.size*(1-t*.82);
      c.globalAlpha=t*.6;dot(c,f.x,f.y,r,null,'#ffe4a1',1.35);
      if(f.fracture) {
        c.globalAlpha=t*.75;
        for(let i=0;i<8;i++) {
          const angle=Math.PI*i/4+f.x*.04, dx=Math.cos(angle), dy=Math.sin(angle);
          line(c,[[f.x+dx*r*.77,f.y+dy*r*.77],[f.x+dx*r,f.y+dy*r]],'#ffcf84',2);
        }
      }
      if(t>.52){c.globalAlpha=(t-.52)*1.25;dot(c,f.x,f.y,6+t*6,'#ffcd77');}
    }
    c.restore();
  }
  return { advance, behind, paint, get shake(){return shake;} };
}
