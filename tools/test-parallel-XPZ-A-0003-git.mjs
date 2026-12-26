import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,truncate} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {careerGitIdentity,restoreCareerGit,stageCareerGit} from './normalized-career-git-transport.mjs';
const archive='public/data/soldier-career-normalized-v1.json.gz',parts=archive.replace(/\.json\.gz$/,'.parts');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
async function digest(file){const h=createHash('sha256');for await(const bytes of createReadStream(file))h.update(bytes);return h.digest('hex');}
async function fixture(fn){const root=await mkdtemp(join(tmpdir(),'career-git-test-'));const cwd=process.cwd(),old=process.env.GIT_INDEX_FILE;try{
 process.chdir(root);delete process.env.GIT_INDEX_FILE;git('init','-q');git('config','user.name','Test');git('config','user.email','test@example.invalid');await writeFile('keep.txt','untouched');git('add','keep.txt');git('commit','-qm','base');
 process.env.GIT_INDEX_FILE=join(root,'isolated.index');git('read-tree','HEAD');await fn();
 }finally{process.chdir(cwd);if(old===undefined)delete process.env.GIT_INDEX_FILE;else process.env.GIT_INDEX_FILE=old;await rm(root,{recursive:true,force:true});}}
test('missing -> legacy -> split -> legacy without modifying HEAD or unrelated entries',()=>fixture(async()=>{
 const bytes=randomBytes(8192);await writeFile('archive.gz',bytes);assert.equal(careerGitIdentity('HEAD',archive),'missing');
 const small=await stageCareerGit('archive.gz',archive);let tree=git('write-tree');assert.match(small,/^gzip:/);assert.equal(careerGitIdentity(tree,archive),small);await restoreCareerGit(tree,archive,'out.gz');assert.deepEqual(await readFile('out.gz'),bytes);
 const split=await stageCareerGit('archive.gz',archive,{partBytes:1024});tree=git('write-tree');assert.match(split,/^parts:/);assert.equal(careerGitIdentity(tree,archive),split);assert.equal(git('ls-tree','-r','--name-only',tree,parts).split('\n').length,9);await restoreCareerGit(tree,archive,'out.gz');assert.deepEqual(await readFile('out.gz'),bytes);
 assert.equal(await stageCareerGit('archive.gz',archive,{partBytes:1024}),split);assert.equal(await stageCareerGit('archive.gz',archive),small);tree=git('write-tree');assert.equal(git('ls-tree','-r','--name-only',tree,parts),'');assert.equal(git('show',tree+':keep.txt'),'untouched');assert.equal(careerGitIdentity('HEAD',archive),'missing');
}));
test('real 130 MiB transport stages three bounded blobs and restores exact bytes',()=>fixture(async()=>{
 await writeFile('large.gz',Buffer.from('transport-only test'));await truncate('large.gz',130*1024*1024);const expected=await digest('large.gz');
 const id=await stageCareerGit('large.gz',archive);const tree=git('write-tree');assert.match(id,/^parts:/);
 const manifest=JSON.parse(git('show',tree+':'+parts+'/manifest.json'));assert.deepEqual(manifest.parts.map(p=>p.bytes),[64,64,2].map(x=>x*1024*1024));
 assert.equal(manifest.sha256,expected);for(const p of manifest.parts)assert.equal(Number(git('cat-file','-s',tree+':'+parts+'/'+p.name)),p.bytes);
 await restoreCareerGit(tree,archive,'out.gz');assert.equal(await digest('out.gz'),expected);
}));
test('corrupt and missing committed parts fail closed without replacing output',()=>fixture(async()=>{
 await writeFile('archive.gz',randomBytes(3000));await stageCareerGit('archive.gz',archive,{partBytes:1024});const keep=Buffer.from('previous output');await writeFile('out.gz',keep);
 await writeFile('wrong',Buffer.alloc(1024));const wrong=git('hash-object','-w','wrong');git('update-index','--add','--cacheinfo','100644',wrong,parts+'/part-000000.bin');await assert.rejects(restoreCareerGit(git('write-tree'),archive,'out.gz'),/digest mismatch/);assert.deepEqual(await readFile('out.gz'),keep);
 git('update-index','--force-remove',parts+'/part-000000.bin');await assert.rejects(restoreCareerGit(git('write-tree'),archive,'out.gz'),/Unexpected archive tree entries/);assert.deepEqual(await readFile('out.gz'),keep);
}));
