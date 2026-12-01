#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function build(input,maskRows){
 const d=new DataView(input.buffer,input.byteOffset,input.byteLength),jl=d.getUint32(12,true);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==input.length||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(24+jl,true)!==0x004e4942||d.getUint32(20+jl,true)!==input.length-28-jl)throw Error("Invalid GLB");
 let j="";for(let i=20;i<20+jl;i+=8192)j+=String.fromCharCode(...input.subarray(i,Math.min(i+8192,20+jl)));
 const g=JSON.parse(decodeURIComponent(escape(j))),bin=input.subarray(28+jl),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 if(g.meshes.length!==1||g.skins.length!==1||g.skins[0].joints.length!==63||g.animations?.length||!g.extras?.F11SharedAssembly)throw Error("Unexpected source");
 const suit=g.materials.find(m=>m.name==="F11_OPAQUE_SLATE_BLUE_TRAINING_WEAR");
 if(!suit||suit.alphaMode!=="OPAQUE")throw Error("Opaque garment required");
 const arr=id=>{const a=g.accessors[id],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],z={5121:1,5123:2,5125:4,5126:4}[a.componentType],f={5121:"getUint8",5123:"getUint16",5125:"getUint32",5126:"getFloat32"}[a.componentType];if(!n||!z||a.sparse)throw Error("Unsupported accessor");return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,k)=>dv[f]((v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||z*n)+k*z,true)))};
 const skin=g.skins[0],ibm=arr(skin.inverseBindMatrices),nodes=g.nodes,parents=new Map();nodes.forEach((n,i)=>(n.children||[]).forEach(k=>parents.set(k,i)));
 const rigRoot=skin.skeleton,idx=Object.fromEntries(nodes.map((n,i)=>[n.name,i])),prims=g.meshes[0].primitives.map(p=>({pos:arr(p.attributes.POSITION),joints:arr(p.attributes.JOINTS_0),weights:arr(p.attributes.WEIGHTS_0),indices:arr(p.indices).flat(),material:p.material}));
 const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 function mul(a,b){let o=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o}
 function trs(n,q){if(n.matrix)throw Error("Matrix joint unsupported");const [x,y,z,w]=q||n.rotation||[0,0,0,1],t=n.translation||[0,0,0],s=n.scale||[1,1,1];return [(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,...t,1]}
 function qmul(a,b){const [x,y,z,w]=a,[X,Y,Z,W]=b;return [w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z]}
 function rotations(p){
  const [arm,elbow,wrist,thigh,knee,foot]=p,rot={};
  const set=(name,degrees)=>{const i=idx[name],v=degrees*Math.PI/360;rot[i]=qmul([0,Math.sin(v),0,Math.cos(v)],nodes[i].rotation||[0,0,0,1])};
  for(const [side,s] of [["L",1],["R",-1]]){set(side+"_UArm",s*arm);set(side+"_LArm",s*elbow);set(side+"_Hand",s*wrist);set(side+"_Thigh",-s*thigh);set(side+"_Leg",s*knee);set(side+"_Foot",s*foot)}
  return rot;
 }
 function positions(p){
  const rot=rotations(p),cache=new Map();
  function world(i){if(cache.has(i))return cache.get(i);const local=trs(nodes[i],rot[i]),m=i===rigRoot?local:mul(world(parents.get(i)),local);cache.set(i,m);return m}
  const mats=skin.joints.map((i,k)=>mul(world(i),ibm[k]));
  return prims.map(pr=>pr.pos.map((v,i)=>{let out=[0,0,0],sw=0;for(let k=0;k<4;k++){const w=pr.weights[i][k];if(w<=0)continue;const m=mats[pr.joints[i][k]];for(let r=0;r<3;r++)out[r]+=w*(m[r]*v[0]+m[4+r]*v[1]+m[8+r]*v[2]+m[12+r]);sw+=w}if(Math.abs(sw-1)>.001)throw Error("Weights not normalized");return out}));
 }
 const W=116,H=107,C=57.5,target=new Uint8Array(W*H),rr=maskRows.split(";");
 if(rr.length!==H)throw Error("Bad mask rows");
 rr.forEach((row,y)=>row.split(",").forEach(run=>{const [a,b]=run.split(":").map(Number);for(let x=a;x<=b;x++)target[y*W+x+28]=1}));
 const targetArea=target.reduce((a,b)=>a+b,0);
 function raster(p,retain=false){
  const pts=positions(p),all=pts.flat(),top=Math.max(...all.map(v=>v[2])),bot=Math.min(...all.map(v=>v[2])),scale=106/(top-bot),r=new Uint8Array(W*H);
  const xy=pts.map(a=>a.map(v=>[C+v[0]*scale,(top-v[2])*scale,v[1]]));
  const depth=retain?new Float32Array(W*H).fill(Infinity):null,mat=retain?new Int16Array(W*H).fill(-1):null;
  for(let k=0;k<prims.length;k++){const ind=prims[k].indices,pos=xy[k];for(let n=0;n<ind.length;n+=3){const [a,b,c]=[pos[ind[n]],pos[ind[n+1]],pos[ind[n+2]]],den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-10)continue;const minx=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),maxx=Math.min(W-1,Math.floor(Math.max(a[0],b[0],c[0]))),miny=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),maxy=Math.min(H-1,Math.floor(Math.max(a[1],b[1],c[1])));for(let y=miny;y<=maxy;y++)for(let x=minx;x<=maxx;x++){const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den,w=1-u-v;if(Math.min(u,v,w)<-1e-6)continue;const i=y*W+x;r[i]=1;if(retain){const z=u*a[2]+v*b[2]+w*c[2];if(z<depth[i]){depth[i]=z;mat[i]=prims[k].material}}}}}
  let inter=0,union=0,minx=W,maxx=0,area=0;for(let i=0;i<r.length;i++){inter+=r[i]&target[i];union+=r[i]|target[i];if(r[i]){area++;minx=Math.min(minx,i%W);maxx=Math.max(maxx,i%W)}}
  const stats={iou:inter/union,area,intersection:inter,union,width:maxx-minx+1,worldWidth:Math.max(...all.map(v=>v[0]))-Math.min(...all.map(v=>v[0])),worldHeight:top-bot};
  return retain?{stats,mask:r,mat,pts}:stats;
 }
 const before=raster([0,0,0,0,0,0],true);
 const limits=[[45,78],[-10,18],[-30,15],[8,28],[-5,15],[0,22]],seed=[61,4,-12,17,4,11];
 let best=seed.slice(),score=raster(best).iou,evaluations=1;
 for(const step of [6,3,1])for(let round=0;round<3;round++){let changed=false;for(let i=0;i<best.length;i++)for(const s of [-1,1]){const p=best.slice();p[i]=Math.max(limits[i][0],Math.min(limits[i][1],p[i]+s*step));if(p[i]===best[i])continue;const z=raster(p).iou;evaluations++;if(z>score+1e-8){best=p;score=z;changed=true}}if(!changed)break}
 const after=raster(best,true);
 if(after.stats.iou<=before.stats.iou)throw Error("No silhouette improvement");
 const rot=rotations(best);for(const [i,q] of Object.entries(rot))g.nodes[Number(i)].rotation=q;
 const beforeColor=[...suit.pbrMetallicRoughness.baseColorFactor];suit.name="F11_OPAQUE_OLIVE_TRAINING_WEAR";suit.pbrMetallicRoughness.baseColorFactor=[0.075,0.095,0.035,1];
 g.meshes[0].name="F11_V25_V78_SPRITE_POSE_CLOTHED";g.nodes.find(n=>n.mesh===0).name="F11_V25_V78_SPRITE_POSE_CLOTHED";
 g.asset.generator="XPZ3D F11 sprite silhouette pose fit";
 g.extras.F11SpritePoseFit={sourceGitBlob:"95735c8fdbbde6fceaee168d5cff513794e94160",reference:"body500_F11_pir.gif",scope:"opaque clothed pose variant; no anatomical surface alteration",anglesDegrees:{upperArm:best[0],forearm:best[1],wrist:best[2],thigh:best[3],knee:best[4],foot:best[5]},method:"CPU skinning front orthographic silhouette fit, rotations only; original inverse bind matrices and geometry preserved"};
 const s=unescape(encodeURIComponent(JSON.stringify(g))),l=Math.ceil(s.length/4)*4,file=new Uint8Array(28+l+bin.length),fd=new DataView(file.buffer);
 for(const [i,v] of [[0,0x46546c67],[4,2],[8,file.length],[12,l],[16,0x4e4f534a],[20+l,bin.length],[24+l,0x004e4942]])fd.setUint32(i,v,true);
 file.fill(32,20,20+l);for(let i=0;i<s.length;i++)file[20+i]=s.charCodeAt(i);file.set(bin,28+l);
 for(let i=0;i<bin.length;i++)if(bin[i]!==file[28+l+i])throw Error("BIN changed");
 const palette=["#b47b45","#254a13","#e5e5db","#612e54","#b47b45","#586b35"];
 function svgPanel(mask,mat,x){let out="";for(let y=0;y<H;y++){let start=0;while(start<W){const i=y*W+start;if(!mask[i]){start++;continue}const color=mat?palette[mat[i]]||"#697d59":"#a1a1aa";let end=start+1;while(end<W&&mask[y*W+end]&&(!mat||mat[y*W+end]===mat[i]))end++;out+='<rect x="'+(x+start*2)+'" y="'+(38+y*2)+'" width="'+((end-start)*2)+'" height="2" fill="'+color+'"/>';start=end}}return out}
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="736" height="278" viewBox="0 0 736 278"><rect width="736" height="278" fill="#161b22"/><g font-family="sans-serif" font-size="13" fill="#f1f5f9" text-anchor="middle"><text x="120" y="21">Sprite outline</text><text x="368" y="21">Before | IoU '+(100*before.stats.iou).toFixed(1)+'%</text><text x="616" y="21">Fitted | IoU '+(100*after.stats.iou).toFixed(1)+'%</text></g>'+svgPanel(target,null,4)+svgPanel(before.mask,before.mat,252)+svgPanel(after.mask,after.mat,500)+'<text x="368" y="269" font-family="sans-serif" font-size="11" fill="#cbd5e1" text-anchor="middle">Orthographic CPU-skinned masks; material IDs only, not a game render.</text></svg>';
 const triangles=prims.reduce((n,p)=>n+p.indices.length/3,0),vertices=prims.reduce((n,p)=>n+p.pos.length,0);
 return {file,svg,report:{sourceGitBlob:"95735c8fdbbde6fceaee168d5cff513794e94160",target:{bbox:[49,41,108,147],width:60,height:107,pixels:targetArea},before:before.stats,after:after.stats,anglesDegrees:g.extras.F11SpritePoseFit.anglesDegrees,evaluations,triangles,vertices,joints:63,animations:0,bytes:file.length,geometryAndInverseBindBinaryIdentical:true,garment:{before:beforeColor,after:suit.pbrMetallicRoughness.baseColorFactor,alphaMode:suit.alphaMode},poseOnly:true,render:"CPU orthographic mask, not native S2",s2ImportTested:false}};
}
if(require.main===module){const [input,profile,output,report,preview]=process.argv.slice(2);if(!input||!profile||!output||!report||!preview)throw Error('Usage: node fit-sprite-pose.cjs input.glb mask.json output.glb report.json preview.svg');const u=fs.readFileSync(input),sha=crypto.createHash('sha1').update('blob '+u.length+'\0').update(u).digest('hex');if(sha!=='95735c8fdbbde6fceaee168d5cff513794e94160')throw Error('Wrong input');const r=build(u,JSON.parse(fs.readFileSync(profile,'utf8')).rows);for(const f of [output,report,preview])fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(output,r.file);fs.writeFileSync(report,JSON.stringify(r.report,null,2)+'\n');fs.writeFileSync(preview,r.svg)}
module.exports={build};
