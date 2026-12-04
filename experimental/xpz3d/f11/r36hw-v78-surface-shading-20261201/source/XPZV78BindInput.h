#pragma once
// Project XSB1 input; not a retail resource/archive. Little-endian float32.
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <string>
#include <utility>
namespace XPZV78 {
struct BindHeader {char magic[4];uint32_t count,recordBytes,reserved;};
struct BindBone {
 char name[64];int32_t parent;float pos[3],rot[4],scale[3],inverse[16];
};
static_assert(sizeof(BindHeader)==16,"XSB1 header");
static_assert(sizeof(BindBone)==172,"XSB1 record");
inline bool ReadBindInput(std::FILE* file,std::vector<BindBone>& out){
 BindHeader h{};
 if(!file||std::fread(&h,1,sizeof(h),file)!=sizeof(h))return false;
 if(std::memcmp(h.magic,"XSB1",4)||h.count!=63||h.recordBytes!=sizeof(BindBone)||h.reserved)return false;
 std::vector<BindBone> bones(h.count);
 if(std::fread(bones.data(),sizeof(BindBone),bones.size(),file)!=bones.size())return false;
 if(std::fgetc(file)!=EOF||std::ferror(file))return false;
 for(size_t i=0;i<bones.size();++i){
  const auto& b=bones[i];
  if(!b.name[0]||!std::memchr(b.name,0,sizeof(b.name)))return false;
  for(size_t j=0;j<i;++j)if(!std::strcmp(b.name,bones[j].name))return false;
  if(i==0?b.parent!=-1:b.parent<0||b.parent>=static_cast<int32_t>(i))return false;
  for(float v:b.pos)if(!std::isfinite(v)||std::fabs(v)>=100.f)return false;
  for(float v:b.scale)if(v!=1.f)return false;
  float q=0;for(float v:b.rot){if(!std::isfinite(v))return false;q+=v*v;}
  if(std::fabs(q-1.f)>0.00001f)return false;
  for(float v:b.inverse)if(!std::isfinite(v)||std::fabs(v)>=100.f)return false;
  if(std::fabs(b.inverse[12])+std::fabs(b.inverse[13])+std::fabs(b.inverse[14])+std::fabs(b.inverse[15]-1.f)>0.00001f)return false;
 }
 out=std::move(bones);return true;
}
} // namespace
