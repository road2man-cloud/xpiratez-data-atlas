// V24: extract only the missing supply-gate fields from a manifest-matched local v.o2 installation.
// No source document, language content or full unit template is emitted.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const hash=b=>createHash('sha256').update(b).digest('hex');
const rec=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const sorted=x=>[...x].sort((a,b)=>a.localeCompare(b,'en'));
const fields={manufacture:['transferTimes','spawnedPersonType','spawnedPersonName','spawnedSoldier','multipleRandomProducts'],
 items:['requiresBuy','requiresBuyBaseFunc','requiresBuyCountry','buyRequirements','monthlyBuyLimit','transferTime','liveAlien','prisonType']};
const argv=process.argv.slice(2),arg=k=>{const i=argv.indexOf('--'+k);if(i<0||!argv[i+1])throw Error('Missing --'+k);return argv[i+1];};
const source=arg('source'),manifestPath=arg('manifest'),out=arg('out');
const yaml=createRequire(path.resolve(arg('parser-root'),'package.json'))('js-yaml');
const manifestBytes=fs.readFileSync(manifestPath),manifest=JSON.parse(manifestBytes);
if(manifest.schema!=='xpiratez-local-source-reference/v2'||manifest.sourceVersion!=='v.o2'||manifest.hostedRuleset!==false||
 !Array.isArray(manifest.files)||manifest.files.length!==18||new Set(manifest.files.map(f=>f.path)).size!==18)throw Error('Wrong manifest');
const raw=new Map();
for(const f of manifest.files){
 if(!/^(?:Ruleset\/[A-Za-z0-9_.-]+\.rul|Language\/ko\.yml|metadata\.yml)$/.test(f.path)||f.path.includes('..'))throw Error('Unsafe source path');
 const p=path.join(source,...f.path.split('/')),stat=fs.lstatSync(p);
 if(!stat.isFile()||stat.isSymbolicLink())throw Error('Nonregular source '+f.path);
 const bytes=fs.readFileSync(p);if(bytes.length!==f.bytes||hash(bytes)!==f.sha256)throw Error('Source mismatch: '+f.path);
 raw.set(f.path,bytes);
}
const files=sorted([...raw.keys()].filter(k=>k.startsWith('Ruleset/')));
if(files.length!==16||!raw.has('metadata.yml')||!raw.has('Language/ko.yml'))throw Error('Incomplete source');
const actual=sorted(fs.readdirSync(path.join(source,'Ruleset')).filter(x=>/\.rul$/i.test(x)).map(x=>'Ruleset/'+x));
if(JSON.stringify(actual)!==JSON.stringify(files))throw Error('Untracked or missing rules');
const metadata=yaml.load(raw.get('metadata.yml').toString('utf8'),{json:true});if(metadata?.version!=='v.o2')throw Error('Wrong source version');
function merge(a,b){if(!rec(a)||!rec(b))return b;const out={...a};for(const [k,v] of Object.entries(b))out[k]=Object.hasOwn(out,k)?merge(out[k],v):v;return out;}
function flatten(x,depth=0){if(!rec(x))return x;if(depth>32)throw Error('refNode depth');
 const {refNode,...child}=x;if(refNode==null)return child;if(!rec(refNode))throw Error('Invalid refNode');return merge(flatten(refNode,depth+1),child);}
const maps={manufacture:new Map(),items:new Map()},provenance={manufacture:new Map(),items:new Map()};
for(const file of files){
 yaml.loadAll(raw.get(file).toString('utf8').replace(/^\uFEFF/,''),doc=>{
  if(!rec(doc))return;
  for(const section of Object.keys(fields)){
   if(!Object.hasOwn(doc,section))continue;
   if(!Array.isArray(doc[section]))throw Error('Invalid '+section+' '+file);
   for(const entry of doc[section]){
    if(!rec(entry))throw Error('Invalid entry '+section);
    if(typeof entry.delete==='string'){maps[section].delete(entry.delete);provenance[section].delete(entry.delete);continue;}
    const id=entry[section==='items'?'type':'name'];if(typeof id!=='string'||!id)throw Error('Missing ID '+section);
    maps[section].set(id,maps[section].has(id)?merge(maps[section].get(id),entry):entry);
    const seen=provenance[section].get(id)||[];const basename=path.basename(file);
    if(seen.at(-1)!==basename)seen.push(basename);provenance[section].set(id,seen);
   }
  }
 },{json:true});
}
const sections={};
for(const [section,allowed] of Object.entries(fields)){
 const ids=sorted(maps[section].keys()),rows=[],counts=Object.fromEntries(allowed.map(k=>[k,0]));
 for(const id of ids){
  const effective=flatten(maps[section].get(id)),projection={};
  for(const k of allowed)if(Object.hasOwn(effective,k)&&effective[k]!==null){
   // Presence alone is sufficient to block non-item personnel output. Never publish the soldier template.
   projection[k]=k==='spawnedSoldier'?true:effective[k];counts[k]++;
  }
  if(Object.keys(projection).length)rows.push({id,sourceFiles:provenance[section].get(id),fields:projection});
 }
 sections[section]={count:ids.length,idsSha256:hash(JSON.stringify(ids)),projectedFields:allowed,fieldCounts:counts,rows};
}
const result={schema:'XPZ_VO2_SUPPLY_GATE_PROJECTION_V24',sourceVersion:'v.o2',sourceManifestSha256:hash(manifestBytes),
 sourceFiles:manifest.files.map(({path,sha256})=>({path,sha256})),verifiedFileCount:raw.size,
 scope:'Explicit merged mod-defined fields; absent fields are not inferred vanilla values. spawnedSoldier is presence-only. No raw rules hosted.',
 sections};
if(fs.existsSync(out))throw Error('Output already exists; choose a new path');
fs.writeFileSync(out,JSON.stringify(result)+'\n',{flag:'wx'});
console.log('V24_EXTRACTED '+JSON.stringify({sourceManifestSha256:result.sourceManifestSha256,verifiedFileCount:result.verifiedFileCount,sections:Object.fromEntries(Object.entries(sections).map(([k,v])=>[k,{count:v.count,fieldCounts:v.fieldCounts,sparseRows:v.rows.length}]))}));
