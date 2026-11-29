#!/usr/bin/env node
'use strict';
/**
 * F11 V45: reconstruct the unsculpted V38 surface under V44, then replace
 * V44's low-sampled details with adaptively tessellated, continuous geometry.
 *
 * Arguments: V38.glb V44.glb V45.glb. Zero external dependencies.
 * This is a figure-art asset; all local feature dimensions are stylistic.
 */
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [v38file,v44file,outfile]=process.argv.slice(2);
if(!v38file||!v44file||!outfile)throw Error('node build.cjs V38.glb V44.glb V45.glb');
const s38=load(v38file),s44=load(v44file),builder=new Builder(s44);
const mesh=builder.g.meshes[0],prim=mesh.primitives[5];
if(s38.g.skins?.[0]?.joints?.length!==63 || builder.g.skins?.[0]?.joints?.length!==63 ||
   s38.g.meshes[0].primitives[5].material!==18 || prim.material!==18)
 throw Error('Unexpected F11 rig or material layout');
const old=extract(s38,0,5),src=extract(s44,0,5);
if(old.positions.length!==3257||src.positions.length!==47990||src.indices.length!==93312*3)
 throw Error('V38/V44 topology mismatch; cannot safely reconstruct original');
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const bell=(x,c,r)=>Math.exp(-.5*((x-c)/r)**2);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,v)=>a.map(x=>x*v);
const len=a=>Math.hypot(...a);
const unit=a=>mul(a,1/(len(a)||1));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mean=(a,b)=>a.map((v,i)=>(v+b[i])*.5);
const key=p=>p.map(x=>Math.round(x*1e6)).join(',');

// Regenerate precisely the V38 -> V44 two-pass topology, but WITHOUT V44 sculpt.
const base={P:old.positions.map(p=>p.slice()),N:old.normals.map(n=>n.slice()),I:old.indices.slice()};
for(let pass=0;pass<2;pass++){
 const cache=new Map(),next=[];
 const midpoint=(a,b)=>{
  const k=a<b?a+':'+b:b+':'+a;
  if(cache.has(k))return cache.get(k);
  const id=base.P.length;cache.set(k,id);
  base.P.push(mean(base.P[a],base.P[b]));
  base.N.push(unit(mean(base.N[a],base.N[b])));
  return id;
 };
 for(let i=0;i<base.I.length;i+=3){
  const [a,b,c]=base.I.slice(i,i+3),ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
  next.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
 }
 base.I=next;
}
if(base.P.length!==src.positions.length||base.I.some((id,i)=>id!==src.indices[i]))
 throw Error('V44 does not exactly descend from this V38 triangle topology');
const m={P0:base.P,N0:base.N,P:src.positions.map(p=>p.slice()),N:src.normals.map(n=>n.slice()),
 C:(src.colors||src.positions.map(()=>[1,1,1,1])).map(c=>c.length===4?c.slice():[...c,1]),
 U:src.uvs.map(u=>u.slice()),J:src.joints.map(x=>x.slice()),
 W:src.weights.map(x=>x.slice()),I:src.indices.slice(),
 T:prim.attributes.TANGENT==null?null:values(s44,prim.attributes.TANGENT)};
const originalCount=m.P.length,originalTriangles=m.I.length/3;
const refinements=[];
for(let level=0;level<3;level++){
 // Every edge of a selected face is marked. Adjacent nonselected faces use
 // 1-edge/2-edge conforming split patterns; T-junctions are not introduced.
 const selected=new Set();
 const rChest=[.085,.050,.030][level],rPelvis=[.094,.057,.0][level];
 const faceSelected=(a,b,c)=>{
  const ids=[a,b,c],p=[0,0,0],n=[0,0,0];
  for(const id of ids)for(let k=0;k<3;k++){p[k]+=m.P0[id][k]/3;n[k]+=m.N0[id][k]/3;}
  if(n[1]>-.05||p[1]>.075)return false; // front surface only
  const nearChest=(Math.hypot(p[0]+.16,p[2]-1.354)<rChest ||
                   Math.hypot(p[0]-.157,p[2]-1.348)<rChest);
  const nearPelvis=rPelvis>0&&Math.abs(p[0])<rPelvis&&p[2]>.81&&p[2]<1.012;
  return nearChest||nearPelvis;
 };
 const edge=(a,b)=>a<b?a+':'+b:b+':'+a;
 let chosen=0;
 for(let i=0;i<m.I.length;i+=3){
  const [a,b,c]=m.I.slice(i,i+3);
  if(!faceSelected(a,b,c))continue;
  chosen++;
  selected.add(edge(a,b));selected.add(edge(b,c));selected.add(edge(c,a));
 }
 if(!chosen)throw Error('V45 region selection is empty, level='+level);
 const mids=new Map(),next=[];
 function midpoint(a,b){
  const k=edge(a,b);if(!selected.has(k))return -1;
  if(mids.has(k))return mids.get(k);
  const i=m.P.length;mids.set(k,i);
  m.P.push(mean(m.P[a],m.P[b]));
  m.P0.push(mean(m.P0[a],m.P0[b]));
  m.N.push(unit(mean(m.N[a],m.N[b])));
  m.N0.push(unit(mean(m.N0[a],m.N0[b])));
  m.C.push(mean(m.C[a],m.C[b]));
  m.U.push(mean(m.U[a],m.U[b]));
  if(m.T){const t=unit(mean(m.T[a].slice(0,3),m.T[b].slice(0,3)));m.T.push([...t,m.T[a][3]]);}
  // Bone influences: merge both endpoints, truncate to 4, normalize.
  const jw=new Map();
  for(const id of [a,b])for(let k=0;k<4;k++){
   const joint=m.J[id][k];
   jw.set(joint,(jw.get(joint)||0)+m.W[id][k]*.5);
  }
  const best=[...jw.entries()].sort((x,y)=>y[1]-x[1]).slice(0,4);
  const sum=best.reduce((s,v)=>s+v[1],0)||1;
  m.J.push(Array.from({length:4},(_,k)=>best[k]?.[0]??0));
  m.W.push(Array.from({length:4},(_,k)=>(best[k]?.[1]??0)/sum));
  return i;
 }
 for(let j=0;j<m.I.length;j+=3){
  const [a,b,c]=m.I.slice(j,j+3);
  const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
  if(ab>=0&&bc>=0&&ca>=0){
   next.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
  }else{
   // Original polygon boundary in winding order, including split-edge nodes.
   const poly=[a];if(ab>=0)poly.push(ab);
   poly.push(b);if(bc>=0)poly.push(bc);
   poly.push(c);if(ca>=0)poly.push(ca);
   for(let t=1;t<poly.length-1;t++)next.push(poly[0],poly[t],poly[t+1]);
  }
 }
 m.I=next;
 refinements.push({level:level+1,selectedFaces:chosen,splitEdges:selected.size,vertices:m.P.length,triangles:m.I.length/3});
}
// Solve a single displacement field from the V38 baseline, REPLACING the
// V44 low-resolution distortion instead of stacking additional sculpt.
const buckets=new Map();
for(let i=0;i<m.P0.length;i++){
 const k=key(m.P0[i]);if(!buckets.has(k))buckets.set(k,[]);
 buckets.get(k).push(i);
}
const targetP=m.P0.map(p=>p.slice()),targetC=m.C.map(c=>c.slice());
const desired=new Float64Array(m.P0.length);
const mask={leftAreola:0,rightAreola:0,leftPapilla:0,rightPapilla:0,pelvis:0,innerLabia:0};
const swatches={skin:[.583,.405,.272],areola:[.39,.215,.181],papilla:[.295,.15,.143],
               outer:[.438,.24,.204],inner:[.35,.18,.168],cleft:[.24,.118,.125]};
const mix=(a,b,t)=>a.map((x,k)=>x*(1-t)+b[k]*t);
for(const ids of buckets.values()){
 const [x,y,z]=m.P0[ids[0]];
 const n=unit(ids.reduce((a,i)=>add(a,m.N0[i]),[0,0,0]));
 const absX=Math.abs(x);
 const front=clamp((-n[1]+.10)/.55)*(1-smooth(.045,.11,y));
 let lift=0,areola=0,papilla=0,outer=0,inner=0,cleft=0;
 let side=null;
 if(front>.02&&z>1.16&&z<1.54&&absX>.035&&absX<.32){
  side=x<0?'left':'right';
  const cx=x<0?-.160:.157,cz=x<0?1.354:1.348;
  const dx=x-cx,dz=z-cz;
  const breast=bell(dx,0,.088)*bell(dz,-.008,.086);
  const lower=bell(dx,0,.084)*bell(dz,-.073,.023);
  const rr=Math.hypot(dx/.026,dz/.023);
  areola=1-smooth(.73,1.22,rr);
  papilla=bell(dx,0,.0076)*bell(dz,0,.0085);
  const outerRim=bell(rr,.89,.20);
  lift=(.0061*breast-.0011*lower+.0015*areola+.0010*outerRim+
       .0072*papilla)*front;
  if(areola*front>.17)mask[side+'Areola']+=ids.length;
  if(papilla*front>.16)mask[side+'Papilla']+=ids.length;
 }
 if(front>.02&&z>.78&&z<1.035&&absX<.14){
  const h=clamp((z-.79)/.24);
  const gate=smooth(.782,.826,z)*(1-smooth(.995,1.038,z))*(1-smooth(.103,.14,absX));
  const center=.004-.011*h+.003*Math.sin(Math.PI*h);
  const dx=x-center;
  outer=(.0045*bell(dx,-.043,.024)+.0048*bell(dx,.046,.024))*bell(z,.905,.097);
  const major=(.0059*bell(dx,-.02,.010)+.0060*bell(dx,.021,.011))*bell(z,.911,.073);
  inner=(.0028*bell(dx,-.01,.0057)+.0031*bell(dx,.011,.0064))*bell(z,.915,.065);
  cleft=.0048*bell(dx,.001,.0067)*bell(z,.907,.08);
  const hood=.0043*bell(dx,-.001,.015)*bell(z,.963,.026);
  lift+=(outer+major+inner-cleft+hood)*gate*front;
  outer=(outer+major)*gate*front;inner*=gate*front;cleft*=gate*front;
  if(gate*front>.2)mask.pelvis+=ids.length;
  if(inner>.00035)mask.innerLabia+=ids.length;
 }
 const fwd=unit([n[0]*.35,-1,n[2]*.25]);
 const shift=mul(fwd,lift);
 const shade=swatches.skin.map((v,k)=>v+[.011,.01,.005][k]*(z-1)-.008*absX);
 let c=shade;
 c=mix(c,swatches.areola,clamp(areola*front*.68));
 c=mix(c,swatches.papilla,clamp(papilla*front*.38));
 c=mix(c,swatches.outer,clamp(outer*55,0,.65));
 c=mix(c,swatches.inner,clamp(inner*50,0,.58));
 c=mix(c,swatches.cleft,clamp(cleft*72,0,.60));
 for(const id of ids){
  targetP[id]=add(m.P0[id],shift);
  desired[id]=len(shift);
  targetC[id]=[...c,1];
 }
}
// Ensure actual triangle geometry remains oriented with the V38 base.
function faceSafety(scale){
 let min=1,fail=0,degenerate=0;
 for(let k=0;k<m.I.length;k+=3){
  const [a,b,c]=m.I.slice(k,k+3);
  const v0=cross(sub(m.P0[b],m.P0[a]),sub(m.P0[c],m.P0[a]));
  const L=len(v0);if(L<1e-11){degenerate++;continue;}
  const va=add(m.P0[a],mul(sub(targetP[a],m.P0[a]),scale));
  const vb=add(m.P0[b],mul(sub(targetP[b],m.P0[b]),scale));
  const vc=add(m.P0[c],mul(sub(targetP[c],m.P0[c]),scale));
  const v1=cross(sub(vb,va),sub(vc,va)),L1=len(v1);
  const alignment=dot(v0,v1)/(L*L1||1);
  min=Math.min(min,alignment);
  if(L1/L<.14||alignment<.20)fail++;
 }
 return {min,fail,degenerate};
}
let chosenScale=null,safety=null;
for(const scale of [1,.84,.7,.56,.42,.28,.16,.08,.04]){
 const test=faceSafety(scale);
 if(test.fail===0){chosenScale=scale;safety=test;break;}
}
if(chosenScale==null)throw Error('No face-safe anatomy strength found');
let changed=0,maxMove=0;
for(let i=0;i<m.P.length;i++){
 const move=mul(sub(targetP[i],m.P0[i]),chosenScale);
 m.P[i]=add(m.P0[i],move);m.C[i]=targetC[i];
 const d=len(move);
 if(d>1e-6){changed++;maxMove=Math.max(maxMove,d);}
}
// Recompute area weighted normals and smooth duplicated-position UV seams.
const normals=m.P.map(()=>[0,0,0]);
for(let k=0;k<m.I.length;k+=3){
 const [a,b,c]=m.I.slice(k,k+3),ids=[a,b,c];
 let f=cross(sub(m.P[b],m.P[a]),sub(m.P[c],m.P[a]));
 const old=unit(add(add(m.N0[a],m.N0[b]),m.N0[c]));
 if(dot(f,old)<0)f=mul(f,-1);
 for(const id of ids)normals[id]=add(normals[id],f);
}
const sumN=new Map();
for(let i=0;i<m.P.length;i++){
 const k=key(m.P[i]);sumN.set(k,add(sumN.get(k)||[0,0,0],normals[i]));
}
for(let i=0;i<m.P.length;i++){
 const nn=unit(sumN.get(key(m.P[i]))||normals[i]);
 m.N[i]=dot(nn,m.N0[i])<0?mul(nn,-1):nn;
 if(m.T){
  const old=m.T[i],axis=sub(old.slice(0,3),mul(m.N[i],dot(old.slice(0,3),m.N[i])));
  m.T[i]=[...unit(axis),old[3]];
 }
}
const a=prim.attributes;
a.POSITION=builder.addAccessor(m.P,'VEC3',5126,34962);
a.NORMAL=builder.addAccessor(m.N,'VEC3',5126,34962);
a.COLOR_0=builder.addAccessor(m.C,'VEC4',5126,34962);
a.TEXCOORD_0=builder.addAccessor(m.U,'VEC2',5126,34962);
a.JOINTS_0=builder.addAccessor(m.J,'VEC4',5123,34962);
a.WEIGHTS_0=builder.addAccessor(m.W,'VEC4',5126,34962);
if(m.T)a.TANGENT=builder.addAccessor(m.T,'VEC4',5126,34962);
prim.indices=builder.addAccessor(m.I,'SCALAR',5125,34963);
prim.extras={...(prim.extras||{}),v45AdaptiveAnatomy:true,v45Input:'V38 base + V44 validated descendant'};
builder.g.asset.generator='R36HW F11 V45 V38-derived conforming anatomical sculpt';
builder.g.extras={...(builder.g.extras||{}),V45:{
 sourceV38:s38.sha,sourceV44:s44.sha,anatomicalPrimitive:5,extraPrimitives:0,
 inputRigJoints:63,method:'reconstruct baseline, adaptive conforming tessellation, replace low-res V44 sculpt'
}};
fs.mkdirSync(path.dirname(outfile),{recursive:true});
const saved=builder.save(outfile);
const report={version:'V45',sourceV38SHA256:s38.sha,sourceV44SHA256:s44.sha,
 outputSHA256:saved.sha,outputBytes:saved.bytes,originalV44Vertices:originalCount,
 outputVertices:m.P.length,originalTriangles,outputTriangles:m.I.length/3,
 adaptiveRefinement:refinements,sculptedRegionVertices:mask,changedVertices:changed,
 maxDisplacementMeters:maxMove,geometryScale:chosenScale,faceSafety:safety,
 primitiveIndex:5,addedPrimitives:0,jointCount:63,
 acceptedVisualInS2:false,limitations:['Native S2 mesh pose and animation review not performed',
 'Sprite-derived art proportions are nonmetric','Original V38 silhouette may preserve former sportswear features']};
const reportPath=path.resolve(path.dirname(outfile),'../reports/build.json');
fs.mkdirSync(path.dirname(reportPath),{recursive:true});
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
