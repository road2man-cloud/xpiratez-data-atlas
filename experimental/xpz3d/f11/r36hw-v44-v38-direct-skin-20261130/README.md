# R36HW F11 V44 — V38 원형 직접 피부 조형

## 실제 기준 모델
V38의 `primitive 5`(재질 ID 18)를 **직접** 연속 피부 표면으로 개조한다. N21, V39, V40, V42, V43의 신체 메시나 사각 골반 패치를 참조용 데이터로 복제하지 않는다.

- 입력: `../r36hw-athletic-v38-asymmetric-manual-sculpt-20261130/output/R36HW_F11_ATHLETIC_SUIT_V38_ASYMMETRIC_MANUAL_SCULPT.glb`
- 출력: `output/R36HW_F11_V44_V38_DIRECT_SKIN_ANATOMY.glb`
- 생성기: `source/build.cjs`
- 보고서: `reports/build.json`
- 워크플로: `.github/workflows/xpz3d-r36hw-v44-v38-direct-skin.yml`

## 변경
1. V38 메인 연속 메시를 두 번 전역 삼각형 세분화하여 기존 삼각형과 연결을 유지한다. UV·정점 색·63관절 스키닝 가중치를 보간한다.
2. V38의 원래 얼굴·머리·기타 primitive는 수정하지 않는다.
3. 메인 메시의 의복 재질 ID 18을 단일 피부 재질로 변환하고 기존 텍스타일 텍스처의 색·노멀 간섭을 제거한다.
4. 가슴의 좌우 비대칭 형태와 유륜·유두, 전면 골반의 외음부 굴곡·색조를 동일한 연속 정점 표면에서 조형한다. 새 골반 판/별도 의복 또는 피부 패널 없음.
5. 원본 메시의 UV 경계와 세분화 연결성을 유지하려고 동일 좌표 정점군에 함께 이동을 적용한다.

## 이전 작업과 차이
V43은 V42의 별도 골반 스킨 패치 경계를 덜 보이게 하려는 후처리였다. V44는 **V38의 매끄러운 메시가 원본**이므로 후속 모델에서 도입된 독립 골반 패치 문제를 가져오지 않는다.

## 제한 및 다음 개선
원래 의복이 차지한 공간과 인체 비율 자체는 V38에서 시작하므로, 피부색으로 전환하는 것만으로 기존 의복 윤곽이 완전히 사라진다고 장담할 수 없다. 또한 전역 세분화는 정점 수를 늘리지만 원래 곡률을 자동으로 개선하는 스무딩 알고리즘은 아니다. 생식기 및 가슴 조형 좌표는 사용자가 제공한 작은 2D 스프라이트에 대응하는 스타일라이즈드 추정치로, 실측 데이터가 아니다. 네이티브 S2 스킨·포즈·실루엣 확인 전에는 완료된 시각 모델로 승인하지 않는다.

## 제작 및 실행
```sh
node experimental/xpz3d/f11/r36hw-v44-v38-direct-skin-20261130/source/build.cjs \
  experimental/xpz3d/f11/r36hw-athletic-v38-asymmetric-manual-sculpt-20261130/output/R36HW_F11_ATHLETIC_SUIT_V38_ASYMMETRIC_MANUAL_SCULPT.glb \
  experimental/xpz3d/f11/r36hw-v44-v38-direct-skin-20261130/output/R36HW_F11_V44_V38_DIRECT_SKIN_ANATOMY.glb
```

GitHub Actions의 Node.js로 생성하며 사용자 로컬 Python은 실행하지 않는다.
