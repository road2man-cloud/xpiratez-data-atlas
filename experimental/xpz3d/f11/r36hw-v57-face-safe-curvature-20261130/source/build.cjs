#!/usr/bin/env node
'use strict';
/**
 * F11 V57: local conforming tessellation and real geometric relief.
 * Rebuilds only broad frontal pelvic/inner-thigh triangles from V48.
 * Does NOT bridge the actual inter-thigh opening or add a floating panel.
 * Every edge shared with an unselected neighbor receives the same midpoint,
 * so the local refinement remains conforming during skinning.
 */
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('usage: node build.cjs V48.glb V57_RAW.glb');
const q=load(input),b=new Builder(q),g=b.g,mesh=g.meshes?.[0],prim=mesh?.primitives?.[5];
if(!prim||g.skins?.[0]?.joints?.length!==63||prim.attributes.JOINTS_0==null)
 throw Error('V57 requires V48 F11 body primitive 5 and 63-joint rig');
const src=extract(q,0,5);
if(src.positions.length<200000||src.indices.length<1400000||!src.colors)
 throw Error('Unexpected V48 body topology');
const P0=src.positions,N0=src.normals,C0=src.colors,U0=src.uvs;
const J0=src.joints,W0=src.weights,I0=src.indices;
const T0=prim.attributes.TANGENT==null?null:values(q,prim.attributes.TANGENT);
const clamp=(x,a=0,z=1)=>Math.max(a,Math.min(z,x));
const smooth=(a,z,x)=>{const t=clamp((x-a)/(z-a));return t*t*(3-2*t)};
const bell=(x,c,r)=>Math.exp(-.5*((x-c)/r)**2);
const add=(a,c)=>a.map((v,i)=>v+c[i]),sub=(a,c)=>a.map((v,i)=>v-c[i]);
const mul=(a,k)=>a.map(v=>v*k),dot=(a,c)=>a.reduce((s,v,i)=>s+v*c[i],0);
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
const len=v=>Math.hypot(...v),unit=v=>mul(v,1/(len(v)||1));
const mix=(a,c,t)=>a.map((v,i)=>v*(1-t)+c[i]*t);
const edgeKey=(a,c)=>a<c?a+':'+c:c+':'+a;
const distance=(a,c)=>len(sub(a,c));
const hash=(i,j)=>{let n=Math.imul(i|0,374761393)^Math.imul(j|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),a=x-i,c=z-j,u=a*a*(3-2*a),v=c*c*(3-2*c);return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j))+v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1));};

function contour(x,z){
 const h=clamp((z-.765)/.225),axis=.0028-.0068*h+.0024*Math.sin(2.15*Math.PI*h+.18),d=x-axis;
 // Inner-thigh folds and pelvic transition: intentionally asymmetric.
 const leftOuter=bell(d,-.047-.003*bell(z,.855,.065),.017)*bell(z,.858,.105);
 const rightOuter=bell(d,.049+.004*bell(z,.889,.060),.019)*bell(z,.872,.108);
 const leftInner=bell(d,-.025+.002*h,.0095)*bell(z,.886,.087);
 const rightInner=bell(d,.027+.001*h,.0105)*bell(z,.900,.090);
 const center=bell(d,.0015+.002*Math.sin(2.7*Math.PI*h),.0072)*bell(z,.898,.085);
 const upper=bell(d,.001,.020)*bell(z,.965,.027);
 const lower=bell(d,-.001,.023)*bell(z,.804,.032);
 return {leftOuter,rightOuter,leftInner,rightInner,center,upper,lower,h};
}
function field(p,n){
 const [x,y,z]=p,ax=Math.abs(x);
 const front=clamp((-n[1]-.06)/.55)*(1-smooth(.045,.105,y));
 const gate=front*smooth(.758,.815,z)*(1-smooth(.952,1.014,z))*
   (1-smooth(.088,.145,ax));
 if(gate<.001)return {gate,height:0,detail:0,color:0};
 const f=contour(x,z);
 const ridge=f.leftOuter*.0034+f.rightOuter*.0039+
   f.leftInner*.00265+f.rightInner*.00295;
 const groove=f.center*.00225;
 const grain=(noise(x*245+17,z*211+3)-.5)*.00034*
   (f.leftOuter+f.rightOuter+f.leftInner+f.rightInner+f.center);
 const height=gate*(ridge-groove+grain);
 const detail=clamp((f.leftOuter+f.rightOuter)*.24+
   (f.leftInner+f.rightInner)*.37+f.center*.54,0,1);
 const color=gate*detail;
 return {gate,height,detail,color,f};
}
function skinBinding(nodes){
 const map=new Map();
 for(const [id,f] of nodes)for(let k=0;k<4;k++){
  const w=W0[id][k]*f;if(w<=0)continue;
  const j=J0[id][k];map.set(j,(map.get(j)||0)+w);
 }
 const top=[...map.entries()].sort((a,c)=>c[1]-a[1]).slice(0,4);
 const total=top.reduce((s,v)=>s+v[1],0)||1;
 return {j:Array.from({length:4},(_,k)=>top[k]?.[0]??0),
         w:Array.from({length:4},(_,k)=>(top[k]?.[1]??0)/total)};
}
const P=P0.map(v=>v.slice()),N=N0.map(v=>v.slice());
const C=C0.map(v=>v.length===4?v.slice():[...v,1]);
const UV=U0.map(v=>v.slice()),J=J0.map(v=>v.slice()),W=W0.map(v=>v.slice());
const T=T0?T0.map(v=>v.slice()):null;
const faceCount=I0.length/3,faces=new Array(faceCount),edgeMap=new Map();
let selectedFaces=0,largeCandidates=0;
for(let f=0;f<faceCount;f++){
 const ids=[I0[f*3],I0[f*3+1],I0[f*3+2]],a=P0[ids[0]],c=P0[ids[1]],d=P0[ids[2]];
 const center=mul(add(add(a,c),d),1/3);
 const normal=unit(add(add(N0[ids[0]],N0[ids[1]]),N0[ids[2]]));
 const maxEdge=Math.max(distance(a,c),distance(c,d),distance(d,a));
 const area2=len(cross(sub(c,a),sub(d,a)));
 const front=clamp((-normal[1]-.055)/.58);
 const region=center[2]>.752&&center[2]<.995&&Math.abs(center[0])<.145&&center[1]<.105;
 const selected=region&&front>.17&&maxEdge>.0078&&area2>1e-8;
 if(region&&front>.17&&maxEdge>.0078)largeCandidates++;
 if(selected)selectedFaces++;
 faces[f]={ids,selected,area2,maxEdge};
 for(const [u,v,o] of [[ids[0],ids[1],ids[2]],[ids[1],ids[2],ids[0]],[ids[2],ids[0],ids[1]]]){
  const key=edgeKey(u,v);if(!edgeMap.has(key))edgeMap.set(key,[]);
  edgeMap.get(key).push({u,v,opposite:o,face:f});
 }
}
if(selectedFaces<200)throw Error('Too few broad pelvic/inner-thigh faces: '+JSON.stringify({selectedFaces,largeCandidates}));
const splitEdges=new Set();
for(const face of faces)if(face.selected){
 const [a,c,d]=face.ids;splitEdges.add(edgeKey(a,c));splitEdges.add(edgeKey(c,d));splitEdges.add(edgeKey(d,a));
}
const edgeIds=new Map(),edgeStart=new Map(),centerIds=new Map();
let maxDisplacement=0,minAltitude=Infinity,edgeMidpoints=0,faceCenters=0;
let skinnyEdgeLimits=0,skinnyCenterLimits=0;
const addVertex=(nodes,baseNormal,localLimit)=>{
 let pos=[0,0,0],normal=[0,0,0],uv=[0,0],color=[0,0,0,0],tangent=[0,0,0];
 for(const [id,w] of nodes){
  pos=add(pos,mul(P0[id],w));normal=add(normal,mul(N0[id],w));
  uv=add(uv,mul(U0[id],w));
  color=add(color,mul(C0[id].length===4?C0[id]:[...C0[id],1],w));
  if(T0)tangent=add(tangent,mul(T0[id].slice(0,3),w));
 }
 normal=unit(normal);
 const f=field(pos,normal);
 const offset=clamp(f.height,-localLimit,localLimit);
 const moved=add(pos,mul(normal,offset));
 const eps=.0008,fx1=field([pos[0]+eps,pos[1],pos[2]],normal).height,
       fx0=field([pos[0]-eps,pos[1],pos[2]],normal).height,
       fz1=field([pos[0],pos[1],pos[2]+eps],normal).height,
       fz0=field([pos[0],pos[1],pos[2]-eps],normal).height;
 const gx=(fx1-fx0)/(2*eps),gz=(fz1-fz0)/(2*eps);
 let newNormal=unit([normal[0]-gx*.62,normal[1],normal[2]-gz*.62]);
 const binding=skinBinding(nodes);
 let rgb=color.slice(0,3);
 if(f.color>.001){
  rgb=mix(rgb,[.444,.259,.225],clamp(f.color*.52,0,.34));
  rgb=mix(rgb,[.330,.174,.171],clamp(f.gate*f.detail*.23,0,.20));
 }
 const id=P.length;
 P.push(moved);N.push(newNormal);C.push([...rgb,1]);UV.push(uv);
 J.push(binding.j);W.push(binding.w);
 if(T){
  const tangentProjected=sub(tangent,mul(newNormal,dot(tangent,newNormal)));
  T.push([...unit(tangentProjected),1]);
 }
 const delta=distance(pos,moved);maxDisplacement=Math.max(maxDisplacement,delta);
 return id;
};
for(const key of splitEdges){
 const records=edgeMap.get(key),first=records[0],a=first.u,c=first.v;
 const edgeLen=distance(P0[a],P0[c]);
 let altitude=Infinity;
 for(const rec of records){
  const area=len(cross(sub(P0[c],P0[a]),sub(P0[rec.opposite],P0[a])));
  altitude=Math.min(altitude,area/(edgeLen||1));
 }
 minAltitude=Math.min(minAltitude,altitude);
 const limit=Math.min(.0035,Math.max(0,altitude*.22));
 if(limit<.00028)skinnyEdgeLimits++;
 for(let step=1;step<=2;step++){
  const t=step/3;
  const id=addVertex([[a,1-t],[c,t]],unit(add(N0[a],N0[c])),limit);
  edgeIds.set(key+':'+step,id);edgeStart.set(key,a);edgeMidpoints++;
 }
}
function getEdgePoints(u,v){
 const k=edgeKey(u,v);
 if(!edgeStart.has(k))return [];
 const forward=u===edgeStart.get(k);
 return [1,2].map(step=>edgeIds.get(k+':'+(forward?step:3-step)));
}
const boundaries=new Array(faceCount);
for(let f=0;f<faceCount;f++){
 const [a,c,d]=faces[f].ids;
 const boundary=[a,...getEdgePoints(a,c),c,...getEdgePoints(c,d),d,...getEdgePoints(d,a)];
 boundaries[f]=boundary;
 if(boundary.length===3)continue;
 const area=faces[f].area2;
 const altA=area/(distance(P0[c],P0[d])||1),
       altB=area/(distance(P0[d],P0[a])||1),
       altC=area/(distance(P0[a],P0[c])||1);
 const localAltitude=Math.min(altA,altB,altC);
 const limit=Math.min(.0035,Math.max(0,localAltitude*.22));
 if(limit<.00028)skinnyCenterLimits++;
 const id=addVertex([[a,1/3],[c,1/3],[d,1/3]],unit(add(add(N0[a],N0[c]),N0[d])),limit);
 centerIds.set(f,id);faceCenters++;
}
const outIndices=[];
let affectedFaces=0,split1=0,split2=0,split3=0,outputTriangles=0;
const touched=new Set();
for(let f=0;f<faceCount;f++){
 const boundary=boundaries[f];
 if(boundary.length===3){outIndices.push(...faces[f].ids);outputTriangles++;continue;}
 affectedFaces++;
 const splitCount=(boundary.length-3)/2;
 if(splitCount===1)split1++;else if(splitCount===2)split2++;else split3++;
 const center=centerIds.get(f);
 touched.add(center);
 for(const id of boundary)touched.add(id);
 for(let k=0;k<boundary.length;k++){
  outIndices.push(center,boundary[k],boundary[(k+1)%boundary.length]);
  outputTriangles++;
 }
}
// Recompute normals only in the refined patch and its immediate one-ring.
// The source body outside this local patch keeps its original tangent frame.
const sums=new Map(),seedVertices=new Set(touched);
for(let i=0;i<outIndices.length;i+=3){
 const a=outIndices[i],c=outIndices[i+1],d=outIndices[i+2];
 if(!seedVertices.has(a)&&!seedVertices.has(c)&&!seedVertices.has(d))continue;
 const fn=cross(sub(P[c],P[a]),sub(P[d],P[a]));
 for(const id of [a,c,d]){
  if(!sums.has(id))sums.set(id,[0,0,0]);
  sums.set(id,add(sums.get(id),fn));
  touched.add(id);
 }
}
let normalUpdates=0,tangentUpdates=0;
for(const id of touched){
 const accumulated=unit(sums.get(id)||N[id]);
 const baseNormal=N[id];
 // Small skinny triangles have unstable area-weighted normals; use the source
 // field instead of forcing their face normal all the way into the vertex.
 let next=unit(mix(baseNormal,accumulated,id<P0.length?.34:.58));
 if(dot(next,baseNormal)<0)next=mul(next,-1);
 N[id]=next;normalUpdates++;
 if(T){
  const old=T[id],projected=sub(old.slice(0,3),mul(next,dot(old.slice(0,3),next)));
  T[id]=[...unit(projected),old[3]];tangentUpdates++;
 }
}
if(outIndices.length!==outputTriangles*3)throw Error('Index construction mismatch');
if(outputTriangles<faceCount+selectedFaces*3)throw Error('Insufficient local topology refinement');
const originalTriangles=I0.length/3;
const p=prim.attributes;
p.POSITION=b.addAccessor(P,'VEC3',5126,34962);
p.NORMAL=b.addAccessor(N,'VEC3',5126,34962);
p.COLOR_0=b.addAccessor(C,'VEC4',5126,34962);
p.TEXCOORD_0=b.addAccessor(UV,'VEC2',5126,34962);
p.JOINTS_0=b.addAccessor(J,'VEC4',5123,34962);
p.WEIGHTS_0=b.addAccessor(W,'VEC4',5126,34962);
if(T)p.TANGENT=b.addAccessor(T,'VEC4',5126,34962);
prim.indices=b.addAccessor(outIndices,'SCALAR',5125,34963);
prim.extras={...(prim.extras||{}),v57LocalConformingTessellation:true,
 sourcePrimitive:5,sourceTriangles:originalTriangles,selectedFaces,
 addedVertices:P.length-P0.length};
g.asset.generator='R36HW F11 V57 local conforming geometric detail';
g.extras={...(g.extras||{}),V57:{sourceSHA256:q.sha,source:'V48 compact continuous skin',
 method:'selected broad face edge-split + centroid fan + local geometric contour relief',
 bodyPrimitive:5,addedPrimitives:0,joints:63,originalBodyGapPreserved:true}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=b.save(output);
const report={version:'V57',sourceSHA256:q.sha,rawOutputSHA256:saved.sha,rawOutputBytes:saved.bytes,
 originalVertices:P0.length,outputVertices:P.length,addedVertices:P.length-P0.length,
 originalTriangles,outputTriangles,addedTriangles:outputTriangles-originalTriangles,
 selectedBroadFaces:selectedFaces,largeCandidates,affectedFaces,split1,split2,split3,
 sharedEdgesSplit:splitEdges.size,edgeMidpoints,faceCenters,normalUpdates,tangentUpdates,
 skinnyEdgeLimits,skinnyCenterLimits,faceSafeAltitudeFactor:.22,
 maxGeometricDisplacementMeters:maxDisplacement,minLocalAltitudeMeters:minAltitude,
 preservedRigJoints:g.skins[0].joints.length,originalPrimitiveCount:mesh.primitives.length,
 addedPrimitives:0,originalOpeningBridged:false,baseOriginalVerticesUnmoved:true,
 notes:['Only broad frontal pelvic and inner-thigh transition faces are refined',
 'All shared marked edges split on both sides to avoid T-junctions',
 'New skin weights are interpolated by joint ID and normalized',
 'No alpha overlay; the new relief is actual skinned geometry',
 'S2 native animated render remains separate']};
const rp=path.resolve(path.dirname(output),'../reports/sculpt.json');
fs.mkdirSync(path.dirname(rp),{recursive:true});fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
