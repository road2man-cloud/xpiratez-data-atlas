#!/usr/bin/env node
'use strict';
// V68: localized strain correction of actual V67 low-poly limb mesh.
// The new GLB reuses the exact rig, indices, UVs and weights of V67.
const fs=require('node:fs'),path=require('node:path');
const {load,extract,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [refFile,srcFile,profileFile,output]=process.argv.slice(2);
if(!refFile||!srcFile||!profileFile||!output)throw Error('node build.cjs V64.glb V67.glb profile.json V68_RAW.glb');
const ref=load(refFile),src=load(srcFile),g=src.g,profile=JSON.parse(fs.readFileSync(profileFile,'utf8'));
if(ref.sha!=='b4c3969f536ec8c2cee094a474f77ed5549b33d1afd71322d6b9e60d8886de5a'||src.sha!=='9f2c63f92d930111a5a115eb7784138bf6ea5911fe614f36db93275d490ca854')throw Error('Unexpected V64/V67 source');
const R=ref.g.meshes[0].primitives.map((_,i)=>extract(ref,0,i)),S=g.meshes[0].primitives.map((_,i)=>extract(src,0,i));
if(S.length!==6||g.skins[0].joints.length!==63||S.reduce((n,m)=>n+m.indices.length/3,0)!==2098)throw Error('V68 source layout mismatch');
for(let j=0;j<S.length;j++)if(S[j].indices.length!==R[j].indices.length||S[j].positions.length!==R[j].positions.length||S[j].indices.some((x,i)=>x!==R[j].indices[i]))throw Error('Reference correspondence mismatch '+j);
const P0=S[5].positions,Q=R[5].positions,I=S[5].indices,N0=S[5].normals;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const normal=(p,ids)=>cross(sub(p[ids[1]],p[ids[0]]),sub(p[ids[2]],p[ids[0]]));
const area=(p,ids)=>len(normal(p,ids))*.5;
const eligible=Q.map(p=>(Math.abs(p[0])>.17&&p[2]>1.28)||(Math.abs(p[0])>.045&&p[2]<.79&&p[2]>.11));
const faces=[],edges=new Map(),seed=new Set();
for(let f=0;f<I.length;f+=3){
 const ids=I.slice(f,f+3),a=area(Q,ids),b=area(P0,ids);
 if(a<1e-11||b<1e-11)continue;
 const meaningful=a>=1e-6;
 const limb=ids.some(i=>eligible[i]);
 const record={ids,id:f/3,ref:a,base:b,baseN:unit(normal(P0,ids)),meaningful,limb};
 faces.push(record);
 if(meaningful&&limb&&(b/a<.83||b/a>1.21))for(const i of ids)if(eligible[i])seed.add(i);
 for(let k=0;k<3;k++){
  const i=Math.min(ids[k],ids[(k+1)%3]),j=Math.max(ids[k],ids[(k+1)%3]),key=i+':'+j;
  if(edges.has(key))continue;
  const target=len(sub(Q[j],Q[i])),original=len(sub(P0[j],P0[i]));
  if(target<.0004||original<.0002)continue;
  edges.set(key,{i,j,target,original});
  if((original/target<.78||original/target>1.25))for(const id of [i,j])if(eligible[id])seed.add(id);
 }
}
const mobility=P0.map((_,i)=>seed.has(i)?1:0);
for(const f of faces)if(f.ids.some(i=>seed.has(i)))for(const i of f.ids)if(eligible[i]&&!mobility[i])mobility[i]=.38;
const active=mobility.flatMap((m,i)=>m>0?[i]:[]);
const workFaces=faces.filter(f=>f.meaningful&&f.limb&&f.ids.some(i=>mobility[i]));
const workEdges=[...edges.values()].filter(e=>mobility[e.i]||mobility[e.j]);
if(active.length<10||workFaces.length<10)throw Error('Too few active limb constraints');
const scalePx=(profile.imageBottomY-profile.imageTopY)/(profile.worldReferenceTopZ-profile.worldReferenceBottomZ);
const rows=profile.rows.map(([y,l,r])=>({y,l,r,weight:y>=64&&y<=96?1.8:y>=108&&y<=144?1.55:.65}));
function measure(meshes,includeRows=false){
 const limits=rows.map(()=>[Infinity,-Infinity]);
 for(const m of meshes){
  const p=m.P.map(v=>[profile.imageCenterX+v[0]*scalePx,
   profile.imageTopY+(profile.worldReferenceTopZ-v[2])*scalePx]);
  for(let f=0;f<m.I.length;f+=3){
   const tri=[p[m.I[f]],p[m.I[f+1]],p[m.I[f+2]]];
   const ymin=Math.min(...tri.map(v=>v[1])),ymax=Math.max(...tri.map(v=>v[1]));
   for(let ri=0;ri<rows.length;ri++){
    const y=rows[ri].y;
    if(y<ymin-1e-7||y>ymax+1e-7)continue;
    for(let k=0;k<3;k++){
     const a=tri[k],b=tri[(k+1)%3],dy=b[1]-a[1];
     if(Math.abs(dy)<1e-8){
      if(Math.abs(y-a[1])>1e-7)continue;
      limits[ri][0]=Math.min(limits[ri][0],a[0],b[0]);
      limits[ri][1]=Math.max(limits[ri][1],a[0],b[0]);continue;
     }
     const t=(y-a[1])/dy;if(t<0||t>1)continue;
     const x=a[0]+t*(b[0]-a[0]);
     limits[ri][0]=Math.min(limits[ri][0],x);limits[ri][1]=Math.max(limits[ri][1],x);
    }
   }
  }
 }
 let loss=0,den=0,armLoss=0,legLoss=0,missing=0;
 const details=[];
 for(let i=0;i<rows.length;i++){
  const r=rows[i],a=limits[i];const absent=!Number.isFinite(a[0]);
  if(absent)missing++;
  const e=absent?2*Math.max(24,r.r-r.l):Math.abs(a[0]-r.l)+Math.abs(a[1]-r.r);
  loss+=r.weight*e;den+=r.weight*2;
  if(r.y>=64&&r.y<=96)armLoss+=e;
  if(r.y>=108&&r.y<=144)legLoss+=e;
  if(includeRows)details.push({y:r.y,target:[r.l,r.r],model:absent?null:a,error:e});
 }
 return {meanErrorPx:loss/den,armErrorSumPx:armLoss,legErrorSumPx:legLoss,
  missingRows:missing,weightedEndpoints:den,...(includeRows?{rows:details}:{})};
}

const view=P=>S.map((m,i)=>({P:i===5?P:m.positions,I:m.indices}));
const baseline=measure(view(P0),true);
function stats(P){
 const result={limbFaces:0,compressedBelowHalf:0,expandedAboveTwo:0,distortedBeyond25Percent:0,weightedStrain:0,meanAbsLogAreaRatio:0,minRatio:Infinity,maxRatio:0,smallFaceMaxRatio:0,smallFaces:0};
 let weighted=0,weightSum=0,unweighted=0;
 for(const f of faces){
  const ratio=area(P,f.ids)/f.ref;
  if(!f.meaningful){result.smallFaces++;result.smallFaceMaxRatio=Math.max(result.smallFaceMaxRatio,ratio);continue;}
  if(!f.limb)continue;
  result.limbFaces++;
  const e=Math.abs(Math.log(Math.max(ratio,1e-8)));
  unweighted+=e;weighted+=f.ref*e*e;weightSum+=f.ref;
  if(ratio<.5)result.compressedBelowHalf++;
  if(ratio>2)result.expandedAboveTwo++;
  if(ratio<.8||ratio>1.25)result.distortedBeyond25Percent++;
  result.minRatio=Math.min(result.minRatio,ratio);result.maxRatio=Math.max(result.maxRatio,ratio);
 }
 result.weightedStrain=Math.sqrt(weighted/Math.max(weightSum,1e-12));
 result.meanAbsLogAreaRatio=unweighted/Math.max(result.limbFaces,1);
 return result;
}
const before=stats(P0);
function safe(P){
 let minAlignment=1,minRatio=Infinity,maxRatio=0,fail=0;
 for(const f of faces){
  if(!f.ids.some(i=>mobility[i]))continue;
  const n=normal(P,f.ids),a=len(n)*.5,r=a/f.base;
  const align=a>1e-12?dot(unit(n),f.baseN):-1;
  minAlignment=Math.min(minAlignment,align);minRatio=Math.min(minRatio,r);maxRatio=Math.max(maxRatio,r);
  if(align<.48||r<.35||r>2.5||!Number.isFinite(r))fail++;
 }
 return {fail,minAlignment,minAreaRatioVsV67:minRatio,maxAreaRatioVsV67:maxRatio};
}
function solve(cap,passes,strength){
 const P=P0.map(p=>p.slice());
 function move(i,d){
  if(!mobility[i])return;
  let q=add(P[i],d),v=sub(q,P0[i]),n=len(v);
  if(n>cap)q=add(P0[i],mul(v,cap/n));
  P[i]=q;
 }
 for(let it=0;it<passes;it++){
  // Constrained rest-edge recovery with deadband to allow normal bend deformation.
  for(const e of workEdges){
   const d=sub(P[e.j],P[e.i]),l=len(d);if(l<1e-9)continue;
   const target=clamp(l,e.target*.88,e.target*1.14),error=l-target;
   if(Math.abs(error)<1e-7)continue;
   const w=mobility[e.i]+mobility[e.j];if(w<=0)continue;
   const shift=mul(d,strength*.35*error/(l*w));
   move(e.i,mul(shift,mobility[e.i]));move(e.j,mul(shift,-mobility[e.j]));
  }
  // Direct area correction on the source face plane. Movement is weighted
  // by mobility and bounded per vertex. No connectivity changes.
  for(const f of workFaces){
   const [i,j,k]=f.ids,a=P[i],b=P[j],c=P[k],n=cross(sub(b,a),sub(c,a)),mag=len(n);
   if(mag<1e-11)continue;
   const current=mag*.5,target=clamp(current,f.ref*.86,f.ref*1.17),err=target-current;
   if(Math.abs(err)<1e-10)continue;
   const nh=mul(n,1/mag),grad=[mul(cross(sub(b,c),nh),.5),mul(cross(sub(c,a),nh),.5),mul(cross(sub(a,b),nh),.5)];
   let denominator=0;
   for(let t=0;t<3;t++)denominator+=mobility[f.ids[t]]*dot(grad[t],grad[t]);
   if(denominator<1e-13)continue;
   const lambda=strength*.48*err/denominator;
   for(let t=0;t<3;t++)move(f.ids[t],mul(grad[t],lambda*mobility[f.ids[t]]));
  }
  for(const i of active)P[i]=add(P0[i],mul(sub(P[i],P0[i]),.965));
 }
 return P;
}
const trials=[];let best=null;
for(const cap of [.0025,.004,.006,.009,.012])
for(const passes of [8,16,28])
for(const strength of [.55,.85]){
 const target=solve(cap,passes,strength);
 // Backtrack towards the known model if any small adjacent face folds.
 for(const blend of [1,.75,.5,.25,.125]){
  const P=target.map((p,i)=>add(P0[i],mul(sub(p,P0[i]),blend)));
  const safety=safe(P);if(safety.fail)continue;
  const fit=measure(view(P)),shape=stats(P);
  const score=shape.weightedStrain;
  trials.push({cap,passes,strength,blend,score,silhouette:fit.meanErrorPx,minRatio:shape.minRatio,compressed:shape.compressedBelowHalf});
  if(fit.meanErrorPx>baseline.meanErrorPx+.15||shape.minRatio<before.minRatio-.00001||
     shape.weightedStrain>=before.weightedStrain*.999)continue;
  if(!best||score<best.score)best={P,safety,shape,fit,score,cap,passes,strength,blend};
 }
}
if(!best)throw Error('No useful bounded V68 strain correction');
const P=best.P,after=stats(P),finalFit=measure(view(P),true);
const moved=active.filter(i=>len(sub(P[i],P0[i]))>1e-7);
if(moved.length<5)throw Error('No real limb geometry changed');
const N=N0.map(n=>n.slice());
const sums=N.map(()=>[0,0,0]),baseSums=N.map(()=>[0,0,0]),normalChanged=new Set();
for(const f of faces){
 if(!f.ids.some(i=>moved.includes(i)))continue;
 for(const i of f.ids)if(eligible[i])normalChanged.add(i);
}
for(const f of faces){
 const current=normal(P,f.ids),old=normal(P0,f.ids);
 for(const i of f.ids)if(normalChanged.has(i)){sums[i]=add(sums[i],current);baseSums[i]=add(baseSums[i],old);}
}
for(const i of normalChanged){
 const prior=unit(baseSums[i]),next=unit(sums[i]),d=sub(next,prior);
 // Add only the small change in geometric normal; avoid overwriting source shading.
 N[i]=unit(add(N0[i],mul(d,.65)));
}
const builder=new Builder(src),pr=builder.g.meshes[0].primitives[5];
pr.attributes.POSITION=builder.addAccessor(P,'VEC3',5126,34962);
pr.attributes.NORMAL=builder.addAccessor(N,'VEC3',5126,34962);
delete pr.attributes.TANGENT;
builder.g.meshes[0].name='F11_V68_JOINT_STRAIN';
builder.g.extras={...(builder.g.extras||{}),V68:{sourceV67SHA256:src.sha,referenceV64SHA256:ref.sha,
 triangles:2098,joints:63,rigUnchanged:true,affectedLimbVertices:moved.length,
 maxDisplacementMm:Math.max(...moved.map(i=>len(sub(P[i],P0[i]))))*1000,
 nativeS2Validated:false}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=builder.save(output);
const report={version:'V68',sourceV67SHA256:src.sha,referenceV64SHA256:ref.sha,rawSHA256:saved.sha,
 triangles:2098,vertices:S.reduce((n,m)=>n+m.positions.length,0),joints:63,
 affectedVertices:moved.length,normalsUpdated:normalChanged.size,maxDisplacementMm:Math.max(...moved.map(i=>len(sub(P[i],P0[i]))))*1000,
 solver:{cap:best.cap,passes:best.passes,strength:best.strength,blend:best.blend,candidateCount:trials.length},
 before,after,baselineSilhouette:baseline,finalSilhouette:finalFit,safety:best.safety,
 unchanged:['triangle indices','UVs','vertex colors','joint weights','node transforms','inverse bind matrices','all non-limb vertex positions'],
 limitations:['The 1e-6 square meter cutoff separates tiny inherited triangles from meaningful strain statistics.',
 'The silhouette is evaluated on the archived 26-row projection profile rather than native game rendering.',
 'This is a static mesh correction, not a native S2 animation compatibility test.']};
const dir=path.resolve(path.dirname(output),'../reports');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'sculpt.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:'V68',moved:moved.length,before,after,baseline:baseline.meanErrorPx,final:finalFit.meanErrorPx,safety:best.safety}));
