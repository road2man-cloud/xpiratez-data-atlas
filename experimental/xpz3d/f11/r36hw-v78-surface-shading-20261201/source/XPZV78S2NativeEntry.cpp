// Compile with the real S2 Main precompiled-header include path.
// Actual link and execution are separate gates; no game is launched here.
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <utility>
#include <string>
#include "StdAfx.h"
#include "XPZV78S2ModelBridge.h"
namespace XPZV78 {
// Isolated caller owns input files, loaded/stable DB, and complete roots.
// This emits no live record or mount; output pose is released on success only.
bool BuildV78PreviewPackage(std::FILE* head,std::FILE* body,std::FILE* bind,
 int geometryId,int skeletonId,const std::vector<std::string>& activeRoots,
 bool fullyLoaded,const std::string& scratch,
 NAnimation::SSkeletonPose& pose,CMemoryStream& errors) {
 try {
  if(!head||!body||!bind||head==body||head==bind||body==bind)return false;
  PackagePlan keys;
  if(!PreflightNativePackage(geometryId,skeletonId,activeRoots,fullyLoaded,keys))return false;
  Part parts[2];std::vector<BindBone> bones;
  if(!ReadResourceInputs(head,body,bind,parts,bones))return false;
  if(std::fseek(bind,0,SEEK_SET)!=0)return false;
  CMemoryStream h,b,s,i;
  NAnimation::SSkeletonPose candidatePose;
  if(!SerializeGeometryResource(parts[0],h)||!SerializeGeometryResource(parts[1],b)||
     !SerializeBindResources(bind,s,i,candidatePose))return false;
  if(!StageNativePackages(scratch,geometryId,skeletonId,activeRoots,fullyLoaded,h,b,i,s,errors))return false;
  if(!StageV78Overlay(scratch,keys,parts,activeRoots,fullyLoaded))return false;
  pose=candidatePose;return true;
 } catch(...) {return false;}
}
bool BuildV78LoadedPreviewModel(const OverlayPlan& plan,int headMaterialId,int bodyMaterialId,
 CPtr<NDb::CModel>& output) {
 return CreateV78PreviewModel(plan,headMaterialId,bodyMaterialId,output);
}
} // namespace XPZV78
