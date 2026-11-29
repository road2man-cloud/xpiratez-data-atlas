#!/usr/bin/env node
'use strict';
/**
 * V61: ≤2100 triangles for the whole F11 character, not just body primitive.
 * Simplifies actual V60 skinned geometry; inserts attached, indexed anatomical
 * surface patches before packing. Does not create disconnected anatomy meshes.
 * Geometry is non-sexual anatomy for the original 320x200 game sprite.
 */
const fs = require('node:fs'), path = require('node:path');
const {load,values,extract,Builder} = require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output] = process.argv.slice(2);
if(!input||!output)throw Error('usage: node build.cjs V60.glb V61_RAW.glb');
const source=load(input),g=source.g;
if(g.skins?.[0]?.joints?.length!==63 || g.meshes?.[0]?.primitives?.length!==6)throw Error('Expected published 63-joint F11 with six primitives');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1));
const lerp=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
let S;
const builder=new Builder(source);
const results=[];
function interpolated(vertexArray,ids,w){
 const n=vertexArray[0].length,acc=Array(n).fill(0);
 for(let j=0;j<ids.length;j++)for(let k=0;k<n;k++)acc[k]+=vertexArray[ids[j]][k]*w[j];
 return acc;
}
function reducedSkin(joints,weights,ids,w){
 const scores=new Map();
 for(let k=0;k<ids.length;k++)for(let c=0;c<4;c++){
  const j=joints[ids[k]][c],v=weights[ids[k]][c]*w[k];
  scores.set(j,(scores.get(j)||0)+v);
 }
 const sorted=[...scores].sort((a,b)=>b[1]-a[1]).slice(0,4);
 while(sorted.length<4)sorted.push([0,0]);
 const sum=sorted.reduce((a,b)=>a+b[1],0)||1;
 return {j:sorted.map(x=>x[0]),w:sorted.map(x=>x[1]/sum)};
}
function bary2D(a,b,c,x,z){
 const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
 if(Math.abs(d)<1e-10)return null;
 const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d;
 const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;
 return [u,v,1-u-v];
}
function meshNormals(m){
 const sums=Array.from({length:m.P.length},()=>[0,0,0]);
 for(let k=0;k<m.I.length;k+=3){
  const [a,b,c]=m.I.slice(k,k+3),face=cross(sub(m.P[b],m.P[a]),sub(m.P[c],m.P[a]));
  if(len(face)<1e-12)continue;
  for(const id of [a,b,c])sums[id]=add(sums[id],face);
 }
 m.N=sums.map((n,i)=>{
  const prior=m.N[i];
  if(len(n)<1e-9)return unit(prior);
  const actual=unit(n);
  return dot(actual,prior)<-.25?mul(actual,-1):actual;
 });
}
function addAttachedPatch(m,name,x,z){
 // Pick the nearest frontmost triangle at this projected body location.
 // Search the *current* indexed mesh so repeated refinements cannot overwrite.
 let best=-1,bestScore=Infinity,chosen=[1/3,1/3,1/3];
 for(let f=0;f<m.I.length;f+=3){
  const ids=m.I.slice(f,f+3),p=ids.map(i=>m.P[i]);
  let bc=bary2D(p[0],p[1],p[2],x,z);
  if(!bc)continue;
  const min=Math.min(...bc),inside=min>=-1e-5;
  const cy=bc.reduce((a,w,i)=>a+w*p[i][1],0);
  const center=[x,z];
  const centroid=p.reduce((a,v)=>[a[0]+v[0]/3,a[1]+v[2]/3],[0,0]);
  const distance=(centroid[0]-center[0])**2+(centroid[1]-center[1])**2;
  // Front is -Y in the original F11/S2 convention.
  // Strongly prefer faces that contain the anchor in x/z.
  const score=(inside?0:.40+Math.max(0,-min)*10)+distance*5+Math.max(0,cy+.18)*.4+cy*.2;
  if(score<bestScore){bestScore=score;best=f;chosen=bc;}
 }
 if(best<0)throw Error('No body face for attached feature '+name);
 const ids=m.I.slice(best,best+3);
 let b=chosen.map(w=>clamp(w,.12,.76));const bs=b.reduce((a,v)=>a+v,0);b=b.map(v=>v/bs);
 const at=interpolated(m.P,ids,b);
 // Interpolate all patch attributes along the original face, including skin.
 const newVertex=(weights,front,shade)=>{
  const p=interpolated(m.P,ids,weights),n=interpolated(m.N,ids,weights);
  p[1]-=front;
  const color=interpolated(m.C,ids,weights);
  const tinted=lerp(color,shade.target,shade.factor);
  const sk=reducedSkin(m.J,m.W,ids,weights);
  const id=m.P.length;
  m.P.push(p);m.N.push(unit(n));m.U.push(interpolated(m.U,ids,weights));
  m.C.push(tinted);m.J.push(sk.j);m.W.push(sk.w);
  return id;
 };
 const colorKind=name.startsWith('nipple')?
   {target:[.56,.30,.30,1]}:{target:[.57,.32,.36,1]};
 const ring=(scale,front,tint)=>{
  const out=[];
  for(let i=0;i<3;i++){
   const bc=Array(3).fill(0).map((_,j)=>b[j]*(1-scale)+(i===j?scale:0));
   out.push(newVertex(bc,front,{target:colorKind.target,factor:tint}));
  }
  return out;
 };
 const outer=ids,ringA=ring(name.startsWith('nipple')?.55:.61,.0005,.11);
 const ringB=ring(name.startsWith('nipple')?.22:.26,name.startsWith('nipple')?.003:.004,.29);
 const center=newVertex(b,name.startsWith('nipple')?.010:.008,{target:colorKind.target,factor:.49});
 const triangles=[];
 const stitch=(a,c)=>{for(let i=0;i<3;i++){
  const j=(i+1)%3;
  triangles.push(a[i],a[j],c[j],a[i],c[j],c[i]);
 }};
 stitch(outer,ringA);stitch(ringA,ringB);
 for(let i=0;i<3;i++)triangles.push(ringB[i],ringB[(i+1)%3],center);
 // Replace exactly one old triangle. Boundary edges remain unchanged:
 // new patch is topologically attached, not a floating overlay.
 m.I.splice(best,3,...triangles);
 return {name,anchorXZ:[x,z],faceIndex:best/3,basePoint:at,centerPoint:m.P[center],
         newVertices:7,addedTriangles:14,attachedToOriginalFace:true};
}
function compactFromOriginal(mesh,slimIndices){
 const used=new Map(),out={P:[],N:[],U:[],C:[],J:[],W:[],I:[]};
 for(const old of slimIndices){
  if(!used.has(old)){
   used.set(old,out.P.length);
   for(const [k,sourceArray] of [['P',mesh.P],['N',mesh.N],['U',mesh.U],['C',mesh.C],['J',mesh.J],['W',mesh.W]])
    out[k].push(sourceArray[old].slice());
  }
  out.I.push(used.get(old));
 }
 return out;
}
function typedPositions(rows){
 const a=new Float32Array(rows.length*3);let at=0;
 for(const p of rows)for(let k=0;k<3;k++)a[at++]=p[k];
 return a;
}
async function simplifyOne(pi){
 const src=extract(source,0,pi),originalFaces=src.indices.length/3;
 const rawPositions=src.positions;
 const prim=g.meshes[0].primitives[pi];
 const sourceJ=src.joints,sourceW=src.weights;
 const mesh={P:[],N:[],U:[],C:[],J:[],W:[],I:[]};
 // Weld only exact/near-identical surface positions. This removes UV seam
 // constraints before the severe 99.6% triangle reduction.
 const map=new Map(),oldToNew=new Uint32Array(rawPositions.length);
 for(let i=0;i<rawPositions.length;i++){
  const p=rawPositions[i];
  const key=p.map(v=>Math.round(v*1e6)).join(':');
  let id=map.get(key);
  if(id==null){
   id=mesh.P.length;map.set(key,id);
   mesh.P.push(p.slice());mesh.N.push(src.normals[i].slice());
   mesh.U.push(src.uvs[i].slice());
   mesh.C.push(src.colors?src.colors[i].slice():[.74,.62,.51,1]);
   mesh.J.push(sourceJ[i].slice());
   mesh.W.push(sourceW[i].slice());
  }
  oldToNew[i]=id;
 }
 for(let f=0;f<src.indices.length;f+=3){
  const a=oldToNew[src.indices[f]],b=oldToNew[src.indices[f+1]],c=oldToNew[src.indices[f+2]];
  if(a===b||b===c||c===a)continue;
  mesh.I.push(a,b,c);
 }
 const target=pi===5?1740:Math.max(2,Math.min(originalFaces,Math.floor(originalFaces*.20)));
 const inputIndices=Uint32Array.from(mesh.I);
 const positions=typedPositions(mesh.P);
 let [simplified,error]=S.simplify(inputIndices,positions,3,target*3,1,['Permissive','Regularize']);
 let mode='topology-preserving-permissive';
 if(simplified.length>target*3){
  [simplified,error]=S.simplifySloppy(inputIndices,positions,3,null,target*3,1);
  mode='sloppy-fallback';
 }
 if(simplified.length>target*3)throw Error('Mesh simplification cannot meet polygon budget at primitive '+pi+': '+simplified.length/3+' > '+target);
 let out=compactFromOriginal(mesh,simplified);
 let features=[];
 if(pi===5){
  // Anchor coordinates in meters from source bind pose (S2 +Z up, -Y forward).
  // Reserve exactly 70 triangles for five integrated surface features.
  const points=[['nipple-left',-.105,1.350],['nipple-right',.105,1.350],
                ['labia-left',-.014,.851],['labia-right',.014,.851],
                ['vulvar-center',0,.868]];
  for(const [n,x,z] of points)features.push(addAttachedPatch(out,n,x,z));
 }
 meshNormals(out);
 return {out,summary:{primitive:pi,originalTriangles:originalFaces,
   weldedTriangles:mesh.I.length/3,triangles:out.I.length/3,
   vertices:out.P.length,method:mode,error,features}};
}
async function main(){
 S=(await import('meshoptimizer')).MeshoptSimplifier;
 await S.ready;
 for(let pi=0;pi<g.meshes[0].primitives.length;pi++){
  const {out:m,summary}=await simplifyOne(pi);
  const p=builder.g.meshes[0].primitives[pi];
  p.indices=builder.addAccessor(m.I,'SCALAR',m.P.length>65535?5125:5123,34963);
  p.attributes.POSITION=builder.addAccessor(m.P,'VEC3',5126,34962);
  p.attributes.NORMAL=builder.addAccessor(m.N,'VEC3',5126,34962);
  p.attributes.TEXCOORD_0=builder.addAccessor(m.U,'VEC2',5126,34962);
  p.attributes.COLOR_0=builder.addAccessor(m.C,'VEC4',5126,34962);
  p.attributes.JOINTS_0=builder.addAccessor(m.J,'VEC4',5123,34962);
  p.attributes.WEIGHTS_0=builder.addAccessor(m.W,'VEC4',5126,34962);
  delete p.attributes.TANGENT;
  if(p.targets?.length)throw Error('Morph targets not supported in V61 mesh reconstruction');
  p.extras={...(p.extras||{}),v61Sprite2100:true};
  results.push(summary);
 }
 const triangles=results.reduce((s,x)=>s+x.triangles,0);
 if(triangles>2100||triangles<1000)throw Error('Whole-character 2100 triangle budget failed: '+triangles);
 const attachedFeatures=results.flatMap(x=>x.features);
 if(attachedFeatures.length!==5||attachedFeatures.some(x=>!x.attachedToOriginalFace))throw Error('Anatomical integration incomplete');
 builder.g.asset.generator='XPZ3D F11 V61 2100 triangle sprite/anatomy model';
 builder.g.extras={...(builder.g.extras||{}),V61:{
  sourceSHA256:source.sha,triangles,polygonRule:'All six triangle primitives combined <= 2100',
  rigJoints:63,bodyPrimitive:5,integratedAnatomy:['two nipple patches','bilateral vulvar labial relief','central vulvar relief'],
  limitations:'Bind-pose only; requires side-by-side source sprite and S2 animation inspection'}};
 fs.mkdirSync(path.dirname(output),{recursive:true});
 const saved=builder.save(output);
 const report={version:'V61',sourceV60SHA256:source.sha,rawOutputSHA256:saved.sha,
  rawBytes:saved.bytes,wholeCharacterTriangles:triangles,triangleLimit:2100,
  wholeCharacterVertices:results.reduce((s,x)=>s+x.vertices,0),rigJoints:63,
  anatomicalPatches:attachedFeatures,primitives:results,
  limitations:['2D source sprite does not specify hidden geometry; proportions require visual comparison',
   'Direct GLB raster renders are not the native S2 renderer',
   'The five localized anatomical surface patches are topologically attached, not separate objects',
   'Full 63-joint deformation must be tested in the game']};
 const reportPath=path.resolve(path.dirname(output),'../reports/sculpt.json');
 fs.mkdirSync(path.dirname(reportPath),{recursive:true});
 fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({wholeCharacterTriangles:triangles,features:attachedFeatures.map(f=>f.name),rigJoints:63,rawSHA256:saved.sha}));
}
main().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
