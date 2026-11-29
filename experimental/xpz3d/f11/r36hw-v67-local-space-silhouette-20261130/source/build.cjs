#!/usr/bin/env node
'use strict';
// V67: rig/mesh coordinate repair and actual low-poly limb proportion fitting.
// All geometry changes are restricted to existing skinned character meshes.
// Reference V64 is used to avoid compounding V65/V66 world-space pose baking.
const fs=require('node:fs'),path=require('node:path');
const {load,values,extract,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,comparison,profilePath,output]=process.argv.slice(2);
if(!input||!comparison||!profilePath||!output)throw Error('node build.cjs V64.glb V66.glb sprite_profile.json V67_RAW.glb');
const src=load(input),previous=load(comparison),g=src.g,profile=JSON.parse(fs.readFileSync(profilePath,'utf8'));
if(src.sha!=='b4c3969f536ec8c2cee094a474f77ed5549b33d1afd71322d6b9e60d8886de5a')throw Error('V64 input hash mismatch');
if(previous.sha!=='caeb36147d101b22ff7ccb4ee47498070a3e6672393662903ea2da94a63b77d9')throw Error('V66 comparison hash mismatch');
if(g.skins?.[0]?.joints?.length!==63||g.meshes?.[0]?.primitives?.length!==6||g.animations?.length)throw Error('Unexpected F11 source rig');
if(profile.rows?.length!==26)throw Error('Expected archived 26-row reference profile');
const nodes=g.nodes,parent=new Array(nodes.length).fill(-1);
nodes.forEach((n,i)=>(n.children||[]).forEach(j=>parent[j]=i));
const nameToId=new Map(nodes.map((n,i)=>[n.name,i]));
const meshNodeId=nodes.findIndex(n=>n.mesh===0&&n.skin===0);
if(meshNodeId<0)throw Error('Missing mesh node');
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

const sourceSkin=g.skins[0],joints=sourceSkin.joints;
const sourceIbm=values(src,sourceSkin.inverseBindMatrices);
const names=['R_UArm','L_UArm','R_LArm','L_LArm','R_Hand','L_Hand','R_Thigh','L_Thigh','R_Leg','L_Leg','R_Foot','L_Foot'];
for(const name of names)if(!nameToId.has(name))throw Error('Missing node '+name);
const meshData=g.meshes[0].primitives.map((p,i)=>extract(src,0,i));
const priorData=previous.g.meshes[0].primitives.map((p,i)=>extract(previous,0,i));
const triangles=meshData.reduce((s,m)=>s+m.indices.length/3,0);
if(triangles!==2098||priorData.reduce((s,m)=>s+m.indices.length/3,0)!==triangles)throw Error('Unexpected triangle count');
const vecSub=(a,b)=>a.map((v,i)=>v-b[i]),vecDot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const vecCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const defaults={arm:0,elbow:0,wrist:0,thigh:0,knee:0,foot:0,upperLength:1,lowerLength:1};
function rigState(params){
 const rot=new Map([
 ['R_UArm',-params.arm],['L_UArm',params.arm],
 ['R_LArm',-params.elbow],['L_LArm',params.elbow],
 ['R_Hand',-params.wrist],['L_Hand',params.wrist],
 ['R_Thigh',params.thigh],['L_Thigh',-params.thigh],
 ['R_Leg',params.knee],['L_Leg',-params.knee],
 ['R_Foot',params.foot],['L_Foot',-params.foot]]);
 const trans=new Map();
 for(const side of ['R','L']){
  for(const suffix of ['_LArm','_UArmCorr','_UArmCorrTip']){
   const name=side+suffix,id=nameToId.get(name);
   if(id!==undefined){const t=nodes[id].translation||[0,0,0];trans.set(name,[t[0]*params.upperLength,t[1],t[2]]);}
  }
  const name=side+'_Hand',t=nodes[nameToId.get(name)].translation;
  trans.set(name,[t[0]*params.lowerLength,t[1],t[2]]);
 }
 const w=new Array(nodes.length);
 const visit=id=>{
  if(w[id])return w[id];
  const n=nodes[id],angle=rot.get(n.name)||0;
  const here=localMat({...n,translation:trans.get(n.name)||n.translation},
   qmul(n.rotation||[0,0,0,1],rotationY(angle)));
  return w[id]=parent[id]<0?here:mul4(visit(parent[id]),here);
 };
 for(let i=0;i<nodes.length;i++)visit(i);
 // Crucial fix: GLB vertex POSITION is in the skinned mesh node's local
 // coordinate system. Remove the common Z-up -> glTF Y-up scene root.
 const meshInverse=invRigid(w[meshNodeId]);
 const localJoints=joints.map(id=>mul4(meshInverse,w[id]));
 return {rot,trans,localJoints};
}
const sourceState=rigState(defaults);
let sourceBindError=0;
for(let j=0;j<63;j++){
 const check=mul4(sourceState.localJoints[j],sourceIbm[j]);
 for(let k=0;k<16;k++)sourceBindError=Math.max(sourceBindError,Math.abs(check[k]-identity()[k]));
}
if(sourceBindError>.001)throw Error('V64 source bind mismatch '+sourceBindError);
const sourceInv=sourceState.localJoints.map(invRigid);
function axialScale(j,params){
 const name=nodes[joints[j]].name;
 if(/^[RL]_UArm(?:Corr|CorrTip)?$/.test(name))return params.upperLength;
 if(/^[RL]_LArm$/.test(name))return params.lowerLength;
 return 1;
}
function reconstruct(params,normalOutput=false){
 const state=rigState(params);
 const deltas=state.localJoints.map((next,j)=>mul4(next,sourceInv[j]));
 const modified=meshData.map(m=>{
  const P=[],N=[];
  for(let i=0;i<m.positions.length;i++){
   const p=m.positions[i],n=m.normals[i],j=m.joints[i],w=m.weights[i];
   let point=[0,0,0],normal=[0,0,0],total=0;
   for(let k=0;k<4;k++){
    const weight=w[k];if(weight<=0)continue;
    const id=j[k],scaleX=axialScale(id,params);
    let np,nn;
    if(Math.abs(scaleX-1)>1e-9){
     // Axial scaling in the old joint's local frame, without scaling the
     // actual skeletal joint transform (preserves rigid animation nodes).
     const local=apply(sourceInv[id],p,true);local[0]*=scaleX;
     np=apply(state.localJoints[id],local,true);
     if(normalOutput){
      const ln=apply(sourceInv[id],n,false);ln[0]/=scaleX;
      nn=apply(state.localJoints[id],ln,false);
     }
    }else{
     np=apply(deltas[id],p,true);
     if(normalOutput)nn=apply(deltas[id],n,false);
    }
    for(let d=0;d<3;d++){
     point[d]+=weight*np[d];if(normalOutput)normal[d]+=weight*nn[d];
    }
    total+=weight;
   }
   if(total<.5)throw Error('Invalid skin weights');
   P.push(point.map(x=>x/total));
   if(normalOutput)N.push(unit(normal));
  }
  return {P,N,I:m.indices};
 });
 return {state,modified};
}
// Compare actual projected triangle edges with each sampled sprite row.
// Every reference row is evaluated; a missing model row is penalized, never
// dropped. This avoids the moving-denominator bias of V65 and V66.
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
const viewOf=m=>m.map(x=>({P:x.positions,I:x.indices}));
const baseline64=measure(viewOf(meshData),true),baseline66=measure(viewOf(priorData),true);
const rawTrials=[];
let chosen={...defaults},fit=baseline64;
function score(params){return measure(reconstruct(params).modified);}
function trial(params,key){
 const q=score(params);
 rawTrials.push({key,params:{...params},meanErrorPx:q.meanErrorPx,missingRows:q.missingRows});
 // Bounded proportion changes; a tiny regularizer discourages exaggerated
 // length alterations when the projected silhouettes are effectively tied.
 const penalty=.25*(Math.abs(params.upperLength-1)+Math.abs(params.lowerLength-1));
 return {q,cost:q.meanErrorPx+penalty};
}
let cost=fit.meanErrorPx;
for(const arm of [28,36,44,52,60,68,76])for(const thigh of [0,8,12,16,20,24]){
 const params={...defaults,arm,thigh};
 const t=trial(params,'coarse-arm-thigh');
 if(t.cost<cost){chosen=params;fit=t.q;cost=t.cost;}
}
const scan={
 arm:[24,30,36,42,48,54,60,66,72,78],
 elbow:[-28,-20,-12,-6,0,6,12,20,28],
 wrist:[-20,-10,0,10,20],
 thigh:[0,4,8,12,16,20,24,28],
 knee:[-18,-12,-6,0,6,12,18],
 foot:[-16,-8,0,8,16],
 upperLength:[.90,.94,.97,1,1.03,1.06,1.10],
 lowerLength:[.90,.94,.97,1,1.03,1.06,1.10]
};
for(let pass=0;pass<3;pass++){
 const before=cost;
 for(const key of Object.keys(scan)){
  let local={...chosen},localFit=fit,localCost=cost;
  for(const value of scan[key]){
   const params={...chosen,[key]:value};const t=trial(params,key);
   if(t.cost<localCost-1e-6){local=params;localFit=t.q;localCost=t.cost;}
  }
  chosen=local;fit=localFit;cost=localCost;
 }
 if(before-cost<1e-5)break;
}
const updated=reconstruct(chosen,true),finalFit=measure(updated.modified,true);
if(!Number.isFinite(finalFit.meanErrorPx)||finalFit.meanErrorPx>=baseline66.meanErrorPx-1e-5)
 throw Error('Corrected mesh-local V67 must improve on V66 at fixed-row triangle metric: '+JSON.stringify({chosen,baseline66:baseline66.meanErrorPx,final:finalFit.meanErrorPx}));
// Guard against severe collapsed triangles from large pose changes. Orientation
// cannot be compared in the original coordinate frame after joint rotation.
let newCollapsed=0,minAreaRatio=Infinity,maxAreaRatio=0,faceCount=0;
for(let mi=0;mi<meshData.length;mi++){
 const a=meshData[mi],b=updated.modified[mi];
 for(let i=0;i<a.indices.length;i+=3){
  const ids=a.indices.slice(i,i+3);
  const area=p=>Math.hypot(...vecCross(vecSub(p[ids[1]],p[ids[0]]),vecSub(p[ids[2]],p[ids[0]])));
  const before=area(a.positions),after=area(b.P);
  if(before<1e-10)continue;
  const ratio=after/before;faceCount++;
  minAreaRatio=Math.min(minAreaRatio,ratio);maxAreaRatio=Math.max(maxAreaRatio,ratio);
  if(ratio<.025||!Number.isFinite(ratio))newCollapsed++;
 }
}
if(newCollapsed>0)throw Error('Pose introduced collapsed faces: '+newCollapsed);
const builder=new Builder(src);
const outDoc=builder.g;
for(const [name,deg] of updated.state.rot){
 const node=outDoc.nodes[nameToId.get(name)];
 node.rotation=qmul(node.rotation||[0,0,0,1],rotationY(deg));
}
for(const [name,translation] of updated.state.trans)outDoc.nodes[nameToId.get(name)].translation=translation;
const ibm=updated.state.localJoints.map(invRigid);
outDoc.skins[0].inverseBindMatrices=builder.addAccessor(ibm,'MAT4',5126);
let ibmError=0;
for(let j=0;j<63;j++){
 const check=mul4(updated.state.localJoints[j],ibm[j]);
 for(let k=0;k<16;k++)ibmError=Math.max(ibmError,Math.abs(check[k]-identity()[k]));
}
for(let pi=0;pi<updated.modified.length;pi++){
 const m=updated.modified[pi],pr=outDoc.meshes[0].primitives[pi];
 pr.attributes.POSITION=builder.addAccessor(m.P,'VEC3',5126,34962);
 pr.attributes.NORMAL=builder.addAccessor(m.N,'VEC3',5126,34962);
 delete pr.attributes.TANGENT;
}
outDoc.meshes[0].name='F11_V67_LOCAL_SPACE_SPRITE_FIT';
outDoc.asset.generator='F11 V67 mesh-local rig and triangle-scanline silhouette fit';
outDoc.extras={...(outDoc.extras||{}),V67:{sourceV64SHA256:src.sha,
 comparisonV66SHA256:previous.sha,parameters:chosen,triangles,joints:63,
 coordinates:'inverse(meshNodeWorld) * jointWorld',
 profileSource:'archived V65 reference profile; original GIF not re-read',
 nativeS2Validated:false}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=builder.save(output);
const report={version:'V67',sourceV64SHA256:src.sha,comparisonV66SHA256:previous.sha,
 rawOutputSHA256:saved.sha,wholeCharacterTriangles:triangles,triangleBudget:2100,
 vertices:updated.modified.reduce((s,m)=>s+m.P.length,0),joints:63,
 selectedParameters:chosen,trials:rawTrials.length,
 baseline64,baseline66,finalFit,
 sourceBindError,finalBindError:ibmError,
 safety:{newCollapsedFaces:newCollapsed,facesCompared:faceCount,minAreaRatio,maxAreaRatio},
 preserved:['indices','UVs','vertex colors','joint weights','joint hierarchy'],
 limitations:['Archived 26-row sprite reference reused, not independently re-extracted from the original GIF.',
 'The fixed front orthographic metric compares triangle row envelopes, not actual S2 native rendering.',
 'Original V64 rig hierarchy preserved, but limb rest rotations and lengths change; animation compatibility remains untested.']};
const reportDir=path.resolve(path.dirname(output),'../reports');fs.mkdirSync(reportDir,{recursive:true});
fs.writeFileSync(path.join(reportDir,'sculpt.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:'V67',chosen,baseline64:baseline64.meanErrorPx,baseline66:baseline66.meanErrorPx,
 final:finalFit.meanErrorPx,triangles,sourceBindError,ibmError,newCollapsed}));
