#!/usr/bin/env node
'use strict';
// V38: hand-picked vertex handles on an existing opaque V37 athletic-suit GLB.
// The coordinates are sculpted on the original surface using the mesh adjacency graph.
// No image texture, donor skin mesh, panel, or analytic Gaussian crease is generated.
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('node build.cjs V37.glb V38.glb');
const source=load(input),b=new Builder(source),g=b.g;
const mesh=g.meshes[0],pi=mesh.primitives.findIndex(p=>p.material===18),prim=mesh.primitives[pi];
if(pi<0||g.materials[18].alphaMode!=='OPAQUE'||g.skins[0].joints.length!==63)throw Error('Unexpected V14 opaque garment or rig');
const old=extract(source,0,pi),P=old.positions,N=old.normals,I=old.indices;
const T=prim.attributes.TANGENT==null?null:values(source,prim.attributes.TANGENT);
const add=(a,c)=>a.map((x,i)=>x+c[i]),sub=(a,c)=>a.map((x,i)=>x-c[i]);
const mul=(a,s)=>a.map(x=>x*s),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1));
const dot=(a,c)=>a.reduce((sum,x,i)=>sum+x*c[i],0);
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const key=p=>p.map(v=>Math.round(v*1e5)).join(',');
const groups=new Map(),byId=new Array(P.length);
for(let i=0;i<P.length;i++){
 const k=key(P[i]);
 if(!groups.has(k))groups.set(k,{ids:[],p:P[i],n:[0,0,0],minNY:1,links:new Map()});
 const gr=groups.get(k);
 gr.ids.push(i);byId[i]=gr;
 gr.n=add(gr.n,N[i]);gr.minNY=Math.min(gr.minNY,N[i][1]);
}
for(const gr of groups.values())gr.n=unit(gr.n);
for(let j=0;j<I.length;j+=3){
 for(let k=0;k<3;k++){
  const a=byId[I[j+k]],c=byId[I[j+(k+1)%3]];
  if(a===c)continue;
  const d=len(sub(a.p,c.p));if(d<1e-7)continue;
  a.links.set(c,d);c.links.set(a,d);
 }
}
const safe=gr=>gr.minNY>.15&&gr.n[1]>.22&&gr.p[1]>-.015&&Math.abs(gr.p[0])<.093&&gr.p[2]>.77&&gr.p[2]<1.01;
// [actual vertex ID, signed normal displacement in mm, graph radius in mm].
// Deliberately asymmetric authored handles. Not generated from a mirrored profile.
const handles=[
 [3195,.55,36],[2016,.95,42],[1339,1.20,43],[2757,.88,40],[1164,.32,35],
 [2256,.45,35],[1556,1.12,43],[1127,1.38,44],[1395,.84,38],[1023,.31,34],
 [1333,-.37,31],[1985,-.85,33],[1330,-1.30,37],[1780,-.92,32],[1802,-.24,31],
 [1588,-.23,31],[1585,-.67,32],[1134,-1.15,36],[2088,-.81,32],[2050,-.24,30],
 [1044,.10,30]
];
const field=new Map();
const ignoredHandles=[];
let totalVisited=0;
for(const [id,mm,rad] of handles){
 const root=byId[id];
 if(!root||!safe(root)){ignoredHandles.push(id);continue;}
 const R=rad/1000,queue=[[0,root]],dist=new Map([[root,0]]);
 while(queue.length){
  queue.sort((a,c)=>c[0]-a[0]);
  const [d,gr]=queue.pop();
  if(d>dist.get(gr)+1e-10)continue;
  totalVisited++;
  if(!safe(gr))continue;
  const t=clamp(1-d/R,0,1);
  const w=t*t*(3-2*t),amount=mm/1000*w;
  if(Math.abs(amount)>1e-12)
   field.set(gr,add(field.get(gr)||[0,0,0],mul(gr.n,amount)));
  for(const [other,edge] of gr.links){
   if(!safe(other))continue;
   const nd=d+edge;
   if(nd>=R||nd>=(dist.get(other)??Infinity))continue;
   dist.set(other,nd);queue.push([nd,other]);
  }
 }
}
const faceAlignment=(Q)=>{
 let min=1,under90=0,under95=0,under98=0,under99=0;
 for(let j=0;j<I.length;j+=3){
  const [a,c,d]=I.slice(j,j+3);
  const f=cross(sub(P[c],P[a]),sub(P[d],P[a]));
  const q=cross(sub(Q[c],Q[a]),sub(Q[d],Q[a]));
  const den=len(f)*len(q),cos=den>1e-12?dot(f,q)/den:1;
  min=Math.min(min,cos);
  if(cos<.90)under90++;if(cos<.95)under95++;
  if(cos<.98)under98++;if(cos<.99)under99++;
 }
 return {min,under90,under95,under98,under99};
};
function createCandidate(scale){
 const Q=P.map(p=>p.slice()),edits=[];
 let maxMove=0,sum=0;
 for(const [gr,raw] of field){
  const move=mul(raw,scale),m=len(move);
  if(m<.000012)continue;
  const capped=mul(move,Math.min(1,.00175/m));
  const xyz=gr.p.map((v,k)=>+(v+capped[k]).toFixed(8));
  const magnitude=len(sub(xyz,gr.p));
  for(const id of gr.ids){
   Q[id]=xyz;edits.push([id,...xyz]);sum+=magnitude;maxMove=Math.max(maxMove,magnitude);
  }
 }
 const alignment=faceAlignment(Q);
 return {scale,Q,edits,alignment,maxMove,meanMove:sum/(edits.length||1)};
}
// Keep the authored shape as strong as the original mesh topology safely allows.
let candidate=null;
const candidateSummaries=[];
for(const scale of [1,.85,.7,.6,.5,.4,.3,.2,.15,.1,.07,.04]){
 const c=createCandidate(scale);
 candidateSummaries.push({scale,vertices:c.edits.length,minimumAlignment:c.alignment.min,under90:c.alignment.under90,maxMoveMm:c.maxMove*1000});
 if(c.edits.length>=70&&c.alignment.min>=.94&&c.alignment.under90===0){
  candidate=c;break;
 }
}
console.log('V38 sculpt candidate selection',JSON.stringify(candidateSummaries));
if(!candidate)throw Error('No acceptable sculpt candidate: '+JSON.stringify(candidateSummaries));
const {Q,edits,alignment,maxMove,meanMove,scale}=candidate;
const uvSeamError=()=>{
 let max=0;
 for(const gr of groups.values())
  for(const id of gr.ids)max=Math.max(max,len(sub(Q[id],Q[gr.ids[0]])));
 return max;
};
const seamError=uvSeamError();
if(seamError>1e-6)throw Error('UV seam crack: '+seamError);
// Differential, angle-weighted normal update preserves the shading of the base cloth.
function accumulate(positions){
 const normals=new Map();
 for(let j=0;j<I.length;j+=3){
  const ids=I.slice(j,j+3),[a,c,d]=ids;
  let face=cross(sub(positions[c],positions[a]),sub(positions[d],positions[a]));
  if(dot(face,N[a])<0)face=mul(face,-1);
  face=unit(face);
  for(let k=0;k<3;k++){
   const i=ids[k],v0=unit(sub(positions[ids[(k+1)%3]],positions[i])),
     v1=unit(sub(positions[ids[(k+2)%3]],positions[i]));
   const angle=Math.acos(clamp(dot(v0,v1),-1,1)),gr=byId[i];
   normals.set(gr,add(normals.get(gr)||[0,0,0],mul(face,angle)));
  }
 }
 return normals;
}
const pre=accumulate(P),post=accumulate(Q);
const changed=new Set();
for(const [id] of edits)changed.add(byId[id]);
const neighbors=new Set(changed);
for(const gr of changed)for(const adjacent of gr.links.keys())neighbors.add(adjacent);
const newN=N.map(v=>v.slice()),newT=T?T.map(v=>v.slice()):null;
let normalUpdates=0,maxNormalChangeDeg=0;
for(const gr of neighbors){
 if(!safe(gr))continue;
 const before=unit(pre.get(gr)||gr.n),after=unit(post.get(gr)||gr.n);
 const differential=sub(after,before);
 const revised=unit(add(gr.n,mul(differential,.68)));
 const degrees=Math.acos(clamp(dot(revised,gr.n),-1,1))*180/Math.PI;
 maxNormalChangeDeg=Math.max(maxNormalChangeDeg,degrees);
 for(const id of gr.ids){
  newN[id]=revised.slice();normalUpdates++;
  if(newT){
   const oldT=newT[id],axis=oldT.slice(0,3);
   const tangent=unit(sub(axis,mul(revised,dot(axis,revised))));
   newT[id]=tangent.concat(oldT[3]);
  }
 }
}
prim.attributes.POSITION=b.addAccessor(Q,'VEC3',5126,34962);
prim.attributes.NORMAL=b.addAccessor(newN,'VEC3',5126,34962);
if(newT)prim.attributes.TANGENT=b.addAccessor(newT,'VEC4',5126,34962);
g.asset.generator='R36HW F11 V38 hand-selected 21-handle graph sculpt';
g.extras={...(g.extras||{}),athleticSuitV38:{
 base:'V37 complete GLB',sculpt:'21 hand-selected vertex IDs, direct 3D mesh graph travel',
 bakedAbsoluteXYZ:true,scale,additionalGarmentPanels:0,donorSkinCopied:false,opaque:true
}};
const payload={format:'V31-ABSOLUTE-XYZ',version:'V38',
 sourceSha256:source.sha,material:18,primitiveIndex:pi,originalVertexCount:P.length,
 method:'Hand-selected individual anchor vertices + mesh-geodesic falloff baked as absolute XYZ',
 handles:handles.map(([vertexId,travelMm,radiusMm])=>({vertexId,travelMm,radiusMm})),
 appliedScale:scale,edits:edits.sort((a,c)=>a[0]-c[0])};
const datafile=path.resolve(path.dirname(output),'../data/vertex_overrides.json');
fs.mkdirSync(path.dirname(datafile),{recursive:true});
fs.writeFileSync(datafile,JSON.stringify(payload)+'\n');
fs.mkdirSync(path.dirname(output),{recursive:true});
const result=b.save(output);
const report={version:'V38',sourceSha256:source.sha,outputSha256:result.sha,outputBytes:result.bytes,
 authoredHandles:handles.length,appliedHandles:handles.length-ignoredHandles.length,ignoredHandles,visitedMeshNodes:totalVisited,sculptedVertices:edits.length,
 allGarmentVertices:Q.length,totalTriangles:mesh.primitives.reduce((n,p)=>n+g.accessors[p.indices].count/3,0),
 appliedScale:scale,meanMoveMm:meanMove*1000,maxMoveMm:maxMove*1000,
 faceAlignment:alignment,uvSeamError:seamError,normalUpdates,maxNormalChangeDeg,
 opaqueMaterialPreserved:true,originalRigJoints:g.skins[0].joints.length,
 additionalGarmentPanels:0,donorSkinCopied:false,renderedInS2:false,visualAccepted:false
};
const reportFile=path.resolve(path.dirname(output),'../reports/build.json');
fs.mkdirSync(path.dirname(reportFile),{recursive:true});
fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
