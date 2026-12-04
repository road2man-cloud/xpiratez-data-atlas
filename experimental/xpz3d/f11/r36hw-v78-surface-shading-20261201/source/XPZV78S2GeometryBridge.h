#pragma once
// Include after the native engine precompiled header. Uses the verified
// engine declarations; no copied proprietary engine implementation.
// This adapter prepares CObjectInfo::SData, but does NOT register an NDb
// CGeometry, CModel, CSkeleton, material or animation resource.
#include "GGeometry.h"
#include "XPZV78GeometryInput.h"
namespace XPZV78 {
inline bool BuildGeometryData(std::FILE* file,NGScene::CObjectInfo::SData& out){
 Part input;
 if(!ReadPart(file,input))return false;
 NGScene::CObjectInfo::SData result;
 result.verts.resize(input.vertices.size());
 result.weights.resize(input.vertices.size());
 for(size_t i=0;i<input.vertices.size();++i){
  const Vertex& src=input.vertices[i];
  NGScene::SVertex& dst=result.verts[i];
  dst.pos=CVec3(src.pos[0],src.pos[1],src.pos[2]);
  dst.tex=CVec2(src.uv[0],src.uv[1]);
  NGfx::CalcCompactVector(&dst.normal,CVec3(src.normal[0],src.normal[1],src.normal[2]));
  NGfx::CalcCompactVector(&dst.texU,CVec3(src.u[0],src.u[1],src.u[2]));
  NGfx::CalcCompactVector(&dst.texV,CVec3(src.v[0],src.v[1],src.v[2]));
  for(int k=0;k<4;++k){
   result.weights[i].fWeights[k]=src.weights[k];
   result.weights[i].cBoneIndices[k]=src.joints[k];
  }
  // COLOR_0 has no SVertex field. It remains in the XSV1 source for future
  // material/texture baking; it is not silently encoded as a normal or UV.
 }
 vector<STriangle> triangles;
 triangles.reserve(input.header.triangles);
 for(size_t i=0;i<input.indices.size();i+=3)
  triangles.push_back(STriangle(input.indices[i],input.indices[i+1],input.indices[i+2]));
 result.geometry.SetTriangles(triangles);
 out=result;
 return true;
}
} // namespace
