#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function build(input,profile){
 const u=new Uint8Array(input.buffer,input.byteOffset,input.byteLength),d=new DataView(u.buffer,u.byteOffset,u.byteLength),jl=d.getUint32(12,true);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==u.length||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(24+jl,true)!==0x004e4942)throw Error("Invalid GLB");
 let j="";for(let i=20;i<20+jl;i+=8192)j+=String.fromCharCode(...u.subarray(i,Math.min(i+8192,20+jl)));
 const g=JSON.parse(decodeURIComponent(escape(j))),bin=u.subarray(28+jl),align=n=>Math.ceil(n/4)*4;
 if(g.extras?.sourceGitBlob!=="b74e9a6ad0ff436337333b07595967eefab26e94"||g.meshes.length!==1||g.skins.length!==1||g.skins[0].joints.length!==63||g.animations?.length||g.meshes[0].primitives.length!==4||g.materials.length!==4)throw Error("Expected shared head GLB");
 if(d.getUint32(20+jl,true)!==bin.length)throw Error("Wrong BIN length");
 const unique=n=>{const m=g.materials.filter(m=>m.name===n);if(m.length!==1)throw Error("Expected unique "+n);return m[0].pbrMetallicRoughness};
 const face=unique("face"),eye=unique("eye");unique("hair");unique("eye_white");
 const rgb=x=>x.map(c=>{const n=c/255;return n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4});
 const luma=x=>x[0]*0.2126+x[1]*0.7152+x[2]*0.0722,round=x=>Math.round(x*1000000)/1000000,clamp=x=>Math.max(0,Math.min(1,x));
 const prevFace=[...face.baseColorFactor],prevEye=[...eye.baseColorFactor],f=rgb(profile.face.medianSRGB),targetLuma=luma(prevFace)*profile.face.luminanceMultiplier,oldScale=targetLuma/luma(prevFace),refScale=targetLuma/luma(f),w=profile.face.chromaBlend;
 face.baseColorFactor=prevFace.slice(0,3).map((v,i)=>round(clamp((1-w)*v*oldScale+w*f[i]*refScale))).concat(prevFace[3]);
 const e=rgb(profile.eye.medianSRGB),peak=Math.max(...e),ew=profile.eye.tintBlend;
 eye.baseColorFactor=prevEye.slice(0,3).map((v,i)=>round(clamp(v*((1-ew)+ew*e[i]/peak)))).concat(prevEye[3]);
 const triangles=g.meshes[0].primitives.reduce((s,p)=>s+g.accessors[p.indices].count/3,0),vertices=g.meshes[0].primitives.reduce((s,p)=>s+g.accessors[p.attributes.POSITION].count,0);
 if(triangles!==190||vertices!==146)throw Error("Unexpected topology");
 g.asset.generator="XPZ3D F11 shared head palette";
 g.extras.spriteHeadPalette={sourceHeadBlob:"8c7c62f1424fef1821badd0ec6fb4892b60600be",profileVersion:profile.version,method:"sRGB to linear chroma blend, preserve existing green hair atlas, tentative eye tint"};
 const s=unescape(encodeURIComponent(JSON.stringify(g))),l=align(s.length),file=new Uint8Array(28+l+bin.length),fd=new DataView(file.buffer);
 for(const [i,v] of [[0,0x46546c67],[4,2],[8,file.length],[12,l],[16,0x4e4f534a],[20+l,bin.length],[24+l,0x004e4942]])fd.setUint32(i,v,true);
 file.fill(32,20,20+l);for(let i=0;i<s.length;i++)file[20+i]=s.charCodeAt(i);file.set(bin,28+l);
 for(let i=0;i<bin.length;i++)if(bin[i]!==file[28+l+i])throw Error("BIN mismatch");
 return {file,report:{sourceHeadBlob:"8c7c62f1424fef1821badd0ec6fb4892b60600be",triangles,vertices,joints:63,animations:0,bytes:file.length,face:{before:prevFace,after:face.baseColorFactor},eye:{before:prevEye,after:eye.baseColorFactor},hair:"unchanged",binaryBufferByteIdentical:true,geometryModified:false,bodyPrimitives:0,renderTested:false,s2ImportTested:false}};
}
if(require.main===module){const [input,profile,output,report]=process.argv.slice(2);if(!input||!profile||!output||!report)throw Error('Usage: node apply-head-palette.cjs input.glb profile.json output.glb report.json');const bytes=fs.readFileSync(input),sha=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');if(sha!=='8c7c62f1424fef1821badd0ec6fb4892b60600be')throw Error('Wrong input blob');const r=build(bytes,JSON.parse(fs.readFileSync(profile,'utf8')));for(const f of [output,report])fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(output,r.file);fs.writeFileSync(report,JSON.stringify(r.report,null,2)+'\n');}
module.exports={build};
