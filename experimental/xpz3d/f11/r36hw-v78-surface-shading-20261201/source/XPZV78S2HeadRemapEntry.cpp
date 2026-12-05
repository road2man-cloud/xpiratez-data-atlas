#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <utility>
#include <string>
#include "StdAfx.h"
#include "XPZV78S2HeadRemapBridge.h"
namespace XPZV78 {
bool BuildV78HeadRemapPreviewPackage(std::FILE* originalHead,std::FILE* remappedHead,
 std::FILE* body,std::FILE* bind,const HeadRemapPins& pins,int geometryId,int skeletonId,
 const std::vector<std::string>& activeRoots,bool fullyLoaded,const std::string& scratch,
 NAnimation::SSkeletonPose& pose,CMemoryStream& errors){
 try{
  std::FILE* files[]={originalHead,remappedHead,body,bind};
  const size_t sizes[]={16+327*92+354*6,16+1062*92+354*6,16+1149*92+1746*6,16+63*172};
  const char* hashes[]={pins.originalHead,pins.remappedHead,pins.body,pins.bind};
  for(int i=0;i<4;++i){
   for(int j=0;j<i;++j)if(files[i]==files[j])return false;
   if(!CheckHeadRemapFile(files[i],sizes[i],hashes[i]))return false;
  }
  PackagePlan keys;
  if(!PreflightNativePackage(geometryId,skeletonId,activeRoots,fullyLoaded,keys))return false;
  Part original[2],candidate;std::vector<BindBone> bones;
  HeadRemapAdmission admission;
  if(!ReadResourceInputs(originalHead,body,bind,original,bones)||
     !ReadPart(remappedHead,candidate)||!admission.Admit(original[0],candidate))return false;
  if(std::fseek(bind,0,SEEK_SET)!=0)return false;
  CMemoryStream h,b,s,i;NAnimation::SSkeletonPose candidatePose;
  if(!SerializeAdmittedHeadRemap(admission,h)||!SerializeGeometryResource(original[1],b)||
     !SerializeBindResources(bind,s,i,candidatePose))return false;
  if(!StageNativePackages(scratch,geometryId,skeletonId,activeRoots,fullyLoaded,h,b,i,s,errors))return false;
  // The admitted corner mapping proves exact equality of every referenced
  // position. Original bounds therefore remain the correct overlay bounds.
  if(!StageV78Overlay(scratch,keys,original,activeRoots,fullyLoaded))return false;
  pose=candidatePose;return true;
 }catch(...){return false;}
}
} // namespace XPZV78
