// XPZ-C-0001 rev37 — independent read-only legacy claim compatibility audit.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const main='d3483003c76219cd04467642ae5c112b07a0af6a',guard='1c81ceba9ffa68d7b9817526420e62490188fd66';
const paths={direct:'public/data/soldier-career-normalized-v1-direct.js',seed:'public/soldiers/modern/precomputed-research-seeds-v10.js',registered:'public/research-v2/forward/registered-routes.json',supply:'public/soldiers/modern/specimen-supply.js',forward:'public/research-v2/forward/forward-core.js'};
const pins={direct:'2140a395e8ddfae6d430045b84b185a51a78cc22',seed:'ea427199777c68d207c7ae6fe3e471c39cfb94ab',registered:'1ab5cece900a6a609072aae6b2387caa1133fb0b',supply:'09d50354f298399314a1948975908f3ba3ba3820',forward:'229444f907104e9767b6c16a2f77a59d1f44e639'};
const git=(...args)=>execFileSync('git',args,{maxBuffer:128*1024*1024});
function read(k,ref){const sha=git('rev-parse',ref+':'+paths[k]).toString().trim();assert.equal(sha,pins[k]);const b=git('cat-file','blob',sha);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);return b.toString('utf8')}
const supply=read('supply',guard),forward=read('forward',guard);
assert(forward.includes("mapClaims.has(mapClaimKey)")&&forward.includes("mapClaims.add(mapClaimKey)")&&forward.includes("mapClaims.delete(mapClaimKey)")&&forward.includes("Object.hasOwn(step,'facilityEvidence')"));
const {mapSpecimenClaimKey}=await import('data:text/javascript;base64,'+Buffer.from(supply).toString('base64'));
assert.equal(typeof mapSpecimenClaimKey,'function');
const parse=s=>JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));
const direct=parse(read('direct',main)),seed=parse(read('seed',main)),registered=JSON.parse(read('registered',main));
const audit=(rows)=>{let actions=0,claims=0,withClaims=0,distinct=0,conflicts=[],mixed=[],malformed=[],placements={},recurringGroups=0;
 for(const [id,steps] of rows){assert(Array.isArray(steps),id);actions+=steps.length;const seen=new Map(),groups=new Map();let n=0;
  for(const [i,step] of steps.entries()){if(step?.type!=='externalInputs'||!Object.hasOwn(step,'mapLootEvidence'))continue;
   n++;claims++;const e=step.mapLootEvidence;
   if(!e||typeof e.item!=='string'||!Number.isSafeInteger(e.month))malformed.push({id,index:i,evidence:e??null});
   if(Object.hasOwn(step,'facilityEvidence'))mixed.push({id,index:i});
   const key=mapSpecimenClaimKey(e);
   if(seen.has(key)){const first=seen.get(key);conflicts.push({id,first:first.index,index:i,key,firstEvidence:first.evidence,secondEvidence:e});}else seen.set(key,{index:i,evidence:e});
   placements[e?.placement??'legacy-unspecified']=(placements[e?.placement??'legacy-unspecified']||0)+1;
   if(e&&typeof e==='object'){const group=mapSpecimenClaimKey({...e,month:0});if(!groups.has(group))groups.set(group,new Set());groups.get(group).add(key)}
  }
  distinct+=seen.size;withClaims+=Number(n>0);recurringGroups+=[...groups.values()].filter(s=>s.size>1).length;
 }
 return {routes:rows.length,actions,withClaims,claims,distinct,duplicateCount:conflicts.length,mixedCount:mixed.length,malformedCount:malformed.length,placements,recurringGroups,conflicts,mixed,malformed};
};
const drows=Object.entries(direct).map(([id,r])=>[id,r.actions]);assert.equal(drows.length,1);assert.equal(drows[0][1].length,2110);
const srows=Object.entries(seed.rows).map(([id,r])=>[id,r.steps]);assert.equal(srows.length,463);
const rrows=[];function collect(v,p){if(Array.isArray(v)){if(v.length&&v.every(x=>x&&typeof x==='object'&&typeof x.type==='string')){rrows.push([p,v]);return;}for(const [i,x] of v.entries())collect(x,p+'/'+i)}else if(v&&typeof v==='object'){for(const [k,x] of Object.entries(v))collect(x,p+'/'+k)}}collect(registered,'registered');
const result={schema:'XPZ_C_REV37_MAP_CLAIM_COMPATIBILITY_V1',main,guard,pins,registeredKeys:Object.keys(registered),direct:audit(drows),seed:audit(srows),registered:audit(rrows),liveReplay:false,gameCertified:false,productionChanged:false};
console.log(JSON.stringify(result));
