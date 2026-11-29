#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {load,values}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [source,input,output]=process.argv.slice(2);
if(!source||!input||!output)throw Error('node package.cjs V68.glb V69_RAW.glb V69_FINAL.glb');
const prev=load(source),raw=load(input);
const packer=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const result=cp.spawnSync(process.execPath,[packer,input,output],{encoding:'utf8',maxBuffer:16*1024*1024});
if(result.status!==0)throw Error('V69 packing failed: '+(result.stderr||result.stdout||'').slice(-4000));
const q=load(output),dir=path.resolve(path.dirname(output),'../reports');
const sc=JSON.parse(fs.readFileSync(path.join(dir,'sculpt.json'),'utf8'));
const edits=JSON.parse(fs.readFileSync(path.join(dir,'weight-changes.json'),'utf8'));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const faces=q.g.meshes.reduce((s,m)=>s+m.primitives.reduce((t,p)=>t+q.g.accessors[p.indices].count/3,0),0);
const vertices=q.g.meshes.reduce((s,m)=>s+m.primitives.reduce((t,p)=>t+q.g.accessors[p.attributes.POSITION].count,0),0);
if(sc.sourceV68SHA256!==prev.sha||sc.rawSHA256!==raw.sha)throw Error('Input provenance mismatch');
if(faces!==2098||vertices!==1104||q.g.meshes.length!==1||q.g.meshes[0].primitives.length!==6||q.g.skins[0].joints.length!==63)throw Error('Polygon, vertex or rig count mismatch');
if(!eq(prev.g.nodes,q.g.nodes)||!eq(prev.g.skins[0].joints,q.g.skins[0].joints)||!eq(values(prev,prev.g.skins[0].inverseBindMatrices),values(q,q.g.skins[0].inverseBindMatrices)))throw Error('Rig transform changed');
const reg=new Map(edits.map(e=>[e.vertex,e]));
if(reg.size!==edits.length)throw Error('Duplicate edit registry');
const body=prev.g.meshes[0].primitives[5],positions=values(prev,body.attributes.POSITION);
const duplicates=new Map();
positions.forEach((p,i)=>{const k=p.map(v=>Math.round(v*1e6)).join(':');const a=duplicates.get(k)||[];a.push(i);duplicates.set(k,a);});
const protectedIds=new Set([...duplicates.values()].filter(a=>a.length>1).flat());
let changed=0,maxDelta=0,maxSumError=0;
for(let i=0;i<6;i++){
 const a=prev.g.meshes[0].primitives[i],b=q.g.meshes[0].primitives[i],c=raw.g.meshes[0].primitives[i];
 if(!eq(values(prev,a.indices),values(q,b.indices))||!eq(values(raw,c.indices),values(q,b.indices))||a.material!==b.material)throw Error('Changed topology/material '+i);
 if(!eq(Object.keys(a.attributes).sort(),Object.keys(b.attributes).sort()))throw Error('Attribute layout changed '+i);
 for(const name of Object.keys(b.attributes)){
  const final=values(q,b.attributes[name]);
  if(!eq(final,values(raw,c.attributes[name])))throw Error('Packer changed '+i+'/'+name);
  if(i!==5||name!=='WEIGHTS_0'){
   if(!eq(final,values(prev,a.attributes[name])))throw Error('Protected attribute changed '+i+'/'+name);
   continue;
  }
  const old=values(prev,a.attributes[name]),j=values(prev,a.attributes.JOINTS_0);
  for(let v=0;v<old.length;v++){
   const delta=final[v].map((w,k)=>w-old[v][k]);
   const sum=final[v].reduce((s,w)=>s+w,0);
   maxSumError=Math.max(maxSumError,Math.abs(sum-1));
   if(final[v].some(w=>!Number.isFinite(w)||w<0||w>1.00001)||Math.abs(sum-old[v].reduce((s,w)=>s+w,0))>2e-7||Math.abs(sum-1)>.001)throw Error('Invalid weights '+v);
   const changedSlots=delta.flatMap((d,k)=>Math.abs(d)>1e-7?[k]:[]);
   if(!changedSlots.length)continue;
   const edit=reg.get(v);
   if(!edit||protectedIds.has(v)||changedSlots.length!==2)throw Error('Unauthorized weight edit '+v);
   if(!eq(changedSlots.map(k=>j[v][k]).sort((a,b)=>a-b),edit.joints.slice().sort((a,b)=>a-b)))throw Error('Unregistered joint pair '+v);
   const magnitude=Math.max(...delta.map(Math.abs));
   if(magnitude>.160001)throw Error('Excessive weight edit '+v);
   maxDelta=Math.max(maxDelta,magnitude);changed++;
  }
 }
}
if(changed!==sc.changedWeights||changed!==edits.length||changed<5)throw Error('Actual change count mismatch '+changed);
if(sc.trainingAfter.rmsStrain>=sc.trainingBefore.rmsStrain*.999||sc.holdoutAfter.rmsStrain>sc.holdoutBefore.rmsStrain*1.003||sc.trainingAfter.collapsed>sc.trainingBefore.collapsed||sc.holdoutAfter.collapsed>sc.holdoutBefore.collapsed)throw Error('Optimization thresholds failed');
const summary={version:'V69',inputV68SHA256:prev.sha,rawSHA256:raw.sha,finalSHA256:q.sha,bytes:q.raw.length,triangles:faces,triangleLimit:2100,vertices,joints:63,changedSkinVertices:changed,maxWeightDelta:maxDelta,maxWeightSumError:maxSumError,protectedDuplicateVertices:protectedIds.size,pairCounts:sc.pairCounts,training:{before:sc.trainingBefore.rmsStrain,after:sc.trainingAfter.rmsStrain,reductionPercent:100*(1-sc.trainingAfter.rmsStrain/sc.trainingBefore.rmsStrain)},holdout:{before:sc.holdoutBefore.rmsStrain,after:sc.holdoutAfter.rmsStrain,reductionPercent:100*(1-sc.holdoutAfter.rmsStrain/sc.holdoutBefore.rmsStrain)},collapsed:{trainingBefore:sc.trainingBefore.collapsed,trainingAfter:sc.trainingAfter.collapsed,holdoutBefore:sc.holdoutBefore.collapsed,holdoutAfter:sc.holdoutAfter.collapsed},unchanged:['positions','normals','indices','UVs','vertex colors','materials','joint indices','node transforms','inverse bind matrices'],nativeS2Validated:false};
fs.writeFileSync(path.join(dir,'build.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
