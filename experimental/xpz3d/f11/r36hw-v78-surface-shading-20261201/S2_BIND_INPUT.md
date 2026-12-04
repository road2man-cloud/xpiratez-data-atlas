# V78 S2 bind input checkpoint

Source geometry artifact: successful run 47261515220. This workflow consumes its skeleton.json and manifest, without recreating GLB, XPZC or XSV1 geometry. XSB1 is a project interchange format, not a retail resource.

Source-confirmed conventions:
- Misc/Geom.h (SHA-256 7f005f3865598d4de466e63c793ce1ef636690f5b076813b449f1771b5354c5d): SHMatrix named fields are row-major, translation _14/_24/_34; CQuat constructor XYZW; MakeMatrix produces local transform.
- Main/GBind.cpp (b6755104f91f2925f26a5bcbf8e0814094ccb6b7f7fe49e57419930aca824995): parent global multiplied by local, then global multiplied by inverse bind; scale is handled separately.
- Main/GAnimFormat.h (71dd0f4576d341aab9b5864f99c9d1a66a9618a3bd15f01f4235ec9693701a5e): CFileSkeletonInfo bone vector and bScale.
- Main/GBind.h (90f21be9135938ce0ffedd3ab2918a6312277283a345cc080751f96a19cd73f1): CFileBindInfo inverse bind vector.

Scoped source-GLB calculation found 63 bones, 19 nonidentity local rotations, all unit scales, worst rest global*inverse identity residual 0.0000018412563. The exporter preserves pose and reorders inverse bind elements into named SHMatrix order. The C++ test checks all 63 rest products; the engine-specific bridge separately gates its actual MakeMatrix/Multiply result before exposing native skeleton, bind and pose data. Native bridge compilation, resource registration, animation connection and actual S2 display remain unverified. No proprietary engine code is republished.
