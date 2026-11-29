# R36HW F11 V49 — 사용자 이미지 기반 골반 곡면 조형

## 기준

사용자가 제공한 회전·확대된 고간부 참고 이미지를 **색상 및 3차원 굴곡의 비계량형 참고자료**로 사용한다. 이미지의 회전각을 뼈대에 그대로 적용하지 않으며, 해당 이미지의 픽셀을 모델 표면 텍스처로 복제하지도 않는다.

기준 모델은 V48 압축 GLB(없으면 기하·스킨이 동일한 V47)를 사용한다. 핵심 스킨 메시 `primitive 5`만 수정하고 기존 V38 기반 실루엣을 유지한다.

## 실제 적용

- 좌우 비대칭의 길게 이어지는 곡선형 골반 중심축. 중간에서 약하게 S자 형태로 이동.
- 좌우 바깥 곡면의 폭·볼륨·높이를 서로 다르게 설정.
- 중앙 홈은 부위별로 폭과 깊이가 달라지게 조형하고 상하 이음부에서 자연스럽게 완화.
- 내부 및 외부 곡면의 색채는 피부색과 연속 보간. 의복 윤곽이나 판 모양의 새 메시 생성 금지.
- 기존 인덱스, UV, 스킨 JOINTS/WEIGHTS, 나머지 primitive 및 63개 관절 그대로 보존.
- 실제 얼굴/가슴 조형은 변경하지 않는다.
- 위험한 삼각형 변형을 피하기 위해 조형 강도를 단계적으로 선택.

## 파일
- `source/build.cjs`: V49 실제 메시 조형 생성기
- `output/R36HW_F11_V49_REFERENCE_PELVIS.glb`: GitHub Actions 빌드 결과
- `reports/build.json`: 실제 변경 수치
- `captures/`: 완성 GLB의 전신 및 골반 정면 진단
- `.github/workflows/xpz3d-r36hw-v49-pelvic-reference.yml`: 생성/게시

## 재현 명령
```sh
node experimental/xpz3d/f11/r36hw-v49-pelvic-reference-20261130/source/build.cjs \
  experimental/xpz3d/f11/r36hw-v48-compact-glb-20261130/output/R36HW_F11_V48_COMPACT_ANATOMY.glb \
  experimental/xpz3d/f11/r36hw-v49-pelvic-reference-20261130/output/R36HW_F11_V49_REFERENCE_PELVIS.glb
```

이 모델은 성인 캐릭터 아트 제작 목적이다. 실제 S2 엔진에서의 포즈와 스키닝, 외형 승인 여부는 빌드 성공과 구분한다.
