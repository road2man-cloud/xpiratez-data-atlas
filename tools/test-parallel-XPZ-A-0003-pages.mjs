import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {splitCareerTransport} from './normalized-career-transport.mjs';
const helper=fileURLToPath(new URL('./normalized-career-pages-transport.mjs',import.meta.url));
const base='data/soldier-career-normalized-v1',legacy=base+'.json.gz',selector=base+'.transport.json';
const fixture=gzipSync(JSON.stringify({schema:'ATLAS_CAREER_NORMALIZED_V2',rows:{a:{actions:['research']}},carryover:{b:{actions:['train']}}}));
async function setup(t,mainKind='missing',liveKind='missing'){
 const cwd=await mkdtemp(join(tmpdir(),'career-pages-test-'));t.after(()=>rm(cwd,{recursive:true,force:true}));
 const git=(args,env={})=>execFileSync('git',args,{cwd,env:{...process.env,...env},encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 git(['init','-q','-b','main']);git(['config','user.email','test@example.invalid']);git(['config','user.name','Test']);
 await mkdir(join(cwd,'public','data'),{recursive:true});await writeFile(join(cwd,'public','data','unrelated.txt'),'preserve');git(['add','public']);git(['commit','-qm','base']);
 async function add(kind,prefix){if(kind==='missing')return;await mkdir(join(cwd,prefix,'data'),{recursive:true});const gz=join(cwd,prefix,legacy);await writeFile(gz,fixture);if(kind==='parts'){await splitCareerTransport(gz,join(cwd,prefix,base+'.parts'),{partBytes:13});await rm(gz);}git(['add',prefix+'data']);git(['commit','-qm',kind]);}
 git(['checkout','-qb','live']);await add(liveKind,'');git(['checkout','-q','main']);await add(mainKind,'public/');
 const receipt=join(cwd,'receipt.json'),index=join(cwd,'publish.index'),env={GIT_INDEX_FILE:index};
 const run=(args,e={})=>spawnSync(process.execPath,[helper,...args],{cwd,env:{...process.env,...e},encoding:'utf8'});
 const ok=result=>assert.equal(result.status,0,result.stderr||result.stdout);
 const prepare=()=>ok(run(['prepare','HEAD','live',receipt]));
 const init=()=>git(['read-tree','HEAD:public'],env);
 const stage=()=>run(['stage',receipt,'live'],env);
 return {cwd,git,env,receipt,prepare,init,stage,ok};
}
for(const [main,live,want] of [['missing','missing','missing'],['gzip','parts','gzip'],['missing','gzip','gzip'],['parts','gzip','parts'],['missing','parts','parts']]){
 test('Pages '+main+' / '+live+' -> '+want,async t=>{const f=await setup(t,main,live);f.prepare();f.init();f.ok(f.stage());const tree=f.git(['write-tree'],f.env),s=JSON.parse(f.git(['show',tree+':'+selector]));assert.equal(s.kind,want);assert.equal(f.git(['show',tree+':data/unrelated.txt']),'preserve');const files=f.git(['ls-tree','-r','--name-only',tree]).split('\n');assert.equal(files.includes(legacy),want==='gzip');assert.equal(files.some(p=>p.startsWith(base+'.parts/')),want==='parts');if(want==='parts')assert.deepEqual(s.manifest,JSON.parse(f.git(['show',tree+':'+base+'.parts/manifest.json'])));assert.equal(f.git(['status','--porcelain','--untracked-files=no']),'');});
}
test('changed selector and archive rejected',async t=>{const f=await setup(t,'gzip');f.prepare();f.init();const sel=join(f.cwd,'public',selector),original=await readFile(sel);await writeFile(sel,'{}');assert.notEqual(f.stage().status,0);await writeFile(sel,original);await writeFile(join(f.cwd,'public',legacy),'tampered');assert.notEqual(f.stage().status,0);});
test('changed live archive rejected',async t=>{const f=await setup(t,'missing','gzip');f.prepare();f.init();const newLive=f.git(['commit-tree',f.git(['rev-parse','HEAD^{tree}']),'-p','live','-m','new generation']);f.git(['update-ref','refs/heads/live',newLive]);const result=f.stage();assert.notEqual(result.status,0);assert.match(result.stderr,/Live archive changed/);});
