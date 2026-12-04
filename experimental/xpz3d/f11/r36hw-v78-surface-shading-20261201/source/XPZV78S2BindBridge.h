#pragma once
// Native integration boundary; include after the actual S2 precompiled header.
// No database IDs or resource caches are modified. Not compiled by portable CI.
#include "GAnimFormat.h"
#include "GBind.h"
#include "XPZV78BindInput.h"
namespace XPZV78 {
inline SHMatrix NativeInverse(const BindBone& b){
 const float* a=b.inverse;SHMatrix m;
 m._11=a[0];m._12=a[1];m._13=a[2];m._14=a[3];
 m._21=a[4];m._22=a[5];m._23=a[6];m._24=a[7];
 m._31=a[8];m._32=a[9];m._33=a[10];m._34=a[11];
 m._41=a[12];m._42=a[13];m._43=a[14];m._44=a[15];
 return m;
}
inline bool BuildNativeBindData(std::FILE* f,NAnimation::CFileSkeletonInfo& skeleton,
 NGScene::CFileBindInfo& binds,NAnimation::SSkeletonPose& pose){
 std::vector<BindBone> source;
 if(!ReadBindInput(f,source))return false;
 vector<NAnimation::SBone> nativeBones;
 NAnimation::SSkeletonPose nativePose;
 vector<SHMatrix> inverse,global;
 nativeBones.resize(source.size());nativePose.resize(source.size());
 inverse.resize(source.size());global.resize(source.size());
 for(size_t i=0;i<source.size();++i){
  const BindBone& b=source[i];NAnimation::SBone& n=nativeBones[i];
  n.szName=b.name;n.nParent=b.parent;
  n.pos=CVec3(b.pos[0],b.pos[1],b.pos[2]);
  n.rot=CQuat(b.rot[0],b.rot[1],b.rot[2],b.rot[3]);n.scale=CVec3(1,1,1);
  nativePose[i].nParent=n.nParent;nativePose[i].pos=n.pos;
  nativePose[i].rot=n.rot;nativePose[i].scale=n.scale;
  inverse[i]=NativeInverse(b);
  SHMatrix local,skin;MakeMatrix(&local,n.pos,n.rot);
  if(n.nParent<0)global[i]=local;else Multiply(&global[i],global[n.nParent],local);
  Multiply(&skin,global[i],inverse[i]);
  const float values[]={skin._11,skin._12,skin._13,skin._14,skin._21,skin._22,skin._23,skin._24,
    skin._31,skin._32,skin._33,skin._34,skin._41,skin._42,skin._43,skin._44};
  // Use the real native quaternion/matrix functions to reject a convention
  // mismatch before releasing any native resource data.
  for(int k=0;k<16;++k)if(!std::isfinite(values[k])||std::fabs(values[k]-(k%5==0?1.f:0.f))>0.00001f)return false;
 }
 skeleton.bones=nativeBones;skeleton.bScale=false;
 binds.invBindPoses=inverse;pose=nativePose;return true;
}
} // namespace
