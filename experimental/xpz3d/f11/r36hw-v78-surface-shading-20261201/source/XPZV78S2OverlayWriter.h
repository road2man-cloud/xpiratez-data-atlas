#pragma once
#include "XPZV78OverlayPlan.h"
// Native PCH/stream types must be visible. Definition resides in the
// BasicDB.cpp-only include, so the actual registered storage class is reused.
namespace XPZV78 {
bool BuildV78OverlayBytes(const OverlayPlan& plan, CMemoryStream& output);
}
