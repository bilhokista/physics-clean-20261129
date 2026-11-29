import { catalog, materials } from '../parts/catalog.js';

const icons = {
  deck: '<path d="M4 21 10 12h36l-6 9z" fill="#b66945"/><path d="M4 18 10 9h36l-6 9z" fill="#e5a164"/><path d="m15 9-5 9m13-9-5 9m13-9-5 9m13-9-5 9" stroke="#a56846"/>',
  brace: '<path d="m5 23 4 4 35-17-3-7z" fill="#5eaaa1"/><path d="M12 20l22-11" stroke="#baf1cb"/><circle cx="11" cy="22" r="2" fill="#e7d2a0"/><circle cx="38" cy="9" r="2" fill="#e7d2a0"/>',
  cable: '<path d="M7 7c12 20 24 21 36 0" fill="none" stroke-width="4"/><path d="M7 7c12 20 24 21 36 0" stroke="#e8bb73" stroke-width="1.8" fill="none" stroke-dasharray="3 2"/><circle cx="7" cy="7" r="3.7" fill="#ddaa6e"/><circle cx="43" cy="7" r="3.7" fill="#ddaa6e"/>',
  spring: '<path d="m4 21 5-2 2-11 7 14 2-16 6 14 4-16 6 14 2-9 7-2" fill="none" stroke-width="4"/><path d="m4 21 5-2 2-11 7 14 2-16 6 14 4-16 6 14 2-9 7-2" stroke="#b4d8b6" stroke-width="1.8" fill="none"/>',
  crate: '<path d="M12 8 28 4l11 5-15 5z" fill="#b8a27d"/><path d="M24 14 39 9v14l-15 5z" fill="#705b49"/><path d="M12 8l12 6v14l-12-6z" fill="#be8360"/><path d="M14 21l7-7m-6-3 7 13" stroke="#edd1a0"/>',
  erase: '<path d="m7 17 17-13 15 13-15 10H16z" fill="#b9604a"/><path d="m16 12 14 10 9-5L24 4z" fill="#e99872"/><path d="M25 27h19" stroke-width="2"/>',
};

const image = content => `<svg viewBox="0 0 50 32" aria-hidden="true"><g stroke="#29443b" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${content}</g></svg>`;

export function mountInventory(tools, choices, routes, routeList, callbacks) {
  const buttons={}, swatches={}, stations={};
  for(const [id,spec] of Object.entries(catalog)) {
    const b=document.createElement('button'); b.type='button'; b.className='part'; b.dataset.tool=id;
    b.title=`${spec.label} (${spec.key}) — ${spec.advice}`;
    b.innerHTML=`<span class="key" aria-hidden="true">${spec.key}</span>${image(icons[id])}<span>${spec.label}</span>`;
    b.onclick=()=>callbacks.tool(id);tools.append(b);buttons[id]=b;
  }
  for(const [id,m] of Object.entries(materials)) {
    const b=document.createElement('button');b.type='button';b.className='material';b.dataset.material=id;
    b.title=`${m.label}: ${m.strength}× strength, ${m.density}× density, ${m.price}× stock cost`;
    b.innerHTML=image(`<path d="M10 14l19-9 11 4-19 9z" fill="${m.light}"/><path d="M10 14l11 4v10l-11-6z" fill="${m.color}"/><path d="M21 18l19-9v10l-19 9z" fill="${m.shade}"/><path d="m25 20 11-5" stroke="${m.light}"/><path d="m25 23 11-5" stroke="${m.color}"/>`)+`<span>${m.label}</span>`;
    b.onclick=()=>callbacks.material(id);choices.append(b);swatches[id]=b;
  }
  for(const r of routes) {
    const b=document.createElement('button');b.type='button';b.className='route-option';b.dataset.route=r.id;
    b.innerHTML=`<small>LINE ${r.number}</small><b>${r.name}</b><span>${r.detail}</span><span class="route-medals" aria-label="Route stars"></span>`;
    b.onclick=()=>callbacks.route(r);routeList.append(b);stations[r.id]=b;
  }
  function sync(tool,material,route,building,bests) {
    for(const id in buttons){buttons[id].setAttribute('aria-pressed',id===tool);buttons[id].disabled=!building;}
    for(const id in swatches){swatches[id].setAttribute('aria-pressed',id===material);swatches[id].disabled=!building;}
    for(const id in stations){
      stations[id].setAttribute('aria-pressed',id===route.id);
      const score=bests[id]?.stars??0;
      stations[id].querySelector('.route-medals').textContent=id==='free'?'SANDBOX':'★'.repeat(score)+'☆'.repeat(3-score);
    }
  }
  return { sync };
}
