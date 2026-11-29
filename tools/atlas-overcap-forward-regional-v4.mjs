// V4.37: scoped geography context, never a retroactive starting reward.
import assert from "node:assert/strict";
import {exactStateHash} from "./origin-pair-exact-prefix-checkpoint.mjs";
const EVENT="STR_SOUTH_AMERICA_MEDITATION_EVENT",REGION="STR_SOUTH_AMERICA",COCONUT="STR_COCONUT";
const active=(w,id)=>w.researched.has(id)&&!w.disabled.has(id);
const blockId=b=>b.match(/^  - type: (\S+)/m)?.[1];
function blocks(raw,section){
 const body=raw.split("\n"+section+":\n")[1];assert(body,"MISSING_GEOGRAPHY_SECTION:"+section);
 return body.split(/\n(?=[^\s#])/)[0].split(/\n(?=  - type: )/).filter(blockId);
}
function areas(b){
 const area=b.match(/^    areas:\s*\n((?:      -[^\n]*\n(?:        -[^\n]*\n)*)+)/m)?.[1]||"";
 return area.split(/\n(?=      - )/).map(s=>(s.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number)).filter(a=>a.length===4);
}
const contains=(a,x,y)=>a[0]<=x&&x<a[1]&&a[2]<=y&&y<a[3];
export function regionalSiteWitness(planetText,data){
 const raw=planetText.replace(/\r/g,""),regions=blocks(raw,"regions"),countries=blocks(raw,"countries");
 const source=data.eventResearchSources[COCONUT].find(e=>e.event===EVENT),sc=source.scripts.find(x=>x.script===EVENT);
 assert.deepEqual(sc.regionPositive,[REGION]);assert.equal(sc.executionOdds,50);
 assert.deepEqual(sc.countryPositive,[]);assert.equal(sc.firstMonth,0);assert(sc.lastMonth===null);
 const region=regions.find(b=>blockId(b)===REGION);
 assert(region&&region.includes("deleteOldAreas: true"));
 const sites=[];
 for(const m of region.matchAll(/\[([\d.-]+), \1, ([\d.-]+), \2, -1, (STR_\w+)\]/g)){
  const lon=Number(m[1]),lat=Number(m[2]);
  const matches=bs=>bs.filter(b=>areas(b).some(a=>contains(a,lon,lat))).map(blockId);
  const rs=matches(regions),cs=matches(countries);
  if(rs.length===1&&rs[0]===REGION&&!cs.some(k=>sc.countryNegative.includes(k)))sites.push({city:m[3],lon,lat,regions:rs,countries:cs});
 }
 assert(sites.length,"NO_REGION_CANDIDATE");
 return {event:EVENT,script:EVENT,research:COCONUT,region:REGION,forbiddenCountries:sc.countryNegative,executionOdds:sc.executionOdds,sites,sourceMode:"ORIGINAL_RULESET_AREA_RECTANGLES_AND_CITY_MARKER",landPlacementVerified:false};
}
export function createRegionalResearch(data,engine,witness){
 function coconut(s){
  const w=s.world;
  if(active(w,COCONUT))return s;
  assert(!w.pendingFree&&!w.forwardDeliveries?.length&&!w.disabled.has(COCONUT));
  assert(!Object.hasOwn(w,"regions")&&!Object.hasOwn(w,"countries"),"EXISTING_GEOGRAPHY_MUST_NOT_BE_OVERRIDDEN");
  assert(!w.generatedEvents[EVENT],"EVENT_ALREADY_CONSUMED");
  const site=witness.sites[0];
  assert(!site.countries.some(k=>witness.forbiddenCountries.includes(k)));
  // This is a new conditional base-availability scenario at an eligible
  // later event window. Other bases are assumed outside excluded countries.
  // Do not persist invented geography or trigger any starting rewards.
  const temporary={...s,world:{...w,regions:new Set(site.regions),countries:new Set(site.countries)}};
  const a={type:"eventResearch",research:COCONUT,event:EVENT,script:EVENT,assumeOutcome:true};
  const r=engine.advance(temporary,a);
  delete r.world.regions;delete r.world.countries;
  assert(active(r.world,COCONUT)&&r.world.generatedEvents[EVENT]===1);
  assert.equal(r.world.items[COCONUT]||0,w.items[COCONUT]||0,"MEDITATION_IS_RESEARCH_NOT_ITEM_GRANT");
  return {world:r.world,firstRoot:s.firstRoot,steps:[...s.steps,{action:{type:"conditionalRegionalResearch",id:COCONUT,site:site.city},evidence:{kind:"REGIONAL_EVENT_CONDITIONAL",source:a,site,forbiddenCountries:witness.forbiddenCountries,executionOdds:witness.executionOdds,actualLocation:null,assumptions:["Eligible base placement at candidate site or equivalent assumed; other bases outside forbidden countries","A monthly event window and selected research outcome assumed; no late starting event","Actual land placement and earlier base geography not certified"]},conditional:true,added:[...r.world.researched].filter(k=>!w.researched.has(k)),beforeHash:exactStateHash(w),afterHash:exactStateHash(r.world)}]};
 }
 return {coconut};
}
