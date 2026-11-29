#!/usr/bin/env node
'use strict';
/**
 * V49: reference-guided, asymmetrical surface sculpt of the existing F11 pelvis.
 * Model source: skinned continuous V48 V38-derived anatomy, primitive 5.
 * The supplied rotated close-up is a NON-METRIC contour reference.
 * Anatomical orientation is model-local +Z superior, -Y anterior.
 * No overlay mesh, no clothing primitives, no changes to skeleton/skin weights.
 */
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('node build.cjs V48.glb V49.glb');
const q=load(input),b=new Builder(q),g=b.g,pi=5,pr=g.meshes?.[0]?.primitives?.[pi];
if(!pr||g.skins?.[0]?.joints?.length!==63||pr.attributes.COLOR_0==null)
 throw Error('V49 requires a colorized, skinned F11 body with 63 joints');
const source=extract(q,0,pi);
if(source.positions.length<200000||source.indices.length<1400000)
 throw Error('Input lacks the refined V45-V48 continuous body topology');
const P0=source.positions,P=source.positions.map(v=>v.slice());
const N0=source.normals,colors=source.colors.map(c=>c.length===4?c.slice():[...c,1]);
const indices=source.indices,T=pr.attributes.TANGENT==null?null:values(q,pr.attributes.TANGENT);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,z,x)=>{let t=clamp((x-a)/(z-a));return t*t*(3-2*t);};
const bell=(v,c,w)=>Math.exp(-.5*((v-c)/w)**2);
const add=(a,c)=>a.map((v,i)=>v+c[i]),sub=(a,c)=>a.map((v,i)=>v-c[i]);
const mul=(a,v)=>a.map(x=>x*v),dot=(a,c)=>a.reduce((s,v,i)=>s+v*c[i],0);
const len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1));
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
const key=v=>v.map(x=>Math.round(x*1e6)).join(',');
const groups=new Map();
for(let i=0;i<P.length;i++){
 const k=key(P[i]);if(!groups.has(k))groups.set(k,[]);
 groups.get(k).push(i);
}
const target=P.map(v=>v.slice()),targetColors=colors.map(v=>v.slice());
const metrics={eligible:0,outerFoldVertices:0,innerFoldVertices:0,centerGrooveVertices:0,upperTransitionVertices:0,lowerTransitionVertices:0,maxPlannedMoveMeters:0};
const skin=[.580,.403,.270],fold=[.465,.275,.227],inner=[.386,.218,.201],groove=[.275,.143,.145];
const mix=(a,c,t)=>a.map((v,i)=>v*(1-t)+c[i]*t);
const model=(p,n)=>{
 const [x,y,z]=p;
 const ax=Math.abs(x);
 if(z<.785||z>1.035||ax>.125||n[1]>-.08||y>.085)return null;
 const front=clamp((-n[1]-.04)/.62)* (1-smooth(.045,.085,y));
 const fade=smooth(.794,.835,z)*(1-smooth(.985,1.028,z))*(1-smooth(.080,.12,ax));
 const gate=front*fade;
 if(gate<.001)return null;
 // A mildly S-shaped axis. The photographic rotation is NOT copied as bone rotation.
 const h=clamp((z-.807)/.209);
 const axis=.0037-.011*h+.0042*Math.sin(2.25*Math.PI*h+.28);
 const d=x-axis;
 // Continuous tapered silhouette with asymmetric left and right folds.
 const outerWidth=.027-.009*h+.003*Math.sin(Math.PI*h);
 const leftAxis=-outerWidth-.0038*bell(z,.883,.063);
 const rightAxis=outerWidth+.0045*bell(z,.923,.065);
 const lOuter=bell(d,leftAxis,.0155)*bell(z,.907,.103);
 const rOuter=bell(d,rightAxis,.0178)*bell(z,.907,.103);
 const lInner=bell(d,-.0115+.003*h,.0082)*bell(z,.897,.080);
 const rInner=bell(d,.0138+.002*h,.0095)*bell(z,.913,.085);
 // The center narrows at its upper end, twists gently and opens toward the lower end.
 const grooveWidth=.0068+.0028*bell(z,.864,.040);
 const g=bell(d,-.0005+.0028*Math.sin(3.1*Math.PI*h),grooveWidth)*bell(z,.901,.092);
 const upper=bell(d,.0008,.015)*bell(z,.965,.025);
 const lower=bell(d,-.001,.023)*bell(z,.836,.034);
 // Negative Y is anterior: raised asymmetric folds, recessed central groove.
 const lift=gate*(.0047*lOuter+.0058*rOuter+.0035*lInner+.0043*rInner-.0055*g+.0027*upper+.0018*lower);
 const tOuter=clamp(gate*(lOuter*.29+rOuter*.33),0,.50);
 const tInner=clamp(gate*(lInner*.36+rInner*.43),0,.65);
 const tGroove=clamp(gate*g*.63,0,.67);
 const tLower=clamp(gate*lower*.11,0,.13);
 let shade=mix(colors[0].slice(0,3),skin,.0); // per-vertex base is supplied by caller
 return {lift,axis,shade,tOuter,tInner,tGroove,tLower,outer:lOuter+rOuter,inner:lInner+rInner,groove:g,gate,h};
};
const delta=new Array(P.length);
for(const ids of groups.values()){
 const p=P0[ids[0]];
 const n=unit(ids.reduce((sum,id)=>add(sum,N0[id]),[0,0,0]));
 const s=model(p,n);if(!s)continue;
 const forward=unit([n[0]*.30,-1,n[2]*.20]);
 const move=mul(forward,s.lift);
 const baseColor=ids.reduce((v,id)=>add(v,colors[id].slice(0,3)),[0,0,0]).map(v=>v/ids.length);
 let c=baseColor;
 c=mix(c,fold,s.tOuter);
 c=mix(c,inner,s.tInner);
 c=mix(c,groove,s.tGroove);
 c=mix(c,skin,s.tLower);
 for(const id of ids){
  delta[id]=move;target[id]=add(P0[id],move);
  targetColors[id]=[...c,colors[id][3]];
 }
 metrics.eligible+=ids.length;
 if(s.outer*s.gate>.16)metrics.outerFoldVertices+=ids.length;
 if(s.inner*s.gate>.16)metrics.innerFoldVertices+=ids.length;
 if(s.groove*s.gate>.16)metrics.centerGrooveVertices+=ids.length;
 if(s.h>.73)metrics.upperTransitionVertices+=ids.length;
 if(s.h<.24)metrics.lowerTransitionVertices+=ids.length;
 metrics.maxPlannedMoveMeters=Math.max(metrics.maxPlannedMoveMeters,len(move));
}
if(metrics.eligible<300||metrics.centerGrooveVertices<50)
 throw Error('Insufficient reference-guided sculpt region: '+JSON.stringify(metrics));
const selected=Array.from({length:P.length},(_,i)=>!!delta[i]);
const posOf=(id,scale)=>!selected[id]?P0[id]:add(P0[id],mul(delta[id],scale));
function safety(scale){
 let min=1,bad=0,collapsed=0,checked=0;
 for(let j=0;j<indices.length;j+=3){
  const a=indices[j],c=indices[j+1],d=indices[j+2];
  if(!(selected[a]||selected[c]||selected[d]))continue;
  checked++;
  const original=cross(sub(P0[c],P0[a]),sub(P0[d],P0[a]));
  const newF=cross(sub(posOf(c,scale),posOf(a,scale)),sub(posOf(d,scale),posOf(a,scale)));
  const L=len(original),Ln=len(newF);
  if(L<1e-11)continue;
  if(Ln<1e-11){collapsed++;continue;}
  const similarity=dot(original,newF)/(L*Ln);
  min=Math.min(min,similarity);
  if(similarity<.50 || Ln/L<.19)bad++;
 }
 return {checkedTriangles:checked,minimumAlignment:min,bad,collapsed};
}
let strength=null,quality=null;
for(const factor of [1,.84,.7,.55,.4,.28,.18,.11,.06]){
 const trial=safety(factor);
 if(trial.bad===0&&trial.collapsed===0){strength=factor;quality=trial;break;}
}
if(strength==null)throw Error('Unsafe V49 sculpt shape; no acceptable strength');
let moved=0,maxMove=0;
for(let i=0;i<P.length;i++){
 if(!selected[i])continue;
 const v=mul(delta[i],strength),d=len(v);
 P[i]=add(P0[i],v);
 colors[i]=targetColors[i];
 if(d>1e-7){moved++;maxMove=Math.max(maxMove,d);}
}
// Smooth actual normals after shape change, without touching the rest of the rig.
const normals=P.map(()=>[0,0,0]);
const changedFaces=new Set();
for(let j=0;j<indices.length;j+=3){
 const ids=indices.slice(j,j+3),[a,c,d]=ids;
 if(!(selected[a]||selected[c]||selected[d]))continue;
 const n=cross(sub(P[c],P[a]),sub(P[d],P[a]));
 const av=unit(add(add(N0[a],N0[c]),N0[d]));
 const normal=dot(n,av)<0?mul(n,-1):n;
 for(const id of ids){normals[id]=add(normals[id],normal);changedFaces.add(id);}
}
const welded=new Map();
for(const i of changedFaces){
 const k=key(P[i]);welded.set(k,add(welded.get(k)||[0,0,0],normals[i]));
}
const N=N0.map(v=>v.slice());
for(const i of changedFaces){
 const n=unit(welded.get(key(P[i]))||normals[i]);
 if(len(n)>0)N[i]=dot(n,N0[i])<0?mul(n,-1):n;
}
if(T)for(const i of changedFaces){
 const t=T[i],v=sub(t.slice(0,3),mul(N[i],dot(t.slice(0,3),N[i])));
 const n=unit(v);T[i]=[...n,t[3]];
}
const attrs=pr.attributes;
attrs.POSITION=b.addAccessor(P,'VEC3',5126,34962);
attrs.NORMAL=b.addAccessor(N,'VEC3',5126,34962);
attrs.COLOR_0=b.addAccessor(colors,'VEC4',5126,34962);
if(T)attrs.TANGENT=b.addAccessor(T,'VEC4',5126,34962);
pr.extras={...(pr.extras||{}),v49ImageGuidedPelvis:true,v49ConformsToV38Descendant:true};
g.asset.generator='R36HW F11 V49 asymmetrical reference-guided pelvis sculpt';
g.extras={...(g.extras||{}),V49:{source:q.sha,reference:'user-supplied rotated closeup, nonmetric',primitive:5,
 geometry:'skinned original pelvis surface, smooth non-symmetric folds and shallow center groove',
 addedPrimitives:0,joints:63}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=b.save(output);
const report={version:'V49',reference:'uploaded intimate-area crop; treated as an anatomical appearance reference, not a texture',
 sourceSHA256:q.sha,outputSHA256:saved.sha,outputBytes:saved.bytes,
 modifiedVertices:moved,updatedNormals:changedFaces.size,maxDisplacementMeters:maxMove,
 selectedStrength:strength,faceSafety:quality,region:metrics,
 originalTriangles:indices.length/3,finalTriangles:indices.length/3,
 originalVertices:P.length,finalVertices:P.length,
 skinningAndUVPreserved:true,otherPrimitivesUnmodified:true,addedPrimitives:0,rigJoints:63,
 limitations:['No exact visual texture was transferred: image is a low-resolution rotated reference',
 'Bind-pose render and native S2 animation not yet approved',
 'This patch does not repair unrelated nonmanifold seams']};
const reportPath=path.resolve(path.dirname(output),'../reports/build.json');
fs.mkdirSync(path.dirname(reportPath),{recursive:true});
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
