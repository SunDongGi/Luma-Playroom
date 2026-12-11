// 47번 마을 허브 대사·장소 데이터 (음성 파일은 audioUrl만 채우면 TTS 대신 재생됨)
import type { NarrationLine } from '../episodes/types';

export type HubPlaceId = 'episode' | 'bakery' | 'bath' | 'picnic' | 'coloring' | 'puzzle' | 'bubbles' | 'stickers';

/** 몽실이 아직 안 가 본 곳으로 안내할 때의 순서 */
export const HUB_GUIDE_ORDER: HubPlaceId[] = ['episode', 'bakery', 'bath', 'picnic', 'coloring', 'bubbles', 'puzzle', 'stickers'];

export const HUB_LINES: Record<string, NarrationLine> = {
  greetFirst: { id: 'hub-greet-first', speaker: 'fairy', text: '여기가 우리 마을이야! 어디 놀러 가 볼까?' },
  greetBack: { id: 'hub-greet-back', speaker: 'fairy', text: '친구야, 또 왔구나! 오늘은 뭐 하고 놀까?' },
  guide_episode: { id: 'hub-guide-episode', speaker: 'fairy', text: '이야기 극장에 가 볼래?' },
  guide_bakery: { id: 'hub-guide-bakery', speaker: 'fairy', text: '구름 빵집에서 맛있는 냄새가 나!' },
  guide_bath: { id: 'hub-guide-bath', speaker: 'fairy', text: '무지개 목욕탕에서 둥실이가 기다려!' },
  guide_picnic: { id: 'hub-guide-picnic', speaker: 'fairy', text: '꽃밭으로 소풍 갈까?' },
  guide_coloring: { id: 'hub-guide-coloring', speaker: 'fairy', text: '화가의 집에서 색칠하자!' },
  guide_puzzle: { id: 'hub-guide-puzzle', speaker: 'fairy', text: '장난감 가게에 숨은 친구가 있대!' },
  guide_bubbles: { id: 'hub-guide-bubbles', speaker: 'fairy', text: '방울 분수에서 방울 터뜨리자!' },
  guide_stickers: { id: 'hub-guide-stickers', speaker: 'fairy', text: '무지개 성을 꾸며 볼까?' },
  mongsilGiggle: { id: 'hub-mongsil-giggle', speaker: 'fairy', text: '히히, 간지러워!' },
};
