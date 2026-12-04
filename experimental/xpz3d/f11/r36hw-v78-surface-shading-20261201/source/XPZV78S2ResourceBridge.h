#pragma once
// Include after the actual native PCH. Targets this checked-out S2 source
// tree's developer resource loader, not an asserted retail binary ABI.
#include "GGeometry.h"
#include "GObjectInfo.h"
#include "GFileSkin.h"
#include "XPZV78S2BindBridge.h"
#include "XPZV78ResourcePlan.h"

namespace XPZV78 {
// CObjectInfoLoader::RecalcValue reads raw SLoadVertex, polygon indices,
// polygon lengths and flat SLoadVertexWeight. SData::operator& is a
// DIFFERENT format; using it here would silently break the loader.
inline bool SerializeGeometryResource(const Part& part, CMemoryStream& output) {
 try {
  vector<NGScene::SLoadVertex> verts;
  vector<NGScene::SLoadVertexWeight> weights;
  vector<STriangle> triangles;
  NGScene::CObjectInfo::SData data;
  std::vector<LoadWeight> records;
  if(!MakeLoadWeights(part,63,records))return false;
  verts.resize(part.vertices.size());
  weights.resize(records.size());
  for(size_t i=0;i<part.vertices.size();++i) {
   const Vertex& s=part.vertices[i];NGScene::SLoadVertex& d=verts[i];
   d.pos=CVec3(s.pos[0],s.pos[1],s.pos[2]);
   d.normal=CVec3(s.normal[0],s.normal[1],s.normal[2]);
   d.tex=CVec2(s.uv[0],s.uv[1]);
   d.texU=CVec3(s.u[0],s.u[1],s.u[2]);
   d.texV=CVec3(s.v[0],s.v[1],s.v[2]);
   // The confirmed native ConvertVertices ignores dwColor. Do not claim
   // COLOR_0 preservation through this field; bake it into materials later.
   d.dwColor=0xffffffff;
  }
  for(size_t i=0;i<records.size();++i) {
   weights[i].fWeight=records[i].weight;
   weights[i].nVertex=records[i].vertex;
   weights[i].nBone=records[i].bone;
  }
  for(size_t i=0;i<part.indices.size();i+=3)
   triangles.push_back(STriangle(part.indices[i],part.indices[i+1],part.indices[i+2]));
  data.geometry.SetTriangles(triangles);
  CMemoryStream temp;
  {
   CStructureSaver saver(temp,CStructureSaver::WRITE);
   saver.Add(1,&verts);
   saver.Add(2,&data.geometry.indices);
   saver.Add(3,&data.geometry.polys);
   saver.Add(5,&weights);
  }
  if(temp.GetSize()<=0)return false;
  temp.Seek(0);output=temp;output.Seek(0);return true;
 } catch(...) {return false;}
}
inline bool SerializeBindResources(std::FILE* bind,
                                  CMemoryStream& skeletonOutput,
                                  CMemoryStream& bindOutput,
                                  NAnimation::SSkeletonPose& pose) {
 try {
  NAnimation::CFileSkeletonInfo skeleton;
  NGScene::CFileBindInfo binds;
  NAnimation::SSkeletonPose candidatePose;
  if(!BuildNativeBindData(bind,skeleton,binds,candidatePose))return false;
  CMemoryStream s,b;
  {CStructureSaver saver(s,CStructureSaver::WRITE);
   saver.Add(1,&skeleton.bones);saver.Add(2,&skeleton.bScale);}
  {CStructureSaver saver(b,CStructureSaver::WRITE);
   saver.Add(4,&binds.invBindPoses);}
  if(s.GetSize()<=0||b.GetSize()<=0)return false;
  s.Seek(0);b.Seek(0);skeletonOutput=s;bindOutput=b;
  skeletonOutput.Seek(0);bindOutput.Seek(0);pose=candidatePose;return true;
 } catch(...) {return false;}
}
// No file/package publication, database ID allocation, cache mutation,
// material registration or CreateSkin call occurs here. Native compile and
// load-back through the real engine are required before publishing resources.
} // namespace
