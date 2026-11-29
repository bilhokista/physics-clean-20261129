import { routes, trussBlueprint, ballastBlueprint } from '../levels/canyons.js';

const shots = {
  fracture: { route:routes[0], style:'weak', tick:341, tool:'deck', focus:true },
  survey: { route:routes[0], style:'partial', tool:'deck', pose:[[14.5,6.65],[17.5,6.65]] },
  receipt: { route:routes[0], style:'reliable', tick:657, tool:'brace' },
  ballast: { route:routes[3], tick:114, tool:'spring', make:ballastBlueprint },
  fieldbook: { route:routes[0], style:'partial', book:true }
};

export function shotDirection(params) {
  const name=params.get('shot');
  if(!Object.hasOwn(shots,name))return null;
  const spec=shots[name];
  const tick=Number(params.get('tick'));
  const override=spec.tick && Number.isInteger(tick) && tick>0 && tick<=1800 ? tick : spec.tick;
  return {...spec, tick:override, draft:spec.make?spec.make(spec.route):trussBlueprint(spec.route,spec.style)};
}
