// Version failed scheduling attempts, never successful replay evidence.
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const sha=v=>createHash('sha256').update(v).digest('hex');
const order=(a,b)=>a<b?-1:a>b?1:0;
const stable=x=>{
 if(x instanceof Set)return {$set:[...x].map(stable).sort((a,b)=>order(JSON.stringify(a),JSON.stringify(b)))};
 if(x instanceof Map)return {$map:[...x].map(([k,v])=>[stable(k),stable(v)]).sort((a,b)=>order(JSON.stringify(a[0]),JSON.stringify(b[0])))};
 if(Array.isArray(x))return x.map(stable);
 if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])]));
 return x;
};
const canonical=x=>JSON.stringify(stable(x));
// Mutable seed outputs are deliberately excluded. New routes and coverage
// are handled by the producer's existing prefix novelty / coverage checks.
const codePaths=()=>{
 const paths=['tools/build-canonical-research-prefix-index.mjs','tools/canonical-seed-attempt-identity.mjs','tools/normalized-career-archive-io.mjs','tools/oxce-native/bridge.mjs','public/db-runtime.js','public/branch-soldier-catalog.js','public/research-methods-v173.js'];
 for(const dir of ['public/soldiers/modern/','public/research-v2/forward/']){
  for(const f of readdirSync(new URL(dir,root),{withFileTypes:true})){
   if(f.isFile()&&/\.(?:m?js)$/.test(f.name)&&!/^precomputed-research-seeds-v\d+\.js$/.test(f.name))paths.push(dir+f.name);
  }
 }
 return [...new Set(paths)].sort();
};
export function canonicalSeedAttemptIdentity(pack,data,lane,limits){
 if(!['research','supply'].includes(lane))throw Error('Unknown attempt lane');
 const hash=createHash('sha256');
 const add=(name,bytes)=>hash.update(JSON.stringify([name,sha(bytes)])+'\n');
 add('schema',canonical(['XPZ_SEED_ATTEMPT_IDENTITY_V1',lane,limits,pack.sourceVersion,pack.sourceMetadataSha256]));
 for(const field of Object.keys(data).sort())add('data:'+field,canonical(data[field])??'undefined');
 for(const path of codePaths())add('file:'+path,readFileSync(new URL(path,root)));
 return hash.digest('hex');
}
export function migrateSeedAttemptState(prior,lane,identity){
 if(!['research','supply'].includes(lane)||!/^[a-f0-9]{64}$/.test(identity))throw Error('Invalid attempt identity');
 const field=lane==='research'?'attempts':'supplyAttempts',revisionField=lane==='research'?'researchAttemptIdentity':'supplyAttemptIdentity';
 const expansion={...prior},old=expansion[field]||{};
 if(expansion[revisionField]===identity)return {expansion,attempts:old,migrated:false};
 const records=Object.entries(old);
 if(records.length){
  const previous=expansion.retiredAttemptHistory||{},list=Array.isArray(previous[lane])?previous[lane]:[];
  const entry={identity:expansion[revisionField]??null,records:records.length,tries:records.reduce((n,[,r])=>n+(Number.isFinite(r?.tries)?r.tries:0),0),sha256:sha(canonical(old))};
  // Keep bounded audit summaries. Original details remain in the versioned
  // input pack, but are not reused as current exhaustion.
  expansion.retiredAttemptHistory={...previous,[lane]:[...list.filter(x=>x.identity!==entry.identity||x.sha256!==entry.sha256),entry].slice(-8)};
 }
 expansion[revisionField]=identity;
 expansion[field]={};
 return {expansion,attempts:expansion[field],migrated:true};
}
