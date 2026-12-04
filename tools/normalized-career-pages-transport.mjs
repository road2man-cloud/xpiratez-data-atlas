// Prepare and publish the exact archive generation that passed browser smoke.
import {execFileSync,spawnSync} from 'node:child_process';
import {createReadStream,openSync,closeSync} from 'node:fs';
import {mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {careerGitIdentity} from './normalized-career-git-transport.mjs';
import {validateCareerTransport,MAX_PART_BYTES} from './normalized-career-transport.mjs';
const base='data/soldier-career-normalized-v1', legacy=base+'.json.gz', parts=base+'.parts', selectorPath=base+'.transport.json';
const git=(args,options={})=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],...options}).trim();
const check=(ok,message)=>{if(!ok)throw Error(message);};
const commit=ref=>git(['rev-parse','--verify','--end-of-options',ref+'^{commit}']);
function entries(ref,prefix,path){
 const root=prefix+path;
 const list=git(['ls-tree','-r','-z',ref,'--',root]).split('\0').filter(Boolean);
 return list.map(line=>{const m=/^100644 blob ([0-9a-f]{40})\t(.+)$/.exec(line);check(m&&m[2].startsWith(prefix),'Invalid archive tree entry');return {sha:m[1],path:m[2].slice(prefix.length)};});
}
function describe(main,live){
 const mainId=careerGitIdentity(main,'public/'+legacy),liveId=careerGitIdentity(live,legacy);
 const identity=mainId==='missing'?liveId:mainId,ref=mainId==='missing'?live:main,prefix=mainId==='missing'?'':'public/';
 const kind=identity.split(':')[0];
 const files=kind==='missing'?[]:entries(ref,prefix,kind==='gzip'?legacy:parts);
 const selector={format:'ATLAS_CAREER_TRANSPORT_SELECTOR_V1',kind};
 if(kind==='gzip')check(files.length===1&&files[0].path===legacy&&Number(git(['cat-file','-s',files[0].sha]))>0,'Invalid legacy archive');
 if(kind==='parts'){
  const manifest=validateCareerTransport(JSON.parse(git(['show',ref+':'+prefix+parts+'/manifest.json'])));
  const expected=[parts+'/manifest.json',...manifest.parts.map(p=>parts+'/'+p.name)].sort();
  check(JSON.stringify(files.map(f=>f.path).sort())===JSON.stringify(expected),'Unexpected archive tree entries');
  for(const p of manifest.parts){const f=files.find(f=>f.path===parts+'/'+p.name);check(Number(git(['cat-file','-s',f.sha]))===p.bytes&&p.bytes<=MAX_PART_BYTES,'Git part size mismatch');}
  selector.manifest=manifest;
 }
 return {main,live,mainId,liveId,identity,files,selector};
}
const serialize=x=>JSON.stringify(x,null,2)+'\n';
const local=p=>'public/'+p;
async function verifyFile(f){check(git(['hash-object','--',local(f.path)])===f.sha,'Browser-tested archive file changed: '+f.path);}
async function copy(f){
 const dest=local(f.path);await mkdir(dirname(dest),{recursive:true});
 const fd=openSync(dest,'wx');try{const child=spawnSync('git',['cat-file','blob',f.sha],{stdio:['ignore',fd,'pipe']});if(child.error)throw child.error;check(child.status===0,'Git blob extraction failed');}finally{closeSync(fd);}
}
async function verifyParts(d){
 if(d.selector.kind!=='parts')return;
 const m=d.selector.manifest,whole=createHash('sha256');let total=0;
 for(const p of m.parts){const h=createHash('sha256');let size=0;for await(const b of createReadStream(local(parts+'/'+p.name))){size+=b.length;total+=b.length;h.update(b);whole.update(b);}check(size===p.bytes&&h.digest('hex')===p.sha256,'Part digest mismatch: '+p.name);}
 check(total===m.bytes&&whole.digest('hex')===m.sha256,'Archive digest mismatch');
}
async function prepare(mainRef,liveRef,receipt){
 const d=describe(commit(mainRef),commit(liveRef));
 check(d.main===commit('HEAD'),'Pages checkout differs from selected main');
 for(const f of d.files){if(d.mainId==='missing')await copy(f);await verifyFile(f);}
 await verifyParts(d);
 await writeFile(local(selectorPath),serialize(d.selector),{flag:'wx'});
 await writeFile(receipt,serialize(d),{flag:'wx'});
 console.log('Prepared career transport: '+d.identity);
}
async function stage(receipt,liveRef){
 check(process.env.GIT_INDEX_FILE,'Refusing ordinary Git index');
 const saved=JSON.parse(await readFile(receipt,'utf8')),d=describe(commit(saved.main),commit(saved.live));
 check(serialize(saved)===serialize(d),'Invalid Pages transport receipt');
 check(d.main===commit('HEAD'),'Pages checkout changed after smoke');
 check(careerGitIdentity(liveRef,legacy)===d.liveId,'Live archive changed after smoke; retry Pages with a fresh snapshot');
 check(careerGitIdentity(git(['write-tree']),legacy)===d.mainId,'Unexpected archive in Pages index');
 check(await readFile(local(selectorPath),'utf8')===serialize(d.selector),'Browser-tested selector changed');
 for(const f of d.files){await verifyFile(f);git(['update-index','--add','--cacheinfo','100644',f.sha,f.path]);}
 const sha=git(['hash-object','-w','--',local(selectorPath)]);
 git(['update-index','--add','--cacheinfo','100644',sha,selectorPath]);
 const tree=git(['write-tree']);
 check(careerGitIdentity(tree,legacy)===d.identity&&git(['rev-parse',tree+':'+selectorPath])===sha,'Pages transport tree mismatch');
 console.log('Staged browser-tested career transport: '+d.identity);
}
const [command,...args]=process.argv.slice(2);
check((command==='prepare'&&args.length===3)||(command==='stage'&&args.length===2),'Usage: prepare MAIN LIVE RECEIPT | stage RECEIPT LIVE');
await (command==='prepare'?prepare(...args):stage(...args));
