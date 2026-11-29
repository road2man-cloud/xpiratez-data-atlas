#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {load,values,extract}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [reference,source,input,output]=process.argv.slice(2);
if(!reference||!source||!input||!output)throw Error('node package.cjs V64.glb V67.glb V68_RAW.glb V68_FINAL.glb');
const ref=load(reference),prev=load(source),raw=load(input);
const packer=path.resolve(__dirname,'../../r36hw-v48-compact-glb-20261130/source/build.cjs');
const processResult=cp.spawnSync(process.execPath,[packer,input,output],{encoding:'utf8',maxBuffer:16*1024*1024});
if(processResult.status!==0)throw Error('V68 compaction failed: '+(processResult.stderr||processResult.stdout||'').slice(-4000));
const q=load(output),dir=path.resolve(path.dirname(output),'../reports');
const sc=JSON.parse(fs.readFileSync(path.join(dir,'sculpt.json'),'utf8'));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const countFaces=doc=>doc.g.meshes.reduce((s,m)=>s+m.primitives.reduce((t,p)=>t+doc.g.accessors[p.indices].count/3,0),0);
const countVertices=doc=>doc.g.meshes.reduce((s,m)=>s+m.primitives.reduce((t,p)=>t+doc.g.accessors[p.attributes.POSITION].count,0),0);
if(sc.sourceV67SHA256!==prev.sha||sc.referenceV64SHA256!==ref.sha||sc.rawSHA256!==raw.sha)throw Error('Incorrect input provenance');
if(countFaces(q)!==2098||countVertices(q)!==1104||q.g.meshes[0].primitives.length!==6||q.g.skins[0].joints.length!==63)
 throw Error('Final polygon, vertex or rig count mismatch');
if(!equal(prev.g.nodes,q.g.nodes)||!equal(prev.g.skins[0].joints,q.g.skins[0].joints))
 throw Error('V68 must not change node transforms or joint indices');
if(!equal(values(prev,prev.g.skins[0].inverseBindMatrices),values(q,q.g.skins[0].inverseBindMatrices)))
 throw Error('V68 must not change inverse-bind matrices');
if(sc.safety.fail!==0||!(sc.after.weightedStrain<sc.before.weightedStrain)||
 sc.finalSilhouette.meanErrorPx>sc.baselineSilhouette.meanErrorPx+.150001)
 throw Error('Geometry correction failed production constraints');
let changedPositions=0,changedNormals=0,maxDisplacement=0,protectedPositionsChanged=0;
const changed=[];
for(let i=0;i<6;i++){
 const a=prev.g.meshes[0].primitives[i],b=q.g.meshes[0].primitives[i],c=raw.g.meshes[0].primitives[i];
 if(!equal(values(prev,a.indices),values(q,b.indices))||!equal(values(raw,c.indices),values(q,b.indices)))
  throw Error('Changed primitive topology '+i);
 if(!equal(Object.keys(a.attributes).sort(),Object.keys(b.attributes).sort()))throw Error('Attribute layout mismatch '+i);
 if(a.material!==b.material)throw Error('Material assignment changed '+i);
 for(const name of Object.keys(b.attributes)){
  const final=values(q,b.attributes[name]);
  if(!equal(final,values(raw,c.attributes[name])))throw Error('Compaction changed '+i+'/'+name);
  if(i!==5||!['POSITION','NORMAL'].includes(name)){
   if(!equal(final,values(prev,a.attributes[name])))throw Error('Changed protected attribute '+i+'/'+name);
  }
 }
 const initial=extract(prev,0,i),final=extract(q,0,i),referenceMesh=extract(ref,0,i);
 for(let v=0;v<final.positions.length;v++){
  const move=distance(initial.positions[v],final.positions[v]);
  if(move<=1e-7)continue;
  changedPositions++;maxDisplacement=Math.max(maxDisplacement,move);
  const p=referenceMesh.positions[v];
  const eligible=i===5&&((Math.abs(p[0])>.17&&p[2]>1.28)||(Math.abs(p[0])>.045&&p[2]<.79&&p[2]>.11));
  if(!eligible)protectedPositionsChanged++;
  changed.push({primitive:i,vertex:v,displacementMm:move*1000});
 }
 for(let v=0;v<final.normals.length;v++){
  const delta=distance(initial.normals[v],final.normals[v]);
  if(delta>1e-7){
   changedNormals++;
   if(final.normals[v].some(x=>!Number.isFinite(x)))throw Error('Nonfinite output normal');
  }
 }
}
if(changedPositions<5||protectedPositionsChanged!==0||maxDisplacement>.012001)
 throw Error('Unexpected actual position modifications: '+JSON.stringify({changedPositions,protectedPositionsChanged,maxDisplacement}));
const report={version:'V68',inputV67SHA256:prev.sha,referenceV64SHA256:ref.sha,
 rawSHA256:raw.sha,finalSHA256:q.sha,bytes:q.raw.length,
 triangles:countFaces(q),triangleLimit:2100,vertices:countVertices(q),joints:63,
 changedPositions,changedNormals,protectedPositionsChanged,maxDisplacementMm:maxDisplacement*1000,
 before:sc.before,after:sc.after,
 weightedStrainReductionPercent:100*(1-sc.after.weightedStrain/sc.before.weightedStrain),
 baselineSilhouette:sc.baselineSilhouette.meanErrorPx,finalSilhouette:sc.finalSilhouette.meanErrorPx,
 safety:sc.safety,solver:sc.solver,
 unchanged:['indices','UVs','vertex colors','materials','skin weights','node transforms','inverse bind matrices','protected vertex positions'],
 nativeS2Validated:false};
fs.writeFileSync(path.join(dir,'build.json'),JSON.stringify(report,null,2)+'\n');
fs.writeFileSync(path.join(dir,'vertex-displacement.json'),JSON.stringify(changed,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
