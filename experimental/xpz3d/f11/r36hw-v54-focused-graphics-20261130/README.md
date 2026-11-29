# R36HW F11 V54 — 중심부 집중 그래피컬 피부 개선

## 제작 목적
V53 완성 GLB는 성공적으로 게시됐으나 203,389개 정점의 법선·색상을 변경했다. V54는 비슷한 광학적 디테일을 **더 좁은 범위에 집중**하기 위해 V48 원형 GLB에서 다시 조형한다. 기존 V53 결과에 변형을 누적하지 않는다.

## 변경점
- 원형: `R36HW_F11_V48_COMPACT_ANATOMY.glb` (V38→V48 계보)
- 조형 대상: 기존 피부 `mesh[0].primitives[5]`만 수정
- 중심부와 좌우 굴곡 강도를 합산한 `localFocus`로 영향력이 약한 주변 정점 수정 제외
- 적용 범위를 X±0.096, Z 0.815~1.018로 제한, 외측과 위아래 경계는 매끄럽게 감쇠
- 기존 원본의 정점 좌표, 삼각형 인덱스, UV, 스키닝, 의복 메시 구성, 63관절은 유지
- 미세한 방향성 노멀과 피부색을 같은 정점에 반영, 탄젠트는 수정 노멀과 직교시킴
- 추가 primitive 없음, 투명 BLEND 없음, 전신 메시 재분할 없음

## 핵심 산출물
- `source/build.cjs` — 원형 V48에서 V54 정점 색·법선 조형
- `source/package.cjs` — GLB 재패킹과 실제 SHA-256 계보 보고서
- `source/render.cjs` — CPU 바인드 포즈 렌더
- `output/R36HW_F11_V54_FOCUSED_GRAPHICS.glb`
- `reports/sculpt.json` — 영향 정점 수 및 최대 법선 회전각
- `reports/build.json` — GLB 크기·해시·관절·primitive 수
- `V54_V53_COMPARE_VIEWER.html` — V53/V54 모델 비교

## 확인 상태의 기준
GLB가 GitHub Actions에 의해 생성·게시될 때만 *완성 파일*로 표시한다. CPU 정적 미리보기는 S2 네이티브 스키닝 및 조명과 다르다. 사용자 참고 이미지의 해부학적 치수는 실측값으로 간주하지 않는다.
