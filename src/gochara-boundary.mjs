// Conservative display guard based on the observed daily-noon comparison.
// 25 arcseconds is a review margin, not an absolute ephemeris error bound.
// Never replace the calculated longitude with a reference date or sector.
export const TRANSIT_REVIEW_ARCSEC=25;
function near(lon,width){
 const rem=lon%width;
 return Math.min(rem,width-rem)*3600<=TRANSIT_REVIEW_ARCSEC;
}
export function transitBoundaryFlags(longitude){
 if(!Number.isFinite(longitude)||longitude<0||longitude>=360)throw new RangeError("Normalized longitude required");
 return {rashi:near(longitude,30),nakshatra:near(longitude,360/27),pada:near(longitude,360/108),kakshya:near(longitude,3.75)};
}
export function transitBoundaryReview(chart){
 if(!Array.isArray(chart?.graha)||chart.graha.length!==9)throw new RangeError("Nine transit grahas required");
 const byId=Object.fromEntries(chart.graha.map(g=>[g.id.replace(/^(Mean|True)(?=Rahu$|Ketu$)/,""),transitBoundaryFlags(g.longitude)]));
 if(Object.keys(byId).length!==9||!byId.Moon||!byId.Saturn)throw new RangeError("Invalid transit identifiers");
 return {byId,signSensitive:Object.values(byId).some(f=>f.rashi),taraSensitive:byId.Moon.nakshatra};
}
