#pragma once
// Include after the actual native PCH. Targets this checked-out S2 source
// tree's developer resource loader, not an asserted retail binary ABI.
#include "GGeometry.h"
#include "GObjectInfo.h"
#include "GFileSkin.h"
#include "XPZV78S2BindBridge.h"
#include "XPZV78ResourcePlan.h"

namespace XPZV78 {
inline bool SameVec3(const CVec3& a,const CVec3& b) {
 return a.x==b.x&&a.y==b.y&&a.z==b.z;
}
inline bool SameMatrix(const SHMatrix& a,const SHMatrix& b) {
 return a._11==b._11&&a._12==b._12&&a._13==b._13&&a._14==b._14&&
        a._21==b._21&&a._22==b._22&&a._23==b._23&&a._24==b._24&&
        a._31==b._31&&a._32==b._32&&a._33==b._33&&a._34==b._34&&
        a._41==b._41&&a._42==b._42&&a._43==b._43&&a._44==b._44;
}
// Exercise the actual engine chunk reader before exposing staged bytes.
// This does not yet call the file-backed native loader or render anything.
inline bool VerifyGeometryChunks(CMemoryStream& bytes,
 const vector<NGScene::SLoadVertex>& verts,
 const NGScene::CObjectInfo::SData& geometry,
 const vector<NGScene::SLoadVertexWeight>& weights) {
 vector<NGScene::SLoadVertex> v;
 NGScene::CObjectInfo::SData g;
 vector<NGScene::SLoadVertexWeight> w;
 bytes.Seek(0);
 {CStructureSaver saver(bytes,CStructureSaver::READ);
  saver.Add(1,&v);saver.Add(2,&g.geometry.indices);
  saver.Add(3,&g.geometry.polys);saver.Add(5,&w);}
 if(v.size()!=verts.size()||w.size()!=weights.size()||
    g.geometry.indices.size()!=geometry.geometry.indices.size()||
    g.geometry.polys.size()!=geometry.geometry.polys.size())return false;
 for(size_t i=0;i<v.size();++i) {
  const NGScene::SLoadVertex& a=v[i];const NGScene::SLoadVertex& b=verts[i];
  if(!SameVec3(a.pos,b.pos)||!SameVec3(a.normal,b.normal)||
     !SameVec3(a.texU,b.texU)||!SameVec3(a.texV,b.texV)||
     a.tex.x!=b.tex.x||a.tex.y!=b.tex.y||a.dwColor!=b.dwColor)return false;
 }
 for(size_t i=0;i<w.size();++i)
  if(w[i].nVertex!=weights[i].nVertex||w[i].nBone!=weights[i].nBone||
     w[i].fWeight!=weights[i].fWeight)return false;
 for(size_t i=0;i<g.geometry.indices.size();++i)
  if(g.geometry.indices[i]!=geometry.geometry.indices[i])return false;
 for(size_t i=0;i<g.geometry.polys.size();++i)
  if(g.geometry.polys[i]!=geometry.geometry.polys[i])return false;
 // Use the real weight conversion routine, including padded zero slots.
 vector<NGScene::SVertexWeight> nativeWeights;
 NGScene::ConvertWeights(&nativeWeights,w,static_cast<int>(v.size()));
 if(nativeWeights.size()!=v.size()||w.size()!=v.size()*4)return false;
 for(size_t i=0;i<v.size();++i)for(int k=0;k<4;++k)
  if(nativeWeights[i].fWeights[k]!=w[i*4+k].fWeight||
     nativeWeights[i].cBoneIndices[k]!=w[i*4+k].nBone)return false;
 bytes.Seek(0);return true;
}
inline bool VerifyBindChunks(CMemoryStream& s,CMemoryStream& b,
 const NAnimation::CFileSkeletonInfo& expected,
 const NGScene::CFileBindInfo& expectedBind) {
 vector<NAnimation::SBone> bones;
 vector<SHMatrix> inverse;
 bool scale=!expected.bScale; // missing chunk must not pass
 s.Seek(0);b.Seek(0);
 {CStructureSaver saver(s,CStructureSaver::READ);
  saver.Add(1,&bones);saver.Add(2,&scale);}
 {CStructureSaver saver(b,CStructureSaver::READ);saver.Add(4,&inverse);}
 if(scale!=expected.bScale||bones.size()!=expected.bones.size()||
    inverse.size()!=expectedBind.invBindPoses.size()||bones.size()!=63)return false;
 for(size_t i=0;i<bones.size();++i) {
  const NAnimation::SBone& a=bones[i];const NAnimation::SBone& e=expected.bones[i];
  if(a.szName!=e.szName||a.nParent!=e.nParent||!SameVec3(a.pos,e.pos)||
     !SameVec3(a.scale,e.scale)||!SameMatrix(inverse[i],expectedBind.invBindPoses[i]))return false;
  SHMatrix actual,reference;
  MakeMatrix(&actual,a.pos,a.rot);MakeMatrix(&reference,e.pos,e.rot);
  if(!SameMatrix(actual,reference))return false;
 }
 s.Seek(0);b.Seek(0);return true;
}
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
  if(!ValidateResourcePart(part)||!MakeLoadWeights(part,63,records))return false;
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
  if(temp.GetSize()<=0||!VerifyGeometryChunks(temp,verts,data,weights))return false;
  temp.Seek(0);output=temp;output.Seek(0);return true;
 } catch(...) {return false;}
}
inline bool SerializeBindResources(std::FILE* bind,
                                  CMemoryStream& skeletonOutput,
                                  CMemoryStream& bindOutput,
                                  NAnimation::SSkeletonPose& pose) {
 try {
  if(&skeletonOutput==&bindOutput)return false;
  CObj<NAnimation::CFileSkeletonInfo> skeleton=new NAnimation::CFileSkeletonInfo;
  CObj<NGScene::CFileBindInfo> binds=new NGScene::CFileBindInfo;
  NAnimation::SSkeletonPose candidatePose;
  if(!BuildNativeBindData(bind,*skeleton,*binds,candidatePose))return false;
  CMemoryStream s,b;
  {CStructureSaver saver(s,CStructureSaver::WRITE);
   saver.Add(1,&skeleton->bones);saver.Add(2,&skeleton->bScale);}
  {CStructureSaver saver(b,CStructureSaver::WRITE);
   saver.Add(4,&binds->invBindPoses);}
  if(s.GetSize()<=0||b.GetSize()<=0||!VerifyBindChunks(s,b,*skeleton,*binds))return false;
  s.Seek(0);b.Seek(0);skeletonOutput=s;bindOutput=b;
  skeletonOutput.Seek(0);bindOutput.Seek(0);pose=candidatePose;return true;
 } catch(...) {return false;}
}
// No file/package publication, database ID allocation, cache mutation,
// material registration or CreateSkin call occurs here. Native compile and
// load-back through the real engine are required before publishing resources.
} // namespace
