import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const old='e3ef151e6ec1e1ba99726702701a50a504fa9394',main='4b4e668da24c60fdc54f6c3c8888642372994d4c',a='20e2eef844bfe93fde567cc867d083821c22bccd',b='2582a7d2a28faba49be8bc817e8c0882d54950de',branch='refs/heads/worker/c-0001-integration-ready-54',root='docs/parallel-development/evidence/C/',prefix='XPZ-C-0001-rev54-b35-effective-';
const pins={'refs/heads/main':main,'refs/heads/gh-pages':'28cfd2f026123f4915c057dd7b8726eb11aa221b','refs/heads/worker/c-0001':'59a2291c970a02b970b0cf0e56088da81c8da0fb','refs/heads/worker/c-0001-cache-rollout-54-4':'859e5b21f6f927d86bd527aff97a818d725e35be','refs/heads/worker/c-0001-evidence-pending-clone-route':'d9eadb4fbbabb56ce211c27119cf62e3ffa5dcc1','refs/heads/worker/a-0003-archive-transport':a,'refs/heads/worker/b-0001':b,[branch]:old};
const git=(args,opts={})=>execFileSync('git',args,{maxBuffer:96*1024*1024,timeout:90000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe'],...opts});
const txt=(...args)=>git(args).toString().trim(),input=(args,bytes)=>git(args,{input:bytes}).toString().trim(),pin=(r,p)=>txt('rev-parse',r+':'+p);
const refs=()=>Object.fromEntries(txt('ls-remote','origin',...Object.keys(pins)).split(/\r?\n/).filter(Boolean).map(x=>x.split(/\s+/).reverse()));
assert.deepEqual(refs(),pins);
const supply='public/soldiers/modern/specimen-supply.js',forward='public/research-v2/forward/forward-core.js',workflow='.github/workflows/produce-soldier-chronology.yml',builder='tools/build-soldier-chronology-publication.mjs',token='xpz-c-whole-candidate-54-10-b35-effective1';
const changes=new Map(),sources=new Map();
const read=p=>{if(!sources.has(p))sources.set(p,git(['show',old+':'+p]).toString());return sources.get(p);};
const rep=(s,x,y)=>{assert.equal(s.split(x).length,2,'unique anchor '+x.slice(0,120));return s.replace(x,y);};
const edit=(p,f)=>sources.set(p,f(read(p)));
const sourcePin='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e';
const reviewed=read(supply).match(/^const residenceExpected=(\{.*\});$/m);assert(reviewed);
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const packageDigest=createHash('sha256').update(JSON.stringify(stable(JSON.parse(reviewed[1])))).digest('hex');assert.equal(packageDigest,'d5841d464b4525352566112c15bc5b67c0a7ad1e46c3ea0b28a5a250d9eea3d6');
const projectionCode=`// Connect only the reviewed B35 effective projection after source/catalog admission.
// Keep original missionResearchSources and itemSupply untouched (origin report
// hashes bind the raw index). Never repair a partial or conflicting overlay.
export function prepareResidenceProjection(data){
 const source=data?.meta?.source;
 if(data?.meta?.mod?.version!=='v.o2'||source?.metadataSha256!=='a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e')return data;
 const pins={'Piratez_Factions.rul':'c9f8952071a43777b6530cf5fd204d8cb9d4dd5138ee03d31cb85479307a7f95','Piratez_Planet.rul':'8cd028edf619dae7513673266de69550007a72b0c3738c992159df2fd9411f0a','Piratez_Mapscripts.rul':'3671b65f24753432cdde6955a68a013b3028bb37cc3c2b0f9f0253607ef48a9b'};
 if(!Array.isArray(source.rules)||!Object.entries(pins).every(([file,sha256])=>source.rules.filter(x=>x.file===file).length===1&&source.rules.some(x=>x.file===file&&x.sha256===sha256)))return data;
 if(residenceProjectionVerified(data))return data;
 const house='STR_LOC_GDX_HOUSE_DONE',book='STR_BOOK_OF_SORCERY',sword='STR_FOWLER_SWORD';
 const raw=[{deployment:'STR_LOC_GDX_HOUSE',reward:'mission-success',startingCondition:null,scripts:[]}];
 if(Object.hasOwn(data,'b35Residence')||!data.itemSupply||!data.researchRules?.STR_GDX_104||!data.researchRules?.[house]||
    !(data.sourceItemIds instanceof Set)||!data.sourceItemIds.has(book)||!data.sourceItemIds.has(sword)||
    !residenceEqual(data.missionResearchSources?.[house],raw))return data;
 const existing=data.itemSupply[book];
 if(existing!=null&&(existing.exists!==true||existing.mapLoot!=null))return data;
 const effective={...data,b35Residence:structuredClone(residenceExpected.bounty),
    missionResearchSources:{...data.missionResearchSources,[house]:structuredClone(residenceExpected.mission)},
    itemSupply:{...data.itemSupply,[book]:{...existing,exists:true,mapLoot:structuredClone(residenceExpected.map)}}};
 return residenceProjectionVerified(effective)?effective:data;
}
`;
edit(supply,s=>rep(s,'export function mapSpecimenClaimKey(e){',projectionCode+'export function mapSpecimenClaimKey(e){'));
edit(forward,s=>rep(rep(s,'import {mapSpecimenClaimKey} from','import {mapSpecimenClaimKey,prepareResidenceProjection} from'),'  return {...data,sourceItemIds:new Set(catalog.itemIds)};','  return prepareResidenceProjection({...data,sourceItemIds:new Set(catalog.itemIds)});'));
// Actual effective input identity in the ALT4 producer, rather than a
// projection label. Preserve old action history and replay on changed state.
edit(workflow,s=>{
 s=rep(s,"          const acquisitionVersion=engineHash.update(metadata).digest('hex');\n          const stable=", "          for(const file of ['public/data/soldier-source-catalog.json','public/data/branch-soldier-results.json.gz','public/soldiers/modern/origin-campaign-context.js','public/soldiers/modern/career-context-step.js','public/soldiers/modern/start-geography.mjs'])engineHash.update(await readFile(file));\n          const stable=");
 const anchor="          const receiptState=()=>session.history()";
 s=rep(s,anchor,"          const effectiveAcquisitionInputs=stable({source:data.meta.source,version:data.meta.mod.version,sourceItemIds:data.sourceItemIds,itemSupply:data.itemSupply,missionResearchSources:data.missionResearchSources,b35Residence:data.b35Residence??null});\n          const acquisitionVersion=engineHash.update(metadata).update(JSON.stringify(effectiveAcquisitionInputs)).digest('hex');\n"+anchor);
 s=rep(s,"'repeatResearch','freeResearch'].includes(s?.type)","'repeatResearch','freeResearch','missionResearch'].includes(s?.type)");
 s=rep(s,"receiptEvidence:receiptState(),researched:w.researched","receiptEvidence:receiptState(),mapClaimKeys:w.mapClaimKeys??[],researched:w.researched");
 return s;
});
edit(builder,s=>rep(s,"JSON.stringify({modern,catalog,policies:","JSON.stringify({modern,catalog,effectiveAcquisitionInputs:{itemSupply:prepared.itemSupply,missionResearchSources:prepared.missionResearchSources,b35Residence:prepared.b35Residence??null,sourceItemIds:[...prepared.sourceItemIds].sort()},policies:"));
// Propagate cache changes through previously reviewed public module graph and
// newer C entrypoints. Read only tracked source candidates, never data blobs.
const plan=JSON.parse(git(['show',old+':'+root+'XPZ-C-0001-rev54-whole-candidate-cache-result.json']).toString());
const candidatePaths=txt('diff-tree','--no-commit-id','--name-only','-r',main,old).split(/\r?\n/).filter(p=>p.startsWith('public/')&&!p.startsWith('public/data/')&&/\.(?:m?js|html)$/.test(p));
const existing=txt('ls-tree','-r','--name-only',old,'--','public').split(/\r?\n/);
const available=new Set(existing);
const graphPaths=[...new Set([...plan.rewrites.flatMap(x=>[x.from,x.to]),...candidatePaths,supply,forward])].filter(p=>p.startsWith('public/')&&!p.startsWith('public/data/')&&/\.(?:m?js|html)$/.test(p)&&available.has(p));
const original=new Map(),originalBlob=new Map(),edges=new Map();
// Batch Git reads avoid launching one process for every cache edge.
const batch=git(['cat-file','--batch'],{input:graphPaths.map(p=>old+':'+p+'\n').join('')});
let cursor=0;
for(const p of graphPaths){
 const lineEnd=batch.indexOf(10,cursor);assert(lineEnd>cursor,p);
 const h=batch.toString('utf8',cursor,lineEnd).match(/^([0-9a-f]{40}) blob (\d+)$/);assert(h,p+' '+batch.toString('utf8',cursor,lineEnd));const len=Number(h[2]);
 const raw=batch.toString('utf8',lineEnd+1,lineEnd+1+len);cursor=lineEnd+1+len+1;
 original.set(p,raw);originalBlob.set(p,h[1]);if(!sources.has(p))sources.set(p,raw);
}
assert.equal(cursor,batch.length);
for(const p of graphPaths){
 const raw=read(p);
 const imports=[...raw.matchAll(/(['"])((?:\.{1,2}\/)[^'"\s<>]+?\.(?:m?js))(?:\?[^'"\s<>]*)?\1/g)].map(m=>({old:m[0],target:path.posix.normalize(path.posix.join(path.posix.dirname(p),m[2])),spec:m[2],quote:m[1]})).filter(e=>available.has(e.target));
 edges.set(p,imports);
}
const affected=new Set([supply,forward]);let priorSize;
do{priorSize=affected.size;for(const [p,links] of edges)if(links.some(l=>affected.has(l.target)))affected.add(p);}while(affected.size!==priorSize);
let rewriteCount=0;
for(const [p,links] of edges){
 if(!affected.has(p))continue;
 let raw=read(p);for(const l of new Map(links.filter(l=>affected.has(l.target)).map(l=>[l.old,l])).values()){
 const next=l.quote+l.spec+'?v='+token+l.quote;if(l.old===next)continue;
 const count=raw.split(l.old).length-1;if(count){raw=raw.split(l.old).join(next);rewriteCount+=count;}
 }
 sources.set(p,raw);
}
const changedCode=[],pending=[];
for(const [p,s] of sources){
 const before=original.get(p)??git(['show',old+':'+p]).toString();
 if(s===before)continue;
 pending.push({path:p,bytes:Buffer.from(s),previous:originalBlob.get(p)??pin(old,p)});
}
// Hash changed objects in one Git process in an isolated temporary directory.
const tmp=fs.mkdtempSync(path.join(process.env.TEMP||process.env.TMP||'.','xpz-b35-stage-'));
try{
 const files=pending.map((x,i)=>{const dest=path.resolve(tmp,String(i));fs.writeFileSync(dest,x.bytes);return dest.replaceAll('\\','/');});
 const hashes=input(['hash-object','-w','--no-filters','--stdin-paths'],files.join('\n')+'\n').split(/\r?\n/);
 assert.equal(hashes.length,pending.length);
 for(const [i,p] of pending.entries()){
 const h=hashes[i];assert.equal(h,createHash('sha1').update('blob '+p.bytes.length+'\0').update(p.bytes).digest('hex'));changes.set(p.path,'100644 blob '+h);changedCode.push({path:p.path,previous:p.previous,after:h});
 }
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
for(const p of [supply,forward,builder]){assert(changes.has(p),p);execFileSync(process.execPath,['--input-type=module','--check'],{input:Buffer.from(read(p)),stdio:['pipe','pipe','pipe'],timeout:15000});}
assert(changes.has(workflow));
const manifest={schema:'XPZ_C_REV54_B35_EFFECTIVE_INTEGRATION_V1',old,main,a,b,sourceMetadata:sourcePin,packageDigest,scope:{book:'STR_BOOK_OF_SORCERY',quantity:1,months:[0,34,35],trigger:'STR_GDX_104',successResearch:'STR_LOC_GDX_HOUSE_DONE',bounty:'STR_FOWLER_SWORD',bountyCount:1},changedCode,cache:{token,graphPaths:graphPaths.length,affected:affected.size,rewrites:rewriteCount,scope:'Prior reviewed graph plus current candidate changed public source; no fresh full dependency/browser audit'},checks:{coreSyntax:true,fullReplay:false,browser:false,fullGate:false,production:false},identity:'Actual prepared itemSupply, mission sources, scoped bounty, source metadata and catalog IDs included in ALT4 version. Five earlier omitted assets included; mapClaimKeys and mission receipts in state key. Career publication fingerprints effective supply/mission inputs. Historical tries and actions unchanged. No generated seed mutation.',limitations:'No fresh game or replay proof. Prior B35 evidence deliberately restricted to 0/34/35 month buckets. Raw index, source report, main seeds and direct checkpoint unchanged. A has not admitted this candidate. Current global effective identity migration and final gate still pending.',next:['A review and adopt effective projection plus identity changes; exercise existing full checkpoint once under changed engine, preserving history and exact unresolved prefix if any. No duplicate historical run.','Finish deferred integrated acceptance, including real direct links/captain/graph/empty-origin fixture and transport gate. Address actual failures only.','A-only main/Pages promotion after acceptance; do not dispatch main production from this branch.']};
const note='# XPZ-C-0001 rev54 B35 effective projection connected\n\nRuntime now overlays exact prior reviewed B35 package at common prepareForwardData after source/catalog checks, with immutable raw source index and no repair of conflicting packages. One book at bounded indexed months 0/34/35, conditional mission victory grants one Fowler sword and success research through existing guarded engine. No invented extra stock or raw hash mutation. Reviewed package SHA256 '+packageDigest+'. Actual effective supply and mission inputs bound to producer identity; preserve old actions and historical attempts, invalidate changed state identity. Cache rollout '+rewriteCount+' literal URL replacements across previously reviewed graph/current candidate changes. Three code syntax checks only; no fresh full replay/browser test. A owns final effective-state admission and integration. Main, Pages and original worker refs unchanged. Next: one integrated replay/acceptance under A, then official release; no repeated focused audits.\n';
function store(p,bytes){changes.set(p,'100644 blob '+input(['hash-object','-w','--stdin'],bytes));}
store(root+prefix+'manifest.json',Buffer.from(JSON.stringify(manifest,null,2)+'\n'));store(root+prefix+'stage.md',Buffer.from(note));store(root+prefix+'stage.mjs',fs.readFileSync(prefix+'stage.mjs'));
function updateTree(tree,base,delta){const m=new Map(git(['ls-tree','-z',tree]).toString().split('\0').filter(Boolean).map(x=>{const [h,n]=x.split('\t');return [n,h]})),groups=new Map();for(const [p,h] of delta){const [name,...rest]=p.slice(base.length).split('/');if(!rest.length){m.set(name,h);}else{if(!groups.has(name))groups.set(name,[]);groups.get(name).push([p,h]);}}for(const [name,group] of groups){const prior=m.get(name);assert(!prior||prior.startsWith('040000 tree '));const subtree=prior?prior.split(' ')[2]:input(['mktree','-z','--missing'],'');m.set(name,'040000 tree '+updateTree(subtree,base+name+'/',group));}return input(['mktree','-z','--missing'],[...m].map(([name,h])=>h+'\t'+name+'\0').join(''));}
console.log(JSON.stringify({stage:'source-objects-created',changed:changes.size,rewrites:rewriteCount}));
const tree=updateTree(txt('rev-parse',old+'^{tree}'),'',changes);
const head=input(['commit-tree',tree,'-p',old],'C: connect reviewed B35 effective projection and bind producer identity\n');
assert.deepEqual(refs(),pins);
console.log(JSON.stringify({head,tree,changed:changes.size,code:changedCode.length,cache:{graphPaths:graphPaths.length,affected:affected.size,rewrites:rewriteCount},packageDigest,evidenceFiles:3}));
console.log(git(['push','origin',head+':'+branch],{env:{...process.env,GIT_NO_LAZY_FETCH:'0'}}).toString());
assert.deepEqual(refs(),{...pins,[branch]:head});console.log('REMOTE_CONFIRMED '+JSON.stringify({...pins,[branch]:head}));
