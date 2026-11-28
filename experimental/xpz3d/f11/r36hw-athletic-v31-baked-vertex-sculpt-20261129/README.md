# R36HW F11 V31 — Baked Vertex Sculpt

V30의 GLB를 실제로 분석한 뒤, 전면 운동복 정점 392개의 **목표 절대 XYZ 좌표**를 작성해 `data/vertex_overrides.json`으로 저장했습니다.

이 단계는 기존처럼 수학 함수로 전체 주름을 재생성하지 않습니다. Node.js는 JSON에 지정된 개별 정점 위치를 완성 GLB에 직접 적용합니다. 16개 수동 위치의 국소 브러시 스트로크로 좌표를 구워 둔 것이며, Blender에서 직접 조각 브러시를 실행한 것은 아닙니다.

## 결과물
- `data/vertex_overrides.json`: 정점 ID와 목표 X/Y/Z 좌표
- `source/build.cjs`: 실제 GLB 정점 좌표와 법선 수정
- `output/R36HW_F11_ATHLETIC_SUIT_V31_BAKED_VERTEX_SCULPT.glb`: GitHub Actions 생성 파일
- `reports/build.json`: 실제 정점 수정 수와 오차 보고서
- `.github/workflows/xpz3d-r36hw-v31-baked-vertex-sculpt.yml`: 자동 빌드

## 유지 조건
V14 황토색의 불투명 운동복, 기존 재질, 63개 관절, 단일 의복 메시 유지. 새 패널/팬티, 피부 메시, 노출 텍스처 또는 반복적인 가시형 노멀맵 추가 없음.

시각적 품질은 아직 S2에서 직접 렌더링 확인하지 않았습니다.
