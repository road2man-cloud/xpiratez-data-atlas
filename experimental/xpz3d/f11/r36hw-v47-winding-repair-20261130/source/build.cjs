#!/usr/bin/env node
'use strict';
// V47: repair face winding on the real V46 skinned mesh.
// Geometric-edge adjacency crosses UV duplicate vertices, orientation is solved
// per connected surface component, then normals/tangents are rebuilt.
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('node build.cjs V46.glb V47.glb');
const Q=load(input),b=new Builder(Q),g=b.g,prim=g.meshes?.[0]?.primitives?.[5];
if(!prim||g.skins?.[0]?.joints?.length!==63)throw Error('Expected F11 V46 63-joint GLB');
const src=extract(Q,0,5);
if(src.positions.length<200000||src.indices.length<400000)throw Error('Unexpected V46 topology');
const P=src.positions,N0=src.normals,C=src.colors,U=src.uvs,J=src.joints,W=src.weights;
const T=prim.attributes.TANGENT==null?null:values(Q,prim.attributes.TANGENT);
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
const sub=(a,c)=>a.map((v,i)=>v-c[i]),add=(a,c)=>a.map((v,i)=>v+c[i]);
const dot=(a,c)=>a.reduce((s,v,i)=>s+v*c[i],0),len=v=>Math.hypot(...v);
const mul=(v,s)=>v.map(x=>x*s),unit=v=>mul(v,1/(len(v)||1));
const posKey=p=>p.map(x=>Math.round(x*1e6)).join(',');
const vertexKeys=P.map(posKey),edgeKey=(a,c)=>a<c?a+'|'+c:c+'|'+a;
const faceCount=src.indices.length/3,faces=new Array(faceCount),edgeMap=new Map();
let degenerateRemoved=0;
const threshold=1e-11;
for(let f=0;f<faceCount;f++){
 const ids=src.indices.slice(f*3,f*3+3);
 const [a,c,d]=ids,ka=vertexKeys[a],kc=vertexKeys[c],kd=vertexKeys[d];
 const n=cross(sub(P[c],P[a]),sub(P[d],P[a])),area2=len(n);
 if(a===c||c===d||d===a||ka===kc||kc===kd||kd===ka||area2<=threshold){
  faces[f]=null;degenerateRemoved++;continue;
 }
 const normal=unit(n),average=unit(add(add(N0[a],N0[c]),N0[d]));
 faces[f]={ids,normal,area2,average,flip:undefined,component:-1};
 for(const [u,v,ku,kv] of [[a,c,ka,kc],[c,d,kc,kd],[d,a,kd,ka]]){
  const key=edgeKey(ku,kv);
  if(!edgeMap.has(key))edgeMap.set(key,[]);
  edgeMap.get(key).push({face:f,dir:ku<kv?1:-1});
 }
}
const graph=Array.from({length:faceCount},()=>[]);
let manifoldEdges=0,boundaryEdges=0,nonManifoldEdges=0;
for(const records of edgeMap.values()){
 if(records.length===1){boundaryEdges++;continue;}
 if(records.length!==2){nonManifoldEdges++;continue;}
 manifoldEdges++;
 const [a,c]=records,parity=a.dir===c.dir?1:0;
 graph[a.face].push([c.face,parity]);graph[c.face].push([a.face,parity]);
}
let componentCount=0,conflicts=0,flippedFaces=0,componentStats=[];
for(let seed=0;seed<faceCount;seed++){
 if(!faces[seed]||faces[seed].flip!==undefined)continue;
 const stack=[seed],component=[];faces[seed].flip=0;
 while(stack.length){
  const f=stack.pop();component.push(f);
  for(const [neighbor,parity] of graph[f]){
   if(!faces[neighbor])continue;
   const expected=faces[f].flip^parity;
   if(faces[neighbor].flip===undefined){faces[neighbor].flip=expected;stack.push(neighbor);}
   else if(faces[neighbor].flip!==expected)conflicts++;
  }
 }
 let score=0,area=0;
 for(const f of component){
  const face=faces[f],sign=face.flip?-1:1;
  score+=dot(mul(face.normal,sign),face.average)*face.area2;
  area+=face.area2;
 }
 const invert=score<0;
 if(invert)for(const f of component)faces[f].flip^=1;
 let flipped=0;
 for(const f of component)if(faces[f].flip){flipped++;flippedFaces++;}
 componentStats.push({id:componentCount,faces:component.length,flipped,globalInvert:invert,normalScore:score/Math.max(area,1e-20)});
 for(const f of component)faces[f].component=componentCount;
 componentCount++;
}
// Build oriented triangles and accumulate normals by vertex index.
const I=[],faceNormals=[],faceAreas=[];
const normalSums=P.map(()=>[0,0,0]);
let minAlignmentBefore=1;
for(let f=0;f<faceCount;f++){
 const face=faces[f];if(!face)continue;
 let ids=face.ids.slice();if(face.flip)[ids[1],ids[2]]=[ids[2],ids[1]];
 const [a,c,d]=ids,n=cross(sub(P[c],P[a]),sub(P[d],P[a])),area2=len(n);
 const avg=unit(add(add(N0[a],N0[c]),N0[d]));
 minAlignmentBefore=Math.min(minAlignmentBefore,dot(unit(n),avg));
 I.push(...ids);faceNormals.push(unit(n));faceAreas.push(area2);
 for(const id of ids)normalSums[id]=add(normalSums[id],n);
}
// Weld normals across duplicated UV vertices only if they face the same side.
const baseNormals=normalSums.map(unit),clusters=new Map(),clusterFor=new Array(P.length);
for(let i=0;i<P.length;i++){
 const k=vertexKeys[i];if(!clusters.has(k))clusters.set(k,[]);
 const list=clusters.get(k),n=baseNormals[i];
 let best=-1,bestDot=.55;
 for(let j=0;j<list.length;j++){
  const score=dot(n,unit(list[j].sum));
  if(score>bestDot){bestDot=score;best=j;}
 }
 if(best<0){list.push({sum:n.slice(),ids:[i]});clusterFor[i]=list.length-1;}
 else{list[best].sum=add(list[best].sum,n);list[best].ids.push(i);clusterFor[i]=best;}
}
const N=baseNormals.map((n,i)=>{
 const c=clusters.get(vertexKeys[i])[clusterFor[i]];
 return unit(c.sum);
});
let minAlignmentAfter=1;
for(let f=0;f<I.length/3;f++){
 const [a,c,d]=I.slice(f*3,f*3+3),face=faceNormals[f];
 const avg=unit(add(add(N[a],N[c]),N[d]));
 minAlignmentAfter=Math.min(minAlignmentAfter,dot(face,avg));
}
let maxTangentCorrection=0;
if(T)for(let i=0;i<T.length;i++){
 const old=T[i],v=sub(old.slice(0,3),mul(N[i],dot(old.slice(0,3),N[i])));
 const next=unit(v);
 maxTangentCorrection=Math.max(maxTangentCorrection,len(sub(next,old.slice(0,3))));
 T[i]=[...next,old[3]];
}
const p=prim.attributes;
p.POSITION=b.addAccessor(P,'VEC3',5126,34962);
p.NORMAL=b.addAccessor(N,'VEC3',5126,34962);
if(C)p.COLOR_0=b.addAccessor(C,'VEC4',5126,34962);
p.TEXCOORD_0=b.addAccessor(U,'VEC2',5126,34962);
p.JOINTS_0=b.addAccessor(J,'VEC4',5123,34962);
p.WEIGHTS_0=b.addAccessor(W,'VEC4',5126,34962);
if(T)p.TANGENT=b.addAccessor(T,'VEC4',5126,34962);
prim.indices=b.addAccessor(I,'SCALAR',5125,34963);
prim.extras={...(prim.extras||{}),v47WindingRepair:true,v47DegenerateRemoved:degenerateRemoved};
g.asset.generator='R36HW F11 V47 geometric edge winding repair';
g.extras={...(g.extras||{}),V47:{sourceV46:Q.sha,method:'geometric-position edge adjacency + connected-component winding parity',
 components:componentCount,addedPrimitives:0,rigJoints:63}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=b.save(output);
const report={version:'V47',sourceV46SHA256:Q.sha,outputSHA256:saved.sha,outputBytes:saved.bytes,
 vertices:P.length,trianglesBefore:faceCount,trianglesAfter:I.length/3,degenerateFacesRemoved:degenerateRemoved,
 manifoldEdges,boundaryEdges,nonManifoldEdges,orientationConflicts:conflicts,connectedFaceComponents:componentCount,
 facesFlipped:flippedFaces,minFaceNormalAgreementBefore:minAlignmentBefore,minFaceNormalAgreementAfter:minAlignmentAfter,
 maxTangentCorrection,rigJoints:g.skins[0].joints.length,addedPrimitives:0,
 notes:['Winding corrected across exactly-two-face geometric edges, including UV seam duplicates',
 'Non-manifold edges are not forcibly paired; reported separately',
 'S2 native renderer and animated pose not run']};
const reportPath=path.resolve(path.dirname(output),'../reports/build.json');
fs.mkdirSync(path.dirname(reportPath),{recursive:true});
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
