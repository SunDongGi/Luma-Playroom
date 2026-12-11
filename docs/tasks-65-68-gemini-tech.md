# 작업 65~68: Gemini 기획서 기술 항목 반영 (Antigravity 담당)

출처: Gemini 「Luma-Playroom 2.0 완성형 기획서」 §4.1·§4.2·부모 목소리 팁. 2026-12-11 사용자 승인.
공통 원칙(어기면 반려):
- 아이 화면에 글자·숫자·물음표·자물쇠·타이머·실패 표시 금지. `node scripts/check-child-screens.mjs` 새 검출 0건.
- 외부 전송 금지(녹음·로그 모두 기기 안에서만). 새 npm 패키지 추가 금지(필요하면 먼저 시트에 질문).
- `npx tsc --noEmit` 통과, 콘솔 에러 0, 기존 흐름(허브·1화·빵집·목욕탕·소풍·색칠·퍼즐·스티커) 회귀 없음.
- 커밋은 작업별 1개, master. 시트 G열에 커밋 해시와 **직접 확인한 방법**을 적는다(자기보고만으로는 완료 처리 안 함 — Claude Code가 재검증).

---

## 65. iOS 무음 상태에서도 소리 나게 (우선순위 최상)

문제: iOS는 기본 오디오 세션이 `ambient`라 무음(벨소리 끔)일 때 웹 오디오·음성이 안 들릴 수 있음.

1. 웹: 첫 사용자 탭에서 오디오를 깨우는 곳(soundEngine/audioManager의 `unlock`)에 추가
   ```ts
   const nav = navigator as Navigator & { audioSession?: { type: string } };
   if (nav.audioSession) { try { nav.audioSession.type = 'playback'; } catch { /* 무시 */ } }
   ```
   - 한 번만 실행되게. 지원 안 하는 브라우저에서 에러 없어야 함.
2. 네이티브(Capacitor iOS, `native-cap/ios/App`): `AppDelegate.swift`의 `didFinishLaunchingWithOptions`에서
   `try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])` + `setActive(true)`.
   - `.mixWithOthers`로 다른 앱 음악을 끊지 않게.
3. 확인: 아이패드(또는 시뮬레이터) 무음 상태에서 허브 진입 → 몽실이 음성 들림. 확인 못 하면 "미확인"이라고 적기.

## 66. 손바닥 오터치 방지 (팜 리젝션)

문제: 4살은 한 손바닥을 화면 가장자리에 대고 다른 손가락으로 누르는 일이 잦음 → 문지르기·색칠·드래그가 엉뚱한 곳에 그려짐.

1. 공용 훅 `src/engine/usePalmRejection.ts` 작성:
   - 동시에 하나의 포인터만 "그리기/문지르기/드래그"에 쓴다.
   - 가장자리 구역(화면 가로 바깥 7%, 아래 10%)에서 시작해 **300ms 이상 거의 안 움직이는(<12px)** 포인터는 손바닥으로 보고 무시.
   - 손바닥 포인터가 있는 상태에서 가운데에서 새 포인터가 들어오면 새 포인터를 활성으로.
   - 혼자 한 손가락으로 가장자리 근처를 그리는 정상 사용은 막지 않는다(움직이면 정상 입력).
   - `pointercancel`/`lostpointercapture` 정리 필수(손가락이 멈춰 버리는 버그 금지).
2. 적용 대상: `MagicColoringBook`(칠하기), `village/BathPlace`(둥실 문지르기), `StickerPlayground`(드래그), `AnimalShadowPuzzle`(드래그), `EpisodePlayer` 안의 드래그/문지르기.
   - 버튼(톡 하기)에는 적용하지 않는다.
3. 확인: 크롬 devtools 터치 에뮬레이션 또는 실기기에서 (a) 가장자리에 손가락 고정 + 가운데 문지르기 → 가운데만 반응, (b) 한 손가락 정상 색칠 회귀 없음.

## 67. 다시 듣기 버튼 — 모든 장소에

현재 에피소드(`EpisodePlayer`)에만 있음. 빵집·목욕탕·소풍·허브에는 없음.

1. 공용 컴포넌트 `src/components/village/ReplayVoiceButton.tsx`:
   - 72px 원형, 홈 버튼 오른쪽(left ≈ 108px, top 20px), 흰 배경 + `#5B4558` 4px 테두리, 아이콘은 lucide `Volume2` 또는 몽실이 얼굴. **글자 없음.**
   - 누르면 `narrationManager.replay()` + 짧은 탭 소리. 마지막 대사가 없으면 아무것도 안 함(에러 없이).
   - prop `onReplay?: () => void` — 장소별로 "지금 할 것"을 같이 흔들어 시각 강화.
2. 적용: `BakeryPlace`(무지 생각풍선 흔들기), `BathPlace`(지금 단계 아이콘 흔들기), `PicnicPlace`(생각풍선 흔들기), `VillageHub`(가이드 중인 건물 흔들기).
3. 홈 버튼·기존 요소와 겹치지 않는지 1024×768, 1180×820 스크린샷으로 확인.

## 68. 부모 목소리 녹음 (아빠·엄마 목소리로 몽실이 대사 바꾸기)

목적: 유나 전용 앱의 가장 큰 장점. AI 음성보다 부모 목소리가 몰입·지속에 강함.

1. 진입: 기존 `ParentalGateModal`(부모 잠금 통과 후) 안에 "목소리 녹음" 항목 추가. **아이 화면에는 아무것도 추가하지 않음.**
2. 녹음 화면(부모 전용이라 글자 허용):
   - 대사 목록: `voiceManifest`의 id + 해당 대사 텍스트(BAKERY/BATH/PICNIC/HUB/ep01 LINES에서 찾아 표시).
   - 맨 위 "추천 10줄": `bakery-thanks`, `bakery-baked`, `bath-clean`, `bath-foam-done`, `picnic-match`, `picnic-done`, `bakery-together`, `picnic-together`, 허브 환영 1줄, 1화 마지막 칭찬 1줄(id는 실제 파일에서 확인).
   - 줄마다: 녹음(최대 8초, 자동 정지) / 들어보기 / 지우기(지우면 원래 음성으로 복귀).
3. 기술:
   - `MediaRecorder` 코덱 분기: `audio/webm;codecs=opus` → `audio/mp4` 순으로 `isTypeSupported` 확인.
   - 저장: **IndexedDB** (`luma_playroom_parent_voice_v1`, key = line id, value = Blob). 서버·클라우드 전송 금지.
   - 재생 우선순위: 부모 녹음 → 파일 음성(`getVoiceUrl`) → TTS. `narrationManager`에서 처리. 부모 녹음 로드는 비동기이므로 앱 시작 시 id 목록만 메모리에 캐시하고 재생 때 Blob URL 생성(누수 없게 revoke).
   - Capacitor iOS: `Info.plist`에 `NSMicrophoneUsageDescription` ("부모님이 캐릭터 대사를 직접 녹음할 때 사용합니다") 추가. Android는 `RECORD_AUDIO` 권한.
   - 마이크 권한 거부 시 부모 화면에 안내만, 앱은 계속 동작.
4. 확인: 한 줄 녹음 → 빵집에서 그 대사가 부모 목소리로 나옴 → 지우기 → 원래 음성 복귀. 새로고침 후에도 녹음 유지.
