// Include at end of an ISOLATED COPY of ADOImport/BasicDB.cpp.
// CDBTableDataStorage is private to that TU. Do not duplicate its class
// or save/load registration and do not modify the original engine source.
#include "XPZV78S2OverlayWriter.h"
namespace XPZV78 {
typedef std::unordered_map<int,CObj<CDBTableDataStorage> > V78StorageMap;
inline void SetIntColumns(CDBTableDataStorage& s,const char* const* names,
 const int* values,size_t n) {
 s.records_int.resize(1);
 for(size_t i=0;i<n;++i){s.intFileds.push_back(names[i]);s.records_int[0].push_back(values[i]);}
}
inline void SetFloatColumns(CDBTableDataStorage& s,const char* const* names,
 const float* values,size_t n) {
 s.records_float.resize(1);
 for(size_t i=0;i<n;++i){s.floatFileds.push_back(names[i]);s.records_float[0].push_back(values[i]);}
}
inline bool VerifyV78Overlay(CMemoryStream& bytes,const OverlayPlan& p) {
 V78StorageMap loaded;
 bytes.Seek(0);
 {CStructureSaver f(bytes,CStructureSaver::READ);
  if(f.GetVersion()!=1)return false;
  f.Add(1,&loaded);}
 if(loaded.size()!=2||loaded.find(GeometryTable)==loaded.end()||
    loaded.find(SkeletonTable)==loaded.end())return false;
 CDBTableDataStorage* g=loaded[GeometryTable];
 CDBTableDataStorage* s=loaded[SkeletonTable];
 if(!g||!s||g->records_int.size()!=1||s->records_int.size()!=1||
    g->records_float.size()!=1)return false;
 g->MoveFirst();s->MoveFirst();
 if(!g->HasIntField("ID")||!s->HasIntField("ID")||
    g->GetInt("ID")!=p.geometryId||s->GetInt("ID")!=p.skeletonId)return false;
 const char* gc[]={"CenterX","CenterY","CenterZ"};
 const char* gs[]={"SizeX","SizeY","SizeZ"};
 for(int k=0;k<3;++k)if(!g->HasFloatField(gc[k])||!g->HasFloatField(gs[k])||
   g->GetFloat(gc[k])!=p.center[k]||g->GetFloat(gs[k])!=p.size[k])return false;
 const char* ga[]={"AIGeometryID","AIGeometry2ID"};
 const char* sa[]={"AIMeshLie","AIMeshCrouch","AIMeshStay"};
 for(int k=0;k<2;++k)if(!g->HasIntField(ga[k])||g->GetInt(ga[k])!=0)return false;
 for(int k=0;k<3;++k)if(!s->HasIntField(sa[k])||s->GetInt(sa[k])!=0)return false;
 bytes.Seek(0);return true;
}
bool BuildV78OverlayBytes(const OverlayPlan& plan,CMemoryStream& output) {
 try {
  if(!ValidOverlayPlan(plan))return false;
  V78StorageMap tables;
  CDBTableDataStorage* g=new CDBTableDataStorage;
  tables[GeometryTable]=g;
  CDBTableDataStorage* s=new CDBTableDataStorage;
  tables[SkeletonTable]=s;
  const char* gi[]={"ID","AIGeometryID","AIGeometry2ID"};
  const int gv[]={plan.geometryId,0,0};
  SetIntColumns(*g,gi,gv,3);
  const char* gf[]={"CenterX","CenterY","CenterZ","SizeX","SizeY","SizeZ"};
  const float values[]={plan.center[0],plan.center[1],plan.center[2],
                        plan.size[0],plan.size[1],plan.size[2]};
  SetFloatColumns(*g,gf,values,6);
  const char* si[]={"ID","AIMeshLie","AIMeshCrouch","AIMeshStay"};
  const int sv[]={plan.skeletonId,0,0,0};
  SetIntColumns(*s,si,sv,4);
  // Explicit AI refs are null for render-only preview; no tactical collision.
  // 'fields' metadata is unused by this source's runtime importer. It is
  // intentionally not guessed. This does not claim retail binary compatibility.
  // OMIT relation chunk 2: reading an absent chunk preserves current list;
  // serializing an empty list here would clear all base relations.
  CMemoryStream bytes;
  {CStructureSaver f(bytes,CStructureSaver::WRITE);
   f.Add(1,&tables);}
  if(bytes.GetSize()<=0||!VerifyV78Overlay(bytes,plan))return false;
  bytes.Seek(0);output=bytes;output.Seek(0);return true;
 }catch(...){return false;}
}
} // namespace
