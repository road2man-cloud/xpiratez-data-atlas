# R36HW F11 V43 — V42 피부 이음새 보정

사용자 제공 `body500_F11_pir.gif`를 시각 참고로 사용한다. V38 운동복 primitive를 피부로 오인하여 재사용하지 않으며, 실제 노출광 계열 V42 GLB를 입력으로 한다.

## 보정 내용
- 기존 V42의 피부 primitive 3의 49×35 골반 표면 가장자리에서만 정점 Y 이동을 계산한다.
- 피부 primitive 6의 전면 정점 이웃을 기준으로 표면 경계 단차를 줄인다.
- 정점당 최대 이동량은 0.010m로 제한하고, 중앙의 외음부 조형과 가슴 유두·유륜 primitive 2는 보존한다.
- 골반 외곽 피부 색조를 원래 따뜻한 피부색으로 점진 보간한다.
- 의복, 독립 패널, 추가 primitive를 만들지 않으며 63관절을 보존한다.

## 빌드
```sh
node experimental/xpz3d/f11/r36hw-v43-seam-blend-20261130/source/build.cjs \
  experimental/xpz3d/f11/r36hw-v42-continuous-anatomy-20261130/output/R36HW_F11_NUOGUANG_V42_CONTINUOUS_ANATOMY.glb \
  experimental/xpz3d/f11/r36hw-v43-seam-blend-20261130/output/R36HW_F11_NUOGUANG_V43_SEAM_BLEND.glb
```

워크플로: `.github/workflows/xpz3d-r36hw-v43-seam-blend.yml`.

## 품질 경계
이 버전은 **경계 완화 패스**이다. 독립 primitive 사이를 정점 단위로 완전 용접한 결과는 아니며, 원본 V38과의 토폴로지 동일성도 주장하지 않는다. 빌드 성공과 실제 S2 외형 품질은 별도 확인해야 한다.
