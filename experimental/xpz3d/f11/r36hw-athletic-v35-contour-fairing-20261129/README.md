# R36HW F11 V35 — Contour Fairing (직접 정점 보정)

V34에서 이미 제작된 39개 조형 기준점과 비대칭 중심 굴곡은 보존합니다. V34의 단 하나의 급격한 삼각형 방향 변화(원본 V33과 비교한 정렬도 약 0.698)를 완화하기 위해, 메시 연결 엣지를 기준으로 **국소 변위 차이만 평활화**했습니다.

- V34 GLB의 789개 실제 정점에 대한 새 절대 XYZ 좌표를 `data/vertex_overrides.json`에 베이크했습니다.
- 직접 선택한 조형 기준점은 0.0513mm 이내로 유지했습니다.
- 실제 기준 정점 위치의 최대 추가 보정량 0.602mm, 평균 약 0.091mm입니다.
- 설계 단계에서 V33 대비 최소 면 법선 정렬도 약 0.698 → 0.973으로 개선되었습니다. 이 수치는 GLB 빌드 검증과 네이티브 S2 시각 평가를 대체하지 않습니다.
- V14 계열의 단일 황토색 불투명 운동복, 원래의 재질/텍스처/색상/UV, 63 관절 유지. 피부/노출 메시 및 추가 고간부 패널 없음.

## 빌드
`source/build.cjs`는 V34 GLB에 `data/vertex_overrides.json`의 정점 ID/목표 XYZ 위치를 직접 적용하며, 새 프로시저럴 골을 생성하지 않습니다.

자동 빌드: `.github/workflows/xpz3d-r36hw-v35-contour-fairing.yml`

출력: `output/R36HW_F11_ATHLETIC_SUIT_V35_CONTOUR_FAIRING.glb`, `reports/build.json`.

네이티브 S2/F11 Viewer의 시각적 수용 여부는 별도 미확인입니다.
