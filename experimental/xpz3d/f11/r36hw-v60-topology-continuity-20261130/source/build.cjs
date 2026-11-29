#!/usr/bin/env node
'use strict';
/*
 * V60 — continuity repair on the real V59 F11 body (not another full-body remesh).
 * Corrects abrupt inner-thigh shading strips using position-welded UV seam
 * adjacency, bilateral color blending, area-aware normals, and a locally
 * face-safe surface relaxation. No panels, no added primitives/triangles.
 */
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('usage: node build.cjs V59.glb V60_RAW.glb');
const q=load(input),builder=new Builder(q),g=builder.g,p=g.meshes?.[0]?.primitives?.[5];
if(!p||g.skins?.[0]?.joints?.length!==63)throw Error('V60 requires F11 63-joint body');
const src=extract(q,0,5),P0=src.positions,I=src.indices,N0=src.normals,C0=src.colors;
if(P0.length!==260139||I.length!==516249*3||!C0)throw Error('Input must be published V59 topology');
const T0=p.attributes.TANGENT==null?null:values(q,p.attributes.TANGENT);
const P=P0.map(v=>v.slice()),N=N0.map(v=>v.slice()),C=C0.map(v=>v.slice());
const T=T0?T0.map(v=>v.slice()):null;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(v,s)=>v.map(x=>x*s);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=v=>Math.hypot(...v),unit=v=>mul(v,1/(len(v)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const key=p=>p.map(x=>Math.round(x*1e6)).join(':');
const groups=new Map(),indexGroup=new Array(P.length);
for(let i=0;i<P.length;i++){
 const k=key(P0[i]);indexGroup[i]=k;
 if(!groups.has(k))groups.set(k,{key:k,ids:[],p:P0[i],adj:new Map(),faces:0});
 groups.get(k).ids.push(i);
}
const avg=(ids,arr)=>mul(ids.reduce((s,id)=>add(s,arr[id]),new Array(arr[0].length).fill(0)),1/ids.length);
for(const group of groups.values()){
 group.n=unit(avg(group.ids,N0));
 group.c=avg(group.ids,C0).slice(0,3);
 group.originalC=group.c.slice();
}
function gate(group){
 const [x,y,z]=group.p,n=group.n,ax=Math.abs(x);
 if(z<.695||z>.985||ax<.024||ax>.178||y>.135||n[1]>-.12)return 0;
 const front=clamp((-n[1]-.07)/.60)*(1-smooth(.040,.105,y));
 const v=smooth(.744,.794,z)*(1-smooth(.891,.941,z));
 const h=smooth(.032,.052,ax)*(1-smooth(.123,.157,ax));
 // Focus the material/lighting transition near the inner thigh's strong bands.
 const band=.35+.65*Math.exp(-.5*((z-.849)/.032)**2);
 return front*v*h*band;
}
const active=new Map();
for(const [k,gr] of groups){gr.gate=gate(gr);if(gr.gate>.005)active.set(k,gr);}
if(active.size<80)throw Error('Insufficient V60 body seam region: '+active.size);
function connect(a,b){
 const ka=indexGroup[a],kb=indexGroup[b];if(ka===kb)return;
 const ga=groups.get(ka),gb=groups.get(kb);
 if(!active.has(ka)&&!active.has(kb))return;
 const dist=len(sub(P0[a],P0[b]));
 if(dist<1e-8||dist>.070)return;
 const weight=1/Math.sqrt(Math.max(dist,.00012));
 if(active.has(ka))ga.adj.set(kb,Math.max(ga.adj.get(kb)||0,weight));
 if(active.has(kb))gb.adj.set(ka,Math.max(gb.adj.get(ka)||0,weight));
}
const faces=[];let inputDegenerate=0;
for(let j=0;j<I.length;j+=3){
 const a=I[j],b=I[j+1],c=I[j+2];
 const old=cross(sub(P0[b],P0[a]),sub(P0[c],P0[a])),area=len(old);
 if(area<1e-11)inputDegenerate++;
 faces.push({a,b,c,old,area});
 connect(a,b);connect(b,c);connect(c,a);
}
const candidates=new Map();
let colorJumpBefore=0,colorJumpEdges=0,maxProposed=0,highNormalContrast=0;
for(const [k,gr] of active){
 let meanP=[0,0,0],meanC=[0,0,0],meanN=[0,0,0],wt=0,adjCount=0;
 for(const [otherKey,w] of gr.adj){
  const other=groups.get(otherKey),agreement=dot(gr.n,other.n);
  if(agreement<.32)continue;
  const x=w*(.30+.70*Math.max(0,agreement));
  meanP=add(meanP,mul(other.p,x));
  meanC=add(meanC,mul(other.c,x));
  meanN=add(meanN,mul(other.n,x));
  wt+=x;adjCount++;
  const contrast=len(sub(gr.c,other.c));
  colorJumpBefore+=contrast;
  colorJumpEdges++;
 }
 if(adjCount<3||wt<=0)continue;
 meanP=mul(meanP,1/wt);meanC=mul(meanC,1/wt);meanN=unit(meanN);
 const normalJump=clamp((1-dot(gr.n,meanN))/.19);
 const colorJump=clamp(len(sub(meanC,gr.c))/.12);
 if(normalJump>.33)highNormalContrast++;
 const severity=clamp(.25+.55*normalJump+.40*colorJump,0,1);
 const raw=sub(meanP,gr.p),perpendicular=mul(gr.n,dot(raw,gr.n)),parallel=sub(raw,perpendicular);
 // Move original and refined vertices by the same welded displacement.
 const desired=add(mul(perpendicular,1.12),mul(parallel,.055));
 const scale=gr.gate*severity*.88*Math.min(1,.00060/(len(desired)||1));
 const delta=mul(desired,scale);
 gr.targetC=mix(gr.c,meanC,clamp(gr.gate*(.30+.44*colorJump),0,.72));
 gr.targetN=meanN;
 candidates.set(k,{delta,gain:1,severity});
 maxProposed=Math.max(maxProposed,len(delta));
}
if(candidates.size<50)throw Error('V60 continuity proposals absent');
// Constrain only those source triangles affected by displaced vertices.
const activeFaces=faces.filter(f=>f.area>=1e-11&&[f.a,f.b,f.c].some(i=>candidates.has(indexGroup[i])));
const at=id=>{
 const gr=groups.get(indexGroup[id]),move=candidates.get(gr.key);
 return move?add(P0[id],mul(move.delta,move.gain)):P0[id];
};
function faceSafety(collect=false){
 let failures=0,minAlign=1,minAreaRatio=Infinity;
 const keys=collect?new Set():null;
 for(const f of activeFaces){
  const normal=cross(sub(at(f.b),at(f.a)),sub(at(f.c),at(f.a)));
  const area=len(normal);
  const alignment=area<1e-12?-1:dot(normal,f.old)/(f.area*area);
  const ratio=area/f.area;
  if(alignment<.61||ratio<.37){
   failures++;
   if(collect)for(const id of [f.a,f.b,f.c])if(candidates.has(indexGroup[id]))keys.add(indexGroup[id]);
  }
  minAlign=Math.min(minAlign,alignment);minAreaRatio=Math.min(minAreaRatio,ratio);
 }
 return {failures,minAlign,minAreaRatio,keys};
}
for(const c of candidates.values())c.gain=0;
if(faceSafety().failures)throw Error('V59 baseline unsafe within V60 candidate faces');
for(const c of candidates.values())c.gain=1;
let safetyIterations=0,damped=0,frozen=0;
for(;safetyIterations<24;safetyIterations++){
 const test=faceSafety(true);if(!test.failures)break;
 for(const key of test.keys){
  const c=candidates.get(key);
  if(c&&c.gain>1e-9){c.gain*=.42;damped++;}
 }
}
let safe=faceSafety(true);
for(let pass=0;pass<35&&safe.failures;pass++){
 let changed=0;
 for(const key of safe.keys){
  const c=candidates.get(key);
  if(c&&c.gain>0){c.gain=0;frozen++;changed++;}
 }
 if(!changed)break;safe=faceSafety(true);
}
if(safe.failures)throw Error('V60 local seam displacement still unsafe: '+safe.failures);
// Shading gradients and geometry share exactly the same feathered mask.
// Smooth color across genuine discontinuities, but exclude genital center.
let moved=0,maxMove=0,movedOriginal=0,movedAdded=0,recolored=0;
const movedIds=new Set(),targetIds=new Set();
for(const [k,change] of candidates){
 const gr=groups.get(k),dist=len(change.delta)*change.gain;
 if(dist<1e-9&&len(sub(gr.targetC,gr.c))<.001)continue;
 const shift=mul(change.delta,change.gain);
 for(const id of gr.ids){
  if(dist>1e-9){
   P[id]=add(P0[id],shift);
   movedIds.add(id);moved++;
   if(id<250387)movedOriginal++;else movedAdded++;
  }
  // Blend with the true color of each UV twin; preserve alpha.
  for(let j=0;j<3;j++)C[id][j]=clamp(C0[id][j]*.28+gr.targetC[j]*.72);
  recolored++;targetIds.add(id);
 }
 maxMove=Math.max(maxMove,dist);
}
if(movedOriginal<20||movedAdded<20||recolored<200)
 throw Error('V60 repaired region insufficient: '+JSON.stringify({movedOriginal,movedAdded,recolored}));
// Reconstruct normals using the post-relaxation geometric faces, averaging
// across coincident UV twins (only on the front of the inner thigh).
const localNormalSum=new Map(),touched=new Set(targetIds);
for(const f of faces){
 if(![f.a,f.b,f.c].some(id=>movedIds.has(id)))continue;
 let normal=cross(sub(P[f.b],P[f.a]),sub(P[f.c],P[f.a]));
 if(dot(normal,f.old)<0)normal=mul(normal,-1);
 for(const id of [f.a,f.b,f.c]){
  const k=indexGroup[id];
  if(!localNormalSum.has(k))localNormalSum.set(k,[0,0,0]);
  localNormalSum.set(k,add(localNormalSum.get(k),normal));
  touched.add(id);
 }
}
let normalsUpdated=0,tangentsUpdated=0,maxNormalTurn=0,colorJumpAfter=0;
for(const id of touched){
 const gr=groups.get(indexGroup[id]),sum=localNormalSum.get(gr.key);
 const c=candidates.get(gr.key),gate=c?gr.gate:0;
 const n0=N0[id];
 let geom=sum?unit(sum):n0;
 if(dot(geom,n0)<0)geom=mul(geom,-1);
 const blend=c?clamp(.12+gate*.30,0,.42):.08;
 let target=unit(mix(n0,geom,blend));
 if(c && gr.targetN && dot(target,gr.targetN)>.4)
  target=unit(mix(target,gr.targetN,clamp(gate*.10,0,.10)));
 // Bound normal changes to 30 degrees from the non-degenerate V59 reference.
 const sourceMagnitude=len(n0);
 if(sourceMagnitude<1e-7){target=n0;} else {
   const reference=unit(n0);
   if(len(target)<1e-7)target=reference;
   const angle=Math.acos(clamp(dot(reference,target),-1,1));
   if(angle>Math.PI/6)target=unit(mix(reference,target,(Math.PI/6)/angle));
 }
 if(dot(target,n0)<0)target=n0;
 N[id]=target;normalsUpdated++;
 maxNormalTurn=Math.max(maxNormalTurn,Math.acos(clamp(dot(target,n0),-1,1)));
 if(T){
  const prior=T[id],orth=sub(prior.slice(0,3),mul(target,dot(prior.slice(0,3),target)));
  T[id]=[...unit(orth),prior[3]];tangentsUpdated++;
 }
}
for(const [k,gr] of candidates){
 const orig=groups.get(k);
 for(const [otherKey] of orig.adj){
  const other=groups.get(otherKey);
  const a=avgRGB(orig.ids,C),b=avgRGB(other.ids,C);
  colorJumpAfter+=len(sub(a,b));
 }
}
function avgRGB(ids,colors){
 return mul(ids.reduce((s,i)=>add(s,colors[i].slice(0,3)),[0,0,0]),1/ids.length);
}
p.attributes.POSITION=builder.addAccessor(P,'VEC3',5126,34962);
p.attributes.NORMAL=builder.addAccessor(N,'VEC3',5126,34962);
p.attributes.COLOR_0=builder.addAccessor(C,'VEC4',5126,34962);
if(T)p.attributes.TANGENT=builder.addAccessor(T,'VEC4',5126,34962);
p.extras={...(p.extras||{}),v60InnerThighContinuity:true};
g.asset.generator='R36HW F11 V60 inner-thigh continuity and seam repair';
g.extras={...(g.extras||{}),V60:{sourceSha256:q.sha,base:'published V59',
 method:'UV seam welded normal+pigment continuity, local face-safe geometry relaxation',
 changedPrimitives:[5],newPrimitives:0,rigJoints:63}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=builder.save(output),reportPath=path.resolve(path.dirname(output),'../reports/sculpt.json');
const report={version:'V60',sourceSHA256:q.sha,rawOutputSHA256:saved.sha,rawOutputBytes:saved.bytes,
 originalVertices:P0.length,finalVertices:P.length,
 originalTriangles:I.length/3,finalTriangles:I.length/3,rigJoints:g.skins[0].joints.length,
 activeWeldedGroups:active.size,proposedWeldedGroups:candidates.size,
 originalVerticesMoved:movedOriginal,addedVerticesMoved:movedAdded,verticesMoved:moved,
 recoloredVertices:recolored,normalVerticesUpdated:normalsUpdated,tangentVerticesUpdated:tangentsUpdated,
 maxMovementMeters:maxMove,maxProposedMeters:maxProposed,maxNormalTurnDegrees:maxNormalTurn*180/Math.PI,
 candidateFaces:activeFaces.length,baselineDegenerateFaces:inputDegenerate,
 meanColorJumpBefore:colorJumpBefore/Math.max(colorJumpEdges,1),
 meanColorJumpAfter:colorJumpAfter/Math.max(colorJumpEdges,1),
 hardNormalContrastGroups:highNormalContrast,
 faceSafety:{remainingFailures:safe.failures,minAlignment:safe.minAlign,minAreaRatio:safe.minAreaRatio,
             iterations:safetyIterations,damped,frozen},
 newTriangles:0,newPrimitives:0,uvUntouched:true,indicesUntouched:true,skinUntouched:true,originalOpeningUnbridged:true,
 limits:['The result is measured against actual V59 topology, not the S2 native renderer',
         'Material/texture support in the source CPU preview remains incomplete']};
fs.mkdirSync(path.dirname(reportPath),{recursive:true});
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
