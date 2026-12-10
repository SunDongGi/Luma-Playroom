# Luma Playroom (v2/v3) 개발 및 검증 보고서

- **작성일:** 2026-12-10
- **타깃 환경:** 만 3~5세 유아 / iPad 가로 모드 (`1024×768`) / 오프라인 우선 PWA
- **빌드·타입 검증 상태:** `tsc --noEmit` 오류 0건 · `vite build` 오류 0건 · 브라우저 E2E 콘솔 오류 0건

---

## 1. 프로젝트 규칙 및 안전 정책 수립
- **규칙 파일:** `.agents/rules/rules.md` (자동 로드), `.antigravity/rules.md`
- **핵심 준수 사항:**
  - **Zero-Text UX:** 게임 플레이 화면 내부 텍스트 배제(아이콘·애니메이션·효과음 중심, 텍스트는 부모 관문/설정 모달 및 ON/OFF 가능한 부모용 하단 자막만 허용)
  - **실패 없는 보상 & 터치 규격:** 타이머·점수·빨간 X·경고음 금지, 모든 인터랙티브 터치 영역 `≥ 64×64px`
  - **오리지널 IP 통일:** 타사 IP 및 하트 요정/하트 날개 제거 → **구름 요정(Cloud Fairy: 구름 실루엣 몸체, 양옆 구름 귀, 머리 위 7색 무지개 조각, 별가루 구름 꼬리)** + **아기 유니콘** 세계관 통일
  - **키즈 정책 & 무서버:** 외부 CDN(Google Fonts 등)·광고·추적 SDK 0건, 모든 상태 `localStorage` 저장, 성인용 덧셈 부모 관문(Parental Gate) 적용
  - **v3 에피소드 규칙:** 데이터 기반 에피소드(`src/content/episodes/`), 6단계 상태 머신, 3단계 색칠 순서(`몸 → 구름 귀 → 장식`), 10초 무입력 손가락 가이드

---

## 2. 아키텍처 및 주요 구현 내역

### 2.1 에셋 매니저 및 권한 중앙화
| 영역 | 주요 파일 | 구현 내용 |
| :--- | :--- | :--- |
| 테마 에셋 매니페스트 | `src/assets/themes/cloud-rainbow/` (`types.ts`, `coloringAssets.ts`, `puzzleAssets.ts`, `stickerAssets.ts`, `manifest.ts`) | 7색 구름 요정 7종, 그림자 퍼즐 3종, 스티커 9종(하트는 일반 소품 1종으로 제한)을 타입 기반 매니페스트로 분리 |
| 무료/구독 권한 설정 | `src/config/entitlements.ts` | 무료 도안(`2`), 무료 입주 요정(`2`), 무료 기본 스티커(`5`), 퍼즐·버블 별가루 보상 상수 중앙 관리 |
| Web Audio 오디오 매니저 | `src/audio/audioManager.ts`, `src/utils/soundEngine.ts` | iOS Safari 첫 터치(`touchstart`/`pointerdown`) 즉시 `AudioContext` 잠금 해제(무음 버퍼 + `interrupted` 복구), 개발 모드 터치→재생 지연 로깅 옵션 |
| iPad 터치·뷰포트 보호 | `src/index.css`, `src/App.tsx`, `index.html` | 핀치 줌·더블탭 확대·텍스트 선택(`selectstart`)·바운스 스크롤·컨텍스트 메뉴 차단, `touch-action: none` 적용 |

### 2.2 핵심 차별점: SVG `<clipPath>` 매직 가드 & '살아나기'
- **파츠 분리 SVG 렌더러 (`src/components/ColoringTemplates.tsx`):**
  - 표준 파츠 그룹(`<g id="part-body">`, `part-head`, `part-ear-l`, `part-ear-r`, `part-rainbow-crest`, `part-tail`, `part-eyes`) 구성
  - 모든 채우기 영역에 고유 `<clipPath>`를 부여해 크레용·무지개 그라데이션·반짝이 벡터 브러시 획이 선 밖으로 번지지 않는 **매직 가드** 구현
- **작품 직렬화 (`ColoredArtworkData`):**
  - 영역별 단색 채우기(`fills`) + 영역별 벡터 브러시 획(`strokesByRegion`)을 JSON으로 `localStorage` 자동 저장
- **공용 캐릭터형 '살아나기' 애니메이션 (`src/index.css`):**
  - 파츠 ID 기준으로 몸통 통통 튀기, 머리 끄덕임, 눈 깜빡임, 양쪽 구름 귀 흔들기, 무지개 조각 반짝임, 구름 꼬리 살랑임이 자동 적용되어 면 색과 브러시 획이 파츠와 함께 움직임

### 2.3 4개 모듈 순환 놀이 루프
1. **매직 색칠북 (`MagicColoringBook.tsx`):** 영역 채우기 + 매직 가드 벡터 브러시 → 마법봉 완료 → '살아나기' 축하 무대 → '마을로 보내기'
2. **무지개 구름 성 마을 (`StickerPlayground.tsx`):** 7색 구름 요정 7자리(입주 요정 터치 시 인사·춤 + 하프/오르골, 무료 빈 액자 터치 시 해당 요정 색칠북 직행, 잠긴 자리·스티커 → 부모 관문), 무료 기본 스티커 5종 즉시 꾸미기, 상태 `localStorage` 자동 저장
3. **그림자 퍼즐 (`AnimalShadowPuzzle.tsx`):** 넉넉한 자석 스냅(`≥ 225px` + 자석 끌림) + 완성 시 별가루(`+15`) 날아가 누적
4. **톡톡 무지개 소리 버블 (`SoundBubblePop.tsx`):** 7색 버블 펜타토닉 오르골 음계 + 해당 색상 요정이 마을에 입주해 있으면 아이가 칠한 모습 그대로 화면 한쪽에서 인사

### 2.4 v3 6단계 에피소드 엔진 & 1화 '분홍 요정 몽실의 잃어버린 색'
- **엔진 & 내레이션 (`src/engine/episodeEngine.ts`, `src/engine/narrationManager.ts`, `src/hooks/useIdleHint.ts`):**
  - 6단계 상태 머신(`intro → color_hunt → wake_coloring → play_wish → build_house → bedtime_ending`) 및 `localStorage` 영속화
  - 녹음 파일(`audioUrl`) 우선 → 한국어 여성 톤 `SpeechSynthesis` → 캐릭터 차임 폴백, 10초 무입력 손가락 가이드(`FingerGuideHint`) + 요정 힌트 자동 재생
  - 부모 관문 설정 토글: **하루 한 편 제한 켜기/끄기**, **부모용 하단 자막 켜기/끄기**
- **1화 전체 6단계 구현 (`src/content/episodes/ep01.ts`, `src/components/EpisodePlayer.tsx`):**
  1. **도입 (`intro`):** 흑백 마을·울고 있는 흑백 몽실 → 쓰다듬기 → 미소·대사 후 전환
  2. **색 찾기 (`color_hunt`):** 구름 언덕·꽃밭·호수 3곳 상호작용 → 분홍 조각 3개 드래그/탭으로 요정 가방 수집
  3. **색칠로 깨우기 (`wake_coloring`):** 기존 `MagicColoringBook` 재사용, 상단 별 3개, `몸 → 구름 귀 → 장식` 파츠 순차 하이라이트, 분홍 계열 반짝이 보너스, 3단계 완료 시 한 바퀴 회전 축하
  4. **함께 놀기 (`play_wish`):** 살아난 몽실 드래그 또는 꽃 탭으로 흑백 꽃 3개 분홍빛 개화 + 퍼즐/비눗방울/5단계 이동 선택
  5. **마을에 집 짓기 (`build_house`):** 빈터 집 배치 → 지붕 3종(`dome`, `pointed`, `scallop`)·문 3종(`arch`, `round`, `star`) 선택 → 꽃밭 분홍색 복원
  6. **잠자리 엔딩 (`bedtime_ending`):** 노을→밤하늘 전환, 이불 덮기 → 눈 감고 잠듦 → 별 보상(`+15`) + 2화 노란 요정 실루엣 예고 → 마무리 화면

### 2.5 아이패드 실기기 테스트 & PWA 오프라인 세팅
- **LAN 바인딩:** `npm run dev` (`0.0.0.0:3000`), `npm run preview` (`0.0.0.0:4173`)
- **iPad 전체화면 웹앱:** `index.html` iOS 메타 태그(`apple-mobile-web-app-capable`, `viewport-fit=cover`), `public/manifest.json` (`display: "standalone"`, `orientation: "landscape"`), 파스텔 구름·무지개 앱 아이콘 4종(`app-icon.svg`, `apple-touch-icon-180.png`, `icon-192.png`, `icon-512.png`)
- **오프라인 캐시:** `public/sw.js` + `vite.config.ts` 빌드 시 정적 에셋 프리캐시 자동 주입

---

## 3. 자동화 검증 결과 요약 (`1024×768` 아이패드 가로 뷰포트)

| 검증 항목 | 결과 | 세부 확인 내용 |
| :--- | :---: | :--- |
| TypeScript 타입 체크 (`npm run lint`) | **PASS** | `tsc --noEmit` 오류 0건 |
| 프로덕션 빌드 (`npm run build`) | **PASS** | `dist/` 번들 + `dist/sw.js` 프리캐시 9개 정적 에셋 주입 확인 |
| 홈·색칠·퍼즐·버블·부모 관문 기본 검증 | **PASS** | 콘솔/페이지 오류 0건, Zero-Text 및 `touch-action: none` 확인 |
| 매직 가드 & 살아나기 검증 | **PASS** | 영역 채우기 + `<clipPath>` 무지개 브러시 획이 새로고침·살아나기·마을 입주 후에도 파츠와 함께 이동 확인 |
| 4개 모듈 순환 루프 검증 | **PASS** | 색칠 → 살아나기 → 마을 입주 → 새로고침 유지 → 빈 액자 색칠북 복귀 → 소리 버블 입주 요정 인사 확인 |
| 프로덕션 PWA 검증 (`:4173`) | **PASS** | `/manifest.json`, `/sw.js`, `apple-touch-icon-180.png` HTTP `200 OK`, 새로고침 포함 콘솔/네트워크 오류 0건 |
| 1화 '몽실의 잃어버린 색' 6단계 E2E | **PASS** | 1단계 도입~6단계 잠자리 엔딩·2화 노란 요정 예고·마을 입주까지 전 단계 통과, 콘솔 오류 0건 |

---

## 4. 아이패드 실기기 테스트 절차
1. Mac과 아이패드를 같은 Wi-Fi에 연결합니다.
2. 터미널에서 `npm run dev` (`:3000`) 또는 `npm run build && npm run preview` (`:4173`)를 실행합니다.
3. 아이패드 Safari에서 터미널에 표시된 `Network: http://<Mac IP>:<포트>/` 주소로 접속합니다.
4. Safari **공유(□↑) → '홈 화면에 추가'** 후 생성된 **Luma** 아이콘으로 전체화면 가로 모드 테스트를 진행합니다.
