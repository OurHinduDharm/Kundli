// Sripatipaddhati III.1–6: the five positional-strength terms.
// Source-compatible, explicitly supplied natal friendship and moola inputs.
// Not a full Shadbala calculation or a certified birth-chart strength result.
import {uchchaBala} from "./shadbala.mjs";
import {sripatiSaptavargaja} from "./saptavargaja.mjs";
import {ojhayugmaBala,drekkanaBala,kendradiBala} from "./sthana-bala.mjs";
import {vargaRashi} from "./shodashavarga.mjs";
import {calculateSripati,sripatiPlacement} from "./sripati.mjs";

export function sripatiSthanaBala(id,longitude,{frame,compoundByLord,natalMoolatrikona}={}){
 const uchcha=uchchaBala(id,longitude);
 const saptavargaja=sripatiSaptavargaja(id,longitude,{compoundByLord,natalMoolatrikona});
 const ojhayugma=ojhayugmaBala(id,vargaRashi(longitude,1),vargaRashi(longitude,9));
 const drekkana=drekkanaBala(id,longitude);
 const placement=sripatiPlacement(calculateSripati(frame),longitude);
 const kendradi=kendradiBala(placement.house,{houseSystem:"sripati"});
 const virupas=uchcha+saptavargaja.virupas+ojhayugma.totalVirupas+drekkana.virupas+kendradi.virupas;
 return {method:"sripati-III-1-6",unit:"virupa",id,
  status:"explicit-input-arithmetic",components:{uchchaVirupas:uchcha,saptavargaja,ojhayugma,drekkana,kendradi},
  placement,virupas,rupas:virupas/60};
}
