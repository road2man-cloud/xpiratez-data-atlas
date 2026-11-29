# V48 — GLB 무손실 재패킹

V47의 사용 중인 accessor/bufferView만 재배치하여 GLB 파일 크기를 줄인다. 3D 기하·색·스키닝 값을 다시 계산하지 않는다.

- 소스: `source/build.cjs`
- 기준: `../r36hw-v47-winding-repair-20261130/output/R36HW_F11_V47_WINDING_REPAIRED.glb`
- 목표: `output/R36HW_F11_V48_COMPACT_ANATOMY.glb`
- 보고서: `reports/build.json`

저장된 bufferView별 SHA-256 비교와 주요 primitive/스킨 구조 비교 후 배포한다. 실제 S2 시각 검토는 별개다.
