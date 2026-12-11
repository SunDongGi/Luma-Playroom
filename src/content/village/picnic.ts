// 꽃밭 소풍 데이터 (시나리오: docs/scenarios-v2.md §3)
import type { NarrationLine } from '../episodes/types';

export type FruitColor = 'red' | 'yellow' | 'purple' | 'orange' | 'green';

export const FRUITS: Record<FruitColor, { fill: string; note: number }> = {
  red: { fill: '#FF6B7A', note: 523.25 },
  yellow: { fill: '#FFD84A', note: 587.33 },
  purple: { fill: '#B48BEA', note: 659.25 },
  orange: { fill: '#FFA552', note: 698.46 },
  green: { fill: '#9ED96B', note: 783.99 },
};
export const FRUIT_COLORS: FruitColor[] = ['red', 'yellow', 'purple', 'orange', 'green'];

/** 부탁 색: 빨강 → 노랑 → 보라 순환 (아이 화면엔 그림 색만) */
export function pickTargetColor(completedCount: number): FruitColor {
  return (['red', 'yellow', 'purple'] as FruitColor[])[completedCount % 3];
}

export const PICNIC_LINES: Record<string, NarrationLine> = {
  arrive: { id: 'picnic-arrive', speaker: 'fairy', text: '날씨 좋다! 우리 꽃밭으로 소풍 가자!' },
  basket: { id: 'picnic-basket', speaker: 'narrator', text: '바구니가 텅 비었네. 과일을 담아 볼까?' },
  demo: { id: 'picnic-demo', speaker: 'fairy', text: '몽실이가 먼저 해 볼게! 나무를 톡, 과일을 쏙!' },
  yourTurn: { id: 'picnic-your-turn', speaker: 'fairy', text: '이제 네가 나무를 톡 해 봐!' },
  requestRed: { id: 'picnic-request-red', speaker: 'fairy', text: '무지는 빨간 과일이 좋대!' },
  requestYellow: { id: 'picnic-request-yellow', speaker: 'fairy', text: '무지는 노란 과일이 좋대!' },
  requestPurple: { id: 'picnic-request-purple', speaker: 'fairy', text: '무지는 보라색 과일이 좋대!' },
  yum: { id: 'picnic-yum', speaker: 'narrator', text: '이것도 맛있겠다!' },
  match: { id: 'picnic-match', speaker: 'fairy', text: '우와, 무지가 좋아하는 거다!' },
  together: { id: 'picnic-together', speaker: 'fairy', text: '몽실이랑 같이 찾자!' },
  done: { id: 'picnic-done', speaker: 'narrator', text: '냠냠! 다 같이 먹으니까 더 맛있다!' },
  toVillage: { id: 'picnic-to-village', speaker: 'fairy', text: '우리 마을로 가자!' },
};

export const REQUEST_LINE: Record<'red' | 'yellow' | 'purple', NarrationLine> = {
  red: PICNIC_LINES.requestRed,
  yellow: PICNIC_LINES.requestYellow,
  purple: PICNIC_LINES.requestPurple,
};

const STORAGE_KEY = 'luma_playroom_picnic_v1';

export interface PicnicProgress {
  demoSeen: boolean;
  completedCount: number;
}

export function readPicnicProgress(): PicnicProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { demoSeen: false, completedCount: 0 };
    const p = JSON.parse(raw) as Partial<PicnicProgress>;
    return {
      demoSeen: p.demoSeen === true,
      completedCount: typeof p.completedCount === 'number' && p.completedCount >= 0 ? p.completedCount : 0,
    };
  } catch {
    return { demoSeen: false, completedCount: 0 };
  }
}

export function writePicnicProgress(p: PicnicProgress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* 저장 실패해도 놀이는 계속 */
  }
}
