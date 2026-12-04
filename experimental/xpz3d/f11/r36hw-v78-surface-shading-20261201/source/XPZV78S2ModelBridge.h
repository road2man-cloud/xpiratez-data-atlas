#pragma once
// Native PCH required; no original DB/cache mutation.
// Only use in an isolated preview process after applying the staged overlay.
#include "XPZV78S2PackageBridge.h"
#include "XPZV78S2OverlayWriter.h"
#include "../DBFormat/DataFormat.h"
#include "GView.h"
namespace XPZV78 {
inline bool StageV78Overlay(const std::string& packageRoot,const PackagePlan& keys,
 const Part (&parts)[2],const std::vector<std::string>& activeRoots,bool fullyLoaded) {
 try {
  PackagePlan fresh;
  if(!PreflightNativePackage(keys.geometryId,keys.skeletonId,activeRoots,fullyLoaded,fresh)||
     !SamePackagePlan(keys,fresh))return false;
  OverlayPlan plan;
  if(!MakeOverlayPlan(keys,parts,plan))return false;
  const std::string dir=JoinPath(packageRoot,"res");
  for(int k=GeometryPackage;k<=SkeletonPackage;++k) {
   const char* name=PackageName(static_cast<PackageKind>(k));
   CPtr<IFilesPackage> pkg=OpenFilesPackage(JoinPath(dir,std::string(name)+".res").c_str());
   if(!pkg)return false;
   for(const auto& e:keys.entries)if(e.kind==k&&!DoesFileExist(pkg,e.id))return false;
  }
  // ModManager reads <dir>/game.db and registers that SAME directory.
  // Staging res/ contains all packages; no loose files are published there.
  CMemoryStream bytes;
  return BuildV78OverlayBytes(plan,bytes)&&WriteNewResourceFile(JoinPath(dir,"game.db"),bytes);
 }catch(...){return false;}
}
inline bool CreateV78PreviewModel(const OverlayPlan& plan,int headMaterialId,int bodyMaterialId,
 CPtr<NDb::CModel>& output) {
#ifdef _MAPEDIT
 (void)plan;(void)headMaterialId;(void)bodyMaterialId;(void)output;return false;
#else
 if(!ValidOverlayPlan(plan)||NDatabase::bIsDatabaseLoading||
    headMaterialId<=0||bodyMaterialId<=0)return false;
 auto gt=NDatabase::GetTable<NDb::CGeometry>();
 auto st=NDatabase::GetTable<NDb::CSkeleton>();
 auto mt=NDatabase::GetTable<NDb::CMaterial>();
 if(!gt||!st||!mt)return false;
 auto g=static_cast<NDb::CGeometry*>(gt->GetDBRecord(plan.geometryId));
 auto s=static_cast<NDb::CSkeleton*>(st->GetDBRecord(plan.skeletonId));
 auto h=static_cast<NDb::CMaterial*>(mt->GetDBRecord(headMaterialId));
 auto b=static_cast<NDb::CMaterial*>(mt->GetDBRecord(bodyMaterialId));
 if(!g||!s||!h||!b)return false;
 // Check loaded records and resource keys before exposing the CModel.
 if(g->boundCenter.x!=plan.center[0]||g->boundCenter.y!=plan.center[1]||
    g->boundCenter.z!=plan.center[2]||g->boundSize.x!=plan.size[0]||
    g->boundSize.y!=plan.size[1]||g->boundSize.z!=plan.size[2])return false;
 for(int i=0;i<2;++i)if(!NGScene::CResourceFileOpener::DoesExist(
   "Geometries",NGScene::SPartKey(plan.geometryId,i)))return false;
 if(!NGScene::CResourceFileOpener::DoesExist("Binds",plan.geometryId)||
    !NGScene::CResourceFileOpener::DoesExist("Skeletons",plan.skeletonId))return false;
 CPtr<NDb::CModel> candidate=new NDb::CModel;
 candidate->pGeometry=g;candidate->pSkeleton=s;
 for(int i=0;i<NDb::N_MODEL_MATERIALS;++i)candidate->pMaterials[i]=(NDb::CMaterial*)0;
 // Existing caller-provided material records are diagnostic only.
 // No claim of original V78 texture, vertex color or normal map support.
 candidate->pMaterials[0]=h;candidate->pMaterials[1]=b;
 output=candidate;return true;
#endif
}
} // namespace
