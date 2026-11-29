# R36HW F11 V38 — Hand-Authored Asymmetric Cloth Sculpt

## 기준 및 목적
완성된 V37 GLB를 직접 수정해 기존 V14 황토색 불투명 운동복의 전면 중심부와 좌우 곡면의 **실제 입체감을 강화**합니다. 기존 V37 파일을 덮어쓰지 않고 새 GLB로 보존합니다.

## 재현 가능한 직접 조형 방식
- 원본 메시의 **21개 정점 ID를 개별 선택**하여 변위 방향·강도(mm)·영향 반경(mm)을 지정합니다.
- 3D 메시의 삼각형 연결 엣지를 따라 인접 정점에 영향을 전달합니다. 가우시안 높이맵이나 반복적인 노멀 증폭을 생성하지 않습니다.
- 중심부 양옆의 형태를 좌우 비대칭으로 설정합니다.
- 각 버텍스의 새 절대 XYZ를 `data/vertex_overrides.json`에 기록하고, 새 운동복 위치/법선/탄젠트를 실제 GLB에 씁니다.
- 기존 V37 운동복의 재질·황토색·UV·관절 63개·원래 다른 메시를 유지합니다. 새 의복 패널·팬티형 경계·피부 메시·노출 텍스처 없음.
- 면 방향 변화가 과도할 경우 조형 강도를 자동 축소합니다. 이는 **실제 조형 전 안전 제한**이며 최종 품질을 의미하지 않습니다.

## 파일
- `source/build.cjs`: Node.js 메시 편집기
- `data/vertex_overrides.json`: 생성 후 베이크되는 정점별 절대 XYZ 좌표
- `output/R36HW_F11_ATHLETIC_SUIT_V38_ASYMMETRIC_MANUAL_SCULPT.glb`: 완성 GLB
- `reports/build.json`: 실제 측정치
- `.github/workflows/xpz3d-r36hw-v38-asymmetric-manual-sculpt.yml`: GitHub Actions 빌드 및 게시

## 제작
```sh
node experimental/xpz3d/f11/r36hw-athletic-v38-asymmetric-manual-sculpt-20261130/source/build.cjs \
  experimental/xpz3d/f11/r36hw-athletic-v37-hand-finished-20261129/output/R36HW_F11_ATHLETIC_SUIT_V37_HAND_FINISHED.glb \
  experimental/xpz3d/f11/r36hw-athletic-v38-asymmetric-manual-sculpt-20261130/output/R36HW_F11_ATHLETIC_SUIT_V38_ASYMMETRIC_MANUAL_SCULPT.glb
```

Native S2/F11 뷰어에서의 실제 렌더 품질은 별도로 확인해야 합니다. 빌드 완료와 시각적 유사도는 구분합니다.

## 실제 GitHub Actions 빌드 결과 (2026-11-30 확인)
- GitHub Actions 실행: [성공 기록](https://github.com/road2man-cloud/xpiratez-data-atlas/actions/runs/46285246582)
- 완성 GLB: `output/R36HW_F11_ATHLETIC_SUIT_V38_ASYMMETRIC_MANUAL_SCULPT.glb`
- 출력 GLB 크기: 1,774,516바이트 / SHA-256: `fb9170fd7361668a8b4c6021fd3c320fcbb073bd7165ee47f7e2803f60a2f2a1`
- 선택한 핸들 21개 중 **실제 적용 20개**, 전면 안전 조건에 의해 제외된 핸들 ID **1044**
- 실제 수정 정점 523개, 최대 변위 0.366mm, 평균 변위 0.108mm
- 전체 삼각형 6,900개, 운동복 정점 3,257개, UV 이음새 오차 0, 면 정렬도 최솟값 0.9735
- 운동복 원래 불투명 재질·63관절 보존, 패널 추가 없음
- 전면 시각 비교용: `V38_V37_COMPARE_VIEWER.html` (GitHub Pages 또는 HTTP 서버에서 실행, Three.js 사용, 네이티브 S2 렌더러 아님)

수정량은 수치 보고서 기준이며 기준 이미지와 시각적 일치를 보장하지 않습니다.
