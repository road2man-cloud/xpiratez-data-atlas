#!/usr/bin/env node
'use strict';
// V69: actual low-poly limb skin-weight optimization. Geometry, UVs and rig
// rest transforms are preserved. Optimize only existing adjacent-joint pairs.
const fs=require('node:fs'),path=require('node:path');
const {load,values,extract,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('node build.cjs V68.glb V69_RAW.glb');
const src=load(input),g=src.g;
if(src.sha!=='87ec09084fc682f2f7b63f49ee6a3b3123e0dae41d3f22b5299be443b45f4250')throw Error('Wrong V68 input');
if(g.meshes.length!==1||g.meshes[0].primitives.length!==6||g.skins[0].joints.length!==63||g.animations?.length)throw Error('Unexpected F11 layout');
const nodes=g.nodes,skin=g.skins[0],joints=skin.joints,parent=new Array(nodes.length).fill(-1);
nodes.forEach((n,i)=>(n.children||[]).forEach(j=>parent[j]=i));
const meshNode=nodes.findIndex(n=>n.mesh===0&&n.skin===0);
const names=joints.map(i=>nodes[i].name),indexByName=new Map(names.map((n,i)=>[n,i]));
const mesh=extract(src,0,5),P=mesh.positions,I=mesh.indices,J=mesh.joints,W=mesh.weights;
if(meshNode<0||I.length!==1888*3||P.length!==951)throw Error('Unexpected low-poly body');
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


const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),area=(a,b,c)=>len(cross(sub(b,a),sub(c,a)))*.5;
function axisQ(axis,deg){const h=deg*Math.PI/360,v=[0,0,0,Math.cos(h)];v[axis]=Math.sin(h);return v;}
function worldState(changes){
 const cache=new Array(nodes.length);
 function visit(i){
  if(cache[i])return cache[i];
  const n=nodes[i],turn=changes[n.name],base=n.rotation||[0,0,0,1];
  const q=turn?qmul(base,axisQ(turn[0],turn[1])):base;
  const qn=Math.hypot(...q),m=localMat(n,q.map(v=>v/qn));
  return cache[i]=parent[i]<0?m:mul4(visit(parent[i]),m);
 }
 const mi=invRigid(visit(meshNode));
 return joints.map(i=>mul4(mi,visit(i)));
}
const rest=worldState({}),ibm=values(src,skin.inverseBindMatrices),inv=rest.map(invRigid);
let bindError=0;
for(let i=0;i<63;i++){const m=mul4(rest[i],ibm[i]);for(let k=0;k<16;k++)bindError=Math.max(bindError,Math.abs(m[k]-identity()[k]));}
if(bindError>.001)throw Error('V68 source rest-bind mismatch '+bindError);
let bindError=0;
for(let i=0;i<63;i++){const m=mul4(rest[i],ibm[i]);for(let k=0;k<16;k++)bindError=Math.max(bindError,Math.abs(m[k]-identity()[k]));}
if(bindError>.001)throw Error('Input rest-bind mismatch '+bindError);
// Independent modest joint exercises and combined holds. These are synthetic
// test rotations, not game motion or a claim about actual animation ranges.
function bilateral(suffix,axis,degrees,mirror=true){
 return {['R_'+suffix]:[axis,degrees],['L_'+suffix]:[axis,mirror?-degrees:degrees]};
}
const training=[
 {id:'shoulder_raise',turn:bilateral('UArm',1,25)},
 {id:'shoulder_lower',turn:bilateral('UArm',1,-25)},
 {id:'shoulder_forward',turn:bilateral('UArm',2,25)},
 {id:'elbow_flex',turn:bilateral('LArm',2,45)},
 {id:'elbow_secondary_plane',turn:bilateral('LArm',1,30)},
 {id:'wrist_bend',turn:bilateral('Hand',1,30)},
 {id:'wrist_reverse',turn:bilateral('Hand',2,-25)},
 {id:'knee_flex',turn:bilateral('Leg',0,45,false)},
 {id:'knee_reverse',turn:bilateral('Leg',0,-25,false)},
 {id:'ankle_flex',turn:bilateral('Foot',0,30,false)}
];
const holdout=[
 {id:'arm_combination',turn:{...bilateral('UArm',2,-35),...bilateral('LArm',2,55),...bilateral('Hand',1,-20)}},
 {id:'arm_other_plane',turn:{...bilateral('UArm',1,18),...bilateral('LArm',1,-35),...bilateral('Hand',2,30)}},
 {id:'leg_combination',turn:{...bilateral('Leg',0,60,false),...bilateral('Foot',0,-20,false)}},
 {id:'leg_opposite',turn:{'R_Leg':[0,-35],'L_Leg':[0,55],'R_Foot':[0,15],'L_Foot':[0,-15]}}
];
const poses=[...training,...holdout],trainCount=training.length;
for(const p of poses){
 for(const name of Object.keys(p.turn))if(!indexByName.has(name))throw Error('Unknown test joint '+name);
 const state=worldState(p.turn),delta=state.map((m,i)=>mul4(m,inv[i]));
 p.influences=P.map((v,i)=>J[i].map(j=>apply(delta[j],v,true)));
}
const pairs=[];
for(const side of ['R','L'])for(const [a,b] of [['Clavicle','UArm'],['UArm','LArm'],['LArm','Hand'],['Thigh','Leg'],['Leg','Foot']]){
 const ia=indexByName.get(side+'_'+a),ib=indexByName.get(side+'_'+b);
 if(ia===undefined||ib===undefined)throw Error('Missing adjacent joint');
 pairs.push({a:ia,b:ib,name:side+'_'+a+'-'+b});
}
// Restrict edits to vertices with meaningful existing influence from an
// adjacent limb pair. Never add a new influence or redistribute other joints.
const duplicates=new Map();
for(let i=0;i<P.length;i++){
 const key=P[i].map(v=>Math.round(v*1e6)).join(':');let bucket=duplicates.get(key);
 if(!bucket)duplicates.set(key,bucket=[]);bucket.push(i);
}
const protectedDuplicate=new Set([...duplicates.values()].filter(a=>a.length>1).flat());
const candidates=[];
for(let i=0;i<P.length;i++){
 if(protectedDuplicate.has(i))continue;
 let best=null;
 for(const pair of pairs){
  const a=J[i].findIndex((j,k)=>j===pair.a&&W[i][k]>.025),b=J[i].findIndex((j,k)=>j===pair.b&&W[i][k]>.025);
  if(a<0||b<0||W[i][a]+W[i][b]<.45)continue;
  const quality=Math.min(W[i][a],W[i][b])*(W[i][a]+W[i][b]);
  if(!best||quality>best.quality)best={i,a,b,pair:pair.name,quality,
   lower:Math.max(-.16,.002-W[i][a]),upper:Math.min(.16,W[i][b]-.002)};
 }
 if(best)candidates.push(best);
}
if(candidates.length<8)throw Error('Insufficient limb blend candidates '+candidates.length);
const faceList=[],edgeMap=new Map();
for(let f=0;f<I.length;f+=3){
 const ids=I.slice(f,f+3),a=area(...ids.map(i=>P[i]));
 if(a>=1e-6)faceList.push({ids,target:a,weight:a});
 for(let k=0;k<3;k++){
  const i=Math.min(ids[k],ids[(k+1)%3]),j=Math.max(ids[k],ids[(k+1)%3]),key=i+':'+j;
  if(edgeMap.has(key))continue;
  const d=len(sub(P[i],P[j]));if(d>=.001)edgeMap.set(key,{ids:[i,j],target:d,weight:d*d});
 }
}
const edges=[...edgeMap.values()],activeSet=new Set(candidates.map(c=>c.i));
const activeFaces=faceList.filter(f=>f.ids.some(i=>activeSet.has(i))),activeEdges=edges.filter(e=>e.ids.some(i=>activeSet.has(i)));
const fden=activeFaces.reduce((s,f)=>s+f.weight,0)||1,eden=activeEdges.reduce((s,e)=>s+e.weight,0)||1;
const incidentF=Array.from({length:P.length},()=>[]),incidentE=Array.from({length:P.length},()=>[]);
for(const f of activeFaces)for(const i of f.ids)incidentF[i].push(f);
for(const e of activeEdges)for(const i of e.ids)incidentE[i].push(e);
function reconstruct(weights){
 return poses.map(p=>p.influences.map((points,i)=>{
  const sum=weights[i].reduce((a,b)=>a+b,0);
  if(sum<.99||sum>1.01)throw Error('Invalid weight sum '+i);
  return [0,1,2].map(k=>points.reduce((a,v,j)=>a+v[k]*weights[i][j],0)/sum);
 }));
}
const basePositions=reconstruct(W),X=basePositions.map(p=>p.map(v=>v.slice()));
const logSquare=r=>Math.log(Math.max(1e-7,r))**2;
const edgeEnergy=(x,e)=>e.weight/eden*logSquare(len(sub(x[e.ids[0]],x[e.ids[1]]))/e.target);
const faceEnergy=(x,f)=>f.weight/fden*logSquare(area(...f.ids.map(i=>x[i]))/f.target);
function metrics(positions,from,to){
 const rows=[];let energy=0;
 for(let p=from;p<to;p++){
  const x=positions[p];let ae=0,ee=0,min=Infinity,max=0,collapsed=0,severe=0;
  for(const f of activeFaces){const r=area(...f.ids.map(i=>x[i]))/f.target;
   ae+=f.weight/fden*logSquare(r);min=Math.min(min,r);max=Math.max(max,r);
   if(r<.025)collapsed++;if(r<.5||r>2)severe++;}
  for(const e of activeEdges)ee+=edgeEnergy(x,e);
  const loss=.65*ae+.35*ee;energy+=loss;
  rows.push({pose:poses[p].id,areaRMS:Math.sqrt(ae),edgeRMS:Math.sqrt(ee),loss,
   minAreaRatio:min,maxAreaRatio:max,collapsed,severe});
 }
 return {rmsStrain:Math.sqrt(energy/(to-from)),meanEnergy:energy/(to-from),
  collapsed:rows.reduce((s,r)=>s+r.collapsed,0),severe:rows.reduce((s,r)=>s+r.severe,0),rows};
}
const beforeTrain=metrics(X,0,trainCount),beforeHoldout=metrics(X,trainCount,poses.length);
const deltaByVertex=new Map(candidates.map(c=>[c.i,0]));
function setDelta(c,value){
 const sum=W[c.i].reduce((a,b)=>a+b,0);
 for(let p=0;p<poses.length;p++){
  const q=poses[p].influences[c.i];
  X[p][c.i]=add(basePositions[p][c.i],mul(sub(q[c.a],q[c.b]),value/sum));
 }
}
function localEnergy(c,value){
 let e=0;
 for(let p=0;p<trainCount;p++){
  const x=X[p];
  for(const f of incidentF[c.i])e+=.65*faceEnergy(x,f);
  for(const edge of incidentE[c.i])e+=.35*edgeEnergy(x,edge);
 }
 const localMass=incidentF[c.i].reduce((s,f)=>s+f.weight/fden,0)+incidentE[c.i].reduce((s,edge)=>s+edge.weight/eden,0);
 return e/trainCount+.06*localMass*value*value;
}
let updates=0;
for(let pass=0;pass<5;pass++){
 let changed=0;
 const ordered=pass%2?candidates.slice().reverse():candidates;
 const step=pass<2?.04:.02;
 for(const c of ordered){
  const old=deltaByVertex.get(c.i);let best=old,bestCost=localEnergy(c,old);
  for(const d of [-2,-1,1,2]){
   const value=clamp(old+d*step,c.lower,c.upper);
   if(Math.abs(value-old)<1e-8)continue;
   setDelta(c,value);
   const cost=localEnergy(c,value);
   if(cost<bestCost-1e-11){bestCost=cost;best=value;}
  }
  setDelta(c,best);deltaByVertex.set(c.i,best);
  if(Math.abs(best-old)>1e-7){changed++;updates++;}
 }
 if(!changed)break;
}
const trialBlends=[];let selected=null;
for(const blend of [1,.85,.7,.55,.4,.25,.1]){
 for(const c of candidates)setDelta(c,blend*deltaByVertex.get(c.i));
 const train=metrics(X,0,trainCount),test=metrics(X,trainCount,poses.length);
 trialBlends.push({blend,train:train.rmsStrain,holdout:test.rmsStrain,trainCollapsed:train.collapsed,holdoutCollapsed:test.collapsed});
 if(train.rmsStrain>=beforeTrain.rmsStrain*.999||test.rmsStrain>beforeHoldout.rmsStrain*1.003||
    train.collapsed>beforeTrain.collapsed||test.collapsed>beforeHoldout.collapsed)continue;
 if(!selected||train.rmsStrain<selected.train.rmsStrain)selected={blend,train,test};
}
if(!selected)throw Error('No generalizable skin-weight improvement: '+JSON.stringify(trialBlends));
const outW=W.map(w=>w.slice()),changes=[];
for(const c of candidates){
 const d=selected.blend*deltaByVertex.get(c.i);
 if(Math.abs(d)<1e-7)continue;
 outW[c.i][c.a]+=d;outW[c.i][c.b]-=d;
 changes.push({vertex:c.i,pair:c.pair,delta:d,joints:[J[c.i][c.a],J[c.i][c.b]]});
}
if(changes.length<5)throw Error('Insufficient actual skin-weight changes');
for(let i=0;i<outW.length;i++){
 const sum=outW[i].reduce((a,b)=>a+b,0);
 if(outW[i].some(w=>w<0||w>1.00001)||Math.abs(sum-W[i].reduce((a,b)=>a+b,0))>1e-7)
 throw Error('Invalid output weights '+i);
}
// Re-evaluate the quantized FLOAT accessor that is actually written to GLB.
const quantized=outW.map(w=>w.map(Math.fround)),actual=reconstruct(quantized);
const afterTrain=metrics(actual,0,trainCount),afterHoldout=metrics(actual,trainCount,poses.length);
if(afterTrain.rmsStrain>=beforeTrain.rmsStrain*.999||afterHoldout.rmsStrain>beforeHoldout.rmsStrain*1.003||
 afterTrain.collapsed>beforeTrain.collapsed||afterHoldout.collapsed>beforeHoldout.collapsed)
 throw Error('Float output fails production threshold');
const builder=new Builder(src),primitive=builder.g.meshes[0].primitives[5];
primitive.attributes.WEIGHTS_0=builder.addAccessor(quantized,'VEC4',5126,34962);
builder.g.meshes[0].name='F11_V69_ARTICULATION_WEIGHTS';
builder.g.extras={...(builder.g.extras||{}),V69:{inputV68SHA256:src.sha,
 triangles:2098,joints:63,changedSkinVertices:changes.length,
 syntheticPoseCount:poses.length,restGeometryUnchanged:true,nativeS2Validated:false}};
fs.mkdirSync(path.dirname(output),{recursive:true});const saved=builder.save(output);
const counts=changes.reduce((a,c)=>(a[c.pair]=(a[c.pair]||0)+1,a),{});
const report={version:'V69',sourceV68SHA256:src.sha,rawSHA256:saved.sha,
 triangles:2098,vertices:1104,joints:63,bindError,candidates:candidates.length,
 protectedDuplicateVertices:protectedDuplicate.size,changedWeights:changes.length,
 maxAbsoluteWeightDelta:Math.max(...changes.map(c=>Math.abs(c.delta))),
 pairCounts:counts,updates,blend:selected.blend,trialBlends,
 trainingBefore:beforeTrain,trainingAfter:afterTrain,holdoutBefore:beforeHoldout,holdoutAfter:afterHoldout,
 assumptions:['Synthetic local-joint motions, not S2 native animations.',
  'Objective measures area and edge strain on faces/edges incident to eligible limb vertices.',
  'Rest geometry, joint indices, hierarchy, UVs and inverse bind matrices are unchanged.',
  'No new bone influences; per-vertex total weight and other influences are preserved.']};
const dir=path.resolve(path.dirname(output),'../reports');fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'sculpt.json'),JSON.stringify(report,null,2)+'\n');
fs.writeFileSync(path.join(dir,'weight-changes.json'),JSON.stringify(changes,null,2)+'\n');
console.log(JSON.stringify({version:'V69',changes:changes.length,counts,train:[beforeTrain.rmsStrain,afterTrain.rmsStrain],holdout:[beforeHoldout.rmsStrain,afterHoldout.rmsStrain],blend:selected.blend}));
