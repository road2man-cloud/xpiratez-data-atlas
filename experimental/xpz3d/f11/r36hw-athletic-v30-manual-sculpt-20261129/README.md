# R36HW F11 V30 — Manual Sculpt / 수동 제어점 조형

기존의 가우시안 홈과 좌우 대칭 수식에 기반한 V25~V29 형상 생성에서 벗어난 **직접 지정한 비대칭 조형 데이터** 버전입니다.

## 직접 만든 형상 데이터
- 높이(V)별 10개 단면과 단면별 11개 제어점, 총 110개의 독립적인 U/V/높이 편집값
- 각 단면은 좌우 높이, 골의 너비·기울기·중심 위치, 주변 연결을 수동으로 다르게 정의
- 주름은 상단으로 갈수록 자연스럽게 줄고 아래로 갈수록 완만하게 퍼지도록 배치
- `manualRows`가 직접 형상 데이터이며, `manualShift`는 점 사이만 연속 보간
- 정점 배치와 표면 법선은 원본 GLB의 연속 의복 표면에 적용
- V14 황토색 OPAQUE 의복 및 63관절 유지. 추가 팬티, 패널, 피부 메시/색상/노출 텍스처 없음.

## 편집
`source/build.cjs`의 `manualRows`를 편집합니다. 각 `v` 단면의 `knots` 배열은 `[normalizedU, millimeterDisplacement]` 순서입니다. 별도의 매끈한 보간은 이 제어점을 넘어서 임의로 곡률 형상을 창작하지 않습니다.

## 생성물
- `output/R36HW_F11_ATHLETIC_SUIT_V30_MANUAL_SCULPT.glb`
- `reports/build.json`
- `.github/workflows/xpz3d-r36hw-v30-manual-sculpt.yml`

## 한계
이 버전은 Blender 조각 브러시를 직접 사용해 개별 원본 정점을 수작업 편집한 것은 아닙니다. 대신 코드에 **개별 수동 제어점으로 만든 형상 자체를 저장**한 단계입니다. 실제 외형 일치 여부는 네이티브 S2/GLB Viewer에서 별도로 확인해야 합니다.
