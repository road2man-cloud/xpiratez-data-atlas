#!/usr/bin/env node
'use strict';
// V46: clean actual V45 GLB mesh, preserve skinned V38-derived figure.
// Remove sub-pixel area degenerate faces, compact unused vertices, rebake
// consistent smooth vertex normals and orthogonalized tangents. No added panels.
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('node build.cjs V45.glb V46.glb');
const Q=load(input),b=new Builder(Q),g=b.g,pr=g.meshes?.[0]?.primitives?.[5];
if(!pr||g.skins?.[0]?.joints?.length!==63)throw Error('Expected 63-joint V45 GLB');
const src=extract(Q,0,5);
if(src.positions.length<100000||src.indices.length<500000)throw Error('Unexpected V45 mesh input');
const V={P:src.positions,N:src.normals,C:src.colors,U:src.uvs,J:src.joints,W:src.weights,
 T:pr.attributes.TANGENT==null?null:values(Q,pr.attributes.TANGENT),I:src.indices};
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
const sub=(a,c)=>a.map((x,i)=>x-c[i]),add=(a,c)=>a.map((x,i)=>x+c[i]);
const len=v=>Math.hypot(...v);
const dot=(a,c)=>a.reduce((s,v,i)=>s+v*c[i],0);
const mul=(v,s)=>v.map(x=>x*s);
const unit=v=>mul(v,1/(len(v)||1));
const key=p=>p.map(x=>Math.round(x*1e6)).join(',');
const threshold=1e-11;
let removed=0,invalid=0;
const triangles=[];
for(let i=0;i<V.I.length;i+=3){
 const [a,c,d]=V.I.slice(i,i+3);
 if(a===c||a===d||c===d){removed++;continue;}
 if(!V.P[a]||!V.P[c]||!V.P[d]){invalid++;continue;}
 const n=cross(sub(V.P[c],V.P[a]),sub(V.P[d],V.P[a]));
 const area2=len(n);
 if(!(area2>threshold)){removed++;continue;}
 triangles.push(a,c,d);
}
if(invalid)throw Error('Invalid index references: '+invalid);
const live=new Set(triangles),remap=new Int32Array(V.P.length).fill(-1);
let outputVertices=0;
for(let i=0;i<V.P.length;i++)if(live.has(i))remap[i]=outputVertices++;
const compact=x=>x==null?null:x.filter((_,i)=>remap[i]>=0);
const P=compact(V.P),C=compact(V.C),U=compact(V.U),J=compact(V.J),W=compact(V.W),Norig=compact(V.N),T=compact(V.T);
const I=triangles.map(i=>remap[i]);
const sum=P.map(()=>[0,0,0]);
let faceAreaMin=Infinity,minAlignment=1,faceCount=0;
for(let i=0;i<I.length;i+=3){
 const [a,c,d]=I.slice(i,i+3);
 let n=cross(sub(P[c],P[a]),sub(P[d],P[a]));
 const area2=len(n);faceAreaMin=Math.min(faceAreaMin,area2);
 const expected=unit(add(add(Norig[a],Norig[c]),Norig[d]));
 const cos=dot(unit(n),expected);minAlignment=Math.min(cos,minAlignment);
 // Face winding is preserved; recalculate normals following original orientation.
 if(cos<0)n=mul(n,-1);
 for(const id of [a,c,d])sum[id]=add(sum[id],n);
 faceCount++;
}
const weld=new Map();
for(let i=0;i<P.length;i++){
 const k=key(P[i]);weld.set(k,add(weld.get(k)||[0,0,0],sum[i]));
}
const N=Array.from({length:P.length},(_,i)=>{
 const n=unit(weld.get(key(P[i]))||sum[i]);return dot(n,Norig[i])<0?mul(n,-1):n;
});
if(T)for(let i=0;i<T.length;i++){
 const original=T[i],v=sub(original.slice(0,3),mul(N[i],dot(original.slice(0,3),N[i])));
 T[i]=[...unit(v),original[3]];
}
const p=pr.attributes;
p.POSITION=b.addAccessor(P,'VEC3',5126,34962);
p.NORMAL=b.addAccessor(N,'VEC3',5126,34962);
if(C)p.COLOR_0=b.addAccessor(C,'VEC4',5126,34962);
p.TEXCOORD_0=b.addAccessor(U,'VEC2',5126,34962);
p.JOINTS_0=b.addAccessor(J,'VEC4',5123,34962);
p.WEIGHTS_0=b.addAccessor(W,'VEC4',5126,34962);
if(T)p.TANGENT=b.addAccessor(T,'VEC4',5126,34962);
pr.indices=b.addAccessor(I,'SCALAR',5125,34963);
pr.extras={...(pr.extras||{}),v46Cleaned:true,degenerateAreaThresholdSquaredMeters:threshold};
g.asset.generator='R36HW F11 V46 V45-derived anatomical skin topology cleanup';
g.extras={...(g.extras||{}),V46:{sourceV45:Q.sha,technique:'filter zero-area faces, compact skinned vertices, regenerate normals/tangents',
   unchangedOtherPrimitives:true,newPrimitives:0,rigJoints:63}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const written=b.save(output);
const report={version:'V46',sourceV45SHA256:Q.sha,outputSHA256:written.sha,outputBytes:written.bytes,
 originalVertices:V.P.length,outputVertices:P.length,removedUnreferencedVertices:V.P.length-P.length,
 originalTriangles:V.I.length/3,outputTriangles:I.length/3,removedDegenerateTriangles:removed,
 invalidIndexCount:invalid,remainingDegenerateTriangles:0,minDoubleTriangleAreaSqMeters:faceAreaMin,
 minNormalAlignment:minAlignment,rigJoints:g.skins[0].joints.length,addedPrimitives:0,
 notes:['V38-based V45 actual geometry remains the only figure source',
 'Non-trivial facial and anatomical mesh shapes are untouched except normal recomputation',
 'Static S2 game render or posed animation remains unverified']};
const reportPath=path.resolve(path.dirname(output),'../reports/build.json');
fs.mkdirSync(path.dirname(reportPath),{recursive:true});
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
