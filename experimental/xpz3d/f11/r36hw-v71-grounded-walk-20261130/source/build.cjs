#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function buildV71(input){
 const dv=new DataView(input.buffer,input.byteOffset,input.byteLength),jl=dv.getUint32(12,true);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==input.length||dv.getUint32(16,true)!==0x4e4f534a||dv.getUint32(24+jl,true)!==0x004e4942)throw Error("Bad GLB");
 let raw="";for(let i=20;i<20+jl;i+=8192)raw+=String.fromCharCode(...input.subarray(i,Math.min(i+8192,20+jl)));
 const g=JSON.parse(decodeURIComponent(escape(raw))),bin=input.slice(28+jl,28+jl+dv.getUint32(20+jl,true));
 const tri=g.meshes.reduce((n,m)=>n+m.primitives.reduce((s,p)=>s+g.accessors[p.indices].count/3,0),0),verts=g.meshes.reduce((n,m)=>n+m.primitives.reduce((s,p)=>s+g.accessors[p.attributes.POSITION].count,0),0);
 if(tri!==2098||verts!==1104||g.skins[0].joints.length!==63||g.animations.length!==4||g.buffers[0].byteLength!==bin.length)throw Error("Unexpected V70 layout");
 const protectedStructure=JSON.stringify([g.meshes,g.nodes,g.skins,g.animations]);
 const oldA=g.accessors.length,oldV=g.bufferViews.length,oldClipCount=g.animations.length;
 const skin=g.skins[0],nodes=g.nodes,byName=new Map(nodes.map((n,i)=>[n.name,i])),par=new Array(nodes.length).fill(-1);
 nodes.forEach((n,i)=>(n.children||[]).forEach(j=>par[j]=i));
 const hip=byName.get("Hip"),root=par[hip],meshNode=nodes.findIndex(n=>n.mesh===0&&n.skin===0);
 if(root!==par[meshNode]||nodes[meshNode].translation||nodes[meshNode].rotation||nodes[meshNode].scale)throw Error("Mesh-local frame mismatch");
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>mul(a,1/(len(a)||1)),qId=[0,0,0,1],qinv=q=>[-q[0],-q[1],-q[2],q[3]];
 const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 const axis=(i,deg)=>{const a=deg*Math.PI/360,q=[0,0,0,Math.cos(a)];q[i]=Math.sin(a);return q};
 const rotate=(q,v)=>{const u=q.slice(0,3),t=mul(cross(u,v),2);return add(v,add(mul(t,q[3]),cross(u,t)));};
 function arc(a,b){a=unit(a);b=unit(b);const c=dot(a,b);if(c<-.999999){const v=unit(cross(a,Math.abs(a[0])<.8?[1,0,0]:[0,1,0]));return [...v,0]}return unit([...cross(a,b),1+c]);}
 function vals(id){const a=g.accessors[id],v=g.bufferViews[a.bufferView],cols={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],size={5121:1,5123:2,5125:4,5126:4}[a.componentType],get={5121:"getUint8",5123:"getUint16",5125:"getUint32",5126:"getFloat32"}[a.componentType],stride=v.byteStride||cols*size,off=(v.byteOffset||0)+(a.byteOffset||0),d=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
  return Array.from({length:a.count},(_,i)=>Array.from({length:cols},(_,j)=>d[get](off+i*stride+j*size,true)));
 }
 function state(rot={},tr={}){
  const cache=new Array(nodes.length);
  function visit(id){
   if(cache[id])return cache[id];if(id===root||id<0)return {p:[0,0,0],q:qId};
   const n=nodes[id],a=visit(par[id]),q=unit(rot[id]||n.rotation||qId),p=tr[id]||n.translation||[0,0,0];
   return cache[id]={p:add(a.p,rotate(a.q,p)),q:unit(qmul(a.q,q))};
  }
  return nodes.map((_,id)=>visit(id));
 }
 const rest=state(),ibm=vals(skin.inverseBindMatrices);
 function mApply(a,v){return [a[0]*v[0]+a[4]*v[1]+a[8]*v[2]+a[12],a[1]*v[0]+a[5]*v[1]+a[9]*v[2]+a[13],a[2]*v[0]+a[6]*v[1]+a[10]*v[2]+a[14]]}
 const body=g.meshes[0].primitives[5],P=vals(body.attributes.POSITION),J=vals(body.attributes.JOINTS_0),W=vals(body.attributes.WEIGHTS_0);
 const ground=Math.min(...P.map(p=>p[2])),sides=[];
 for(const side of ["L","R"]){
  const sign=side==="L"?1:-1,th=byName.get(side+"_Thigh"),kn=byName.get(side+"_Leg"),ft=byName.get(side+"_Foot"),toe=byName.get(side+"_Toe"),tip=byName.get(side+"_ToeTip");
  const a=nodes[kn].translation,b=nodes[ft].translation,l1=len(a),l2=len(b);
  const samples=P.map((p,i)=>({p,i})).filter(({p,i})=>p[0]*sign>.23&&p[2]<ground+.018&&[ft,toe,tip].includes(skin.joints[J[i][W[i].indexOf(Math.max(...W[i]))]]))
   .map(({p,i})=>({i,offset:rotate(qinv(rest[ft].q),sub(p,rest[ft].p)),influences:J[i].map((j,k)=>({id:skin.joints[j],w:W[i][k],p:mApply(ibm[j],p)})).filter(x=>x.w>0)}));
  if(samples.length<6)throw Error("Missing sole vertices "+side);
  const centroid=samples.reduce((s,v)=>add(s,mul(v.offset,1/samples.length)),[0,0,0]);
  const lowest=Math.min(...samples.map(s=>s.offset[2]));
  sides.push({side,sign,th,kn,ft,toe,tip,a,b,l1,l2,samples,centroid,lowest,phase:side==="L"?0:.5});
 }
 const duration=1.6,frames=97,stride=.64,duty=.62,halfWidth=.235,clearance=.09,tau=2*Math.PI;
 const smooth=s=>s*s*s*(s*(s*6-15)+10);
 function footGoal(t,s){
  const u=t+s.phase,cycle=Math.floor(u+1e-10),phase=u-cycle,contact=-stride*(cycle-s.phase+duty/2);
  let y=contact,lift=0;
  if(phase>duty){const p=clamp((phase-duty)/(1-duty),0,1);y-=stride*smooth(p);lift=clearance*Math.sin(Math.PI*p)**2;}
  return {x:s.sign*halfWidth,y,z:ground+lift,stance:phase<=duty+1e-9,phase,cycle,lift};
 }
 const tracks=new Map(),hipTrack=[],samplesReport=[];
 const rotationNames=["L_Thigh","R_Thigh","L_Leg","R_Leg","L_Foot","R_Foot","L_UArm","R_UArm","L_LArm","R_LArm","Chest"];
 for(const name of rotationNames)tracks.set(byName.get(name),[]);
 function solveLeg(s,h,target,rot){
  const origin=add(h,nodes[s.th].translation);
  const rawD=sub(target,origin),rawLen=len(rawD),d=clamp(rawLen,Math.abs(s.l1-s.l2)+.001,s.l1+s.l2-.001);
  const dir=unit(rawD),along=(s.l1*s.l1-s.l2*s.l2+d*d)/(2*d);
  const bend=Math.sqrt(Math.max(0,s.l1*s.l1-along*along));
  const pole=[s.sign*.08,-1,0],poleDir=unit(sub(pole,mul(dir,dot(pole,dir))));
  const knee=add(origin,add(mul(dir,along),mul(poleDir,bend)));
  const endpoint=add(origin,mul(dir,d));
  const qTh=unit(qmul(arc(rotate(rest[s.th].q,s.a),sub(knee,origin)),rest[s.th].q));
  const inherited=unit(qmul(qTh,unit(nodes[s.kn].rotation||qId)));
  const qKn=unit(qmul(arc(rotate(inherited,s.b),sub(endpoint,knee)),inherited));
  rot[s.th]=qTh;rot[s.kn]=unit(qmul(qinv(qTh),qKn));rot[s.ft]=unit(qmul(qinv(qKn),qId));
  return Math.max(0,rawLen-d);
 }
 function actualFoot(s,world){
  const points=s.samples.map(sample=>{let p=[0,0,0],sum=0;for(const j of sample.influences){const m=world[j.id];p=add(p,mul(add(m.p,rotate(m.q,j.p)),j.w));sum+=j.w;}return mul(p,1/sum);});
  return {points,x:points.reduce((n,p)=>n+p[0],0)/points.length,y:points.reduce((n,p)=>n+p[1],0)/points.length,z:Math.min(...points.map(p=>p[2]))};
 }
 let reachMax=0,stanceErr=0,stanceHeight=0,penetration=0,swingErr=0,maxPointDrift=0,stanceFrames=0;
 const planted=new Map();
 for(let frame=0;frame<frames;frame++){
  const t=frame/(frames-1),goals=sides.map(s=>footGoal(t,s));
  const target=sides.map((s,i)=>[goals[i].x-s.centroid[0],goals[i].y-s.centroid[1],goals[i].z-s.lowest]);
  const h=[.024*Math.sin(tau*(t-.06)),-stride*t,1.015+.007*Math.cos(2*tau*(t-.30))];
  // Lower the pelvis only as needed to keep both ankle targets reachable.
  for(let i=0;i<2;i++){
   const s=sides[i],q=target[i],o=add(h,nodes[s.th].translation),horiz=(q[0]-o[0])**2+(q[1]-o[1])**2;
   const reach=s.l1+s.l2-.025;
   h[2]=Math.min(h[2],q[2]-nodes[s.th].translation[2]+Math.sqrt(Math.max(.001,reach*reach-horiz)));
  }
  const rot={},tr={[hip]:h};
  const w=Math.sin(tau*(t-.12)),armBend=7+4*Math.cos(tau*t);
  for(const [name,degrees,ax] of [["R_UArm",-12*w,2],["L_UArm",-12*w,2],["R_LArm",armBend,2],["L_LArm",-armBend,2],["Chest",2.4*w,2]]){
   const id=byName.get(name);rot[id]=unit(qmul(unit(nodes[id].rotation||qId),axis(ax,degrees)));
  }
  // Correct against the actual skinned sole points, not merely the ankle.
  let world,actual,maxReach;
  for(let iteration=0;iteration<9;iteration++){
   maxReach=0;for(let i=0;i<2;i++)maxReach=Math.max(maxReach,solveLeg(sides[i],h,target[i],rot));
   world=state(rot,tr);actual=sides.map(s=>actualFoot(s,world));
   if(iteration===8)break;
   for(let i=0;i<2;i++){const a=actual[i],g=goals[i],error=[g.x-a.x,g.y-a.y,g.z-a.z];const step=mul(error,Math.min(.85,.015/(len(error)||1)));target[i]=add(target[i],step);}
  }
  reachMax=Math.max(reachMax,maxReach);
  for(let i=0;i<2;i++){
   const s=sides[i],g=goals[i],a=actual[i],error=Math.hypot(a.x-g.x,a.y-g.y),ze=Math.abs(a.z-g.z);
   penetration=Math.max(penetration,ground-a.z);
   if(g.stance){
    stanceFrames++;stanceErr=Math.max(stanceErr,error);stanceHeight=Math.max(stanceHeight,ze);
    const k=s.side+":"+g.cycle;if(!planted.has(k))planted.set(k,a.points);
    const ref=planted.get(k);
    for(let j=0;j<ref.length;j++)maxPointDrift=Math.max(maxPointDrift,len(sub(a.points[j],ref[j])));
   }else swingErr=Math.max(swingErr,error,ze);
  }
  hipTrack.push(h.map(Math.fround));for(const [id,keys] of tracks){let q=unit(rot[id]||nodes[id].rotation||qId);if(keys.length&&dot(keys[keys.length-1],q)<0)q=mul(q,-1);keys.push(q.map(Math.fround));}
  if(frame%12===0||frame===frames-1)samplesReport.push({frame,t,hip:h,feet:sides.map((s,i)=>({side:s.side,stance:goals[i].stance,target:[goals[i].x,goals[i].y,goals[i].z],actual:[actual[i].x,actual[i].y,actual[i].z]}))});
 }
 // Canonicalize the endpoint so repeating the root-motion clip with an
 // accumulated stride exactly matches its first pose.
 const first=hipTrack[0];hipTrack[frames-1]=[first[0],Math.fround(first[1]-stride),first[2]];
 for(const keys of tracks.values())keys[frames-1]=keys[0].slice();
 const inPlace=hipTrack.map((p,i)=>[p[0],Math.fround(p[1]+stride*i/(frames-1)),p[2]]);
 inPlace[frames-1]=inPlace[0].slice();
 if(stanceErr>.012||stanceHeight>.012||penetration>.012||reachMax>.015||swingErr>.018)throw Error("Foot IK thresholds: "+JSON.stringify({stanceErr,stanceHeight,penetration,reachMax,swingErr,maxPointDrift}));
 let maxAngleStep=0;for(const keys of tracks.values())for(let i=1;i<keys.length;i++)maxAngleStep=Math.max(maxAngleStep,2*Math.acos(clamp(Math.abs(dot(unit(keys[i-1]),unit(keys[i]))),-1,1))*180/Math.PI);
 if(maxAngleStep>12)throw Error("Discontinuous rotation "+maxAngleStep);
 const blocks=[bin];let offset=bin.length;
 function accessor(rows,type){
  const cols=type==="SCALAR"?1:type==="VEC3"?3:4,b=new Uint8Array(rows.length*cols*4),d=new DataView(b.buffer);
  for(let i=0;i<rows.length;i++)for(let j=0;j<cols;j++)d.setFloat32((i*cols+j)*4,cols===1?rows[i]:rows[i][j],true);
  const view=g.bufferViews.length;g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length});offset+=b.length;blocks.push(b);
  const a={bufferView:view,componentType:5126,count:rows.length,type};
  if(type==="SCALAR"){a.min=[Math.fround(rows[0])];a.max=[Math.fround(rows[rows.length-1])];}
  const id=g.accessors.length;g.accessors.push(a);return id;
 }
 const time=accessor(Array.from({length:frames},(_,i)=>duration*i/(frames-1)),"SCALAR");
 const rotationAccessors=[...tracks].map(([id,keys])=>({id,out:accessor(keys,"VEC4")}));
 function append(name,positions,rootMotion){
  const a={name,samplers:[],channels:[],extras:{synthetic:true,rootMotion,cycleSeconds:duration,strideMeters:stride,groundZModel:ground,loopMode:rootMotion?"accumulate_root_displacement":"in_place",stanceDutyFactor:duty}};
  function channel(id,path,out){a.channels.push({sampler:a.samplers.length,target:{node:id,path}});a.samplers.push({input:time,output:out,interpolation:"LINEAR"});}
  channel(hip,"translation",accessor(positions,"VEC3"));for(const x of rotationAccessors)channel(x.id,"rotation",x.out);
  g.animations.push(a);
 }
 append("V71_Walk_RootMotion",hipTrack,true);append("V71_Walk_InPlace",inPlace,false);
 if(protectedStructure!==JSON.stringify([g.meshes,g.nodes,g.skins,g.animations.slice(0,oldClipCount)]))throw Error("Original structure changed");
 g.buffers[0].byteLength=offset;g.extras={...(g.extras||{}),V71:{sourceV70Blob:"51ddb32c583b0d42fe5b55f3d554f2cd3e673412",groundedWalk:true,triangles:tri,joints:63,synthetic:true,nativeS2Validated:false}};
 const js=unescape(encodeURIComponent(JSON.stringify(g))),jp=(js.length+3)&~3,total=28+jp+offset,output=new Uint8Array(total),ov=new DataView(output.buffer);
 ov.setUint32(0,0x46546c67,true);ov.setUint32(4,2,true);ov.setUint32(8,total,true);ov.setUint32(12,jp,true);ov.setUint32(16,0x4e4f534a,true);output.fill(32,20,20+jp);
 for(let i=0;i<js.length;i++)output[20+i]=js.charCodeAt(i);ov.setUint32(20+jp,offset,true);ov.setUint32(24+jp,0x004e4942,true);let at=28+jp;for(const b of blocks){output.set(b,at);at+=b.length;}
 for(let i=0;i<bin.length;i++)if(output[28+jp+i]!==bin[i])throw Error("Original BIN modified");
 return {output,report:{version:"V71",triangles:tri,triangleLimit:2100,vertices:verts,joints:63,bytes:total,preservedAnimationCount:oldClipCount,totalAnimationCount:g.animations.length,newClips:g.animations.slice(oldClipCount).map(a=>({name:a.name,channels:a.channels.length,durationSeconds:duration,frames,rootMotion:a.extras.rootMotion})),cycleSeconds:duration,strideMeters:stride,speedMetersPerSecond:stride/duration,stanceDutyFactor:duty,soleGroundZ:ground,soleSampleCounts:Object.fromEntries(sides.map(s=>[s.side,s.samples.length])),stanceSamples:stanceFrames,maximumStanceCentroidErrorMm:stanceErr*1000,maximumStanceHeightErrorMm:stanceHeight*1000,maximumSolePointDriftMm:maxPointDrift*1000,maximumGroundPenetrationMm:Math.max(0,penetration)*1000,maximumSwingTargetErrorMm:swingErr*1000,maximumAnkleReachClampMm:reachMax*1000,maximumRotationStepDegrees:maxAngleStep,preservedOriginalBinaryBytes:bin.length,addedAnimationBytes:offset-bin.length,addedAccessors:g.accessors.length-oldA,addedBufferViews:g.bufferViews.length-oldV,sourceV70Blob:"51ddb32c583b0d42fe5b55f3d554f2cd3e673412",nativeS2Validated:false,limitations:["Synthetic slow walking exercise with fixed sole orientation; no articulated toe-off or collision check.","Contact metrics are evaluated at generated keyframes in the moving model coordinate frame, not native S2.","In-place variant requires an external ground-motion speed of 0.4 m/s; root-motion variant requires accumulated displacement per cycle.","The endpoint is canonicalized to the first pose after measuring the solved frames."],samples:samplesReport}};
}
const [source,output]=process.argv.slice(2);if(!source||!output)throw Error('usage: node build.cjs V70.glb V71.glb');const built=buildV71(fs.readFileSync(source));fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,built.output);built.report.finalSHA256=crypto.createHash('sha256').update(built.output).digest('hex');console.log(JSON.stringify(built.report,null,2));
