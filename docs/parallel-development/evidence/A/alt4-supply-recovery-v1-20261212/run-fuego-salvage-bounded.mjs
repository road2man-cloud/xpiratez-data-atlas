import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {openSync,closeSync,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const cwd=fileURLToPath(new URL('.',import.meta.url));
const result=new URL('forward-main-six-goals-fuego-salvage-v1-result.json',import.meta.url);
const pending=new URL('forward-main-six-goals-fuego-salvage-v1-pending.json',import.meta.url);
const lock=new URL('fuego-salvage-bounded.lock',import.meta.url);
assert(!existsSync(result)&&!existsSync(pending),'Existing proof must be recovered first');
const fd=openSync(lock,'wx');
const out=openSync(new URL('fuego-salvage-bounded.stdout.log',import.meta.url),'wx');
const err=openSync(new URL('fuego-salvage-bounded.stderr.log',import.meta.url),'wx');
const start=Date.now();
const env={...process.env,GIT_CONFIG_COUNT:'2',GIT_CONFIG_KEY_0:'safe.directory',GIT_CONFIG_VALUE_0:'D:/workspace/xpz-c-repro-67f89425.git',GIT_CONFIG_KEY_1:'safe.directory',GIT_CONFIG_VALUE_1:'D:/xpiratez-data-atlas'};
try{
 const r=spawnSync(process.execPath,['--import','./alt4-pinned-git-cache-v1.mjs','test-forward-main-six-goals-fuego-salvage-v1.mjs','--run'],{cwd,env,stdio:['ignore',out,err],timeout:240000});
 const report={schema:'ALT4_FUEGO_SALVAGE_BOUNDED_RUN_V1',elapsedMs:Date.now()-start,status:r.status,signal:r.signal,error:r.error?.message??null,result:existsSync(result),pending:existsSync(pending)};
 writeFileSync(new URL('fuego-salvage-bounded-run-status.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(report));
}finally{closeSync(fd);closeSync(out);closeSync(err);}
