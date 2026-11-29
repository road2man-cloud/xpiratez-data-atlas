# R36HW F11 V50 — 국소 그래피컬 메시

V38 → V44 → V45 → V46 → V47 → V48 계보를 따르며, V49가 빌드되었으면 V49를 우선 입력으로 사용한다.

## 변경 사항
- 기존 `primitive 5`의 연속 메시와 63개 관절을 그대로 보존한다.
- 골반 정면에 국소적으로 삼각형을 분할한 그래피컬 디테일 primitive를 **1개 추가**한다.
- 원본 정점 좌표/UV/색상/법선은 삼각형 표면에서 보간하며, 관절 번호는 단순 평균하지 않는다. 관절별 영향을 합산하고 상위 4개로 정규화한다.
- 양측 융기, 중앙 홈, 비대칭 연결선을 얕은 깊이와 색상의 조합으로 표현한다.
- 경계는 알파 감쇠 처리한다. BLEND 지원·렌더 순서는 실제 S2에서 확인해야 한다.

## 산출물
- `source/build.cjs` Node.js 생성기
- `source/render.cjs` 실제 GLB CPU 정적 미리보기
- `output/R36HW_F11_V50_GRAPHICAL_MESH.glb` GitHub Actions 빌드 GLB
- `reports/build.json` 기하 수치 및 영향도
- `.github/workflows/xpz3d-r36hw-v50-graphical-mesh.yml` 빌드·게시

## 한계
투명 오버레이는 CPU 진단 렌더에서 알파 합성이 정확히 재현되지 않을 수 있다. 원래 바디 메시의 삼각형 면이 조밀하므로 완성 GLB의 메모리/용량이 늘어날 수 있다. 완성 GLB 게시 성공과 S2 실시간 모델의 외형 승인은 별개이다.
