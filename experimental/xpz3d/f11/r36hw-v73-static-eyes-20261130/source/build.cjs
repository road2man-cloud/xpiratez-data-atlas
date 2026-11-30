#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
function buildV73(input){
 const dv=new DataView(input.buffer,input.byteOffset,input.byteLength),jl=dv.getUint32(12,true);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==input.length||dv.getUint32(16,true)!==0x4e4f534a||dv.getUint32(24+jl,true)!==0x004e4942)throw Error("Invalid GLB");
 let raw="";for(let i=20;i<20+jl;i+=8192)raw+=String.fromCharCode(...input.subarray(i,Math.min(i+8192,20+jl)));
 const g=JSON.parse(decodeURIComponent(escape(raw))),bin=input.slice(28+jl,28+jl+dv.getUint32(20+jl,true)),mesh=g.meshes[0],eyeIndices=[3,4];
 const triCount=()=>mesh.primitives.reduce((a,p)=>a+g.accessors[p.indices].count/3,0),vertexCount=()=>mesh.primitives.reduce((a,p)=>a+g.accessors[p.attributes.POSITION].count,0);
 if(g.meshes.length!==1||mesh.primitives.length!==6||triCount()!==2092||g.skins[0].joints.length!==63||g.animations?.length||g.buffers.length!==1||g.buffers[0].byteLength!==bin.length)throw Error("Wrong static source");
 const oldVertices=vertexCount(),protectedStructure=JSON.stringify([g.nodes,g.skins,g.materials,g.textures,g.images,g.samplers,mesh.primitives.filter((_,i)=>!eyeIndices.includes(i))]);
 const mats=eyeIndices.map(i=>g.materials[mesh.primitives[i].material]);
 if(mats[0].name!=="eye_white"||mats[1].name!=="eye"||JSON.stringify(mats[0].pbrMetallicRoughness)!==JSON.stringify(mats[1].pbrMetallicRoughness))throw Error("Unexpected eye materials");
 const cols={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},sizes={5121:1,5123:2,5125:4,5126:4},get={5121:"getUint8",5123:"getUint16",5125:"getUint32",5126:"getFloat32"};
 function vals(id){const a=g.accessors[id],v=g.bufferViews[a.bufferView],c=cols[a.type],s=sizes[a.componentType],stride=v.byteStride||c*s,off=(v.byteOffset||0)+(a.byteOffset||0),d=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);if(!c||!s||a.sparse)throw Error("Unsupported accessor");return Array.from({length:a.count},(_,i)=>Array.from({length:c},(_,j)=>d[get[a.componentType]](off+i*stride+j*s,true)))}
 const source=eyeIndices.map(pi=>{const p=mesh.primitives[pi];return {attrs:Object.fromEntries(Object.entries(p.attributes).map(([k,id])=>[k,vals(id)])),I:vals(p.indices).flat()}});
 const attrNames=Object.keys(source[0].attrs);
 if(source.some(m=>m.I.length!==6||m.attrs.POSITION.length!==6||JSON.stringify(Object.keys(m.attrs).sort())!==JSON.stringify(attrNames.slice().sort())))throw Error("Unexpected source eye count");
 const joint=source[0].attrs.JOINTS_0[0][0];
 if(source.some(m=>m.attrs.JOINTS_0.some((j,i)=>j[0]!==joint||Math.abs(m.attrs.WEIGHTS_0[i][0]-1)>1e-7)))throw Error("Eyes are not rigidly attached to one head joint");
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const face=mesh.primitives[0],faceP=vals(face.attributes.POSITION),faceI=vals(face.indices).flat();
 function anteriorAt(x,z){
  let best=Infinity;
  for(let f=0;f<faceI.length;f+=3){
   const [a,b,c]=faceI.slice(f,f+3).map(i=>faceP[i]),d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
   if(Math.abs(d)<1e-12)continue;
   const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,w=1-u-v;
   if(Math.min(u,v,w)>=-1e-6)best=Math.min(best,u*a[1]+v*b[1]+w*c[1]);
  }
  return best;
 }
 function fit(samples,k){
  const a=Array.from({length:3},()=>[0,0,0,0]);
  for(const s of samples){const r=[1,...s.U];for(let i=0;i<3;i++){for(let j=0;j<3;j++)a[i][j]+=r[i]*r[j];a[i][3]+=r[i]*s.P[k]}}
  for(let i=0;i<3;i++){let p=i;for(let j=i+1;j<3;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;[a[i],a[p]]=[a[p],a[i]];const d=a[i][i];if(Math.abs(d)<1e-10)throw Error("Singular eye UV fit");a[i]=a[i].map(x=>x/d);for(let j=0;j<3;j++)if(j!==i){const v=a[j][i];a[j]=a[j].map((x,k)=>x-v*a[i][k])}}
  return a.map(row=>row[3]);
 }
 // Original atlas: 192 x 96, iris at roughly (0.47,0.52).
 // Four ring UV positions are taken from existing low-poly vertices.
 // Two additional contour samples follow the atlas outline; the center
 // samples the iris rather than inventing a new texture or a floating pupil.
 const ringUV=[[.0555555559694767,.6399999856948853],[.18,.38],[.6805555820465088,.1666666716337204],[.94,.34],[.7361111044883728,.6733333468437195],[.4583333432674408,.8399999737739563]];
 const centerUV=[.47,.52],uvs=[...ringUV,centerUV];
 const UVArea=(a,b,c)=>Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*.5;
 const out=eyeIndices.map(()=>({attrs:Object.fromEntries(attrNames.map(k=>[k,[]])),I:[],ranges:[]}));
 const reports=[];
 for(const sign of [1,-1]){
  const side=sign>0?"positive-X":"negative-X",seen=new Map();
  for(const m of source)for(let i=0;i<m.attrs.POSITION.length;i++){
   const p=m.attrs.POSITION[i];if(p[0]*sign<=0)continue;
   const u=m.attrs.TEXCOORD_0[i],key=u.map(x=>Math.round(x*1e7)).join(":");
   if(!seen.has(key))seen.set(key,{P:p,U:u,C:m.attrs.COLOR_0[i]});
  }
  const samples=[...seen.values()];if(samples.length!==5)throw Error("Unexpected five source eye anchors "+side);
  const coeff=[0,1,2].map(k=>fit(samples,k)),predict=u=>coeff.map(c=>dot(c,[1,...u]));
  const ymin=Math.min(...samples.map(s=>s.P[1])),ymax=Math.max(...samples.map(s=>s.P[1]));
  const fitResidual=samples.map(s=>sub(s.P,predict(s.U)));
  function project(u){
   const dist=samples.map(s=>Math.hypot(s.U[0]-u[0],s.U[1]-u[1])),exact=dist.findIndex(d=>d<1e-6);
   if(exact>=0)return {p:samples[exact].P.slice(),C:samples[exact].C.slice(),exact:true};
   const w=dist.map(d=>1/(d*d+.003)),sum=w.reduce((a,b)=>a+b,0),p=add(predict(u),[0,1,2].map(k=>fitResidual.reduce((a,r,i)=>a+r[k]*w[i]/sum,0)));
   p[1]=clamp(p[1],ymin-.002,ymax+.002);
   return {p,C:[0,1,2,3].map(k=>samples.reduce((a,s,i)=>a+s.C[k]*w[i]/sum,0)),exact:false};
  }
  const projected=uvs.map(project);
  projected[6].p[1]-=.0007;
  // Keep novel points in the original facial socket envelope and prevent
  // them sinking behind the local anterior face. Existing anchors remain
  // byte-equivalent in position. The small front offset is capped.
  let frontAdjusted=0,maxFrontAdjustment=0;
  for(let i=0;i<projected.length;i++){
   const q=projected[i],p=q.p;
   if(p[0]*sign<.022||p[0]*sign>.067||p[2]<1.729||p[2]>1.748)throw Error("Eye point escaped measured socket "+JSON.stringify({side,i,p}));
   const front=anteriorAt(p[0],p[2]);
   if(!q.exact&&Number.isFinite(front)&&p[1]>front-.0005){
    const shift=p[1]-(front-.0005);
    if(shift<=.0045){p[1]-=shift;frontAdjusted++;maxFrontAdjustment=Math.max(maxFrontAdjustment,shift)}
   }
  }
  const P=projected.map(q=>q.p),N=P.map(()=>[0,0,0]),faces=[];
  for(let k=0;k<6;k++){
   let ids=[k,(k+1)%6,6],n=cross(sub(P[ids[1]],P[ids[0]]),sub(P[ids[2]],P[ids[0]]));
   if(n[1]>0){ids=[ids[1],ids[0],ids[2]];n=mul(n,-1)}
   if(len(n)<1e-8||n[1]>=-1e-8)throw Error("Degenerate or reversed eye face "+side);
   for(const i of ids)N[i]=add(N[i],n);faces.push(ids);
  }
  // A single continuous fan, split over the two existing identical eye
  // materials. Seam vertices reuse exact position, UV, weights and normal.
  const normals=N.map(unit);
  for(let part=0;part<2;part++){
   const dst=out[part],local=new Map(),start=dst.I.length/3;
   for(const ids of faces.slice(part*3,part*3+3))for(const i of ids){
    if(!local.has(i)){
     const id=dst.attrs.POSITION.length;local.set(i,id);
     const data={POSITION:P[i],NORMAL:normals[i],TEXCOORD_0:uvs[i],COLOR_0:projected[i].C,JOINTS_0:[joint,0,0,0],WEIGHTS_0:[1,0,0,0]};
     for(const k of attrNames){if(!data[k])throw Error("Unsupported eye attribute "+k);dst.attrs[k].push(data[k].slice())}
    }
    dst.I.push(local.get(i));
   }
   dst.ranges.push({name:side+" continuous eye / part "+(part+1),startTriangle:start,triangles:3});
  }
  let oldArea=0;
  for(const m of source)for(let i=0;i<m.I.length;i+=3){const ids=m.I.slice(i,i+3);if(m.attrs.POSITION[ids[0]][0]*sign>0)oldArea+=UVArea(...ids.map(j=>m.attrs.TEXCOORD_0[j]))}
  const newArea=faces.reduce((a,ids)=>a+UVArea(...ids.map(i=>uvs[i])),0);
  if(newArea<oldArea*1.25)throw Error("Eye atlas coverage did not improve");
  const oldFaceArea=source.reduce((a,m)=>{for(let i=0;i<m.I.length;i+=3){const ids=m.I.slice(i,i+3),q=ids.map(j=>m.attrs.POSITION[j]);if(q[0][0]*sign>0)a+=len(cross(sub(q[1],q[0]),sub(q[2],q[0])))/2}return a},0);
  const newFaceArea=faces.reduce((a,ids)=>a+len(cross(sub(P[ids[1]],P[ids[0]]),sub(P[ids[2]],P[ids[0]])))/2,0);
  const occluded=P.map(p=>p[1]-anteriorAt(p[0],p[2])).filter(v=>Number.isFinite(v)&&v>.001);
  reports.push({side,trianglesBefore:2,trianglesAfter:6,sourceAnchors:samples.length,retainedOriginalAnchors:projected.filter(q=>q.exact).length,uvAreaBefore:oldArea,uvAreaAfter:newArea,uvAreaRatio:newArea/oldArea,meshAreaBeforeSqMm:oldFaceArea*1e6,meshAreaAfterSqMm:newFaceArea*1e6,frontAdjustedVertices:frontAdjusted,maxFrontAdjustmentMm:maxFrontAdjustment*1000,projectedVertexOcclusionWarnings:occluded.length,maxOcclusionMm:occluded.length?Math.max(...occluded)*1000:0,positions:P,uvs,normals});
 }
 const blocks=[bin];let offset=bin.length;
 function append(rows,type,component,target,bounds=false){
  const c=cols[type],size=sizes[component],b=new Uint8Array(rows.length*c*size),d=new DataView(b.buffer),set={5121:"setUint8",5123:"setUint16",5125:"setUint32",5126:"setFloat32"}[component];
  for(let i=0;i<rows.length;i++)for(let j=0;j<c;j++)d[set]((i*c+j)*size,rows[i][j],true);
  const aligned=(offset+3)&~3;if(aligned>offset){blocks.push(new Uint8Array(aligned-offset));offset=aligned}
  const vi=g.bufferViews.length;g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target});blocks.push(b);offset+=b.length;
  const a={bufferView:vi,componentType:component,count:rows.length,type};
  if(bounds){a.min=Array.from({length:c},(_,k)=>Math.min(...rows.map(r=>Math.fround(r[k]))));a.max=Array.from({length:c},(_,k)=>Math.max(...rows.map(r=>Math.fround(r[k]))))}
  const id=g.accessors.length;g.accessors.push(a);return id;
 }
 for(let i=0;i<2;i++){
  const p=mesh.primitives[eyeIndices[i]],m=out[i];
  for(const k of attrNames){const a=g.accessors[p.attributes[k]];p.attributes[k]=append(m.attrs[k],a.type,a.componentType,34962,k==="POSITION"||k==="NORMAL")}
  p.indices=append(m.I.map(i=>[i]),"SCALAR",5123,34963);
  p.extras={...(p.extras||{}),ranges:m.ranges,v73EyeContour:true};
 }
 if(protectedStructure!==JSON.stringify([g.nodes,g.skins,g.materials,g.textures,g.images,g.samplers,mesh.primitives.filter((_,i)=>!eyeIndices.includes(i))]))throw Error("Non-eye structures changed");
 const triangles=triCount(),vertices=vertexCount();
 if(triangles!==2100||g.animations?.length||vertices!==oldVertices+8)throw Error("Output constraint failure");
 const aligned=(offset+3)&~3;if(aligned>offset){blocks.push(new Uint8Array(aligned-offset));offset=aligned}
 g.buffers[0].byteLength=offset;
 g.extras={...(g.extras||{}),V73:{sourceV72GitBlob:"5330746da0b4cd3fa1d2749afbe93141712cc5b9",triangles,vertices,joints:63,animationCount:0,scope:"eye primitives only",nativeS2Validated:false}};
 const js=unescape(encodeURIComponent(JSON.stringify(g))),jp=(js.length+3)&~3,total=28+jp+offset,output=new Uint8Array(total),ov=new DataView(output.buffer);
 ov.setUint32(0,0x46546c67,true);ov.setUint32(4,2,true);ov.setUint32(8,total,true);ov.setUint32(12,jp,true);ov.setUint32(16,0x4e4f534a,true);output.fill(32,20,20+jp);
 for(let i=0;i<js.length;i++)output[20+i]=js.charCodeAt(i);ov.setUint32(20+jp,offset,true);ov.setUint32(24+jp,0x004e4942,true);let at=28+jp;for(const b of blocks){output.set(b,at);at+=b.length}
 for(let i=0;i<bin.length;i++)if(output[28+jp+i]!==bin[i])throw Error("Original BIN changed");
 return {output,report:{version:"V73",sourceV72GitBlob:"5330746da0b4cd3fa1d2749afbe93141712cc5b9",bytes:total,triangles,triangleLimit:2100,vertices,verticesBefore:oldVertices,joints:63,animationCount:0,eyeTrianglesBefore:4,eyeTrianglesAfter:12,eyes:reports,unchanged:["all four non-eye primitives","original textures and materials","joint hierarchy","inverse bind matrices","original BIN bytes"],limitations:["The additional UV outline samples were selected from the original embedded eye atlas; 3D positions are inferred from the five retained anchors per eye and are not recovered from the full-density original model.","Projected face occlusion warnings are a rough geometric screen-space check, not a rendered visibility test.","No animation is embedded. S2 engine import and appearance remain untested."]}};
}
const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('node build.cjs V72.glb V73.glb');const r=buildV73(fs.readFileSync(input));fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,r.output);console.log(JSON.stringify(r.report,null,2));
