#pragma once
#include "XPZV78PackagePlan.h"
namespace XPZV78 {
enum { GeometryTable=10, SkeletonTable=13 };
// Verified CGeometry::Import names; Size is full extent (MapBuild halves it).
struct OverlayPlan {
 int geometryId,skeletonId;
 float center[3],size[3];
};
inline bool MakeOverlayPlan(const PackagePlan& keys,const Part (&parts)[2],OverlayPlan& out) {
 PackagePlan canonical={};
 auto alreadyChecked=[](PackageKind,int){return true;};
 // This checks structure only. Actual free-ID probing is mandatory in the native stage.
 if(!BuildPackagePlan(keys.geometryId,keys.skeletonId,alreadyChecked,alreadyChecked,canonical)||
    !SamePackagePlan(keys,canonical))return false;
 if(parts[0].header.material!=0||parts[1].header.material!=1||
    !ValidateResourcePart(parts[0])||!ValidateResourcePart(parts[1]))return false;
 float lo[3]={100,100,100},hi[3]={-100,-100,-100};
 for(const auto& p:parts)for(uint16_t index:p.indices)for(int k=0;k<3;++k) {
  const float x=p.vertices[index].pos[k];
  if(x<lo[k])lo[k]=x;
  if(x>hi[k])hi[k]=x;
 }
 OverlayPlan candidate={keys.geometryId,keys.skeletonId,{0,0,0},{0,0,0}};
 for(int k=0;k<3;++k) {
  candidate.center[k]=(lo[k]+hi[k])*0.5f;
  candidate.size[k]=hi[k]-lo[k];
  if(!std::isfinite(candidate.center[k])||!std::isfinite(candidate.size[k])||
     candidate.size[k]<=0||candidate.size[k]>=200)return false;
 }
 out=candidate;return true;
}
inline bool ValidOverlayPlan(const OverlayPlan& p) {
 int a,b;
 if(!GeometryResourceKeys(p.geometryId,a,b)||p.skeletonId<=0)return false;
 for(int k=0;k<3;++k)
  if(!std::isfinite(p.center[k])||!std::isfinite(p.size[k])||p.size[k]<=0||
     p.size[k]>=200||std::fabs(p.center[k])+p.size[k]*0.5f>=100)return false;
 return true;
}
} // namespace
