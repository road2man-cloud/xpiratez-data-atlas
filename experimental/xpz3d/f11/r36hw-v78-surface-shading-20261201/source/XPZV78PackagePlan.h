#pragma once
#include "XPZV78ResourcePlan.h"
#include <string>
namespace XPZV78 {
enum PackageKind { GeometryPackage, BindPackage, SkeletonPackage };
struct PackageEntry { PackageKind kind; int id; unsigned stream; };
struct PackagePlan { int geometryId,skeletonId; PackageEntry entries[4]; };
inline const char* PackageName(PackageKind kind) {
 switch(kind) {
 case GeometryPackage:return "Geometries";
 case BindPackage:return "Binds";
 case SkeletonPackage:return "Skeletons";
 }
 return 0;
}
// All IDs are explicit caller proposals, not database assignments.
// Probe returns true only for a verified free key, not unknown or missing
// database state. Geometry and skeleton IDs belong to different tables.
template<class DBFree,class ResourceFree>
bool BuildPackagePlan(int geometryId,int skeletonId,DBFree dbFree,
                      ResourceFree resourceFree,PackagePlan& out) {
 int a=0,b=0;
 if(!GeometryResourceKeys(geometryId,a,b)||skeletonId<=0)return false;
 if(!dbFree(GeometryPackage,geometryId)||!dbFree(SkeletonPackage,skeletonId))return false;
 PackagePlan candidate={geometryId,skeletonId,{
  {GeometryPackage,a,0},{GeometryPackage,b,1},
  {BindPackage,geometryId,2},{SkeletonPackage,skeletonId,3}
 }};
 for(const auto& e:candidate.entries)if(!resourceFree(e.kind,e.id))return false;
 out=candidate;return true;
}
inline bool SamePackagePlan(const PackagePlan& a,const PackagePlan& b) {
 if(a.geometryId!=b.geometryId||a.skeletonId!=b.skeletonId)return false;
 for(int i=0;i<4;++i)if(a.entries[i].kind!=b.entries[i].kind||
   a.entries[i].id!=b.entries[i].id||a.entries[i].stream!=b.entries[i].stream)return false;
 return true;
}
} // namespace
