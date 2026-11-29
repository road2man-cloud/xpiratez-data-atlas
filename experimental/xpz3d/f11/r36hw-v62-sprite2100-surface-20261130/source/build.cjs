#!/usr/bin/env node
'use strict';
/**
 * V62: ≤2100 triangles for the whole F11 character, not just body primitive.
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
function closestOnProjectedTriangle(p,x,z){
 // Return closest barycentric point on the triangle in front projection,
 // including its three edges when the desired point is inside the opening.
 const bc=bary2D(p[0],p[1],p[2],x,z);
 if(bc&&Math.min(...bc)>=0)return bc;
 let best=null,d2=Infinity;
 for(const [a,b] of [[0,1],[1,2],[2,0]]){
  const vx=p[b][0]-p[a][0],vz=p[b][2]-p[a][2],den=vx*vx+vz*vz;
  if(den<1e-14)continue;
  const t=clamp(((x-p[a][0])*vx+(z-p[a][2])*vz)/den);
  const px=p[a][0]+t*vx,pz=p[a][2]+t*vz;
  const e=(px-x)**2+(pz-z)**2;
  if(e<d2){const weights=[0,0,0];weights[a]=1-t;weights[b]=t;best=weights;d2=e;}
 }
 return best;
}
function addAttachedPatch(m,name,x,z){
 const nipple=name.startsWith('nipple');
 const hood=name.startsWith('hood');
 const lower=name.includes('lower');
 const side=name.includes('left')?-1:name.includes('right')?1:0;
 // Project onto *existing skin*. Never fabricate a face over the centre opening.
 // The V61 "vulvar-center" feature drifted ~61 mm away from its requested
 // anchor because a clamped, extrapolated barycentric coordinate was accepted.
 const tolerance=nipple?.016:hood?.025:.027;
 let best=null,score=Infinity,nearest=Infinity;
 for(let f=0;f<m.I.length;f+=3){
  const ids=m.I.slice(f,f+3),pts=ids.map(i=>m.P[i]);
  const bc=closestOnProjectedTriangle(pts,x,z);
  if(!bc)continue;
  // Barycentric inset keeps the concentric patch's base triangle nondegenerate.
  const w=bc.map(t=>.085+.745*t);
  const at=interpolated(m.P,ids,w);
  const dx=at[0]-x,dz=at[2]-z,e=Math.hypot(dx,dz);
  nearest=Math.min(nearest,e);
  if(e>tolerance||Math.abs(dz)>.025||Math.abs(dx)>.023)continue;
  if(side!==0 && at[0]*side<.005)continue;
  if(at[1]>-.008 || at[1]<-.23)continue; // visible anterior skin only
  const n=unit(interpolated(m.N,ids,w));
  if(n[1]>.32)continue; // reject likely backside/inside surfaces
  const faceArea=len(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])))/2;
  if(faceArea<1e-9)continue;
  const separation=(m._anatomyAnchors||[]).reduce((d,a)=>Math.min(d,Math.hypot(at[0]-a[0],at[2]-a[2])),Infinity);
  if(separation<.013)continue;
  // Strongly favor achieved x/z position over face centroid, UV, or y.
  // Among similar candidates choose the forward-facing, less needle-like face.
  const faceScore=e*125 + Math.max(0,n[1]+.1)*.8 + at[1]*.08
    + .001/(Math.sqrt(faceArea)+.002);
  if(faceScore<score){score=faceScore;best={f,ids,w,at,faceArea,e};}
 }
 if(!best)throw Error('V62 no safe anterior skin face near '+name+
   ', anchor='+x+','+z+', nearest2D='+nearest.toFixed(5));
 const {f,ids,w,at,faceArea,e}=best;
 // Use original face's POSITION/UV/COLOR and four strongest interpolated skin
 // influences for every added vertex. Boundary indices remain unchanged.
 const newVertex=(weights,depth,tint)=>{
  const p=interpolated(m.P,ids,weights),n=interpolated(m.N,ids,weights);
  p[1]-=depth;
  const before=interpolated(m.C,ids,weights);
  const pigment=nipple?[.58,.33,.33,1]:hood?[.66,.41,.40,1]:
    lower?[.71,.47,.43,1]:[.64,.38,.38,1];
  const after=lerp(before,pigment,tint);
  const sk=reducedSkin(m.J,m.W,ids,weights);
  const id=m.P.length;
  m.P.push(p);m.N.push(unit(n));m.U.push(interpolated(m.U,ids,weights));
  m.C.push(after);m.J.push(sk.j);m.W.push(sk.w);
  return id;
 };
 const ring=(scale,front,tint)=>{
  const r=[];
  for(let i=0;i<3;i++){
   const bc=w.map((t,j)=>t*(1-scale)+(i===j?scale:0));
   r.push(newVertex(bc,front,tint));
  }
  return r;
 };
 // A restrained relief model: two breast tips; paired labial contours; two
 // superior hood halves. No artificial mound on the natural central opening.
 const tip=nipple?.0085:hood?.0035:lower?.0032:.0055;
 const outRing=ring(nipple?.54:.58,.0002,nipple?.12:.10);
 const inRing=ring(nipple?.22:.25,tip*.32,nipple?.30:.23);
 const middle=newVertex(w,tip,nipple?.52:hood?.33:lower?.22:.41);
 const out=[];
 const join=(a,b)=>{for(let i=0;i<3;i++){
  const j=(i+1)%3;
  out.push(a[i],a[j],b[j],a[i],b[j],b[i]);
 }};
 join(ids,outRing);join(outRing,inRing);
 for(let i=0;i<3;i++)out.push(inRing[i],inRing[(i+1)%3],middle);
 m.I.splice(f,3,...out);
 (m._anatomyAnchors||=([])).push([at[0],at[2]]);
 return {name,requestedAnchorXZ:[x,z],basePoint:at,tipPoint:m.P[middle],
  positionErrorMm:+(e*1000).toFixed(2),faceAreaSqm:faceArea,faceIndex:f/3,
  newVertices:7,addedTriangles:14,topologicallyAttached:true};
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
  // Reserve exactly 112 added triangles for eight symmetric, integrated skin patches.
  const points=[['nipple-left',-.105,1.350],['nipple-right',.105,1.350],
                ['hood-left',-.018,.868],['hood-right',.018,.868],
                ['labia-left-upper',-.015,.846],['labia-right-upper',.015,.846],
                ['labia-left-lower',-.018,.820],['labia-right-lower',.018,.820]];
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
  if(p.targets?.length)throw Error('Morph targets not supported in V62 mesh reconstruction');
  p.extras={...(p.extras||{}),v61Sprite2100:true};
  results.push(summary);
 }
 const triangles=results.reduce((s,x)=>s+x.triangles,0);
 if(triangles>2100||triangles<1000)throw Error('Whole-character 2100 triangle budget failed: '+triangles);
 const attachedFeatures=results.flatMap(x=>x.features);
 if(attachedFeatures.length!==8||attachedFeatures.some(x=>!x.topologicallyAttached))throw Error('Anatomical integration incomplete');
 if(attachedFeatures.some(x=>x.positionErrorMm>27))throw Error('Anatomical patch anchor drift exceeds 27 mm');
 if(attachedFeatures.some(x=>x.name.includes('center')))throw Error('Unexpected central bridge patch');
 builder.g.asset.generator='XPZ3D F11 V62 2100 triangle sprite/anatomy model';
 builder.g.extras={...(builder.g.extras||{}),V62:{
  sourceSHA256:source.sha,triangles,polygonRule:'All six triangle primitives combined <= 2100',
  rigJoints:63,bodyPrimitive:5,integratedAnatomy:['two nipple patches','paired upper/lower labial folds','bilateral hood relief, no central bridge'],
  limitations:'Bind-pose only; requires side-by-side source sprite and S2 animation inspection'}};
 fs.mkdirSync(path.dirname(output),{recursive:true});
 const saved=builder.save(output);
 const report={version:'V62',sourceV60SHA256:source.sha,referenceV61Build:'2020 triangles; rejected misplaced vulvar-center anchor',rawOutputSHA256:saved.sha,
  rawBytes:saved.bytes,wholeCharacterTriangles:triangles,triangleLimit:2100,
  wholeCharacterVertices:results.reduce((s,x)=>s+x.vertices,0),rigJoints:63,
  anatomicalPatches:attachedFeatures,primitives:results,
  limitations:['2D source sprite does not specify hidden geometry; proportions require visual comparison',
   'Direct GLB raster renders are not the native S2 renderer',
   'The eight localized anatomical surface patches are connected to preexisting triangles and do not bridge the central opening',
   'Full 63-joint deformation must be tested in the game']};
 const reportPath=path.resolve(path.dirname(output),'../reports/sculpt.json');
 fs.mkdirSync(path.dirname(reportPath),{recursive:true});
 fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({wholeCharacterTriangles:triangles,features:attachedFeatures.map(f=>f.name),rigJoints:63,rawSHA256:saved.sha}));
}
main().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
