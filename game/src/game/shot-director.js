import { routes, trussBlueprint } from '../levels/canyons.js';

export const shots = {
  fracture: { route:routes[0], style:'weak', tick:322, tool:'deck' },
  survey: { route:routes[0], style:'partial', tool:'deck', pose:[[14,6.65],[17.5,6.65]] },
  receipt: { route:routes[0], style:'reliable', tick:644, tool:'brace' },
  fieldbook: { route:routes[0], style:'partial', book:true }
};

export function shotDirection(params) {
  const name=params.get('shot');
  if(!Object.hasOwn(shots,name))return null;
  const spec=shots[name];
  return {...spec, draft:trussBlueprint(spec.route,spec.style)};
}
