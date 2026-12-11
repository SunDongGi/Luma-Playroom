# 음성 대본 v1 (54번)

- 서비스: **ElevenLabs Starter**(월 $6, 사용자 결제). 이유: 유료 기간에 만든 음성은 해지 후에도 상업 이용 가능하다고 안내됨(2차 자료 기준, 결제 전 공식 약관 재확인). Typecast 현행 정책은 '구독 기간 중에만 상업 이용'으로 앱 내장에 부적합.
- 화자: 몽실(fairy) = 밝은 아이 목소리, 내레이터(narrator) = 따뜻한 여성 목소리. 반말, 천천히.
- 파일: `public/audio/voice/<id>.mp3` → 대사 데이터의 `audioUrl`에 경로만 넣으면 TTS 대신 재생됨.
- 1차 녹음 대상: ★ 표시(허브 + 1화 핵심). 나머지는 TTS 유지.

| ★ | id | 화자 | 대사 | 출처 |
|---|---|---|---|---|
| ★ | `hub-greet-first` | 몽실 | 여기가 우리 마을이야! 어디 놀러 가 볼까? | hub.ts |
| ★ | `hub-greet-back` | 몽실 | 친구야, 또 왔구나! 오늘은 뭐 하고 놀까? | hub.ts |
| ★ | `hub-guide-episode` | 몽실 | 이야기 극장에 가 볼래? | hub.ts |
| ★ | `hub-guide-coloring` | 몽실 | 화가의 집에서 색칠하자! | hub.ts |
| ★ | `hub-guide-puzzle` | 몽실 | 장난감 가게에 숨은 친구가 있대! | hub.ts |
| ★ | `hub-guide-bubbles` | 몽실 | 방울 분수에서 방울 터뜨리자! | hub.ts |
| ★ | `hub-guide-stickers` | 몽실 | 무지개 성을 꾸며 볼까? | hub.ts |
| ★ | `hub-mongsil-giggle` | 몽실 | 히히, 간지러워! | hub.ts |
| ★ | `ep01-intro-enter-1` | 내레이터 | 어? 무지개 미끄럼에서 쿵! 몽실이 색이 마을로 흩어졌어! | ep01.ts |
|  | `ep01-intro-enter-2` | 내레이터 | 친구야, 몽실이가 울고 있어. 살살 쓰다듬어 줄래? | ep01.ts |
|  | `ep01-intro-hint` | 몽실 | 친구야, 여기 몽실이를 살살 쓰다듬어 줘! | ep01.ts |
| ★ | `ep01-intro-complete` | 몽실 | 히끅… 고마워, 친구야! 흩어진 내 분홍빛을 같이 찾아 줘! | ep01.ts |
| ★ | `ep01-hunt-enter` | 내레이터 | 구름 언덕, 꽃밭, 호수에 분홍빛이 숨었어! 친구야, 톡 눌러 찾아 봐! | ep01.ts |
|  | `ep01-hunt-hint` | 몽실 | 반짝이는 구름 언덕, 꽃밭, 호수를 톡 눌러 봐! | ep01.ts |
| ★ | `ep01-hunt-complete` | 몽실 | 찾았다! 분홍빛이 다 모였어! | ep01.ts |
| ★ | `ep01-color-enter` | 내레이터 | 이제 친구가 몽실이를 예쁘게 칠해 주면 다시 힘이 날 거야! | ep01.ts |
|  | `ep01-color-hint` | 몽실 | 반짝이는 곳을 예쁘게 칠해 줘, 친구야! | ep01.ts |
| ★ | `ep01-color-complete` | 몽실 | 우와, 고마워 친구야! 이제 꽃밭으로 날아가자! | ep01.ts |
| ★ | `ep01-wish-enter` | 몽실 | 시든 꽃들한테 물을 주자! 콩, 콩, 콩! | ep01.ts |
|  | `ep01-wish-hint` | 몽실 | 나를 꽃 위로 데려가거나 꽃을 톡 눌러 봐, 친구야! | ep01.ts |
| ★ | `ep01-wish-complete` | 몽실 | 꽃이 활짝 피었어! 저기 노을 언덕에 집이 보여! | ep01.ts |
| ★ | `ep01-house-enter` | 내레이터 | 노을 언덕의 집을 꾸며 줘! 친구야, 어떤 지붕이랑 문이 좋을까? | ep01.ts |
|  | `ep01-house-hint` | 몽실 | 노을 언덕 빈터에 내 집을 톡 놓아 줘! | ep01.ts |
| ★ | `ep01-house-complete` | 몽실 | 우와, 창문에 따뜻한 불이 켜졌어! 조금 졸리다… 하암! | ep01.ts |
| ★ | `ep01-bedtime-enter` | 내레이터 | 몽실이가 졸린가 봐. 친구야, 포근한 이불을 덮어 줄래? | ep01.ts |
|  | `ep01-bedtime-hint` | 몽실 | 포근한 이불을 나한테 덮어 줘, 친구야… | ep01.ts |
| ★ | `ep01-bedtime-complete` | 몽실 | 쿨쿨… 잠깐만 낮잠 잘게… | ep01.ts |
| ★ | `ep01-bedtime-next` | 몽실 | 음냐… 잘 잤다! 친구야, 우리 마을 구경 가자! | ep01.ts |
|  | `ep01-color-part-body` | 몽실 | 먼저 내 몽글한 몸을 칠해 줘! | ep01.ts |
|  | `ep01-color-hint-body` | 몽실 | 반짝이는 몸을 톡 칠해 봐! | ep01.ts |
|  | `ep01-color-part-ears` | 몽실 | 이제 양옆의 몽실한 구름 귀를 칠해 줘! | ep01.ts |
|  | `ep01-color-hint-ears` | 몽실 | 양옆 구름 귀를 칠해 봐! | ep01.ts |
|  | `ep01-color-part-decor` | 몽실 | 마지막으로 머리 위 무지개 조각과 꼬리 장식을 칠해 줘! | ep01.ts |
|  | `ep01-color-hint-decor` | 몽실 | 머리 위 무지개 조각과 꼬리를 칠해 봐! | ep01.ts |
