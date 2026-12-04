// Native geometry INPUT, not a retail S2 resource archive or DB record.
// Exact V78 source; positions, UVs, weights, joint indices and winding preserved.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const [input,dir]=process.argv.slice(2);
const ok=(v,msg)=>{if(!v)throw Error(msg)};
ok(input&&dir,'usage: node export-v78-s2-geometry.mjs input.glb output-directory');
const glb=fs.readFileSync(input);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const blob=crypto.createHash('sha1').update('blob '+glb.length+'\0').update(glb).digest('hex');
ok(blob==='ef3f5e3fc722ab4487754effd3579f7fd7d0ba72','wrong source blob');
ok(glb.toString('ascii',0,4)==='glTF'&&glb.readUInt32LE(4)===2&&glb.readUInt32LE(8)===glb.length,'GLB header');
const jlen=glb.readUInt32LE(12),g=JSON.parse(glb.toString('utf8',20,20+jlen));
const binAt=20+jlen;
ok(glb.toString('ascii',binAt+4,binAt+8)==='BIN\0','BIN chunk');
const bin=glb.subarray(binAt+8,binAt+8+glb.readUInt32LE(binAt));
const dimensions={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const formats={5121:[1,'readUInt8'],5123:[2,'readUInt16LE'],5126:[4,'readFloatLE']};
function read(i){
 const a=g.accessors[i],v=g.bufferViews[a.bufferView],n=dimensions[a.type],fmt=formats[a.componentType];
 ok(n&&fmt&&!a.sparse&&!a.normalized&&v.buffer===0,'unsupported accessor '+i);
 const [size,method]=fmt,off=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||n*size;
 ok(off+(a.count-1)*stride+n*size<=(v.byteOffset||0)+v.byteLength&&off+(a.count-1)*stride+n*size<=bin.length,'accessor range');
 return Array.from({length:a.count},(_,j)=>Array.from({length:n},(_,k)=>bin[method](off+j*stride+k*size)));
}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),add=(a,b)=>a.map((v,i)=>v+b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.sqrt(dot(a,a)),unit=a=>mul(a,1/norm(a));
function basis(p,n,uv,indices,provided){
 const U=p.map(()=>[0,0,0]),V=p.map(()=>[0,0,0]);let degenerate=0,fallback=0;
 if(!provided)for(let i=0;i<indices.length;i+=3){
  const [a,b,c]=indices.slice(i,i+3),e=sub(p[b],p[a]),f=sub(p[c],p[a]),s=sub(uv[b],uv[a]),t=sub(uv[c],uv[a]);
  const det=s[0]*t[1]-s[1]*t[0],area=norm(cross(e,f));
  if(Math.abs(det)<1e-12||area<1e-12){degenerate++;continue}
  const u=mul(sub(mul(e,t[1]),mul(f,s[1])),area/det),v=mul(sub(mul(f,s[0]),mul(e,t[0])),area/det);
  for(const k of [a,b,c]){U[k]=add(U[k],u);V[k]=add(V[k],v)}
 }
 const values=n.map((raw,i)=>{
  ok(raw.every(Number.isFinite)&&norm(raw)>1e-8,'zero normal '+i);
  const N=unit(raw),a=provided?provided[i].slice(0,3):U[i];let b=sub(a,mul(N,dot(N,a)));
  if(norm(b)<1e-10){fallback++;const axis=Math.abs(N[0])<0.8?[1,0,0]:[0,1,0];b=sub(axis,mul(N,dot(axis,N)))}
  const T=unit(b);if(provided)ok(Math.abs(Math.abs(provided[i][3])-1)<1e-5,'tangent sign');
  const sign=provided?provided[i][3]:dot(cross(N,T),V[i])<0?-1:1;
  const B=mul(cross(N,T),sign);
  return [...N,...T,...B];
 });
 return {values,degenerate,fallback,method:provided?'authored tangent, orthonormalized; bitangent from handedness':'UV-gradient area-weighted tangent; deterministic orthogonal fallback'};
}
ok(g.meshes.length===1&&g.meshes[0].primitives.length===2&&g.skins.length===1,'source mesh structure');
const skin=g.skins[0],joints=skin.joints,parents=new Map();
ok(joints.length===63&&new Set(joints).size===63,'source joints');
for(let k=0;k<g.nodes.length;k++)for(const c of g.nodes[k].children||[]){ok(!parents.has(c),'multiple parents');parents.set(c,k)}
const roots=g.scenes[g.scene??0].nodes;
ok(roots.length===1&&g.nodes[roots[0]].name==='Z-up to glTF Y-up','coordinate wrapper');
const meshNodes=g.nodes.filter(n=>n.mesh!==undefined);
ok(meshNodes.length===1&&meshNodes[0].mesh===0&&meshNodes[0].skin===0&&!meshNodes[0].translation&&!meshNodes[0].rotation&&!meshNodes[0].scale&&!meshNodes[0].matrix,'unexpected mesh transform');
const bind=read(skin.inverseBindMatrices);
const bones=joints.map((id,i)=>{
 const n=g.nodes[id],parent=joints.indexOf(parents.get(id));
 ok(parent<i&&(parent>=0||id===skin.skeleton)&&!n.matrix,'joint hierarchy');
 const t=n.translation||[0,0,0],q=n.rotation||[0,0,0,1],s=n.scale||[1,1,1];
 ok([...t,...q,...s,...bind[i]].every(Number.isFinite)&&Math.abs(norm(q)-1)<1e-5,'joint values');
 return {index:i,node:id,name:n.name,parent,translation:t,rotationXYZW:q,scale:s,inverseBindColumnMajor:bind[i]};
});
ok(new Set(bones.map(b=>b.name)).size===63,'unique joint names');
fs.mkdirSync(dir,{recursive:true});const files=[];
function write(name,bytes){fs.writeFileSync(path.join(dir,name),bytes);files.push({name,bytes:bytes.length,sha256:hash(bytes)})}
function json(name,value){write(name,Buffer.from(JSON.stringify(value,null,2)+'\n'))}
const parts=[];
for(const p of g.meshes[0].primitives){
 const a=p.attributes,P=read(a.POSITION),N=read(a.NORMAL),UV=read(a.TEXCOORD_0),J=read(a.JOINTS_0),W=read(a.WEIGHTS_0),C=read(a.COLOR_0),I=read(p.indices).map(x=>x[0]),T=a.TANGENT===undefined?null:read(a.TANGENT);
 ok((p.mode??4)===4&&I.length%3===0&&P.length<65536&&[N,UV,J,W,C,...(T?[T]:[])].every(x=>x.length===P.length),'part shape');
 ok(I.every(i=>Number.isInteger(i)&&i>=0&&i<P.length),'index range');
 const B=basis(P,N,UV,I,T),count=P.length,tri=I.length/3;
 const file=Buffer.alloc(16+count*92+I.length*2);file.write('XSV1');file.writeUInt32LE(count,4);file.writeUInt32LE(tri,8);file.writeUInt32LE(p.material,12);
 let o=16,maxWeightError=0;
 for(let i=0;i<count;i++){
  const weights=W[i],joint=J[i],color=C[i];
  const err=Math.abs(weights.reduce((s,v)=>s+v,0)-1);maxWeightError=Math.max(maxWeightError,err);
  ok(weights.every(v=>v>=0&&v<=1)&&err<1e-4&&joint.every(j=>Number.isInteger(j)&&j>=0&&j<63),'skin weights');
  const float=[...P[i],...B.values[i],...UV[i],...weights];
  ok(float.length===18&&float.every(Number.isFinite)&&UV[i].every(v=>Math.abs(v)<15.9),'vertex values');
  for(const v of float){file.writeFloatLE(v,o);o+=4}
  for(const j of joint)file[o++]=j;
  ok(color.length===4&&color.every(v=>Number.isFinite(v)&&v>=0&&v<=1),'vertex color');
  for(const v of color){file.writeFloatLE(v,o);o+=4}
 }
 for(const i of I){file.writeUInt16LE(i,o);o+=2}
 ok(o===file.length,'size');
 const name='part-'+p.material+'.xsv';write(name,file);
 parts.push({name,material:p.material,storedVertices:count,referencedVertices:new Set(I).size,triangles:tri,tangentBasis:B.method,degenerateUVFaces:B.degenerate,fallbackTangents:B.fallback,maxWeightError});
}
ok(parts.reduce((s,p)=>s+p.triangles,0)===2100,'triangle budget');
const images=g.images.map((im,i)=>{
 const v=g.bufferViews[im.bufferView],name='image-'+i+'.png';ok(im.mimeType==='image/png'&&v.buffer===0,'embedded image');
 write(name,bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));return {name,sourceName:im.name};
});
json('skeleton.json',{coordinateSystem:'authored mesh-local Z-up; common glTF Y-up wrapper omitted for both mesh and rig',sourceInverseBindConvention:'glTF column-major, NOT converted to SHMatrix',bones});
json('materials.json',{materials:g.materials,textures:g.textures,samplers:g.samplers,images,limitations:['Native material records not created','COLOR_0 preserved per vertex in XSV1; S2 SVertex has no color field','No native UV orientation or PBR equivalence certified']});
json('geometry-input-report.json',{schema:'xpz3d.f11.v78.s2_geometry_input/v1',sourceGitBlob:blob,sourceSHA256:hash(glb),triangles:2100,joints:63,parts,files,nativeS2Executed:false,retailResourceSerialized:false,notes:['XSV1 records supply SVertex position/UV/normal/tangent basis and SVertexWeight data; no CStructureSaver archive','Normal/tangent packing delegated to actual engine CalcCompactVector','Colors, texture payloads and source skeleton kept for subsequent material/bind adapter','No native resource IDs, SHMatrix conversion or runtime animation claimed']});
console.log(JSON.stringify({parts,joints:63,files:files.length}));
