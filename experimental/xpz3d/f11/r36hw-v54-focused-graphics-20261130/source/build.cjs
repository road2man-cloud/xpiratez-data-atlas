#!/usr/bin/env node
'use strict';
/**
 * R36HW F11 V54 — directly integrated, local graphic-mesh shading.
 * Uses actual published V48 geometry; changes NORMAL and COLOR_0 of body
 * primitive 5. POSITION / JOINTS / WEIGHTS / UV / INDEX are not rewritten.
 *
 * Why: V51's local translucent shell shows block-like shading across thigh
 * contours; V52 coordinate displacements encounter 783 unstable skinny faces.
 * V54 bakes bounded directional microfacets into the continuous skin instead
 * of introducing alpha geometry or modifying the mesh silhouette.
 */
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('usage: node build.cjs V48.glb V54_RAW.glb');
const q=load(input),b=new Builder(q),g=b.g,p=g.meshes?.[0]?.primitives?.[5];
if(!p||g.skins?.[0]?.joints?.length!==63||p.attributes.COLOR_0==null)
 throw Error('V54 requires V48 skinned colorized main body, primitive 5');
const src=extract(q,0,5),P=src.positions,I=src.indices,N0=src.normals;
if(P.length<200000||I.length<1400000||!src.colors||!N0)
 throw Error('Unexpected V48 source mesh topology');
const N=N0.map(v=>v.slice()),C=src.colors.map(c=>c.length===4?c.slice():[...c,1]);
const T=p.attributes.TANGENT==null?null:values(q,p.attributes.TANGENT);
let updatedTangents=0;
const clamp=(x,a=0,z=1)=>Math.max(a,Math.min(z,x));
const smooth=(a,z,x)=>{const t=clamp((x-a)/(z-a));return t*t*(3-2*t)};
const bell=(x,c,r)=>Math.exp(-.5*((x-c)/r)**2);
const add=(a,c)=>a.map((v,i)=>v+c[i]),mul=(a,k)=>a.map(x=>x*k);
const dot=(a,c)=>a.reduce((s,v,i)=>s+v*c[i],0),len=v=>Math.hypot(...v),unit=v=>mul(v,1/(len(v)||1));
const mix=(a,c,t)=>a.map((v,i)=>v*(1-t)+c[i]*t);
const key=p=>p.map(v=>Math.round(v*1e6)).join(':');
function hash(i,j){
 let n=Math.imul(i,374761393)^Math.imul(j,668265263);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967295;
}
function noise(x,z){
 const ix=Math.floor(x),iz=Math.floor(z),dx=x-ix,dz=z-iz;
 const u=dx*dx*(3-2*dx),v=dz*dz*(3-2*dz);
 return (1-v)*((1-u)*hash(ix,iz)+u*hash(ix+1,iz))+
 v*((1-u)*hash(ix,iz+1)+u*hash(ix+1,iz+1));
}
const wedge=(x,c,width,power=1.15)=>Math.pow(Math.max(0,1-Math.abs(x-c)/width),power);
function field(x,z){
 const h=clamp((z-.803)/.225);
 const axis=.0034-.0102*h+.0034*Math.sin(2.28*Math.PI*h+.22);
 const d=x-axis;
 // Asymmetry is intentional; the image is an art contour reference, not a measurement.
 const left=wedge(d,-.027-.0025*bell(z,.886,.062),.023)*bell(z,.905,.098);
 const right=wedge(d,.028+.004*bell(z,.92,.060),.024)*bell(z,.910,.100);
 const innerL=wedge(d,-.0125+.002*h,.010)*bell(z,.906,.080);
 const innerR=wedge(d,.014+.0015*h,.011)*bell(z,.915,.084);
 // A narrow core and adjacent shoulder receive different illumination even when
 // the V48 front has a center gap and very few exact-center vertices.
 const crease=wedge(d,.0010+.0021*Math.sin(3.1*Math.PI*h),.0104)*bell(z,.907,.082);
 const upper=bell(d,.0005,.014)*bell(z,.956,.025);
 const lower=bell(d,-.002,.020)*bell(z,.836,.029);
 const hgt=.0021*left+.0026*right+.0015*innerL+.0018*innerR-
   .0016*crease+.0008*upper+.00055*lower;
 return {height:hgt,left,right,innerL,innerR,crease,upper,lower};
}
const active=new Map();
for(let i=0;i<P.length;i++){
 const pos=P[i],x=pos[0],y=pos[1],z=pos[2];
 if(z<.815||z>1.018||Math.abs(x)>.096||y>.080)continue;
 const k=key(pos);
 if(!active.has(k))active.set(k,[]);
 active.get(k).push(i);
}
let changedNormals=0,coloredVertices=0,creaseVertices=0,sideVertices=0;
let maxAngle=0,sumAngle=0,totalVertices=0;
for(const ids of active.values()){
 const pos=P[ids[0]],[x,y,z]=pos;
 let n=unit(ids.reduce((sum,i)=>add(sum,N0[i]),[0,0,0]));
 if(n[1]>-.065)continue;
 const front=clamp((-n[1]-.045)/.68)*(1-smooth(.050,.105,y));
 const gate=front*smooth(.819,.854,z)*(1-smooth(.968,1.015,z))*
    (1-smooth(.050,.095,Math.abs(x)));
 if(gate<.008)continue;
 const fx=Math.round(x/.0052)*.0052,fz=Math.round(z/.0068)*.0068,eps=.0011;
 const x0=field(fx-eps,fz),x1=field(fx+eps,fz);
 const z0=field(fx,fz-eps),z1=field(fx,fz+eps);
 const gx=clamp((x1.height-x0.height)/(2*eps),-.7,.7);
 const gz=clamp((z1.height-z0.height)/(2*eps),-.7,.7);
 // Blend limited normal tilt with original vertex normals: not a mesh position change.
 const proposal=unit([n[0]-.78*gx,n[1],n[2]-.78*gz]);
 const contour=field(x,z);
 // Limit expensive edits to feature-bearing regions rather than broad pelvis.
 const localFocus=clamp(.46*(contour.left+contour.right)+
   .67*(contour.innerL+contour.innerR)+.92*contour.crease,0,1);
 if(gate*localFocus<.045)continue;
 const emphasis=clamp(.32*(contour.left+contour.right)+
   .53*(contour.innerL+contour.innerR)+.64*contour.crease,0,.95);
 const strength=clamp(gate*localFocus*(.35+.65*emphasis),0,.73);
 const shaded=unit(mix(n,proposal,strength));
 // The limit prevents wild normals on the preexisting skinny triangles.
 let final=shaded;
 if(dot(shaded,n)<.86)final=unit(mix(n,shaded,.65));
 const angle=Math.acos(clamp(dot(final,n),-1,1));
 if(angle<.000035 && gate<.025)continue;
 const colorMix=clamp(gate*(.24*(contour.left+contour.right)+
   .34*(contour.innerL+contour.innerR)+.49*contour.crease),0,.67);
 const baseColor=ids.reduce((a,i)=>add(a,C[i].slice(0,3)),[0,0,0]).map(v=>v/ids.length);
 let pigment=mix(baseColor,[.439,.246,.219],
   clamp(gate*(contour.left+contour.right)*.19,0,.34));
 pigment=mix(pigment,[.358,.184,.176],
   clamp(gate*(contour.innerL+contour.innerR)*.28,0,.42));
 pigment=mix(pigment,[.268,.131,.143],
   clamp(gate*contour.crease*.46,0,.49));
 const grain=(noise(x*350+13,z*290+7)-.5)*.014*gate*localFocus;
 pigment=pigment.map(v=>clamp(v+grain,0,1));
 for(const id of ids){
  N[id]=final.slice();
  if(T){
   const old=T[id],axis=old.slice(0,3);
   const perpendicular=add(axis,mul(final,-dot(axis,final)));
   T[id]=[...unit(perpendicular),old[3]];
   updatedTangents++;
  }
  for(let c=0;c<3;c++)C[id][c]=pigment[c];
  // Keep original skin opacity and all other attributes intact.
  changedNormals++;coloredVertices++;
 }
 if(contour.crease*gate>.070)creaseVertices+=ids.length;
 if((contour.left+contour.right)*gate>.15)sideVertices+=ids.length;
 maxAngle=Math.max(maxAngle,angle);
 sumAngle+=angle*ids.length;totalVertices+=ids.length;
}
// Missing center-line samples should be reported rather than discarding a
// useful shaded model: the donor surface contains a genuine pelvic opening.
if(changedNormals<200||sideVertices<100)
 throw Error('Insufficient V54 local detail on actual V48 topology: '+JSON.stringify({changedNormals,creaseVertices,sideVertices}));
p.attributes.NORMAL=b.addAccessor(N,'VEC3',5126,34962);
p.attributes.COLOR_0=b.addAccessor(C,'VEC4',5126,34962);
if(T)p.attributes.TANGENT=b.addAccessor(T,'VEC4',5126,34962);
p.extras={...(p.extras||{}),V54_surfaceGraphics:true,
 positionUnchanged:true,topologyUnchanged:true,transparentOverlay:false};
g.asset.generator='R36HW F11 V54 local graphic normals and pigments on V48 skin';
g.extras={...(g.extras||{}),V54:{
 inputSHA256:q.sha,reference:'2D rotated close-up, artistic/nonmetric',
 bodyPrimitive:5,sourceGeometry:'published V48 (V38 family)',rigJoints:63,
 method:'angular contour normals and fine pigment integrated in original body',
 newPrimitives:0,vertexPositionsUnchanged:true
}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const save=b.save(output);
const report={version:'V54',inputSHA256:q.sha,rawOutputSHA256:save.sha,
 rawOutputBytes:save.bytes,mainPrimitiveTriangles:I.length/3,
 originalVertices:P.length,changedNormals,coloredVertices,updatedTangents,creaseVertices,sideVertices,
 centralCoverageWarning:creaseVertices<60?'central V48 geometry under-sampled':'none',
 focusRule:'gate times local feature strength >= 0.045',
 maximumNormalAngleDegrees:maxAngle*180/Math.PI,
 meanNormalAngleDegrees:sumAngle/(totalVertices||1)*180/Math.PI,
 joints:63,addedPrimitives:0,positionsChanged:false,indicesChanged:false,
 alphaBlendingRequired:false,limitations:[
  'Changes normals and pigment, not the silhouette of broad original thigh polygons',
  'This is a static-bind-pose GLB, native S2 render remains separate'
 ]};
const rp=path.resolve(path.dirname(output),'../reports/sculpt.json');
fs.mkdirSync(path.dirname(rp),{recursive:true});
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
