// XPZ-C-0001 rev54: whole hypothetical A candidate + latest main data, module and CSS closure.
// Read-only, in-memory overlay. No worktree, ledger, or production writes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
const previousMain='1cc73abc0c71d640fee0569792fd67439cd3b259',main='3fc950addc5760a9beef8e44ac138bcdeb4778a5',base='ba7b60805fe0bb059717d239ad7507fd4175cd45',prior='4117780977ac816f8241b6fb652870680cdbba84',bRef='46c7d06b9b18536c4d72e919a211efe0e70b841f';
const local='D:/xpiratez-data-atlas',token='xpz-c-whole-candidate-54-1';
const prefix='public/soldiers/modern/',roots=['origin-witness.js','specimen-supply.js','campaign-proof.js'].map(p=>prefix+p);
const expected=['3236dac8e093d8e27f8e482c24dc6f77b5bb888c','818530649330018a2731985ab25ea6b33bff9077','dd18606f2102e564cfbafb52052210cdafbded6c'];
const codePath=p=>/\.(?:m?js|cjs|html|tsx?|jsx)$/.test(p);
const cssPath=p=>p.endsWith('.css');const scanPath=p=>codePath(p)||cssPath(p);
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const opts={maxBuffer:192*1024*1024,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},timeout:60000,stdio:['pipe','pipe','pipe']};
const git=(args,extra={})=>execFileSync('git',args,{...opts,...extra});
function tree(ref,paths=[]){return new Map(git(['ls-tree','-r','-z',ref,...paths]).toString('utf8').split('\0').filter(Boolean).map(line=>{const [a,p]=line.split('\t');const [mode,type,h]=a.split(' ');assert.equal(type,'blob');return [p,h]}))}
const mt=tree(main,['public']),bt=tree(base,['public']),previousTree=tree(previousMain,['public']);
const mainRoots=['public/data/soldier-career-normalized-v1-direct.js','public/soldiers/modern/precomputed-research-seeds-v10.js'];
const mainExpected=['ce3deb99da76ceeab673e206bc0bae964a55982a','595a4259a34bb02660f344a68ba9612ab08d75f3'];
const pathsBetween=(a,b)=>[...new Set([...a.keys(),...b.keys()])].filter(p=>a.get(p)!==b.get(p)).sort();
assert.deepEqual(pathsBetween(previousTree,mt),mainRoots);
for(let i=0;i<mainRoots.length;i++){const p=mainRoots[i];assert.equal(bt.get(p),previousTree.get(p));assert.equal(mt.get(p),mainExpected[i]);}
const savedPlanPath='XPZ-C-0001-rev54-latest-main-import-graph-result.json',savedBytes=fs.readFileSync(savedPlanPath);assert.equal(sha(savedBytes),'63e2ebc7ae6f68bf1ab2ed87df58ed65f2dea6a3');const savedPlan=JSON.parse(savedBytes);assert.equal(savedPlan.base,base);
const patchPaths=['tools/apply-test-XPZ-A-0003-residence-shared-patch.mjs','tools/apply-test-XPZ-A-0003-residence-hardened-patch.mjs'];
const bPath='docs/parallel-development/evidence/B/XPZ-B-0001-gdx-residence-princess-probe-result.json';
const pt=tree(base,patchPaths),bi=tree(bRef,[bPath]);
const refs=new Map(),blobs=new Map(),readStats={localExact:0,localObject:0,isolatedObject:0,remoteApi:0};
for(const t of [mt,bt,pt,bi])for(const [p,h] of t)if((scanPath(p)&&p.startsWith('public/'))||[...patchPaths,bPath].includes(p))refs.set(h,p);
for(const [h,p] of refs)try{const b=fs.readFileSync(local+'/'+p);if(sha(b)===h){blobs.set(h,b);readStats.localExact++}}catch{}
function batch(hashes,localStore){
 if(!hashes.length)return;
 const raw=git([...(localStore?['-C',local]:[]),'cat-file','--batch'],{input:hashes.join('\n')+'\n'});
 let pos=0;
 for(const wanted of hashes){const end=raw.indexOf(10,pos);assert(end>=pos);const header=raw.toString('utf8',pos,end);pos=end+1;if(header.endsWith(' missing'))continue;
 const [h,type,n]=header.split(' ');assert.equal(h,wanted);assert.equal(type,'blob');const size=Number(n);assert(Number.isSafeInteger(size)&&size>=0&&pos+size<raw.length);
 const b=raw.subarray(pos,pos+size);pos+=size;assert.equal(raw[pos++],10);assert.equal(sha(b),h);blobs.set(h,b);readStats[localStore?'localObject':'isolatedObject']++;}
 assert.equal(pos,raw.length);
}
for(const useLocal of [true,false]){const pending=[...refs.keys()].filter(h=>!blobs.has(h));for(let i=0;i<pending.length;i+=24)batch(pending.slice(i,i+24),useLocal)}
const asyncExec=promisify(execFile),absent=[...refs.keys()].filter(h=>!blobs.has(h));
for(let i=0;i<absent.length;i+=6)await Promise.all(absent.slice(i,i+6).map(async h=>{
 const {stdout}=await asyncExec('gh',['api','repos/road2man-cloud/xpiratez-data-atlas/git/blobs/'+h],{maxBuffer:192*1024*1024,timeout:60000,encoding:'utf8'});
 const r=JSON.parse(stdout),b=Buffer.from(r.content,'base64');assert.equal(r.sha,h);assert.equal(r.encoding,'base64');assert.equal(b.length,r.size);assert.equal(sha(b),h);blobs.set(h,b);readStats.remoteApi++;
}));
assert.equal(blobs.size,refs.size);
const get=(t,p)=>{const b=blobs.get(t.get(p));assert(b,p);return b};
const old=new Map([...bt].filter(([p])=>scanPath(p)).map(([p])=>[p,get(bt,p)]));
const effective=new Map(old),patchLog=[];
const virtualFs={readFileSync(p){const b=effective.get(p)||(p===bPath?get(bi,p):null);assert(b,p);return b},writeFileSync(p,b){assert(roots.includes(p),'unexpected patch target '+p);effective.set(p,Buffer.from(b))}};
for(const p of patchPaths){
 const src=get(pt,p).toString('utf8').replace(/^import .*;\r?$/gm,'');
 vm.runInNewContext(src,{fs:virtualFs,assert,createHash,Buffer,process:{argv:['node',p,bPath]},console:{log:(...a)=>patchLog.push(a.join(' '))}},{filename:p,timeout:10000});
}
for(let i=0;i<roots.length;i++)assert.equal(sha(effective.get(roots[i])),expected[i]);
assert.equal(sha(effective.get('public/research-v2/forward/forward-core.js')),'229444f907104e9767b6c16a2f77a59d1f44e639');
for(const p of mainRoots)effective.set(p,get(mt,p));
const combined=[...roots,...mainRoots];
console.log('PINNED '+JSON.stringify({files:old.size,objects:refs.size,readStats,patchLog,engine:roots.map((p,i)=>[p,expected[i]]),mainRoots:mainRoots.map(p=>({path:p,old:bt.get(p),new:sha(effective.get(p))}))}));
// Node's bundled Acorn parser; no external package installation or checkout writes.
const acornKey='internal/deps/acorn/acorn/dist/acorn',acornSource=process.binding('natives')[acornKey];assert(acornSource);
const am={exports:{}};vm.runInNewContext(acornSource,{module:am,exports:am.exports},{filename:acornKey});
const acorn=am.exports;assert(typeof acorn.parse==='function');
const literal=n=>n?.type==='Literal'&&typeof n.value==='string'?n.value:n?.type==='TemplateLiteral'&&n.expressions.length===0?n.quasis[0].value.cooked:null;
function resolveSpec(p,s){
 if(!s||/^[a-z][a-z0-9+.-]*:|^\/\//i.test(s))return null;
 try{return 'public/'+decodeURIComponent(new URL(s,'http://xpz.invalid/'+p.slice(7)).pathname.slice(1))}catch{return null}
}
const lineAt=(s,i)=>s.slice(0,i).split('\n').length;
function scan(files){
 const edges=[],unknown=[],dynamic=[],errors=[],external=[];
 const add=(p,spec,start,end,kind,src)=>{
  const to=resolveSpec(p,spec);if(!to||!files.has(to)){external.push({from:p,spec,kind,line:lineAt(src,start)});return}
  assert.equal(src.slice(start,end),spec,'escaped spec requires explicit handling: '+p);edges.push({from:p,to,spec,start,end,kind,line:lineAt(src,start)});
 };
 function js(p,src,code,offset,sourceType){
  let ast;try{ast=acorn.parse(code,{ecmaVersion:'latest',sourceType,allowHashBang:true,allowReturnOutsideFunction:sourceType==='script'})}catch(e){errors.push({path:p,line:lineAt(src,offset+(e.pos||0)),reason:e.message});return}
  const used=new Set(),candidates=[];
  function addNode(n,kind){const v=literal(n);if(v===null)return false;used.add(n.start);add(p,v,offset+n.start+1,offset+n.end-1,kind,src);return true}
  const isImportMeta=n=>n?.type==='MemberExpression'&&!n.computed&&n.object?.type==='MetaProperty'&&n.object.meta.name==='import'&&n.object.property.name==='meta'&&n.property.name==='url';
  const isURL=n=>n?.type==='NewExpression'&&n.callee?.name==='URL';
  const isScriptRoot=n=>n?.type==='Identifier'&&n.name==='root'&&/const\s+root\s*=\s*new\s+URL\(\s*['"]\.['"]\s*,\s*document\.currentScript\.src\s*\)/.test(code);
  function walk(n){
   if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(walk);return}
   if(n.type==='ImportDeclaration'||n.type==='ExportNamedDeclaration'||n.type==='ExportAllDeclaration'){if(n.source)addNode(n.source,n.type==='ImportDeclaration'?'static-import':'export-from')}
   if(n.type==='ImportExpression'){
    if(!addNode(n.source,'dynamic-literal')){
     const x=n.source?.type==='MemberExpression'&&!n.source.computed&&n.source.property.name==='href'?n.source.object:n.source;
     if(isURL(x)&&(isImportMeta(x.arguments[1])||isScriptRoot(x.arguments[1]))&&literal(x.arguments[0])!==null){
      if(isScriptRoot(x.arguments[1]))addNode(x.arguments[0],'dynamic-script-root-url');
      // import.meta URL recorded by its NewExpression below
     }else dynamic.push({path:p,line:lineAt(src,offset+n.start),expression:code.slice(n.start,n.end).slice(0,200)});
    }
   }
   if(isURL(n)&&isImportMeta(n.arguments[1])&&literal(n.arguments[0])!==null)addNode(n.arguments[0],'module-url');
   if(literal(n)!==null&&/\.(?:m?js|cjs|css)(?:[?#]|$)/.test(literal(n)))candidates.push(n);
   for(const [k,v] of Object.entries(n))if(k!=='start'&&k!=='end'&&v&&typeof v==='object')walk(v);
  }walk(ast);
  for(const n of candidates){if(used.has(n.start))continue;const spec=literal(n),to=resolveSpec(p,spec);if(to&&files.has(to))unknown.push({from:p,to,spec,line:lineAt(src,offset+n.start)})}
 }
 // Parse CSS @import URL operands, including inline styles. This does not
 // claim a full CSS grammar parser or cover arbitrary computed asset URLs.
 function css(p,src,code,offset){
  const clean=code.replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\r\n]/g,' '));
  const starts=[...clean.matchAll(/@import\b/gi)];
  for(const m of starts){
   const rest=clean.slice(m.index+m[0].length);
   const a=rest.match(/^\s*(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)'"]+))\s*\)|"([^"]*)"|'([^']*)')/i);
   if(!a){errors.push({path:p,line:lineAt(src,offset+m.index),reason:'unparsed CSS @import'});continue}
   const spec=a.slice(1).find(x=>x!==undefined);assert(spec!==undefined);
   const start=offset+m.index+m[0].length+a[0].indexOf(spec);
   add(p,spec,start,start+spec.length,'css-import',src);
  }
 }
 for(const [p,b] of files){
  const s=b.toString('utf8');
  if(cssPath(p)){css(p,s,s,0);continue}
  if(!p.endsWith('.html')){js(p,s,s,0,p.endsWith('.cjs')?'script':'module');continue}
  // Tag and attribute lexing, including script bodies and all modulepreload hrefs.
  const re= /<!--[\s\S]*?-->|<(?:script|style)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/(?:script|style)\s*>|<link\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  for(const m of s.matchAll(re)){
   if(m[0].startsWith('<!--'))continue;
   const tag=m[0].match(/^<(script|style|link)\b(?:[^>"']|"[^"]*"|'[^']*')*>/i);assert(tag);
   const attrs=new Map();
   const ar=/([^\s=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
   for(const a of tag[0].slice(tag[1].length+1,-1).matchAll(ar)){
    const v=a[2]??a[3]??a[4];if(v===undefined)continue;
    const start=m.index+tag[1].length+1+a.index+a[0].lastIndexOf(v);
    attrs.set(a[1].toLowerCase(),{v,start,end:start+v.length});
   }
   const tagName=tag[1].toLowerCase(),rel=attrs.get('rel')?.v.toLowerCase().split(/\s+/)||[];
   const kind=tagName==='script'?'html-script':rel.includes('modulepreload')?'html-modulepreload':rel.includes('stylesheet')?'html-stylesheet':rel.includes('preload')&&attrs.get('as')?.v.toLowerCase()==='style'?'html-style-preload':rel.includes('preload')&&attrs.get('as')?.v.toLowerCase()==='script'?'html-script-preload':null;
   const attr=kind?(tagName==='script'?attrs.get('src'):attrs.get('href')):null;
   if(attr)add(p,attr.v,attr.start,attr.end,kind,s);
   if(tagName==='style'){const start=m.index+tag[0].length;css(p,s,m[0].slice(tag[0].length,m[0].lastIndexOf('<')),start);}
   if(tag[1].toLowerCase()==='script'&&!attr){const t=attrs.get('type')?.v??'';if(!t||/^(module|text\/javascript|application\/javascript)$/i.test(t)){const start=m.index+tag[0].length;const body=m[0].slice(tag[0].length,m[0].lastIndexOf('<'));js(p,s,body,start,t==='module'?'module':'script')}}
  }
 }
 const unique=new Map(edges.map(e=>[e.from+':'+e.start+':'+e.end,e]));
 return {edges:[...unique.values()],unknown,dynamic,errors,external};
}
function closure(graph,initial){
 const included=new Set(initial);let added=true;
 while(added){added=false;for(const e of graph.edges)if(included.has(e.to)&&!included.has(e.from)){included.add(e.from);added=true}}
 return {affected:[...included].sort(),html:[...included].filter(p=>p.endsWith('.html')).sort(),rewrites:graph.edges.filter(e=>included.has(e.to)),unknown:graph.unknown.filter(e=>included.has(e.to)),dynamic:graph.dynamic.filter(e=>included.has(e.path)),errors:graph.errors.filter(e=>included.has(e.path))};
}


const candidateTree=new Map(bt);
for(const p of combined)candidateTree.set(p,sha(effective.get(p)));
const diff=pathsBetween(mt,candidateTree).map(path=>({path,main:mt.get(path)??null,effective:candidateTree.get(path)??null}));
assert.deepEqual(diff,savedPlan.fullCandidateDiff.map(({path,main,effective})=>({path,main,effective})));
assert(diff.every(x=>x.effective&&scanPath(x.path)),'non-code/removed asset needs explicit adoption review');
const initial=[...new Set([...diff.map(x=>x.path),...mainRoots])].sort();
const cssRoot='public/branch-soldier-atlas-table.css';
assert.equal(sha(effective.get(cssRoot)),'42b94f1876b2d431dc6a4a9e874e845697f8989e');
assert.equal(mt.get(cssRoot),'3c86c59d7bbb9863bdc18729df0d727dd07767bb');
const g=scan(effective),c=closure(g,initial);
assert.deepEqual(g.errors,[]);assert.deepEqual(g.unknown,[]);assert.deepEqual(g.dynamic,[]);
const cssInbound=g.edges.filter(x=>x.to===cssRoot);
assert(cssInbound.length>0,'changed stylesheet not linked');
// Raw name audit is independent of the link/import scanner; fail if a source
// occurrence of the changed CSS file is not accounted for.
const cssRaw=[];for(const [p,b] of effective){const s=b.toString(),name='branch-soldier-atlas-table.css';let i=-1;while((i=s.indexOf(name,i+1))>=0)cssRaw.push({path:p,line:lineAt(s,i),covered:cssInbound.some(e=>e.from===p&&i>=e.start&&i+name.length<=e.end)});}
assert(cssRaw.every(x=>x.covered),'unclassified changed stylesheet reference');
const jsOnly=closure({edges:g.edges.filter(e=>!cssPath(e.from)&&!cssPath(e.to)),unknown:g.unknown,dynamic:g.dynamic,errors:g.errors},initial.filter(codePath));
assert.equal(jsOnly.affected.length,savedPlan.fullCandidateDiagnostic.files);
assert.equal(jsOnly.rewrites.length,savedPlan.fullCandidateDiagnostic.rewrites);
assert.deepEqual(jsOnly.html,savedPlan.fullCandidateDiagnostic.html);
const cssExtra=c.affected.filter(p=>!jsOnly.affected.includes(p));
function version(s){const i=s.indexOf('#'),f=i<0?'':s.slice(i),u=i<0?s:s.slice(0,i),q=u.indexOf('?'),p=q<0?u:u.slice(0,q),params=new URLSearchParams(q<0?'':u.slice(q+1));params.set('v',token);return p+'?'+params.toString()+f}
const by=new Map();for(const e of c.rewrites){if(!by.has(e.from))by.set(e.from,[]);by.get(e.from).push(e)}
const overlay=new Map(effective);
for(const [p,es] of by){let s=effective.get(p).toString('utf8'),last=s.length;for(const e of es.sort((a,b)=>b.start-a.start)){assert(e.end<=last);assert.equal(s.slice(e.start,e.end),e.spec);s=s.slice(0,e.start)+version(e.spec)+s.slice(e.end);last=e.start;}overlay.set(p,Buffer.from(s))}
const gg=scan(overlay),cc=closure(gg,initial);
const key=e=>[e.from,e.to,e.kind,e.spec].join('\0'),hist=xs=>{const m={};for(const x of xs)m[key(x)]=(m[key(x)]||0)+1;return m};
assert.deepEqual(cc.affected,c.affected);assert.equal(cc.rewrites.length,c.rewrites.length);
assert.deepEqual(hist(gg.edges),hist(g.edges.map(e=>c.affected.includes(e.to)?{...e,spec:version(e.spec)}:e)));
assert(cc.rewrites.every(e=>new URL(e.spec,'http://xpz.invalid').searchParams.get('v')===token));
assert.deepEqual(gg.errors,[]);assert.deepEqual(gg.unknown,[]);assert.deepEqual(gg.dynamic,[]);
for(const p of [...mainRoots,cssRoot])assert.equal(sha(overlay.get(p)),sha(effective.get(p)));
const fullTree=new Map(candidateTree);for(const p of c.affected)fullTree.set(p,sha(overlay.get(p)));
assert.deepEqual(pathsBetween(mt,fullTree),c.affected.filter(p=>mt.get(p)!==fullTree.get(p)));
const serialize=({from,to,kind,spec,line})=>({from,to,kind,old:spec,new:version(spec),line});
const deltaFiles=c.affected.filter(p=>!savedPlan.affected.includes(p));
const deltaHtml=c.html.filter(p=>!savedPlan.html.includes(p));
const oldKeys=new Set(savedPlan.rewrites.map(e=>[e.from,e.to,e.kind,e.old,e.line].join('\0')));
const newKeys=new Set(c.rewrites.map(e=>[e.from,e.to,e.kind,e.spec,e.line].join('\0')));
assert(savedPlan.affected.every(p=>c.affected.includes(p)));
assert([...oldKeys].every(k=>newKeys.has(k)));
const deltaRefs=c.rewrites.filter(e=>!oldKeys.has([e.from,e.to,e.kind,e.spec,e.line].join('\0')));
const nav=deltaHtml.filter(p=>['public/soldiers/index.html','public/trainings/index.html'].includes(p)).map(path=>({path,main:mt.get(path),effective:sha(effective.get(path)),rollout:sha(overlay.get(path)),hasTrainingDetail:effective.get(path).toString().includes('trainingDetail'),note:'HTML navigation roots; fetch/revalidate document, not module URL versioning'}));
assert(nav.length===2&&nav.every(x=>x.hasTrainingDetail));
const result={schema:'XPZ_C_REV54_WHOLE_CANDIDATE_CACHE_V1',main,previousMain,base,prior,bRef,token,ci:47866454946,parser:acorn.version,previousPlanBlob:sha(savedBytes),previousPlan:{files:savedPlan.affected.length,html:savedPlan.html.length,rewrites:savedPlan.rewrites.length},sourceObjects:refs.size,readStats,patchLog,patchInputs:[...pt,...bi].map(([path,blob])=>({path,blob})),mainDelta:savedPlan.mainDelta,rootEngineBlobs:roots.map((path,i)=>({path,before:bt.get(path),effective:expected[i],rollout:sha(overlay.get(path))})),initial,adoptionDiff:diff,jsOnly:{files:jsOnly.affected.length,html:jsOnly.html,rewrites:jsOnly.rewrites.length},css:{root:cssRoot,main:mt.get(cssRoot),effective:sha(effective.get(cssRoot)),rollout:sha(overlay.get(cssRoot)),inbound:cssInbound.map(serialize),rawOccurrences:cssRaw,extraFiles:cssExtra,stylesheetCount:[...effective.keys()].filter(cssPath).length},edges:{effective:g.edges.length,rollout:gg.edges.length},affected:c.affected,html:c.html,rewrites:c.rewrites.map(serialize),blobs:c.affected.map(path=>({path,before:bt.get(path),latestMain:mt.get(path)??null,effective:sha(effective.get(path)),rollout:sha(overlay.get(path))})),addedFiles:deltaFiles,addedHtml:deltaHtml,addedLinks:deltaRefs.map(serialize),navigation:nav,wholeTreeChangedPaths:pathsBetween(mt,fullTree),unknown:g.unknown,dynamic:g.dynamic,errors:g.errors,rolloutErrors:gg.errors,external:g.external,productionChanged:false,browserRun:false,adoptedByA:false,finalAdmission:false,next:'Test real crafts data/runtime, soldier and training navigation chain, CSS cold/warm at mobile width against this exact proposed overlay. No whole candidate adoption or final cache policy claim. Recheck actual A selected inputs first.'};
const out='XPZ-C-0001-rev54-whole-candidate-cache-result.json',payload=JSON.stringify(result,null,2)+'\n';
fs.writeFileSync(out,payload,{flag:'wx'});
console.log('SUMMARY '+JSON.stringify({out,blob:sha(Buffer.from(payload)),sourceObjects:result.sourceObjects,readStats,roots:initial.length,files:c.affected.length,html:c.html.length,rewrites:c.rewrites.length,edges:result.edges,addedFiles:deltaFiles,addedHtml:deltaHtml,addedLinks:deltaRefs.length,css:result.css,navigation:nav,changedVsMain:result.wholeTreeChangedPaths.length,errors:g.errors.length,dynamic:g.dynamic.length,unknown:g.unknown.length,rolloutErrors:gg.errors.length}));
