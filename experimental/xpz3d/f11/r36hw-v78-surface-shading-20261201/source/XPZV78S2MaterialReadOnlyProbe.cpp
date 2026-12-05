// Read-only native material/texture database preflight for the isolated F11 V78 path.
// Distinct from the geometry/package/pose probes: never publishes resource records.
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <utility>
#include <string>
#include "StdAfx.h"
#include "XPZV78S2ModelBridge.h"

namespace {
int Fail(int code,const char* phase) {
 std::fprintf(stderr,"V78_MATERIAL_PROBE_FAIL phase=%s exit=%d\n",phase,code);
 std::fflush(stderr);return code;
}
bool OrdinaryFile(const char* path) {
 DWORD a=GetFileAttributesA(path);
 return a!=INVALID_FILE_ATTRIBUTES && !(a&FILE_ATTRIBUTE_DIRECTORY) &&
        !(a&FILE_ATTRIBUTE_REPARSE_POINT);
}
bool OrdinaryDir(const char* path) {
 DWORD a=GetFileAttributesA(path);
 return a!=INVALID_FILE_ATTRIBUTES && (a&FILE_ATTRIBUTE_DIRECTORY) &&
        !(a&FILE_ATTRIBUTE_REPARSE_POINT);
}
int Run(int argc,char** argv) {
 if(argc!=4||std::strcmp(argv[1],"--isolated-v78-materials-read-only"))
  return Fail(2,"usage");
 if(!OrdinaryFile(argv[2])||!OrdinaryDir(argv[3]))return Fail(3,"paths");
 NGScene::ClearResourceDirs();
 NGScene::AddResourceDir(argv[3]);
 {CFileStream f;f.OpenRead(argv[2]);NDatabase::Serialize(f,CStructureSaver::READ,true);}
 if(NDatabase::bIsDatabaseLoading)return Fail(4,"base_db");
 auto textures=NDatabase::GetTable<NDb::CTexture>();
 auto materials=NDatabase::GetTable<NDb::CMaterial>();
 auto templates=NDatabase::GetTable<NDb::CTMaterial>();
 if(!textures||!materials||!templates)return Fail(5,"missing_tables");
 CDBIterator<NDb::CTexture> ti(*textures);
 CDBIterator<NDb::CMaterial> mi(*materials);
 CDBIterator<NDb::CTMaterial> tmi(*templates);
 unsigned nTextures=0,nMaterials=0,nTemplates=0;
 unsigned missingTexture=0,missingTemplate=0,unknownAlpha=0;
 unsigned textureReferenced=0,bumpReferenced=0,glossReferenced=0,mirrorReferenced=0;
 for(;ti.MoveNext();) {
  NDb::CTexture* t=ti.Get();
  if(!t||t->GetRecordID()<=0)return Fail(6,"invalid_texture_record");
  ++nTextures;
 }
 for(;tmi.MoveNext();) {
  NDb::CTMaterial* t=tmi.Get();
  if(!t||t->GetRecordID()<=0)return Fail(6,"invalid_template_record");
  ++nTemplates;
 }
 for(;mi.MoveNext();) {
  NDb::CMaterial* m=mi.Get();
  if(!m||m->GetRecordID()<=0)return Fail(6,"invalid_material_record");
  ++nMaterials;
  if(m->pTexture){++textureReferenced;if(!textures->GetDBRecord(m->pTexture->GetRecordID()))++missingTexture;}
  if(m->pBump){++bumpReferenced;if(!textures->GetDBRecord(m->pBump->GetRecordID()))++missingTexture;}
  if(m->pGloss){++glossReferenced;if(!textures->GetDBRecord(m->pGloss->GetRecordID()))++missingTexture;}
  if(m->pMirror){++mirrorReferenced;if(!textures->GetDBRecord(m->pMirror->GetRecordID()))++missingTexture;}
  if(!m->pTemplate||!templates->GetDBRecord(m->pTemplate->GetRecordID()))++missingTemplate;
  if(m->alpha==NDb::CMaterial::A_TRANSPARENT_2SIDED)++unknownAlpha; // count, not an error
 }
 const int candidates[]={60000,60001,60002,60003};
 unsigned freeTexture=0,freeMaterial=0;
 for(int id:candidates){
  // GetDBRecord may create editor-side records; this is a stand-alone game-mode probe.
  const bool tf=textures->GetDBRecord(id)==0,mf=materials->GetDBRecord(id)==0;
  if(tf)++freeTexture;if(mf)++freeMaterial;
  std::printf("V78_MATERIAL_KEY_CANDIDATE id=%d texture_free=%d material_free=%d\n",id,tf?1:0,mf?1:0);
 }
 std::printf("V78_MATERIAL_DB_AUDIT textures=%u materials=%u templates=%u texture_refs=%u bump_refs=%u gloss_refs=%u mirror_refs=%u missing_texture=%u missing_template=%u two_sided=%u\n",
   nTextures,nMaterials,nTemplates,textureReferenced,bumpReferenced,glossReferenced,mirrorReferenced,missingTexture,missingTemplate,unknownAlpha);
 std::printf("V78_MATERIAL_PROBE_OK free_texture=%u free_material=%u model_inputs=NOT_USED packages=NOT_WRITTEN overlays=NOT_WRITTEN render=NOT_RUN\n",freeTexture,freeMaterial);
 std::fflush(stdout);
 return missingTexture||missingTemplate?Fail(7,"broken_material_links"):0;
}
}
int main(int argc,char** argv){try{return Run(argc,argv);}catch(...){return Fail(20,"exception");}}
