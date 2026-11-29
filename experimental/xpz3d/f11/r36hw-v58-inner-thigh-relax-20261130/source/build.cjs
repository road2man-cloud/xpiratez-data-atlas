#!/usr/bin/env node
'use strict';
/**
 * V58: non-destructive local curvature relaxation of the completed V57 skin.
 * Moves original and newly-created vertices together, including UV seam twins.
 * Keeps all 516249 triangles, UVs, 63 skin joints and body primitives.
 */
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('usage: node build.cjs V57.glb V58_RAW.glb');
const q=load(input),b=new Builder(q),g=b.g,prim=g.meshes?.[0]?.primitives?.[5];
if(!prim||g.skins?.[0]?.joints?.length!==63)throw Error('Expected 63-joint F11 skin');
const src=extract(q,0,5),P0=src.positions,I=src.indices,N0=src.normals;
if(P0.length!==260139||I.length/3!==516249)throw Error('V58 expects published V57 topology');
const T0=prim.attributes.TANGENT==null?null:values(q,prim.attributes.TANGENT);
const P=P0.map(x=>x.slice()),N=N0.map(x=>x.slice()),T=T0?T0.map(x=>x.slice()):null;
const add=(a,c)=>a.map((v,i)=>v+c[i]),sub=(a,c)=>a.map((v,i)=>v-c[i]),
 mul=(v,k)=>v.map(x=>x*k),dot=(a,c)=>a.reduce((s,v,i)=>s+v*c[i],0),
 len=v=>Math.hypot(...v),unit=v=>mul(v,1/(len(v)||1)),
 cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
const clamp=(x,a=0,z=1)=>Math.max(a,Math.min(z,x));
const smooth=(a,z,x)=>{const v=clamp((x-a)/(z-a));return v*v*(3-2*v)};
const key=p=>p.map(v=>Math.round(v*1e6)).join(':');
const groups=new Map();
for(let i=0;i<P0.length;i++){
 const k=key(P0[i]);if(!groups.has(k))groups.set(k,[]);
 groups.get(k).push(i);
}
const neighbours=new Map(),faceRecords=[];
function connect(a,c){
 if(a===c)return;
 const len2=Math.max(1e-10,len(sub(P0[a],P0[c])));
 if(!neighbours.has(a))neighbours.set(a,new Map());
 if(!neighbours.has(c))neighbours.set(c,new Map());
 // edge weights prefer near neighbours, but do not dominate on tiny edges
 const w=1/Math.sqrt(len2);
 neighbours.get(a).set(c,Math.max(neighbours.get(a).get(c)||0,w));
 neighbours.get(c).set(a,Math.max(neighbours.get(c).get(a)||0,w));
}
for(let j=0;j<I.length;j+=3){
 const [a,c,d]=I.slice(j,j+3);
 const old=cross(sub(P0[c],P0[a]),sub(P0[d],P0[a])),area=len(old);
 faceRecords.push({a,c,d,old,area});
 connect(a,c);connect(c,d);connect(d,a);
}
const deltas=new Map(),gains=new Map();
let candidateOriginal=0,candidateAdded=0,maxProposed=0;
for(const ids of groups.values()){
 const p=P0[ids[0]],x=p[0],y=p[1],z=p[2];
 if(Math.abs(x)>.166||z<.705||z>.969||y>.120)continue;
 const n=unit(ids.reduce((acc,i)=>add(acc,N0[i]),[0,0,0]));
 const frontal=clamp((-n[1]-.05)/.60)*(1-smooth(.060,.125,y));
 // A broad, feathered blend band crosses the old large inner-thigh facets.
 const vertical=smooth(.711,.780,z)*(1-smooth(.911,.969,z));
 const lateral=smooth(.011,.035,Math.abs(x))*(1-smooth(.117,.166,Math.abs(x)));
 const band=Math.exp(-.5*Math.pow((z-.821)/.073,2));
 const gate=frontal*vertical*lateral*band;
 if(gate<.013)continue;
 const adj=new Map();
 for(const id of ids)for(const [neighbor,w] of neighbours.get(id)||[]){
  const k=key(P0[neighbor]);if(k===key(p))continue;
  adj.set(k,{id:neighbor,w:Math.max(w,adj.get(k)?.w||0)});
 }
 let sum=[0,0,0],wsum=0;
 for(const {id,w} of adj.values()){
  sum=add(sum,mul(P0[id],w));wsum+=w;
 }
 if(!wsum||adj.size<3)continue;
 const avg=mul(sum,1/wsum),raw=sub(avg,p);
 const normalPart=mul(n,dot(raw,n)),tangentPart=sub(raw,normalPart);
 // Mild shape correction, not a remeshing operation; preserve limb silhouette.
 const movement=add(mul(normalPart,.60),mul(tangentPart,.16));
 const bounded=mul(movement,clamp(.0016/(len(movement)||1),0,1)*gate*.82);
 if(len(bounded)<1e-9)continue;
 for(const id of ids){
  deltas.set(id,bounded);
  gains.set(id,1);
  if(id<250387)candidateOriginal++;else candidateAdded++;
 }
 maxProposed=Math.max(maxProposed,len(bounded));
}
if(candidateOriginal<80||candidateAdded<80)throw Error('V58 inner-thigh influence too small: '+JSON.stringify({candidateOriginal,candidateAdded}));
function position(id){const shift=deltas.get(id);return shift?add(P0[id],mul(shift,gains.get(id))):P0[id];}
const activeFaces=faceRecords.filter(f=>f.area>1e-11&&[f.a,f.c,f.d].some(i=>deltas.has(i)));
function unsafe(collect){
 const violations=new Set();let failures=0,minDot=1,minRatio=Infinity;
 for(const f of activeFaces){
  const a=position(f.a),c=position(f.c),d=position(f.d);
  const normal=cross(sub(c,a),sub(d,a)),area=len(normal);
  const align=area<1e-12?-1:dot(normal,f.old)/(area*f.area),ratio=area/f.area;
  if(align<.60||ratio<.34){
   failures++;
   if(collect)for(const id of [f.a,f.c,f.d])if(deltas.has(id))violations.add(key(P0[id]));
  }
  minDot=Math.min(minDot,align);minRatio=Math.min(minRatio,ratio);
 }
 return {failures,violations,minDot,minRatio};
}
const baseline=new Map([...gains].map(([i])=>[i,0]));
for(const id of gains.keys())gains.set(id,0);
if(unsafe(false).failures)throw Error('Source V57 contains unsafe faces in candidate region');
for(const id of gains.keys())gains.set(id,1);
let damped=0,frozen=0,iterations=0;
for(;iterations<18;iterations++){
 const test=unsafe(true);if(!test.failures)break;
 let changed=0;
 for(const k of test.violations)for(const id of groups.get(k)||[]){
  if(!gains.has(id))continue;
  const old=gains.get(id),next=old*.45;
  if(old-next>1e-9){gains.set(id,next);changed++;}
 }
 damped+=changed;
 if(!changed)break;
}
let result=unsafe(true);
if(result.failures){
 for(let step=0;step<32&&result.failures;step++){
  let changed=0;
  for(const k of result.violations)for(const id of groups.get(k)||[]){
   if(gains.has(id)&&gains.get(id)>0){gains.set(id,0);changed++;frozen++;}
  }
  if(!changed)break;
  result=unsafe(true);
 }
}
if(result.failures)throw Error('V58 local relief still unsafe after local freezing: '+result.failures);
const affected=new Set();let moved=0,movedOriginal=0,movedAdded=0,maxMove=0;
for(const id of deltas.keys()){
 const next=position(id),distance=len(sub(next,P0[id]));
 if(distance<1e-8)continue;
 P[id]=next;affected.add(id);moved++;
 if(id<250387)movedOriginal++;else movedAdded++;
 maxMove=Math.max(maxMove,distance);
}
if(movedOriginal<20||movedAdded<20)throw Error('No meaningful V58 relaxation survived face-safety adjustment');
const normalSums=new Map(),normalTouched=new Set(affected);
for(const f of faceRecords){
 if(![f.a,f.c,f.d].some(id=>affected.has(id)))continue;
 const normal=cross(sub(P[f.c],P[f.a]),sub(P[f.d],P[f.a]));
 const matched=dot(normal,f.old)<0?mul(normal,-1):normal;
 for(const id of [f.a,f.c,f.d]){
  if(!normalSums.has(id))normalSums.set(id,[0,0,0]);
  normalSums.set(id,add(normalSums.get(id),matched));
  normalTouched.add(id);
 }
}
const weldedNormals=new Map();
for(const id of normalTouched){
 const k=key(P[id]),sum=normalSums.get(id);
 if(sum)weldedNormals.set(k,add(weldedNormals.get(k)||[0,0,0],sum));
}
let updatedNormals=0;
for(const id of normalTouched){
 const avg=unit(weldedNormals.get(key(P[id]))||N0[id]);
 const old=N0[id],oriented=dot(avg,old)<0?mul(avg,-1):avg;
 const blended=unit(add(mul(old,.40),mul(oriented,.60)));
 N[id]=blended;updatedNormals++;
 if(T){
  const t=T[id],axis=sub(t.slice(0,3),mul(blended,dot(t.slice(0,3),blended)));
  T[id]=[...unit(axis),t[3]];
 }
}
const attributes=prim.attributes;
attributes.POSITION=b.addAccessor(P,'VEC3',5126,34962);
attributes.NORMAL=b.addAccessor(N,'VEC3',5126,34962);
if(T)attributes.TANGENT=b.addAccessor(T,'VEC4',5126,34962);
prim.extras={...(prim.extras||{}),v58LocalRelax:true,
 originalAndNewVerticesAdjusted:true,trianglesPreserved:true,originalUVsPreserved:true};
g.asset.generator='R36HW F11 V58 smoothed inner-thigh continuous skin';
g.extras={...(g.extras||{}),V58:{sourceSHA256:q.sha,base:'V57 published GLB',
 maxMovementMeters:maxMove,method:'seam-coherent locally safe original-and-added-vertex relaxation',
 unchangedIndices:true,joints:63,addedPrimitives:0}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=b.save(output),rp=path.resolve(path.dirname(output),'../reports/sculpt.json');
fs.mkdirSync(path.dirname(rp),{recursive:true});
const report={version:'V58',sourceSHA256:q.sha,rawOutputSHA256:saved.sha,rawOutputBytes:saved.bytes,
 originalVertices:P0.length,outputVertices:P.length,originalTriangles:I.length/3,outputTriangles:I.length/3,
 selectedCandidateOriginal:candidateOriginal,selectedCandidateAdded:candidateAdded,
 movedVertices:moved,movedOriginal,movedAdded,updatedNormals,maxMoveMeters:maxMove,maxProposed,
 activeFaces:activeFaces.length,faceSafety:{failures:result.failures,minAlignment:result.minDot,minAreaRatio:result.minRatio,iterations,damped,frozen},
 rigJoints:g.skins[0].joints.length,primitiveCount:g.meshes[0].primitives.length,
 addedPrimitives:0,skinWeightsUntouched:true,indicesUntouched:true,originalOpeningUnbridged:true,
 limitations:['Native S2 skinned animation is not rendered here','Smoothing target constrained to anterior thigh-pelvis band']};
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
