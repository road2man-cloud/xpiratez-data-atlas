#!/usr/bin/env node
'use strict';
/* V65: real sprite-driven F11 bind pose, actual skinned GLB.
 * Preserve all 2098 triangles, 63 joints, all topology and UVs.
 * Update rig LOCAL rotations, inverse bind matrices and corresponding
 * skinned vertex rest coordinates for a consistent A-pose.
 */
const fs=require('node:fs'),path=require('node:path');
const {load,values,extract,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,profilePath,output]=process.argv.slice(2);
if(!input||!profilePath||!output)throw Error('node build.cjs V64.glb sprite_profile.json V65_RAW.glb');
const src=load(input),g=src.g,profile=JSON.parse(fs.readFileSync(profilePath,'utf8'));
if(g.skins?.[0]?.joints?.length!==63||g.meshes?.[0]?.primitives?.length!==6)
 throw Error('Expected six-primitive F11 with 63 bones');
if(profile.rows?.length<20||profile.sha256!=='6b7efbd519abb09503ce4817a39ea7f02366e5acfc16717bcf15aba49e40f99e')
 throw Error('Wrong or incomplete original sprite profile');
const faces=()=>g.meshes.reduce((sum,mesh)=>sum+mesh.primitives.reduce((s,p)=>s+g.accessors[p.indices].count/3,0),0);
if(faces()!==2098)throw Error('V65 expects actual V64 2098-triangle topology');
const nodes=g.nodes,parent=new Array(nodes.length).fill(-1);
nodes.forEach((n,i)=>(n.children||[]).forEach(j=>parent[j]=i));
const idByName=new Map(nodes.map((n,i)=>[n.name,i]));
const must=['R_UArm','L_UArm','R_Thigh','L_Thigh'];
for(const name of must)if(!idByName.has(name))throw Error('Missing F11 rig '+name);
const eps=1e-10,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mul4=(a,b)=>{let out=new Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)
 for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];return out;};
const identity=()=>[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const qmul=(a,b)=>[
 a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
 a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
 a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
 a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
function rotationY(degrees){const a=degrees*Math.PI/360;return [0,Math.sin(a),0,Math.cos(a)];}
function localMat(node,rotation){
 const [x,y,z,w]=rotation||node.rotation||[0,0,0,1];
 const t=node.translation||[0,0,0],s=node.scale||[1,1,1];
 const xx=x*x,yy=y*y,zz=z*z,xy=x*y,xz=x*z,yz=y*z,wx=w*x,wy=w*y,wz=w*z;
 return [(1-2*(yy+zz))*s[0],2*(xy+wz)*s[0],2*(xz-wy)*s[0],0,
  2*(xy-wz)*s[1],(1-2*(xx+zz))*s[1],2*(yz+wx)*s[1],0,
  2*(xz+wy)*s[2],2*(yz-wx)*s[2],(1-2*(xx+yy))*s[2],0,t[0],t[1],t[2],1];
}
function invRigid(a){
 // World nodes are rigid transformations (no skinned joint scale).
 const out=identity();for(let c=0;c<3;c++)for(let r=0;r<3;r++)out[c*4+r]=a[r*4+c];
 for(let r=0;r<3;r++)out[12+r]=-(out[r]*a[12]+out[4+r]*a[13]+out[8+r]*a[14]);
 return out;
}
function apply(a,v,point=true){const w=point?1:0;return [
 a[0]*v[0]+a[4]*v[1]+a[8]*v[2]+a[12]*w,
 a[1]*v[0]+a[5]*v[1]+a[9]*v[2]+a[13]*w,
 a[2]*v[0]+a[6]*v[1]+a[10]*v[2]+a[14]*w];}
const unit=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);};
function worlds(changes){
 const mats=new Array(nodes.length);
 const visit=id=>{
  if(mats[id])return mats[id];
  const node=nodes[id],name=node.name;
  const rot=changes.has(name)?qmul(node.rotation||[0,0,0,1],rotationY(changes.get(name))):null;
  const here=localMat(node,rot),p=parent[id];
  return mats[id]=p<0?here:mul4(visit(p),here);
 };
 for(let i=0;i<nodes.length;i++)visit(i);
 return mats;
}
const oldWorld=worlds(new Map());
for(const name of must){
 const n=nodes[idByName.get(name)];
 if(n.scale&&n.scale.some(v=>Math.abs(v-1)>1e-7))
  throw Error('Non-rigid limb scale is not supported: '+name);
}
const sk=g.skins[0],oldIbm=values(src,sk.inverseBindMatrices);
if(oldIbm.length!==63)throw Error('Invalid source inverse bind matrices');
const joints=sk.joints,oldInverse=joints.map(id=>invRigid(oldWorld[id]));
const meshes=[];
for(let m=0;m<g.meshes.length;m++)for(let p=0;p<g.meshes[m].primitives.length;p++){
 const x=extract(src,m,p);
 meshes.push({m,p,source:x});
}
function reconstruct(angles,write=false){
 const changes=new Map([
 ['R_UArm',-angles.arm],['L_UArm',angles.arm],
 ['R_Thigh',angles.leg],['L_Thigh',-angles.leg]]);
 const world=worlds(changes);
 const delta=joints.map((id,j)=>mul4(world[id],oldInverse[j]));
 const modified=meshes.map(item=>{
  const s=item.source,P=[],N=[];
  for(let i=0;i<s.positions.length;i++){
   const p=s.positions[i],n=s.normals[i],j=s.joints[i],w=s.weights[i];
   let point=[0,0,0],normal=[0,0,0],total=0;
   for(let k=0;k<4;k++){
    const weight=w[k];if(weight<=0)continue;
    const id=j[k],a=delta[id];if(!a)throw Error('Joint index out of bounds '+id);
    const next=apply(a,p,true),nn=apply(a,n,false);
    for(let d=0;d<3;d++){point[d]+=weight*next[d];normal[d]+=weight*nn[d];}
    total+=weight;
   }
   if(total<.5)throw Error('Invalid skin weights on mesh '+item.m+'/'+item.p+'/'+i);
   P.push(point.map(x=>x/total));N.push(unit(normal));
  }
  return {...item,P,N};
 });
 const full=modified.flatMap(item=>item.P);
 return {changes,world,delta,modified,full};
}
function alignment(full){
 // Orthographic front: glTF bind pose uses +Z up, -Y facing.
 const centerX=profile.imageCenterX;
 const pxPerM=(profile.imageBottomY-profile.imageTopY)/
 (profile.worldReferenceTopZ-profile.worldReferenceBottomZ);
 const sample=new Map();
 for(const [y,left,right] of profile.rows)sample.set(y,{left,right,minimum:Infinity,maximum:-Infinity,count:0});
 for(const p of full){
  const x=centerX+p[0]*pxPerM;
  const y=profile.imageTopY+(profile.worldReferenceTopZ-p[2])*pxPerM;
  for(const [row,ref] of sample){
   if(Math.abs(row-y)>2.35)continue;
   ref.minimum=Math.min(ref.minimum,x);ref.maximum=Math.max(ref.maximum,x);ref.count++;
  }
 }
 let loss=0,n=0,arms=0,legs=0;
 for(const [row,ref] of sample){
  if(ref.count<3)continue;
  const important=(row>=64&&row<=96)?1.8:(row>=108&&row<=144)?1.55:0.65;
  const error=Math.abs(ref.minimum-ref.left)+Math.abs(ref.maximum-ref.right);
  loss+=important*error;n+=important*2;
  if(row>=64&&row<=96)arms+=error;
  if(row>=108&&row<=144)legs+=error;
 }
 return {meanAbsoluteSilhouetteErrorPx:n?loss/n:Infinity,
  sampledWeightedEndpoints:n,armErrorSumPx:arms,legErrorSumPx:legs};
}
const baseline=alignment(meshes.flatMap(m=>m.source.positions));
const trials=[];
for(const arm of [38,44,50,56,62])for(const leg of [8,12,16,20]){
 const sample=reconstruct({arm,leg});
 const fit=alignment(sample.full);
 trials.push({arm,leg,...fit});
}
trials.sort((a,b)=>a.meanAbsoluteSilhouetteErrorPx-b.meanAbsoluteSilhouetteErrorPx);
const best=trials[0];
if(!Number.isFinite(best.meanAbsoluteSilhouetteErrorPx))throw Error('No comparable silhouette samples');
const updated=reconstruct(best);
const builder=new Builder(src);
const finalDocs=builder.g;
for(const [name,degree] of updated.changes){
 const node=finalDocs.nodes[idByName.get(name)];
 node.rotation=qmul(node.rotation||[0,0,0,1],rotationY(degree));
}
for(const item of updated.modified){
 const primitive=finalDocs.meshes[item.m].primitives[item.p];
 primitive.attributes.POSITION=builder.addAccessor(item.P,'VEC3',5126,34962);
 primitive.attributes.NORMAL=builder.addAccessor(item.N,'VEC3',5126,34962);
 if(primitive.attributes.TANGENT!==undefined)delete primitive.attributes.TANGENT;
}
const newIbm=joints.map((id,j)=>mul4(invRigid(updated.world[id]),mul4(oldWorld[id],oldIbm[j])));
finalDocs.skins[0].inverseBindMatrices=builder.addAccessor(newIbm,'MAT4',5126);
finalDocs.asset.generator='F11 V65 sprite-derived skinned A-pose, rig rebased';
finalDocs.extras={...(finalDocs.extras||{}),V65:{
  sourceV64SHA256:src.sha,
  spriteSHA256:profile.sha256,
  chosenArmDegrees:best.arm,chosenLegDegrees:best.leg,
  totalTriangles:2098,joints:63,
  matchingAlgorithm:'front orthographic row-envelope weighted search',
  originalUVsAndTopologyUnchanged:true,
  allInverseBindMatricesRebased:true,
  gameEngineValidated:false
}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=builder.save(output);
const finalFit=alignment(updated.full);
const report={version:'V65',sourceV64SHA256:src.sha,sourceSpriteSHA256:profile.sha256,
 rawOutputSHA256:saved.sha,bytes:saved.bytes,originalTriangles:faces(),finalTriangles:faces(),
 jointCount:63,armDegrees:best.arm,legDegrees:best.leg,
 baselineSilhouette:baseline,generatedSilhouette:finalFit,
 candidateTrials:trials,limbJointChanges:Object.fromEntries(updated.changes),
 updatedPrimitives:meshes.length,updatedVertices:updated.full.length,
 rebasedInverseBindMatrices:newIbm.length,
 assumptions:['Orthographic front projection, estimated scale from sprite and GLB height',
 'Only four limb rotations optimized; no guarantee original in-game pose uses the bind pose',
 'S2 runtime deform and animation still require native engine test']};
const reportPath=path.resolve(path.dirname(output),'../reports/sculpt.json');
fs.mkdirSync(path.dirname(reportPath),{recursive:true});fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:'V65',armDegrees:best.arm,legDegrees:best.leg,
 baselineError:baseline.meanAbsoluteSilhouetteErrorPx,finalError:finalFit.meanAbsoluteSilhouetteErrorPx,
 triangles:faces(),joints:63,rawSHA256:saved.sha}));
