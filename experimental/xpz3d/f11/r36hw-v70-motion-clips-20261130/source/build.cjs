#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function buildV70(input){
 const dv=new DataView(input.buffer,input.byteOffset,input.byteLength);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==input.length)throw Error("Invalid source GLB");
 const jl=dv.getUint32(12,true);
 if(dv.getUint32(16,true)!==0x4e4f534a||dv.getUint32(24+jl,true)!==0x004e4942)throw Error("Unexpected GLB chunks");
 let raw="";for(let i=20;i<20+jl;i+=8192)raw+=String.fromCharCode(...input.subarray(i,Math.min(i+8192,20+jl)));
 const g=JSON.parse(decodeURIComponent(escape(raw)));
 const originalBin=input.slice(28+jl,28+jl+dv.getUint32(20+jl,true));
 const originalLength=g.buffers[0].byteLength;
 if(g.buffers.length!==1||originalLength!==originalBin.length||g.animations?.length)throw Error("Unexpected source buffer or animation layout");
 const tri=g.meshes.reduce((n,m)=>n+m.primitives.reduce((t,p)=>t+g.accessors[p.indices].count/3,0),0);
 const verts=g.meshes.reduce((n,m)=>n+m.primitives.reduce((t,p)=>t+g.accessors[p.attributes.POSITION].count,0),0);
 if(tri!==2098||verts!==1104||g.skins[0].joints.length!==63)throw Error("Unexpected V69 topology or rig");
 const originalMesh=JSON.stringify(g.meshes),originalNodes=JSON.stringify(g.nodes),originalSkins=JSON.stringify(g.skins),originalAccessors=g.accessors.length,originalViews=g.bufferViews.length;
 const jointNames=new Map(g.skins[0].joints.map(i=>[g.nodes[i].name,i]));
 const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 const axis=(i,a)=>{const h=a*Math.PI/360,q=[0,0,0,Math.cos(h)];q[i]=Math.sin(h);return q;};
 const norm=q=>{const l=Math.hypot(...q);return q.map(x=>x/l);};
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const tau=2*Math.PI, pulse=t=>(1-Math.cos(tau*t))/2, wave=t=>Math.sin(tau*t), alt=t=>Math.sin(tau*t+Math.PI);
 const track=(name,a,fn)=>({name,axis:a,fn});
 const clips=[
  {name:"V70_Idle",duration:3,tracks:[track("Spine",0,t=>1.2*wave(t)),track("Chest",0,t=>2*wave(t)),track("Head",0,t=>-.9*wave(t)),track("R_Clavicle",1,t=>1.4*wave(t)),track("L_Clavicle",1,t=>-1.4*wave(t))]},
  {name:"V70_Arm_Bend",duration:2.4,tracks:[track("R_UArm",2,t=>22*pulse(t)),track("L_UArm",2,t=>-22*pulse(t)),track("R_LArm",2,t=>45*pulse(t)),track("L_LArm",2,t=>-45*pulse(t)),track("R_Hand",1,t=>18*pulse(t)),track("L_Hand",1,t=>-18*pulse(t))]},
  {name:"V70_Leg_Bend",duration:2.8,tracks:[track("R_Thigh",0,t=>-18*pulse(t)),track("L_Thigh",0,t=>-18*pulse(t)),track("R_Leg",0,t=>45*pulse(t)),track("L_Leg",0,t=>45*pulse(t)),track("R_Foot",0,t=>-18*pulse(t)),track("L_Foot",0,t=>-18*pulse(t))]},
  {name:"V70_Alternating_Limbs",duration:1.6,tracks:[track("R_Thigh",0,t=>22*wave(t)),track("L_Thigh",0,t=>22*alt(t)),track("R_Leg",0,t=>32*Math.max(0,wave(t))),track("L_Leg",0,t=>32*Math.max(0,alt(t))),track("R_Foot",0,t=>-12*wave(t)),track("L_Foot",0,t=>-12*alt(t)),track("R_UArm",2,t=>-14*wave(t)),track("L_UArm",2,t=>-14*wave(t)),track("R_LArm",2,t=>12*pulse(t)),track("L_LArm",2,t=>-12*pulse(t)),track("Chest",2,t=>2.5*wave(t))]}
 ];
 const blocks=[originalBin];let offset=originalBin.length;
 function accessor(rows,type){
  const cols=type==="SCALAR"?1:4,bytes=new Uint8Array(rows.length*cols*4),d=new DataView(bytes.buffer);
  for(let i=0;i<rows.length;i++)for(let j=0;j<cols;j++)d.setFloat32((i*cols+j)*4,cols===1?rows[i]:rows[i][j],true);
  const view=g.bufferViews.length;g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length});
  offset+=bytes.length;blocks.push(bytes);
  const a={bufferView:view,byteOffset:0,componentType:5126,count:rows.length,type};
  if(type==="SCALAR"){a.min=[Math.fround(rows[0])];a.max=[Math.fround(rows[rows.length-1])];}
  const id=g.accessors.length;g.accessors.push(a);return id;
 }
 g.animations=[];const summaries=[];
 for(const c of clips){
  const frames=Math.ceil(c.duration*30)+1,time=Array.from({length:frames},(_,i)=>Math.fround(c.duration*i/(frames-1)));
  const ti=accessor(time,"SCALAR"),a={name:c.name,samplers:[],channels:[],extras:{synthetic:true,loop:true,source:"V69 rest pose",rootMotion:false}};
  let maximumAngle=0,maximumNormError=0,maxStep=0;
  for(const tr of c.tracks){
   const id=jointNames.get(tr.name);if(id===undefined)throw Error("Missing joint "+tr.name);
   const base=norm(g.nodes[id].rotation||[0,0,0,1]);const keys=[];
   for(let i=0;i<frames;i++){
    const t=i/(frames-1),angle=tr.fn(t);maximumAngle=Math.max(maximumAngle,Math.abs(angle));
    let q=norm(qmul(base,axis(tr.axis,angle)));
    if(i&&dot(keys[i-1],q)<0)q=q.map(v=>-v);
    q=q.map(Math.fround);
    if(i===frames-1)q=keys[0].slice();
    maximumNormError=Math.max(maximumNormError,Math.abs(Math.hypot(...q)-1));
    if(i)maxStep=Math.max(maxStep,2*Math.acos(Math.max(-1,Math.min(1,Math.abs(dot(norm(keys[i-1]),norm(q))))))*180/Math.PI);
    keys.push(q);
   }
   if(keys[0].some((v,i)=>v!==keys[keys.length-1][i]))throw Error("Non-looping track");
   const out=accessor(keys,"VEC4"),s=a.samplers.length;
   a.samplers.push({input:ti,output:out,interpolation:"LINEAR"});a.channels.push({sampler:s,target:{node:id,path:"rotation"}});
  }
  if(maximumNormError>1e-6||maxStep>15)throw Error("Quaternion continuity failure "+c.name);
  g.animations.push(a);summaries.push({name:c.name,durationSeconds:Math.fround(c.duration),frames,channels:a.channels.length,joints:c.tracks.map(t=>t.name),maxOffsetDegrees:maximumAngle,maxFrameStepDegrees:maxStep,maxQuaternionNormError:maximumNormError});
 }
 g.buffers[0].byteLength=offset;
 g.extras={...(g.extras||{}),V70:{sourceV69GitBlob:"f7006628c443c52fab68ade6b3cf446d93c152f7",animationClips:4,triangles:tri,vertices:verts,joints:63,restGeometryUnchanged:true,nativeS2Validated:false}};
 if(originalMesh!==JSON.stringify(g.meshes)||originalNodes!==JSON.stringify(g.nodes)||originalSkins!==JSON.stringify(g.skins))throw Error("Protected glTF structure changed");
 const js=unescape(encodeURIComponent(JSON.stringify(g))),jp=(js.length+3)&~3;
 const total=12+8+jp+8+offset,output=new Uint8Array(total),ov=new DataView(output.buffer);
 ov.setUint32(0,0x46546c67,true);ov.setUint32(4,2,true);ov.setUint32(8,total,true);ov.setUint32(12,jp,true);ov.setUint32(16,0x4e4f534a,true);
 output.fill(32,20,20+jp);for(let i=0;i<js.length;i++)output[20+i]=js.charCodeAt(i);
 ov.setUint32(20+jp,offset,true);ov.setUint32(24+jp,0x004e4942,true);let at=28+jp;
 for(const b of blocks){output.set(b,at);at+=b.length;}
 for(let i=0;i<originalBin.length;i++)if(output[28+jp+i]!==originalBin[i])throw Error("Protected original BIN bytes changed");
 return {output,report:{version:"V70",sourceV69GitBlob:"f7006628c443c52fab68ade6b3cf446d93c152f7",sourceBytes:input.length,bytes:output.length,triangles:tri,triangleLimit:2100,vertices:verts,joints:63,clips:summaries,totalChannels:summaries.reduce((s,c)=>s+c.channels,0),originalBinaryBytesUnchanged:originalBin.length,addedAnimationBytes:offset-originalBin.length,originalAccessorCount:originalAccessors,addedAccessors:g.accessors.length-originalAccessors,addedBufferViews:g.bufferViews.length-originalViews,restGeometryUnchanged:true,rigUnchanged:true,nativeS2Validated:false,limitations:["Synthetic motion clips, not imported S2 animations.","Alternating limb cycle is in place without foot locking or locomotion.","Quaternion and structure checks do not establish collision-free deformation or native game compatibility."]}};
}
const [source,output]=process.argv.slice(2);if(!source||!output)throw Error('usage: node build.cjs V69.glb V70.glb');
const raw=fs.readFileSync(source);const built=buildV70(raw);fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,built.output);built.report.finalSHA256=crypto.createHash('sha256').update(built.output).digest('hex');console.log(JSON.stringify(built.report,null,2));
