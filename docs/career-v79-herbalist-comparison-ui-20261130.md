# V79 — 약초사 육성 비교 웹 화면

부모 커밋: 390df59076ee2e7bf9d9340cd0ce2e675af23942 (V78).
원본 카탈로그: campaign-career-v78-herbalist-catalog.json.
전체 원장: campaign-career-v78-herbalist-comparison.json.
V40 캠페인 상태 489, V78 육성 데이터 그대로 사용. 새 훈련 경로를 실행하거나 능력치를 새로 계산한 버전이 아니다.

## 실제 생산물

- public/soldiers/modern/herbalist-compare.html — 독립 비교 화면, 기존 병종 DB에서 진입.
- public/soldiers/modern/herbalist-compare.css — 전용 반응형 레이아웃, 가로 스크롤 표, 키보드 포커스.
- public/soldiers/modern/herbalist-compare.js — 카탈로그 로딩, 연결 검증, 필터·정렬, 기준/비교 선택, 12종 능력치 및 원시/보너스, 대표 경로의 실제 성장/승급 위치, 변환 재료 영수증, 순서 검색과 모든 성장 위치의 성공/실패.
- public/soldiers/modern/herbalist-catalog-v78.json — 228,136바이트. 전체 원장 6,426,693바이트를 읽지 않고 261개 순서, 1,631개 배치, 840개 성공, 791개 실패, 43개 비교 그룹, 29개 비지배 그룹을 표시.
- public/soldiers/modern/index.html — 실험 화면 링크 한 줄 추가. 기존 병종 DB 동작과 데이터 유지.
- tools/build-herbalist-compare-public.mjs — V78 전체 원장 해시 및 카탈로그 참조 검증, 웹용 데이터의 재현 가능한 복사 및 --check 모드. LF로 생성된 V78 원장에 대해 Git CRLF 변환을 명시적으로 정규화한다.
- tools/check-herbalist-compare-browser.mjs — 실제 Chromium 계열 브라우저에서 웹 화면 동작 검증.

## 사용

병종 DB에서 '약초사 육성 비교 · V78 실험적 원장 보기' 링크를 선택하거나 HTTP 서버에서 /soldiers/modern/herbalist-compare.html 을 연다. 기본 화면은 계급 0, 성장 없음, 비지배 그룹만 표시한다. 계급 3 + 성장 상한 1회에서 G0043(모든 개별 최대치를 동시에 달성) 및 G0019(마나 최대 중 최저 명목 비용)를 선택할 수 있다. 비교 기준/대상은 43개 그룹 전체에서 선택 가능하며 가정이 다른 경우 경고를 표시한다. 261개 순서 중 하나를 선택하면 해당 순서의 성장 없음 및 단일 성장 시점별 결과를 볼 수 있다. 실패 결과도 원장 메시지 그대로 표시한다.

## 실행

```sh
node tools/build-herbalist-compare-public.mjs
node tools/build-herbalist-compare-public.mjs --check
node tools/check-herbalist-compare-browser.mjs
```

브라우저 검사는 playwright-core 및 설치된 Chromium/Edge가 필요하다. CHROME_PATH 환경변수로 브라우저 경로를 지정할 수 있다. 이번 격리 DevSpace에서는 기존 프로젝트 node_modules를 NODE_PATH로 참조하고 설치된 Edge를 headless로 실행했다. 새 Python 작업은 없다.

## 이번 검증

- 웹용 카탈로그 생성 및 동일성 검사 통과.
- JS 구문 검사 통과.
- 실제 브라우저 검사 통과: 병종 DB 링크, 기본 2개 비지배 그룹, 전체 3개 그룹, 계급 3 성장 조건 8개 그룹, G0043 선택, 12종 비교, 마나 96, 명목 비용 227,000, 승급 및 섹토위드 재고 표시, 정렬, 순서 검색, 실패와 빈 검색 처리, 261개 순서 복원.
- 390px 모바일 뷰포트에서 페이지 가로 넘침 없음, 표 내부 스크롤 가능. 네트워크 요청에서 경량 카탈로그 1회 로드 및 전체 원장 미요청 확인.
- 데이터 HTTP 404 시 오류 표시, 내용 비표시 확인.
- V78의 기존 원장과 경량 카탈로그는 변경하지 않는다.
- 전체 사이트 회귀 검사 및 육안 스크린샷 디자인 검토는 수행하지 않았다.

## 한계와 다음 개발

이 화면은 V78의 최저 출생, 서로 다른 최대 5개 훈련, 단일 성장 배치, 조건부 승급, 자금 무제한 모델을 읽는 비교기다. 실제 전투·회수·승급·자금·달력 인증, 반복 훈련 및 복수 성장, 전역 최고치 증명은 없다. main 또는 운영 사이트 배포를 수행하지 않는다. 실험 브랜치의 public 파일만 추가/수정한다. 다음에는 혈연중시 반복 가능성 또는 복수 성장 탐색을 확장하고, 새 카탈로그를 독립 버전으로 추가하는 것이 적절하다.
