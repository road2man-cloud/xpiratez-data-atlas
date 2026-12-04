// Transform the existing XSV1 handoff skeleton into an explicit native-matrix
// input. No mesh regeneration, proprietary resource serialization or game execution.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const [prior,out]=process.argv.slice(2);
const check=(v,m)=>{if(!v)throw Error(m)};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
check(prior&&out,'usage: export-v78-s2-bind.mjs prior-artifact output-dir');
const manifest=JSON.parse(fs.readFileSync(path.join(prior,'geometry-input-report.json'),'utf8'));
check(manifest.sourceGitBlob==='ef3f5e3fc722ab4487754effd3579f7fd7d0ba72'&&manifest.joints===63&&manifest.triangles===2100,'unexpected source manifest');
const source=fs.readFileSync(path.join(prior,'skeleton.json'));
const expected=manifest.files.find(f=>f.name==='skeleton.json');
check(expected&&expected.sha256===sha(source),'skeleton input hash');
const {bones,coordinateSystem}=JSON.parse(source);
check(bones.length===63&&coordinateSystem.startsWith('authored mesh-local Z-up'),'skeleton shape');
const size=172,buf=Buffer.alloc(16+63*size);
buf.write('XSB1');buf.writeUInt32LE(63,4);buf.writeUInt32LE(size,8);
const names=new Set();
for(let i=0;i<bones.length;i++){
 const b=bones[i],name=Buffer.from(b.name,'utf8');
 check(b.index===i&&Number.isInteger(b.parent)&&(i===0?b.parent===-1:b.parent>=0&&b.parent<i),'parent order');
 check(name.length>0&&name.length<64&&!name.includes(0)&&!names.has(b.name),'bone name');names.add(b.name);
 const {translation:t,rotationXYZW:q,scale:s,inverseBindColumnMajor:inv}=b;
 check(t.length===3&&q.length===4&&s.length===3&&inv.length===16&&[...t,...q,...s,...inv].every(Number.isFinite),'bone values');
 // CBind applies each bone's scale separately. This exact source has only unit
 // scales; reject any other rig rather than applying an unverified scale rule.
 check(s.every(x=>x===1)&&Math.abs(q.reduce((a,x)=>a+x*x,0)-1)<1e-5,'unsupported scale/quaternion');
 let off=16+i*size;name.copy(buf,off);off+=64;
 buf.writeInt32LE(b.parent,off);off+=4;
 for(const x of [...t,...q,...s]){buf.writeFloatLE(x,off);off+=4}
 // Engine SHMatrix uses row-major named fields with translation in _14/_24/_34.
 // glTF accessor stores column-major entries; reorder, not invert again.
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){buf.writeFloatLE(inv[col*4+row],off);off+=4}
 check(off===16+(i+1)*size,'record size');
}
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'F11_V78_BIND63.xsb'),buf);
const report={schema:'xpz3d.f11.v78.s2_bind_input/v1',sourceActionRun:47261515220,sourceGitBlob:manifest.sourceGitBlob,sourceSkeletonSHA256:sha(source),outputSHA256:sha(buf),bytes:buf.length,joints:63,recordBytes:size,matrixConvention:'row-major named SHMatrix fields; column-vector math; authored Z-up',unitScaleOnly:true,nativeS2Compiled:false,nativeS2Executed:false,resourceRegistered:false};
fs.writeFileSync(path.join(out,'bind-input-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
