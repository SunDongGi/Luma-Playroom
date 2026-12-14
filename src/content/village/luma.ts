// 루마(영어만 하는 아기 별) 대사 데이터 — docs/game-bible-v1.md §4, §15 (회의 #13)
// 음성 파일: public/audio/voice/<id>.m4a (Supertonic 3: 루마=F1 en speed 0.85, 몽실=F4 ko)
// 규칙: 메아리는 아이 행동 직후에만. 몽실 통역(koId)은 단어마다 한 판에 처음 1번만, 한 박자 늦게.
// speaker 'luma'는 아직 NarrationLine 타입에 없음 — 연결 작업(시트 72번)에서 추가.

export type LumaWord = { id: string; en: string; koId: string; ko: string };

export const LUMA_WORDS: Record<string, LumaWord> = {
  hello: { id: 'luma-hello', en: 'Hello!', koId: 'luma-ko-hello', ko: '안녕이래!' },
  bread: { id: 'luma-bread', en: 'Bread!', koId: 'luma-ko-bread', ko: '빵이래!' },
  yummy: { id: 'luma-yummy', en: 'Yummy!', koId: 'luma-ko-yummy', ko: '맛있대!' },
  bubble: { id: 'luma-bubble', en: 'Bubble!', koId: 'luma-ko-bubble', ko: '거품이래!' },
  splash: { id: 'luma-splash', en: 'Splash!', koId: 'luma-ko-splash', ko: '첨벙이래!' },
  apple: { id: 'luma-apple', en: 'Apple!', koId: 'luma-ko-apple', ko: '사과래!' },
  red: { id: 'luma-red', en: 'Red!', koId: 'luma-ko-red', ko: '빨간색이래!' },
};

/** 장소별 고정 단어 (오늘 시연: 장소당 2개, 한 판 새 단어 5개 이하) */
export const LUMA_PLACE_WORDS = {
  hub: ['hello'],
  bakery: ['bread', 'yummy'],
  bath: ['bubble', 'splash'],
  picnic: ['apple', 'red'],
} as const;

/** 통역 없이 쓰는 감탄 (탭 반응 번갈아 쓰기용) */
export const LUMA_EXTRA = {
  wow: { id: 'luma-wow', en: 'Wow!' },
  thankYou: { id: 'luma-thank-you', en: 'Thank you!' },
  goodNight: { id: 'luma-good-night', en: 'Good night!' },
} as const;

/** 허브 첫 만남: 루마가 하늘에서 떨어져 몽실 머리 위에 앉을 때 몽실 대사 */
export const LUMA_INTRO = { id: 'luma-intro', speaker: 'fairy', text: '하늘에서 아기 별이 떨어졌어! 이름은 루마래.' } as const;
