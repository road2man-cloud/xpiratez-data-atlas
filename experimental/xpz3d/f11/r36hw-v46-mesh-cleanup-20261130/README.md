# R36HW F11 V46 — V45 실물 GLB의 스킨 메시 정리

## 목적
V45 실물 `reports/build.json`에서 496,845개 삼각형 중 원본 기준 면적이 극히 작은 면 2,620개가 확인됐다. V46은 V45의 해부학 조형을 유지하면서 단일 메시의 퇴화 면을 제거하고, 사용되지 않은 정점을 정리한 **실제 GLB를 새 파일로 제작**한다.

## 구현
- 입력: V45의 완성 `R36HW_F11_V45_LOCAL_ANATOMY.glb`.
- 면의 2배 면적 벡터 길이가 1e-11 이하이거나 중복 인덱스로 이루어진 삼각형 제거.
- 인덱스로 실제 참조되는 정점만 보존, 모든 POSITION / NORMAL / COLOR / TEXCOORD / JOINTS / WEIGHTS / TANGENT를 같은 매핑으로 압축.
- 남은 면으로 법선을 재구성하되, 중복 좌표의 UV 경계도 함께 스무딩.
- 표면 색상 및 재질, 원본 V38 계보, 63개 관절 유지. 별도 패널 추가 없음.
- `reports/build.json`에 실제 제거한 면수·정점수·출력 GLB 해시를 작성.
- GitHub Actions Node.js가 GLB와 진단 PNG를 제작해 main에 게시한다.

## 파일
- `source/build.cjs`: 메시 정리 및 리빌드
- `output/R36HW_F11_V46_CLEAN_ANATOMY.glb`: 새 빌드 결과
- `reports/build.json`: 실제 결과 통계
- `captures/`: 실제 GLB의 전신·가슴·골반 PNG
- `.github/workflows/xpz3d-r36hw-v46-mesh-cleanup.yml`: 자동 제작 파이프라인

완성 빌드와 네이티브 S2 렌더러 내의 시각적 승인 여부는 구분한다. 진단 PNG는 Node.js 소프트웨어 렌더이며, S2 스키닝/애니메이션을 보증하지 않는다.
