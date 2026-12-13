// Sripatipaddhati, Sastri 1937, IV.2–6, printed pp57–61.
// Source-compatible Uchcha and Cheshta strengths, both in virupas [0,60].
// No speed proxy, inferred missing strength, or prediction probability.
export function sripatiIshtaKashta({uchchaVirupas,cheshtaVirupas}={}){
 if(![uchchaVirupas,cheshtaVirupas].every(x=>Number.isFinite(x)&&x>=0&&x<=60))
  throw new RangeError("Explicit compatible Uchcha and Cheshta in [0,60] virupas required");
 const ishtaVirupas=Math.sqrt(uchchaVirupas*cheshtaVirupas);
 const kashtaVirupas=Math.sqrt((60-uchchaVirupas)*(60-cheshtaVirupas));
 return {method:"sripati-IV-2-6",unit:"virupa",uchchaVirupas,cheshtaVirupas,
  ishtaVirupas,kashtaVirupas,ishtaRupas:ishtaVirupas/60,kashtaRupas:kashtaVirupas/60};
}
