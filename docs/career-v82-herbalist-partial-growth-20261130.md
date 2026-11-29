# V82 — 약초사 부분 전투 성장 및 훈련 최소조건 도달

부모: 9fdd1f5499eb26af2ce1224ccf031fd10bc61461 (V81).
기준 인덱스: 566a97aebcbe49c6a49d218d4571119b340d1d66.
V40 캠페인 상태 489, 공통 192개 행동 재생. V81 이하 원장 및 main 보존.

## 생산물

- campaign-career-v82-herbalist-partial-growth.json — 12,980,087 bytes, SHA-256 58df99dbaf4bec4878a00d7db8b07f89d00a9713b94ba79d83de2f8b65146401.
- public/soldiers/modern/herbalist-partial-v82.json — 1,809,220 bytes, SHA-256 bf6d06b74a64cb7081e538ccbcebcf08047d713bb5dab8ab70bcea6184a48cfb.
- tools/atlas-v82-herbalist-partial-growth.mjs — 원본 증거 수집 및 부분 성장 탐색.
- public/soldiers/modern/campaign-start-career-actions-v1.js — 조건부 임무 종료 성장 행동, 원본 지문·방어구·성장캡 검증, XP와 RNG 범위 확인. 기존 상한 성장 행동 보존.
- tools/atlas-v53-career-run.mjs — 선택적 --herbalistPartialGrowth=1 실행 모드.
- public/soldiers/modern/herbalist-partial.html, herbalist-partial.js — 출생·성장 프로필·계급·임무 종료 횟수·비지배 그룹 비교 및 재료/훈련 문턱 확인.
- herbalist-birth.html — 부분 성장 화면 연결.
- tools/build-v82-partial-growth-public.mjs, check-v82-partial-growth.mjs, check-v82-mission-growth.mjs, check-v82-partial-browser.mjs — 웹 데이터 생산 및 검사.

## 원본 근거

OXCE 소스 아카이브 SHA-256 4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb.
src/Savegame/BattleUnit.cpp: hasGainedAnyExperience, postMissionProcedures, improveStat.
src/Battlescape/TileEngine.cpp: awardExperience 및 psiAttack.
src/Savegame/Soldier.cpp: trainPsi 및 trainPsi1Day (이번 버전에서 정신훈련은 미구현).

Piratez_Globals.rul의 constants.extendedExperienceAwardSystem=true 및 mana.trainingPrimary=true, mana.trainingSecondary=true.
일반 캣걸/약초사의 statCaps: tu110, stamina125, health45, bravery100, reactions125, firing130, throwing90, strength40, psiStrength70, psiSkill70, melee140, mana50.
원본 기본 우주여행복 STR_NEKO_STS_UC의 extra-secondary 성장 태그 없음(0). Yankes_Scripts.rul의 태그 기반 보조 성장 스크립트는 이 방어구에서 해당 추가 성장을 적용하지 않음.
기본 모드 곡사 무기의 투척 XP 분류 예: STR_BOW_PRIMITIVE, STR_BOW, STR_JAVELINS, STR_STICK_GRENADE, STR_MOLOTOV, STR_FLASK_ACID. 장비 실제 확보, 전투에서 경험치 획득 여부, 스크립트 감산, 생존 여부는 별도 조건.

| 임무 종료 XP 카운터 | 주능력치 RNG 증가 |
|---|---|
| 1~2 | 0~1 |
| 3~5 | 1~3 |
| 6~10 | 1~4 |
| 11 이상 | 2~6 |

용기는 XP > RNG(0,10)일 때 +10. 경험치가 있으면 행동력/체력/근력/마나 보조 성장은 0..floor(상한과 현재치 차이/10)+2, 지구력은 분모 15. 마나 주성장 후 보조성장을 적용하며, 현재 원시 능력치가 캡 미만일 때만 성장 RNG가 실행되어 한 차례 증가량만큼 캡 초과가 가능하다. 경험치가 있는 신병의 계급 0→1 처리 반영. 비활성 정신기술은 해당 행동에서 경험치 입력으로 활성화하지 않음.

## 실제 생산 결과

| 출생 / 프로필 | 방문 상태 | 약초사 결과 |
|---|---:|---:|
| 최저 / 전투 성장 없음 |65|49|
| 최저 / 2임무 XP 11,6 / +6,+4 |319|252|
| 최저 / 2임무 XP 11,11 / +5,+5 |319|252|
| 최저 / 3임무 XP 6,3,3 / +4,+3,+3 |384|301|
| 중앙 / 전투 성장 없음 |326|261|
| 최대 / 전투 성장 없음 |326|261|

합계 방문 1739, 약초사 최종 상태 1376, 비교 그룹 439, 고유 유효 능력치 벡터 252, 중복 상태 생략 448, 부분 성장 실행 455, 훈련 조건 미충족 시도 550, 비교 시나리오 39. 동일 상태 압축 및 프로필별 중복 결과가 있으므로 전체 행 수를 독립적인 모든 이력의 수로 보지 않는다.

PG00050 / PGG0028: 최저 출생 투척 40 → 46 → 50, 첫 임무 종료 계급 0→1. 기본 총기 훈련 이후 완파의 기술 최소조건에 대해 반응 73, 사격 55, 투척 50, 격투 60으로 모두 50 이상. 완파의 기술과 약초의 길 완료. 고용 및 훈련 명목 비용 117000, 훈련 회복 68일. 재료 영수증 사과 20→10, 의료 키트 10→0, 섹토위드 11→1.
완파의 기술의 +10 투척은 원시 능력치 변화이지 별도 trait 보너스가 아니다.
최저 출생 무성장에서는 완파의 기술 성공 0건. 선택된 2임무 17 XP 프로필에서 해당 훈련 포함 상태 105개, 대표가 해당 훈련을 포함하는 그룹 26개. 3임무 12 XP 프로필도 선택된 RNG에서 총 +10 가능. 이는 실제 명중 횟수, 보장 횟수, 최소 XP의 전역 최적 증명이 아니다.
마나 최대 87은 이번 투척 중심 프로필 범위 결과. V81의 상한 성장 96과 직접적인 최대치 비교로 해석하지 않는다.

## 재현

원본 v.o2 자산과 고정 인덱스, Node.js/js-yaml 환경 필요.

```sh
node tools/atlas-v53-career-run.mjs --ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --region=STR_SIBERIA --careerOut=campaign-career-v82-herbalist-partial-growth.json --graph=campaign-forward-tree-v40-herbalist-ready.json --states=489 --herbalistPartialGrowth=1 --maxStates=30000 --financeMode=unlimited --forwardRecruitment=1 --forwardManufacture=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --herbalistGoal=1 --herbalistFocus=academy-herbalist --herbalistGeography=1 --herbalistHuntRecovery=1 --herbalistFoodRecovery=1 --herbalistTileRecovery=1 --herbalistAcademyRecovery=1
node tools/build-v82-partial-growth-public.mjs
node tools/check-v82-mission-growth.mjs
node tools/check-v82-partial-growth.mjs
node tools/build-v82-partial-growth-public.mjs --check
node tools/check-v82-partial-browser.mjs
```

## 완료 및 한계

V81 무성장 최저 출생 그룹 27개와 완전 일치. 원본 증거, 선택된 RNG 범위, 불변성, 신규 상태/재료 영수증, 공개 카탈로그 연결 검사 통과. Edge headless 화면 탐색, 모바일, 필터 및 404 검사 통과(최종 증거 게이트 강화 직전); 최종 생성물의 집중 검사와 카탈로그 동일성 검사는 시간 초과 이후 재생산 없이 통과했다.
DevSpace 격리 작업트리에서 Node.js 사용; Python 사용 없음.
실제 전투, 경험치 획득, 정신기술 활성화 시설 및 연구, 실제 RNG 연속 경로, 달력, 월별 재정, 추가 승급, 부상/사망/임무별 전리품, 전역 최댓값, 운영 사이트 배포는 인증하지 않았다. 현재 성장 프로필은 고정된 선택값이므로 다음 단계에서 XP 획득량과 임무 횟수의 조건부 달성 확률을 계산하고 선택 가능한 비교 도구로 확장할 수 있다.
