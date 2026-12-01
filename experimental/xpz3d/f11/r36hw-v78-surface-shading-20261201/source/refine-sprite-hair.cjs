#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function build(input,profile){
 const d=new DataView(input.buffer,input.byteOffset,input.byteLength),jl=d.getUint32(12,true);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==input.length||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(24+jl,true)!==0x004e4942||d.getUint32(20+jl,true)!==input.length-28-jl)throw Error("Invalid GLB");
 let js="";for(let i=20;i<20+jl;i+=8192)js+=String.fromCharCode(...input.subarray(i,Math.min(i+8192,20+jl)));
 const g=JSON.parse(decodeURIComponent(escape(js))),bin=input.slice(28+jl),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 if(g.meshes.length!==1||g.skins.length!==1||g.skins[0].joints.length!==63||g.animations?.length||g.meshes[0].primitives.length!==4||!g.extras?.spriteHeadPalette)throw Error("Unexpected shared head source");
 const dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},sizes={5121:1,5123:2,5125:4,5126:4},read={5121:"getUint8",5123:"getUint16",5125:"getUint32",5126:"getFloat32"};
 function rows(id){const a=g.accessors[id],v=g.bufferViews[a.bufferView],n=dims[a.type],z=sizes[a.componentType];if(!n||!z||a.sparse)throw Error("Unsupported accessor");return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,k)=>dv[read[a.componentType]]((v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||n*z)+k*z,true)))}
 const prims=g.meshes[0].primitives.map(p=>({p,name:g.materials[p.material].name,pos:rows(p.attributes.POSITION),normal:rows(p.attributes.NORMAL),idx:rows(p.indices).flat()}));
 const hair=prims.find(p=>p.name==="hair");if(!hair||hair.pos.length!==44||hair.idx.length!==153)throw Error("Unexpected hair topology");
 const count=prims.reduce((n,p)=>n+p.idx.length/3,0);if(count!==190)throw Error("Unexpected triangles");
 const {width:W,height:H,pixelsPerModelUnit:S,xCenter:C,zTop:T}=profile.projection;
 if(profile.rows.length!==H||profile.rows.some(r=>r.length!==W))throw Error("Bad profile");
 const target=profile.rows.join("").split("").map(c=>c==="H"?2:c==="F"?1:0);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)},sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>Math.hypot(...a),unit=a=>{let n=norm(a);return n>1e-12?a.map(x=>x/n):[0,0,1]};
 const oldNormals=[];for(let k=0;k<hair.idx.length;k+=3){const [a,b,c]=hair.idx.slice(k,k+3).map(i=>hair.pos[i]);oldNormals.push(cross(sub(b,a),sub(c,a)))}
 // Keep facial and eye geometry untouched. Move the existing cap and locks,
 // extending side strands and reducing the original one-sided swept crown.
 function shape(p){const [width,drop,sideWidth,sideFront,crownShift,crownNarrow,frontFringe]=p;
  return hair.pos.map(([x,y,z])=>{
   const low=smooth((1.84-z)/.19),side=smooth((Math.abs(x)-.035)/.075),crown=smooth((z-1.85)/.13),front=smooth((.025-y)/.13),fringe=front*smooth((z-1.78)/.085)*(1-crown);
   return [x*(width+sideWidth*low*side-crownNarrow*crown)+crownShift*crown,y-sideFront*low*side*front,z-drop*low*(.30+.70*side)-frontFringe*fringe];
  })
 }
 function quality(pos){let minDot=1,minRatio=Infinity,maxMove=0;for(let i=0;i<pos.length;i++)maxMove=Math.max(maxMove,norm(sub(pos[i],hair.pos[i])));for(let k=0;k<hair.idx.length;k+=3){const [a,b,c]=hair.idx.slice(k,k+3).map(i=>pos[i]),n=cross(sub(b,a),sub(c,a)),o=oldNormals[k/3],ratio=norm(n)/Math.max(norm(o),1e-12),cos=dot(unit(n),unit(o));minDot=Math.min(minDot,cos);minRatio=Math.min(minRatio,ratio)}return{minDot,minRatio,maxMove}}
 function render(pos){
  const depth=new Float64Array(W*H).fill(Infinity),mask=new Uint8Array(W*H);
  for(const pr of prims){const pts=(pr===hair?pos:pr.pos).map(([x,y,z])=>[C+x*S,(T-z)*S,y]),kind=pr===hair?2:1;
   for(let k=0;k<pr.idx.length;k+=3){const [a,b,c]=pr.idx.slice(k,k+3).map(i=>pts[i]);const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-12)continue;
    const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),x1=Math.min(W-1,Math.floor(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),y1=Math.min(H-1,Math.floor(Math.max(a[1],b[1],c[1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den,w=1-u-v;if(Math.min(u,v,w)<-1e-7)continue;const i=y*W+x,z=u*a[2]+v*b[2]+w*c[2];if(z<depth[i]){depth[i]=z;mask[i]=kind}}
   }
  }
  const iou=(f)=>{let intersection=0,union=0;for(let i=0;i<mask.length;i++){const a=f(mask[i]),b=f(target[i]);intersection+=a&&b?1:0;union+=a||b?1:0}return union?intersection/union:0};
  const stats={silhouetteIoU:iou(v=>v!==0),hairIoU:iou(v=>v===2),faceIoU:iou(v=>v===1)};
  return{mask,stats,score:.40*stats.silhouetteIoU+.45*stats.hairIoU+.15*stats.faceIoU};
 }
 const neutral=[1,0,0,0,0,0,0],before=render(hair.pos);
 const limits=[[.87,1.16],[0,.085],[-.08,.30],[0,.10],[-.065,.02],[0,.25],[0,.055]];
 let best=neutral.slice(),bestScore=before.score,evaluations=0;
 function evaluate(p){evaluations++;const pos=shape(p),q=quality(pos);if(q.minDot<.50||q.minRatio<.26||q.maxMove>.15)return null;const r=render(pos);return{pos,q,r,score:r.score-.02*q.maxMove/.15}}
 for(const p of [[1,.055,.10,.055,-.025,.12,.025],[1.08,.07,.14,.075,-.035,.16,.04],[.96,.045,.22,.035,-.02,.08,.025],neutral]){const r=evaluate(p);if(r&&r.score>bestScore){best=p.slice();bestScore=r.score}}
 for(const scale of [1,.5,.25,.125]){const steps=[.08,.025,.12,.03,.02,.08,.015].map(v=>v*scale);for(let round=0;round<3;round++){let changed=false;for(let i=0;i<best.length;i++)for(const sign of [-1,1]){const p=best.slice();p[i]=clamp(p[i]+sign*steps[i],...limits[i]);if(p[i]===best[i])continue;const r=evaluate(p);if(r&&r.score>bestScore+1e-7){best=p;bestScore=r.score;changed=true}}if(!changed)break}}
 const result=evaluate(best);if(!result||result.r.score<=before.score+1e-6)throw Error("No head resemblance improvement");
 const pos=result.pos.map(p=>p.map(Math.fround)),finalQuality=quality(pos),after=render(pos);
 // Rotate authored normals by averaged local face-normal change, not a flat
 // recompute of the whole model. Coincident UV seam vertices share the delta.
 const sums=pos.map(()=>({a:[0,0,0],b:[0,0,0]}));
 for(let k=0;k<hair.idx.length;k+=3){const ids=hair.idx.slice(k,k+3),[a,b,c]=ids.map(i=>pos[i]),n=cross(sub(b,a),sub(c,a)),o=oldNormals[k/3];for(const i of ids)for(let j=0;j<3;j++){sums[i].a[j]+=o[j];sums[i].b[j]+=n[j]}}
 const groups=new Map();hair.pos.forEach((p,i)=>{const k=p.map(x=>x.toFixed(6)).join(":");if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)});
 for(const ids of groups.values()){const sum={a:[0,0,0],b:[0,0,0]};for(const i of ids)for(let j=0;j<3;j++){sum.a[j]+=sums[i].a[j];sum.b[j]+=sums[i].b[j]}for(const i of ids)sums[i]=sum}
 const normals=hair.normal.map((n,i)=>{const a=unit(sums[i].a),b=unit(sums[i].b),axis=cross(a,b),cos=clamp(dot(a,b),-1,1),sin=norm(axis);if(sin<1e-9)return n;const u=unit(axis),v=cross(u,n),k=dot(u,n);return unit(n.map((x,j)=>x*cos+v[j]*sin+u[j]*k*(1-cos))).map(Math.fround)});
 const changedRanges=[];
 function write(id,values){const a=g.accessors[id],v=g.bufferViews[a.bufferView],start=(v.byteOffset||0)+(a.byteOffset||0);if(a.componentType!==5126||a.type!=="VEC3"||a.count!==values.length||v.byteStride&&v.byteStride!==12)throw Error("Unexpected writable layout");for(let i=0;i<a.count;i++)for(let j=0;j<3;j++)dv.setFloat32(start+i*12+j*4,values[i][j],true);a.min=[0,1,2].map(j=>Math.min(...values.map(p=>p[j])));a.max=[0,1,2].map(j=>Math.max(...values.map(p=>p[j])));changedRanges.push([start,start+a.count*12])}
 write(hair.p.attributes.POSITION,pos);write(hair.p.attributes.NORMAL,normals);
 const originalBin=input.subarray(28+jl);for(let i=0;i<bin.length;i++)if(!changedRanges.some(([a,b])=>i>=a&&i<b)&&bin[i]!==originalBin[i])throw Error("Unexpected binary change");
 const parameters=Object.fromEntries(["width","lowerLockExtension","lowerSideWidth","lowerSideForward","crownShift","crownNarrowing","fringeDrop"].map((k,i)=>[k,best[i]]));
 g.asset.generator="XPZ3D F11 shared head sprite hair refinement";g.meshes[0].name="F11_SHARED_HEAD_V78_SPRITE_HAIR";g.nodes.find(n=>n.mesh===0).name=g.meshes[0].name;
 g.extras.spriteHairRefinement={sourceGitBlob:"1eae92fa12dced89ca1b2d7f9fa625b25f01818a",reference:profile.source,parameters,scope:"head-only; existing hair mesh and authored normals; no body"};
 const s=unescape(encodeURIComponent(JSON.stringify(g))),l=Math.ceil(s.length/4)*4,file=new Uint8Array(28+l+bin.length),fd=new DataView(file.buffer);for(const [i,v] of [[0,0x46546c67],[4,2],[8,file.length],[12,l],[16,0x4e4f534a],[20+l,bin.length],[24+l,0x004e4942]])fd.setUint32(i,v,true);file.fill(32,20,20+l);for(let i=0;i<s.length;i++)file[20+i]=s.charCodeAt(i);file.set(bin,28+l);
 const ascii=m=>Array.from({length:H},(_,y)=>Array.from(m.slice(y*W,(y+1)*W),x=>".FH"[x]).join(""));
 const report={sourceGitBlob:"1eae92fa12dced89ca1b2d7f9fa625b25f01818a",reference:profile.source,before:before.stats,after:after.stats,parameters,evaluations,quality:finalQuality,modifiedHairVertices:pos.filter((p,i)=>norm(sub(p,hair.pos[i]))>1e-7).length,triangles:190,vertices:146,joints:63,animations:0,bytes:file.length,nonHairBufferBytesPreserved:true,topologyPreserved:true,s2ImportTested:false,visualMethod:"front orthographic triangle material-ID mask; not a textured game render"};
 const colors=["#1b2028","#ae7846","#315d18"],panels=[target,before.mask,after.mask];
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="654" height="225" viewBox="0 0 654 225"><rect width="654" height="225" fill="#111827"/><g font-family="sans-serif" text-anchor="middle" fill="#e5e7eb" font-size="13"><text x="109" y="19">Sprite head labels</text><text x="327" y="19">V78 before</text><text x="545" y="19">Hair refinement</text></g>';
 for(let k=0;k<3;k++)for(let y=0;y<H;y++)for(let x=0;x<W;x++)svg+='<rect x="'+(17+k*218+x*8)+'" y="'+(30+y*8)+'" width="8" height="8" fill="'+colors[panels[k][y*W+x]]+'"/>';
 svg+='<g font-family="sans-serif" font-size="11" fill="#cbd5e1" text-anchor="middle"><text x="327" y="207">Hair IoU '+(100*before.stats.hairIoU).toFixed(1)+'% → '+(100*after.stats.hairIoU).toFixed(1)+'% | material masks, not rendered textures</text></g></svg>';
 return{file,report,svg,ascii:[ascii(target),ascii(before.mask),ascii(after.mask)]};
}
if(require.main===module){const [input,profile,output,report,preview]=process.argv.slice(2);if(!input||!profile||!output||!report||!preview)throw Error('Usage: node refine-sprite-hair.cjs input.glb profile.json output.glb report.json preview.svg');const u=fs.readFileSync(input),sha=crypto.createHash('sha1').update('blob '+u.length+'\0').update(u).digest('hex');if(sha!=='1eae92fa12dced89ca1b2d7f9fa625b25f01818a')throw Error('Unexpected input');const r=build(u,JSON.parse(fs.readFileSync(profile,'utf8')));for(const f of [output,report,preview])fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(output,r.file);fs.writeFileSync(report,JSON.stringify(r.report,null,2)+'\n');fs.writeFileSync(preview,r.svg)}
module.exports={build};
