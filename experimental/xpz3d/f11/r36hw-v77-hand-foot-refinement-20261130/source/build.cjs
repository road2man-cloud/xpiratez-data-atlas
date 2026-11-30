#!/usr/bin/env node
'use strict';
function build(input){
 const d=new DataView(input.buffer,input.byteOffset,input.byteLength),jl=d.getUint32(12,true);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==input.length||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(24+jl,true)!==0x004e4942)throw Error("Invalid GLB");
 let s="";for(let i=20;i<20+jl;i+=8192)s+=String.fromCharCode(...input.subarray(i,Math.min(i+8192,20+jl)));
 const g=JSON.parse(decodeURIComponent(escape(s))),bin=input.slice(28+jl),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),ps=g.meshes[0].primitives;
 const dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},sizes={5121:1,5123:2,5125:4,5126:4},get={5121:"getUint8",5123:"getUint16",5125:"getUint32",5126:"getFloat32"},counts=()=>({triangles:ps.reduce((a,p)=>a+g.accessors[p.indices].count/3,0),vertices:ps.reduce((a,p)=>a+g.accessors[p.attributes.POSITION].count,0),joints:g.skins[0].joints.length,animations:g.animations?.length||0});
 const expected={triangles:2100,vertices:1116,joints:63,animations:0};if(JSON.stringify(counts())!==JSON.stringify(expected)||ps.length!==6||bin.length!==g.buffers[0].byteLength||!g.extras?.V76)throw Error("Wrong input");
 function rows(id){let a=g.accessors[id],v=g.bufferViews[a.bufferView],c=dims[a.type],z=sizes[a.componentType];if(!c||!z||a.sparse)throw Error("Unsupported accessor");return Array.from({length:a.count},(_,i)=>Array.from({length:c},(_,j)=>dv[get[a.componentType]]((v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||c*z)+j*z,true)))}
 const protect=JSON.stringify([g.nodes,g.skins,g.materials,g.textures,g.images,g.samplers,ps.filter((_,i)=>i!==2&&i!==5)]);
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),area=(p,t)=>cross(sub(p[t[1]],p[t[0]]),sub(p[t[2]],p[t[0]])),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 function extract(pi){let p=ps[pi],a=Object.fromEntries(Object.entries(p.attributes).map(([k,id])=>[k,rows(id)])),P=a.POSITION.map(q=>mul(q,1000)),i=rows(p.indices).flat(),T=Array.from({length:i.length/3},(_,j)=>i.slice(j*3,j*3+3));return {a,P,T}}
 const h=extract(2),b=extract(5),HP=h.P.map(p=>p.slice()),BP=b.P.map(p=>p.slice());let HT=h.T.map(t=>t.slice()),BT=b.T.map(t=>t.slice());
 if(HP.length!==19||BP.length!==951||HT.length!==22||BT.length!==1888||HT[14].join()!=="9,8,12"||HT[20].join()!=="17,15,14")throw Error("Unexpected geometry");
 function topo(p,ts){let m=new Map(),seen=new Set(),dup=0,deg=0,orient=new Map();for(const t of ts){let key=t.slice().sort((a,b)=>a-b).join(":");if(seen.has(key))dup++;seen.add(key);if(len(area(p,t))<1e-7)deg++;for(let k=0;k<3;k++){let a=t[k],b=t[(k+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(":");m.set(key,(m.get(key)||0)+1);orient.set(key,(orient.get(key)||0)+(a<b?1:-1))}}return {boundary:[...m.values()].filter(x=>x===1).length,nonmanifold:[...m.values()].filter(x=>x>2).length,degenerate:deg,duplicates:dup,inconsistentEdges:[...m.entries()].filter(([k,v])=>v===2&&orient.get(k)!==0).length}}
 const before={hand:topo(h.P,h.T),body:topo(b.P,b.T)},seamPairs=[[9,273],[10,272],[11,275],[12,276],[13,382],[14,381],[17,383],[18,384]],seam=[],base=g.materials[ps[2].material].pbrMetallicRoughness.baseColorFactor;
 for(const [i,j] of seamPairs){let gap=len(sub(HP[i],BP[j]));if(gap>3||JSON.stringify(h.a.JOINTS_0[i])!==JSON.stringify(b.a.JOINTS_0[j])||JSON.stringify(h.a.WEIGHTS_0[i])!==JSON.stringify(b.a.WEIGHTS_0[j]))throw Error("Invalid wrist weld "+i);HP[i]=BP[j].slice();h.a.COLOR_0[i]=[0,1,2].map(k=>clamp(b.a.COLOR_0[j][k]/base[k],0,1)).concat(1);seam.push({handVertex:i,bodyVertex:j,gapBeforeMm:gap,gapAfterMm:0})}
 const removed=new Set([619,860]),soleReports=[];
 function toeW(i,j){return b.a.JOINTS_0[i].reduce((a,k,n)=>a+(k===j?b.a.WEIGHTS_0[i][n]:0),0)}
 function bary(p,t,q){let [a,b,c]=t.map(i=>p[i]),d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<1e-8)return null;let u=((b[1]-c[1])*(q[0]-c[0])+(c[0]-b[0])*(q[1]-c[1]))/d,v=((c[1]-a[1])*(q[0]-c[0])+(a[0]-c[0])*(q[1]-c[1]))/d,w=1-u-v;return Math.min(u,v,w)>=-1e-6?[u,v,w]:null}
 function interp(arr,t,w){return t.reduce((a,i,j)=>a+arr[i]*w[j],0)}
 const sampleW=[];for(let i=0;i<6;i++)for(let j=0;j<6-i;j++){let x=(i+1/3)/6,y=(j+1/3)/6;sampleW.push([x,y,1-x-y])}
 function triangulations(r){if(r.length<=2)return [[]];let out=[];for(let k=1;k<r.length-1;k++)for(let a of triangulations(r.slice(0,k+1)))for(let b of triangulations(r.slice(k)))out.push([...a,...b,[r[0],r[k],r[r.length-1]]]);return out}
 for(const [center,toe] of [[619,15],[860,16]]){
  let fan=BT.filter(t=>t.includes(center)),next=new Map();
  for(let t of fan){let k=t.indexOf(center),a=t[(k+1)%3],c=t[(k+2)%3];if(next.has(a))throw Error("Bad fan");next.set(a,c)}
  let ring=[next.keys().next().value];while(next.get(ring[ring.length-1])!==ring[0]){let n=next.get(ring[ring.length-1]);if(n===undefined||ring.includes(n))throw Error("Bad ring");ring.push(n)}
  if(ring.length!==fan.length||ring.length<6)throw Error("Bad sole fan");
  let z=BP.map(p=>p[2]),tw=BP.map((_,i)=>toeW(i,toe)),samples=[];
  for(let t of fan)for(let w of sampleW)samples.push({p:[0,1,2].map(k=>t.reduce((s,i,j)=>s+BP[i][k]*w[j],0)),tw:interp(tw,t,w),weight:Math.abs(area(BP,t)[2])/2/sampleW.length});
  const totalArea=fan.reduce((s,t)=>s+Math.abs(area(BP,t)[2])/2,0);let best=null,options=0;
  for(let ts of triangulations(ring)){
   if(ts.some(t=>area(BP,t)[2]>=-1e-6)||Math.abs(ts.reduce((s,t)=>s+Math.abs(area(BP,t)[2])/2,0)-totalArea)>1e-4)continue;
   let maxZ=0,maxW=0,sum=0,ws=0,minQuality=1,valid=true;
   for(let t of ts){let l=t.map((i,k)=>len(sub(BP[i],BP[t[(k+1)%3]])));let qual=2*Math.sqrt(3)*len(area(BP,t))/l.reduce((s,x)=>s+x*x,0);minQuality=Math.min(minQuality,qual)}
   for(let q of samples){let found=false;for(let t of ts){let w=bary(BP,t,q.p);if(!w)continue;let ez=Math.abs(interp(z,t,w)-q.p[2]),ew=Math.abs(interp(tw,t,w)-q.tw);maxZ=Math.max(maxZ,ez);maxW=Math.max(maxW,ew);sum+=q.weight*(ez*ez+25*ew*ew);ws+=q.weight;found=true;break}if(!found){valid=false;break}}
   if(!valid)continue;options++;let score=sum/ws+.25*maxZ*maxZ+4*maxW*maxW+2*(1-minQuality);if(!best||score<best.score)best={ts,maxZ,maxW,rms:Math.sqrt(sum/ws),minQuality,score}
  }
  if(!best||best.maxZ>8||best.maxW>.55)throw Error("No safe sole triangulation "+JSON.stringify({center,best,options}));
  BT=BT.filter(t=>!t.includes(center)).concat(best.ts);soleReports.push({center,toeJoint:toe,boundary:ring,trianglesBefore:fan.length,trianglesAfter:best.ts.length,triangulationsCompared:options,maxHeightErrorMm:best.maxZ,maxToeWeightDifference:best.maxW,weightedCombinedRms:best.rms,minTriangleQuality:best.minQuality,newTriangles:best.ts})
 }
 const toeChanges=[];for(let i of [599,600,601,844,845,846]){let dy=([600,845].includes(i)?-3.5:-1.5),dz=([600,845].includes(i)?1.5:.5);BP[i][1]+=dy;BP[i][2]+=dz;toeChanges.push({index:i,forwardMm:-dy,liftMm:dz})}
 const parent={};g.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parent[c]=i));
 const qrot=(v,q)=>{let p=q.slice(0,3),t=mul(cross(p,v),2);return add(v,add(mul(t,q[3]),cross(p,t)))},qmul=(a,b)=>[...add(add(mul(a.slice(0,3),b[3]),mul(b.slice(0,3),a[3])),cross(a.slice(0,3),b.slice(0,3))),a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
 let world=[];function visit(i){if(world[i])return world[i];let n=g.nodes[i],p=n.translation||[0,0,0],q=n.rotation||[0,0,0,1];if(n.scale&&n.scale.some(v=>Math.abs(v-1)>1e-7)||n.matrix)throw Error("Unsupported joint transform");if(parent[i]!==undefined&&parent[i]!==64){let w=visit(parent[i]);p=add(w.p,qrot(p,w.q));q=qmul(w.q,q)}return world[i]={p,q}}
 const ib=rows(g.skins[0].inverseBindMatrices),jointNodes=g.skins[0].joints;
 function skinPoint(p,j){let m=ib[j],v=mul(p,.001),q=[0,1,2].map(k=>m[k]*v[0]+m[4+k]*v[1]+m[8+k]*v[2]+m[12+k]),w=visit(jointNodes[j]);return mul(add(w.p,qrot(q,w.q)),1000)}
 function blendPoint(p,j,w){let out=[0,0,0];for(let k=0;k<4;k++)if(w[k])out=add(out,mul(skinPoint(p,j[k]),w[k]));return out}
 const thumbReports=[];
 for(const c of [{face:14,tip:8,hand:26,thumb1:33,thumb2:39},{face:20,tip:15,hand:24,thumb1:30,thumb2:36}]){
  const t=h.T[c.face],w=t.map(i=>i===c.tip?.54:.23),p=[0,1,2].map(k=>t.reduce((s,i,j)=>s+HP[i][k]*w[j],0)),n=unit(area(HP,t));if(n[1]>-.6)throw Error("Not palm anterior");
  let q,id=HP.length,parts=t.map((i,k)=>[i,t[(k+1)%3],id]),relief;
  for(let offset of [23,20,17,14,11,8,5,2]){q=add(p,mul(n,offset));HP[id]=q;if(parts.every(t2=>dot(unit(area(HP,t2)),n)>.35)){relief=offset;break}}
  if(!relief)throw Error("Thumb faces folded");
  let j=[c.hand,c.thumb1,c.thumb2,0],ww=[.25,.15,.60,0],restShift=len(sub(skinPoint(q,c.hand),blendPoint(q,j,ww))),initialRestShift=restShift;
  if(restShift>.1){let scale=.1/restShift*.95;ww=[1-.75*scale,.15*scale,.60*scale,0];restShift=len(sub(skinPoint(q,c.hand),blendPoint(q,j,ww)))}
  if(restShift>.1001)throw Error("Thumb bind mismatch "+restShift);
  for(const [key,arr] of Object.entries(h.a)){if(key==="POSITION"||key==="NORMAL")continue;if(key==="JOINTS_0")arr.push(j);else if(key==="WEIGHTS_0")arr.push(ww);else arr.push(arr[t[0]].map((_,k)=>t.reduce((s,i,l)=>s+arr[i][k]*w[l],0)))}
  thumbReports.push({side:c.hand===26?"L":"R",sourceFace:c.face,newVertex:id,baseMm:p,positionMm:q,reliefMm:relief,joints:j,weights:ww,restShiftMm:restShift,initialRestShiftMm:initialRestShift,newTriangles:parts});
 }
 HT=h.T.flatMap((t,i)=>{let q=thumbReports.find(c=>c.sourceFace===i);return q?q.newTriangles:[t.slice()]});
 if(HT.length!==h.T.length+4||BT.length!==b.T.length-4)throw Error("Triangle budget");
 const after={hand:topo(HP,HT),body:topo(BP,BT)};
 for(let k of ["hand","body"])if(after[k].boundary!==before[k].boundary||["nonmanifold","degenerate","duplicates","inconsistentEdges"].some(x=>after[k][x]>before[k][x]))throw Error("Topology regression "+JSON.stringify({before,after}));
 for(let t of b.T){if(t.some(i=>removed.has(i)))continue;let a=area(b.P,t),n=area(BP,t);if(len(a)>1e-7&&(len(n)<len(a)*.3||dot(unit(a),unit(n))<.6))throw Error("Foot surface regression "+t)}
 for(let i=0;i<h.T.length;i++){if(thumbReports.some(q=>q.sourceFace===i))continue;let t=h.T[i],a=area(h.P,t),n=area(HP,t);if(len(a)>1e-7&&(len(n)<len(a)*.5||dot(unit(a),unit(n))<.6))throw Error("Hand surface regression "+t)}
 function geom(p,ts){let n=p.map(()=>[0,0,0]);for(let t of ts){let a=area(p,t);for(let i of t)n[i]=add(n[i],a)}return n.map(unit)}
 function updateNormals(originalP,originalT,P,T,originalN){let a=geom(originalP,originalT),b=geom(P,T);return b.map((n,i)=>i>=originalN.length?n:len(sub(a[i],n))>1e-7?unit(add(originalN[i],sub(n,a[i]))):originalN[i].slice())}
 let HN=updateNormals(h.P,h.T,HP,HT,h.a.NORMAL),BN=updateNormals(b.P,b.T,BP,BT,b.a.NORMAL);
 for(const [i,j] of seamPairs){let n=unit(add(HN[i],BN[j]));HN[i]=n;BN[j]=n}
 h.a.POSITION=HP.map(p=>mul(p,.001));h.a.NORMAL=HN;b.a.POSITION=BP.map(p=>mul(p,.001));b.a.NORMAL=BN;
 let remap=new Map(),keep=BP.map((_,i)=>i).filter(i=>!removed.has(i));keep.forEach((i,j)=>remap.set(i,j));for(let k of Object.keys(b.a))b.a[k]=keep.map(i=>b.a[k][i]);BT=BT.map(t=>t.map(i=>{if(!remap.has(i))throw Error("Removed vertex referenced");return remap.get(i)}));
 let blocks=[bin],off=bin.length;function append(data,oldId,isPosition=false){let old=g.accessors[oldId],c=dims[old.type],z=sizes[old.componentType],buf=new Uint8Array(data.length*c*z),v=new DataView(buf.buffer),set={5121:"setUint8",5123:"setUint16",5125:"setUint32",5126:"setFloat32"}[old.componentType];for(let i=0;i<data.length;i++)for(let j=0;j<c;j++)v[set]((i*c+j)*z,data[i][j],true);let pad=(off+3)&~3;if(pad>off){blocks.push(new Uint8Array(pad-off));off=pad}let vi=g.bufferViews.length,oldV=g.bufferViews[old.bufferView];g.bufferViews.push({buffer:0,byteOffset:off,byteLength:buf.length,...(oldV.target?{target:oldV.target}:{})});blocks.push(buf);off+=buf.length;let a={...old,bufferView:vi,count:data.length};delete a.byteOffset;for(let k of ["min","max"])if(a[k]||isPosition)a[k]=Array.from({length:c},(_,j)=>Math[k](...data.map(r=>old.componentType===5126?Math.fround(r[j]):r[j])));let id=g.accessors.length;g.accessors.push(a);return id}
 for(const [pi,obj,ts] of [[2,h,HT],[5,b,BT]]){let p=ps[pi],count=obj.a.POSITION.length;for(let [k,id] of Object.entries(p.attributes)){if(obj.a[k].length!==count)throw Error("Attribute count "+k);p.attributes[k]=append(obj.a[k],id,k==="POSITION")}p.indices=append(ts.flat().map(x=>[x]),p.indices)}
 if(protect!==JSON.stringify([g.nodes,g.skins,g.materials,g.textures,g.images,g.samplers,ps.filter((_,i)=>i!==2&&i!==5)])||JSON.stringify(counts())!==JSON.stringify(expected))throw Error("Protected data/budget changed");
 let pad=(off+3)&~3;if(pad>off){blocks.push(new Uint8Array(pad-off));off=pad}g.buffers[0].byteLength=off;g.extras={...(g.extras||{}),V77:{sourceV76GitBlob:"35722127b277160c081da52c1b6b7ca123d888e3",scope:"paired attached thumb relief, wrist seam, toe crown, sole triangle reallocation",triangles:2100,nativeS2Validated:false}};
 let js=unescape(encodeURIComponent(JSON.stringify(g))),jp=(js.length+3)&~3,total=28+jp+off,out=new Uint8Array(total),ov=new DataView(out.buffer);ov.setUint32(0,0x46546c67,true);ov.setUint32(4,2,true);ov.setUint32(8,total,true);ov.setUint32(12,jp,true);ov.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jp);for(let i=0;i<js.length;i++)out[20+i]=js.charCodeAt(i);ov.setUint32(20+jp,off,true);ov.setUint32(24+jp,0x004e4942,true);let pos=28+jp;for(let q of blocks){out.set(q,pos);pos+=q.length}for(let i=0;i<bin.length;i++)if(out[28+jp+i]!==bin[i])throw Error("Original BIN changed");
 const report={version:"V77",sourceV76GitBlob:"35722127b277160c081da52c1b6b7ca123d888e3",...counts(),bytes:total,handPrimitiveTriangles:[h.T.length,HT.length],bodyTriangles:[b.T.length,BT.length],handPrimitiveVertices:[h.P.length,HP.length],bodyVertices:[b.P.length,keep.length],thumbReports,seam,soleReports,toeChanges,topologyBefore:before,topologyAfter:after,unchanged:["all face, hair and eye primitives","all retained body and hand joint weights except new thumb vertices","all joint hierarchy and inverse bind matrices","all textures and materials","all retained body vertex positions outside six toe crown vertices","original BIN bytes"],limitations:["Thumbs are low-poly attached reliefs, not individually separated full fingers. Relief and toe shape are inferred from existing model and bones, not measured from source sprite.","Sole changes evaluated using sampled height and toe-weight interpolation; native S2 motion, hand grip and lighting remain untested.","Original BIN is retained, so file size grows despite fixed triangle/vertex totals."]};
 return {output:out,report}
}
module.exports=build;
if(require.main===module){const fs=require('node:fs'),path=require('node:path');const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('node build.cjs V76.glb V77.glb');const r=build(fs.readFileSync(input));fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,r.output);console.log(JSON.stringify(r.report,null,2));}
