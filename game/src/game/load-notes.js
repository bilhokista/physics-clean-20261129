// The analysis is attached to draft objects, not coordinates. Replacing a
// member invalidates its reading while leaving adjacent readings available.
export function lastLoadPaths(draft, rig) {
  const picked = new Map();
  const first = rig.firstBreak?.member;
  const worst = [...rig.members]
    .filter(item => item.peak >= .78 && item.index !== first)
    .sort((a,b) => b.peak-a.peak || a.index-b.index).slice(0,2);
  if (first !== undefined) {
    const item = rig.members[first];
    picked.set(draft[first], { label:'FIRST SNAP', peak:Math.round(item.peak*100), first:true });
  }
  for (const item of worst) picked.set(draft[item.index], { label:item.broken?'SNAPPED':'HIGH LOAD', peak:Math.round(item.peak*100), first:false });
  return picked;
}
