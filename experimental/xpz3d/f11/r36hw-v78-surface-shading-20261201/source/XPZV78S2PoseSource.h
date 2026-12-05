#pragma once
// Native S2 PCH and animation types must precede this header.
// Runtime-only pose input node, intended for the existing CreateSkin path.
// No skeleton replacement, scene ownership, resource mounting or save/load.
#include "GAnimFormat.h"
#include "GBind.h"
namespace XPZV78 {
class CV78PoseSource : public CFuncBase<NAnimation::SSkeletonPose> {
 OBJECT_BASIC_METHODS(CV78PoseSource);
 std::vector<int> parents;
 static bool ValidBone(const NAnimation::SBonePose& b){
  const float x[]={b.pos.x,b.pos.y,b.pos.z};
  for(float p:x)if(!std::isfinite(p)||std::fabs(p)>=100.f)return false;
  if(b.scale.x!=1.f||b.scale.y!=1.f||b.scale.z!=1.f)return false;
  const float q=b.rot.Dot(b.rot);
  return std::isfinite(q)&&std::fabs(q-1.f)<=0.00001f;
 }
public:
 CV78PoseSource(){}
 // Initialize once with the actual loaded skeleton. Validate exact order
 // and unit scale; a similar bone count alone is insufficient.
 bool Initialize(const NAnimation::CFileSkeletonInfo& skeleton,
                 const NAnimation::SSkeletonPose& rest){
  if(!parents.empty()||skeleton.bScale||skeleton.bones.size()!=63||rest.size()!=63)return false;
  std::vector<int> candidate;
  for(size_t i=0;i<rest.size();++i){
   const auto& b=rest[i];const auto& n=skeleton.bones[i];
   if(!ValidBone(b)||(i==0?b.nParent!=-1:b.nParent<0||b.nParent>=static_cast<int>(i))||
      b.nParent!=n.nParent||n.scale.x!=1.f||n.scale.y!=1.f||n.scale.z!=1.f||
      n.szName.empty())return false;
   for(size_t k=0;k<i;++k)if(n.szName==skeleton.bones[k].szName)return false;
   candidate.push_back(b.nParent);
  }
  value=rest;parents.swap(candidate);Updated();return true;
 }
 // Caller maps upstream pose bone names into this exact skeleton order.
 // Submit once before the next DG frame evaluation; no same-frame cache bypass.
 bool SetPose(const NAnimation::SSkeletonPose& pose){
  if(parents.size()!=63||pose.size()!=parents.size())return false;
  for(size_t i=0;i<pose.size();++i)
   if(pose[i].nParent!=parents[i]||!ValidBone(pose[i]))return false;
  value=pose;Updated();return true;
 }
};
} // namespace
