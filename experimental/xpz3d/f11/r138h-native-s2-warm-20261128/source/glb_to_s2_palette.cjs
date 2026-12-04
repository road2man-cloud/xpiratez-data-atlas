'use strict';
// R138G — real GLB bind-pose mesh -> actual native S2 CMemObject palette groups.
// Decode original embedded GLB PNG baseColor images, sample each triangle's UV,
// distribute it to FOUR per-material color strata, preserve ALL 2100 faces.
// Node built-ins only. No imitation renderer, no local Python.
const fs=require('fs'),zlib=require('zlib'),path=require('path'),crypto=require('crypto');
const [input,output,report,mode]=process.argv.slice(2);
const v78=mode==='--v78-runtime';
if(mode&&!v78)throw Error('Unknown conversion mode '+mode);
if(!input||!output||!report)throw Error('usage node glb_to_s2_palette.cjs input.glb output.xpzc report.json');
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const glb=fs.readFileSync(input);
const inputGitBlob=crypto.createHash('sha1').update('blob '+glb.length+'\0').update(glb).digest('hex');
if(v78&&inputGitBlob!=='ef3f5e3fc722ab4487754effd3579f7fd7d0ba72')throw Error('Unexpected V78 source GLB blob '+inputGitBlob);
assert(glb.toString('ascii',0,4)==='glTF'&&glb.readUInt32LE(8)===glb.length,'bad GLB');
const jsonLength=glb.readUInt32LE(12),g=JSON.parse(glb.toString('utf8',20,20+jsonLength));
const binPos=20+jsonLength;
assert(glb.toString('ascii',binPos+4,binPos+8)==='BIN\0','no embedded bin');
const bin=glb.subarray(binPos+8,binPos+8+glb.readUInt32LE(binPos));
if(v78) {
 assert(g.meshes.length===1&&g.meshes[0].primitives.length===2&&g.skins.length===1&&g.skins[0].joints.length===63,'Unexpected V78 mesh/skin');
 const meshNodes=g.nodes.filter(n=>n.mesh!==undefined);
 assert(meshNodes.length===1&&meshNodes[0].mesh===0&&meshNodes[0].skin===0&&!meshNodes[0].matrix&&!meshNodes[0].translation&&!meshNodes[0].rotation&&!meshNodes[0].scale,'Unexpected V78 mesh transform');
 const roots=g.scenes[g.scene??0].nodes;
 assert(roots.length===1&&g.nodes[roots[0]].name==='Z-up to glTF Y-up','Missing V78 Z-up wrapper');
 assert(g.meshes[0].primitives.every(p=>(p.mode??4)===4&&p.indices!==undefined),'Expected indexed triangles');
}
const types={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
const readers={5120:'readInt8',5121:'readUInt8',5122:'readUInt16LE',5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'};
function accessor(i) {
 const a=g.accessors[i],v=g.bufferViews[a.bufferView],sz=sizes[a.componentType],n=types[a.type],reader=readers[a.componentType];
 assert(a&&!a.sparse&&sz&&n&&reader,'bad accessor '+i);
 const offset=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||sz*n;
 assert(offset+(a.count-1)*stride+sz*n<=bin.length,'accessor out of bounds '+i);
 const norm=a.normalized && a.componentType!==5126;
 const div=a.componentType===5121?255:a.componentType===5123?65535:1;
 return Array.from({length:a.count},(_,j)=>Array.from({length:n},(_,k)=>{
   const value=bin[reader](offset+j*stride+k*sz);
   return norm?value/div:value;
 }));
}
function decodePNG(bytes) {
 assert(bytes.toString('hex',0,8)==='89504e470d0a1a0a','missing PNG signature');
 let ptr=8,w=0,h=0,depth=0,type=0,interlace=0,ids=[];
 while(ptr+12<=bytes.length){
  const len=bytes.readUInt32BE(ptr),tag=bytes.toString('ascii',ptr+4,ptr+8),chunk=bytes.subarray(ptr+8,ptr+8+len);
  ptr+=12+len;
  if(tag==='IHDR'){w=chunk.readUInt32BE(0);h=chunk.readUInt32BE(4);depth=chunk[8];type=chunk[9];interlace=chunk[12];}
  if(tag==='IDAT')ids.push(chunk);
  if(tag==='IEND')break;
 }
 assert(w>0&&h>0&&w<=4096&&h<=4096&&depth===8&&(type===2||type===6)&&interlace===0,'unsupported PNG type '+type);
 const channels=type===6?4:3,row=w*channels;
 const raw=zlib.inflateSync(Buffer.concat(ids));
 assert(raw.length===h*(row+1),'incorrect PNG decoded length');
 const pix=Buffer.alloc(w*h*4);let offset=0;
 const prior=Buffer.alloc(row),current=Buffer.alloc(row);
 for(let y=0;y<h;y++){
  const filter=raw[offset++];
  for(let i=0;i<row;i++){
   const a=i>=channels?current[i-channels]:0,b=prior[i],c=i>=channels?prior[i-channels]:0,v=raw[offset++];
   let x=v;
   if(filter===1)x+=a;
   else if(filter===2)x+=b;
   else if(filter===3)x+=Math.floor((a+b)/2);
   else if(filter===4){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);x+=(pa<=pb&&pa<=pc)?a:(pb<=pc?b:c);}
   else assert(filter===0,'unexpected PNG filter '+filter);
   current[i]=x&255;
  }
  for(let x=0;x<w;x++){
   const i=(y*w+x)*4,k=x*channels;
   pix[i]=current[k];pix[i+1]=current[k+1];pix[i+2]=current[k+2];pix[i+3]=channels===4?current[k+3]:255;
  }
  current.copy(prior);
 }
 return {w,h,pix};
}
const imageCache=new Map();
function imageFor(material) {
 const index=material?.pbrMetallicRoughness?.baseColorTexture?.index;
 if(index===undefined)return null;
 if(imageCache.has(index))return imageCache.get(index);
 const tex=g.textures[index],img=g.images[tex.source];
 assert(img?.bufferView!==undefined&&img.mimeType==='image/png','external/non-PNG texture '+index);
 const v=g.bufferViews[img.bufferView],o=v.byteOffset||0;
 const out=decodePNG(bin.subarray(o,o+v.byteLength));
 imageCache.set(index,out);return out;
}
function sample(img,uv) {
 if(!img||!uv)return [1,1,1];
 const x=Math.min(img.w-1,Math.max(0,Math.round(clamp(uv[0])*(img.w-1))));
 const y=Math.min(img.h-1,Math.max(0,Math.round((1-clamp(uv[1]))*(img.h-1))));
 const i=(y*img.w+x)*4;return [img.pix[i],img.pix[i+1],img.pix[i+2]].map(v=>v/255);
}
const mul=(a,b)=>a.map((v,i)=>v*b[i]);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mix=(xs)=>xs.reduce((a,c)=>add(a,c),[0,0,0]).map(v=>v/xs.length);
function posePoint(p,joints,weights) {
 let l=0,r=0;
 if(joints)for(let k=0;k<joints.length;k++){
  if([14,20,21,26,27].includes(joints[k]))l+=weights[k];
  if([13,18,19,24,25].includes(joints[k]))r+=weights[k];
 }
 l=clamp(l);r=clamp(r);const rest=Math.max(0,1-clamp(l+r));
 const angle=1.10,c=Math.cos(angle),s=Math.sin(angle);
 const rotate=(pivot,side)=>{const dx=p[0]-pivot[0],dz=p[2]-pivot[1];return [pivot[0]+dx*c+side*dz*s,p[1],pivot[1]-side*dx*s+dz*c]};
 const L=rotate([.182458,1.411317],1),R=rotate([-.182129,1.411317],-1);
 return p.map((v,k)=>v*rest+L[k]*l+R[k]*r);
}
function kindOf(meshName,materialName) {
 if(meshName.toLowerCase().includes('continuous_skin'))return 0;
 const n=materialName.toLowerCase();
 if(n.includes('hair'))return 1;
 if(n.includes('face')||n.includes('eye'))return 2;
 if(n.includes('boot')||n.includes('pants'))return 4;
 if(n.includes('jacket')||n.includes('armor'))return 3;
 return 5;
}
// V78 uses its authored mesh-local Z-up geometry without the old R36MK
// synthetic arm rotation. The XPZC v2 reader consumes Z-up points directly.
// glTF base color textures are sRGB; vertex colors and material factors are
// linear. Sample texels with clamp/linear filtering, then pack an approximate
// sRGB display palette for the existing native flat-color material path.
const srgbToLinear=x=>x<=0.04045?x/12.92:Math.pow((x+0.055)/1.055,2.4);
const linearToSrgb=x=>{x=clamp(x);return x<=0.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-0.055};
function v78Sample(img,uv) {
 const fx=clamp(uv[0])*img.w-0.5,fy=clamp(uv[1])*img.h-0.5;
 const x0=Math.floor(fx),y0=Math.floor(fy),dx=fx-x0,dy=fy-y0;
 const read=(x,y,k)=>srgbToLinear(img.pix[(Math.max(0,Math.min(img.h-1,y))*img.w+Math.max(0,Math.min(img.w-1,x)))*4+k]/255);
 return [0,1,2].map(k=>(1-dy)*((1-dx)*read(x0,y0,k)+dx*read(x0+1,y0,k))+dy*((1-dx)*read(x0,y0+1,k)+dx*read(x0+1,y0+1,k)));
}
const barycentricSamples=[[1/3,1/3,1/3],[0.6,0.2,0.2],[0.2,0.6,0.2],[0.2,0.2,0.6]];
function v78Color(inds,uvs,vcols,img,factor) {
 const samples=barycentricSamples.map(w=>{
  const interpolate=(arr,k)=>inds.reduce((sum,id,i)=>sum+w[i]*arr[id][k],0);
  const color=vcols?[0,1,2].map(k=>interpolate(vcols,k)):[1,1,1];
  const tex=img?v78Sample(img,[interpolate(uvs,0),interpolate(uvs,1)]):[1,1,1];
  return mul(mul(color,tex),factor);
 });
 return mix(samples).map(linearToSrgb);
}
// Deterministic color-space partitioning instead of mixing all head/hair/eye
// triangles into just four luminance buckets. The native adapter allows 48 groups.
function v78Buckets(tris,limit) {
 const boxes=[tris];
 while(boxes.length<limit){
  let best=-1,axis=0,score=0;
  for(let i=0;i<boxes.length;i++){
   if(boxes[i].length<2)continue;
   for(let k=0;k<3;k++){
    const vals=boxes[i].map(t=>t.rgb[k]),range=Math.max(...vals)-Math.min(...vals);
    if(range<1/255)continue;
    const mean=vals.reduce((s,v)=>s+v,0)/vals.length;
    const variance=vals.reduce((s,v)=>s+(v-mean)**2,0);
    if(variance>score){best=i;axis=k;score=variance}
   }
  }
  if(best<0)break;
  const box=boxes[best].slice().sort((a,b)=>a.rgb[axis]-b.rgb[axis]||a.order-b.order);
  const mid=Math.floor(box.length/2);boxes.splice(best,1,box.slice(0,mid),box.slice(mid));
 }
 return boxes;
}
const expectedGeometry=new Map();
function addFace(map,bytes){const key=bytes.toString('hex');map.set(key,(map.get(key)||0)+1)}
function recordOriginalFace(p,inds){
 const a=g.accessors[p.attributes.POSITION],v=g.bufferViews[a.bufferView];
 assert(a.componentType===5126&&a.type==='VEC3'&&!a.normalized,'V78 positions must be float32 vec3');
 const off=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||12;
 const parts=inds.map(i=>{assert(Number.isInteger(i)&&i>=0&&i<a.count,'V78 index out of range');return bin.subarray(off+i*stride,off+i*stride+12)});
 addFace(expectedGeometry,Buffer.concat(parts));
}
const outGroups=[],audit=[];
for(let mi=0;mi<g.meshes.length;mi++){
 const mesh=g.meshes[mi];
 for(let pi=0;pi<mesh.primitives.length;pi++){
  const p=mesh.primitives[pi];if((p.mode??4)!==4)continue;
  const pos=accessor(p.attributes.POSITION),indices=accessor(p.indices).map(x=>x[0]);
  const joints=p.attributes.JOINTS_0!==undefined?accessor(p.attributes.JOINTS_0):null;
  const weights=p.attributes.WEIGHTS_0!==undefined?accessor(p.attributes.WEIGHTS_0):null;
  const uvs=p.attributes.TEXCOORD_0!==undefined?accessor(p.attributes.TEXCOORD_0):null;
  const vcols=p.attributes.COLOR_0!==undefined?accessor(p.attributes.COLOR_0):null;
  const mat=g.materials[p.material],img=imageFor(mat),factor=(mat.pbrMetallicRoughness?.baseColorFactor||[1,1,1,1]).slice(0,3);
  const fallback=(mesh.name||'').includes('CONTINUOUS_SKIN')?[.76,.61,.52]:[.72,.69,.66];
  const kind=v78?(p.material===0?2:3):kindOf(mesh.name||'',mat.name||'');
  if(v78){
   assert(p.material===0||p.material===1,'Unexpected V78 material');
   assert(!img||uvs,'Missing UV for textured material');
   if(img){
    const t=g.textures[mat.pbrMetallicRoughness.baseColorTexture.index],s=g.samplers[t.sampler];
    assert(s.wrapS===33071&&s.wrapT===33071&&s.minFilter===9729&&s.magFilter===9729,'Unexpected V78 sampler');
   }
  }
  const triangles=[];
  assert(indices.length%3===0,'non-tri primitive');
  for(let i=0;i<indices.length;i+=3){
   const inds=indices.slice(i,i+3);
   if(v78)recordOriginalFace(p,inds);
   const verts=inds.map(k=>v78?pos[k]:posePoint(pos[k],joints?.[k],weights?.[k]));
   const uv=uvs?mix(inds.map(k=>[uvs[k][0],uvs[k][1],0])).slice(0,2):null;
   const col=v78?v78Color(inds,uvs,vcols,img,factor):img&&uv?mul(sample(img,uv),factor):vcols?mul(mix(inds.map(k=>vcols[k].slice(0,3))),factor):mul(fallback,factor);
   const rgb=col.map(x=>clamp(x)),luma=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
   triangles.push({verts,rgb,luma,order:i/3});
  }
  let buckets;
  if(v78)buckets=v78Buckets(triangles,p.material===0?32:16);
  else {
   triangles.sort((a,b)=>a.luma-b.luma);
   buckets=Array.from({length:4},(_,q)=>triangles.slice(Math.floor(q*triangles.length/4),Math.floor((q+1)*triangles.length/4)));
  }
  let nonempty=0;
  for(let q=0;q<buckets.length;q++){
   const subset=buckets[q];
   if(!subset.length)continue;
   const col=mix(subset.map(x=>x.rgb));
   const packed=col.map(x=>Math.round(clamp(x)*255));
   const packedRGB=(packed[0]<<16)|(packed[1]<<8)|packed[2];
   outGroups.push({kind,material:p.material,quantile:q,packedRGB,color:packed,vertices:subset.flatMap(x=>x.verts),triangles:subset.length});
   nonempty++;
  }
  audit.push({mesh:mesh.name,material:mat.name,kind,triangles:triangles.length,texture:!!img,paletteGroups:nonempty,meanColor:mix(triangles.map(x=>x.rgb)).map(x=>Math.round(x*255))});
 }
}
const faceCount=outGroups.reduce((s,g)=>s+g.triangles,0);
assert(faceCount===2100&&outGroups.length<=48,'budget exceeded tris='+faceCount+' groups='+outGroups.length);
const chunks=[],header=Buffer.alloc(32);header.write('XPZC');header.writeUInt32LE(2,4);header.writeUInt32LE(outGroups.length,8);header.writeUInt32LE(faceCount,12);chunks.push(header);
for(const group of outGroups){
 const h=Buffer.alloc(16);h.writeUInt32LE(group.kind,0);h.writeUInt32LE(group.triangles,4);h.writeUInt32LE(group.vertices.length,8);h.writeUInt32LE(group.packedRGB,12);chunks.push(h);
 const data=Buffer.alloc(group.vertices.length*12);
 for(let i=0;i<group.vertices.length;i++)for(let k=0;k<3;k++){
  const v=group.vertices[i][k];assert(Number.isFinite(v)&&Math.abs(v)<100,'bad coordinate');data.writeFloatLE(v,i*12+k*4);
 }
 chunks.push(data);
}
const outputBytes=Buffer.concat(chunks);
// Match the actual R138E header ABI and compare a multiset of oriented
// float32 coordinate triplets against the original index stream. Reordering
// across palette groups is allowed; dropping, duplicating or flipping faces is not.
let nativeABI=null;
if(v78){
 const b=outputBytes,groups=b.readUInt32LE(8),count=b.readUInt32LE(12);
 assert(b.toString('ascii',0,4)==='XPZC'&&b.readUInt32LE(4)===2&&groups>0&&groups<=48&&count===2100,'Native header mismatch');
 assert(b.subarray(16,32).every(x=>x===0),'Reserved header must be zero');
 let off=32,triangles=0;const got=new Map();
 for(let i=0;i<groups;i++){
  assert(off+16<=b.length,'Truncated group header');
  const kind=b.readUInt32LE(off),n=b.readUInt32LE(off+4),verts=b.readUInt32LE(off+8),color=b.readUInt32LE(off+12);off+=16;
  assert(kind<=5&&n>0&&verts===n*3&&verts<=15000&&color<=0xffffff&&off+verts*12<=b.length,'Native group mismatch');
  for(let k=0;k<n;k++)addFace(got,b.subarray(off+k*36,off+(k+1)*36));
  off+=verts*12;triangles+=n;
 }
 assert(off===b.length&&triangles===count&&got.size===expectedGeometry.size&&[...expectedGeometry].every(([k,n])=>got.get(k)===n),'Native packet geometry differs');
 nativeABI={headerBytes:32,groupHeaderBytes:16,version:2,maxGroups:48,groupCount:groups,triangleCount:triangles,allOrientedFloat32FacesPreserved:true,consumedBytes:off};
}
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,outputBytes);
const result={schema:'xpz3d.r138g.native_s2_palette/v2',sourceGLBSHA256:sha(glb),packetSHA256:sha(outputBytes),packetBytes:outputBytes.length,triangles:faceCount,groups:outGroups.length,imagesDecoded:imageCache.size,materialAudit:audit,palette:outGroups.map(({kind,material,quantile,color,triangles})=>({kind,material,quantile,color,triangles})),pose:'static weighted arms-down, preserved 2100 original triangles',nativeRenderer:'Nival S2 IGScene CreateMesh; textures sampled offline into 4 material palettes, NOT native UV texture mapping',engineVerified:false};
if(v78)Object.assign(result,{schema:'xpz3d.f11.v78.native_s2_palette/v2',inputGitBlob,pose:'authored mesh-local Z-up static geometry; no synthetic arm pose',nativeABI,sourceRigJoints:63,sourceMaterialCount:g.materials.length,paletteMethod:'4 interior barycentric samples; sRGB texture decode, clamp/linear UV sampling, linear vertex color and factor multiplication, deterministic color partitioning (32 head + 16 garment cap)',limitations:['Native packet contains static positions and flat RGB groups, not UV, normal maps or skin weights.','Native runtime shader color transfer and visual fidelity are unverified.','No S2 execution, native skinning, native texture mapping or window capture in this job.','Original GLB remains unchanged and is the full-fidelity source.']});
fs.mkdirSync(path.dirname(report),{recursive:true});
fs.writeFileSync(report,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({packet:output,bytes:result.packetBytes,sha:result.packetSHA256,triangles:faceCount,groups:outGroups.length,decodedImages:imageCache.size,materialAudit:audit}));
