// Local comparison policies. The reference must come from a trusted independent source.
export function matches(reference,candidate,policy='exact'){
  if(!['exact','numeric','labels'].includes(policy))return false
  if(policy==='labels'){
    const valid=v=>Array.isArray(v)&&v.every(s=>typeof s==='string'&&s.trim())&&new Set(v).size===v.length
    return valid(reference)&&valid(candidate)&&matches([...reference].sort(),[...candidate].sort())
  }
  if(typeof reference==='number')return Number.isFinite(reference)&&Number.isFinite(candidate)&&
    (reference===candidate||policy==='numeric'&&Math.abs(reference-candidate)<=1e-9*Math.max(1,Math.abs(reference)))
  if(reference===null||typeof reference!=='object')return reference===candidate
  return !!candidate&&typeof candidate==='object'&&Array.isArray(reference)===Array.isArray(candidate)&&
    Object.keys(reference).length===Object.keys(candidate).length&&Object.keys(reference).every(k=>Object.hasOwn(candidate,k)&&matches(reference[k],candidate[k],policy))
}
