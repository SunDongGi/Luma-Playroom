// 48·49번 구름 빵집 데이터: 토핑·대사·저장 키 (시나리오: docs/scenarios-v2.md §1)
import type { NarrationLine } from '../episodes/types';

export type ToppingId = 'strawberry' | 'choco' | 'sprinkle' | 'blueberry' | 'cream' | 'banana';

export const TOPPINGS: Array<{ id: ToppingId; color: string; note: number }> = [
  { id: 'strawberry', color: '#FF6F91', note: 523.25 },
  { id: 'choco', color: '#8B5E3C', note: 587.33 },
  { id: 'sprinkle', color: '#FFD84A', note: 659.25 },
  { id: 'blueberry', color: '#6C8EF5', note: 698.46 },
  { id: 'cream', color: '#FFFFFF', note: 783.99 },
  { id: 'banana', color: '#FFE07A', note: 880.0 },
];

export const BAKERY_LINES: Record<string, NarrationLine> = {
  arrive: { id: 'bakery-arrive', speaker: 'narrator', text: '꼬르륵… 무지가 배고프대!' },
  letsBake: { id: 'bakery-lets-bake', speaker: 'fairy', text: '우리 같이 빵 만들자!' },
  demo: { id: 'bakery-demo', speaker: 'fairy', text: '먼저 몽실이가 해 볼게! 톡, 쏙… 짠!' },
  yourTurn: { id: 'bakery-your-turn', speaker: 'fairy', text: '이제 네 차례야! 맛있는 거 올려 줘!' },
  baked: { id: 'bakery-baked', speaker: 'fairy', text: '땡! 맛있는 냄새~' },
  request1: { id: 'bakery-request-1', speaker: 'fairy', text: '무지가 빵 한 개 먹고 싶대!' },
  request2: { id: 'bakery-request-2', speaker: 'fairy', text: '무지가 빵 두 개 먹고 싶대!' },
  request3: { id: 'bakery-request-3', speaker: 'fairy', text: '무지가 빵 세 개 먹고 싶대!' },
  oneMore: { id: 'bakery-one-more', speaker: 'fairy', text: '하나 더 줄까?' },
  together: { id: 'bakery-together', speaker: 'fairy', text: '몽실이랑 같이 하자!' },
  dungsilEat: { id: 'bakery-dungsil-eat', speaker: 'fairy', text: '둥실이도 먹고 싶대! 고마워~' },
  thanks: { id: 'bakery-thanks', speaker: 'narrator', text: '무지가 냠냠! 고마워, 배불러~' },
  toVillage: { id: 'bakery-to-village', speaker: 'fairy', text: '우리 마을로 가자!' },
};

const STORAGE_KEY = 'luma_playroom_bakery_v1';
export const MAX_SHOWCASE_BREADS = 5;

const VALID_TOPPING_SET = new Set<string>(TOPPINGS.map((t) => t.id));

export interface SavedBread {
  toppings: ToppingId[];
}

export interface BakeryProgress {
  demoSeen: boolean;
  completedCount: number;
  /** 83번 흔적 저장: 아이가 만든 최근 빵 목록 (최대 5개, 다음 방문 진열대·허브 창문에 표시) */
  showcaseBreads: SavedBread[];
}

function sanitizeShowcaseBreads(raw: unknown): SavedBread[] {
  if (!Array.isArray(raw)) return [];
  const list: SavedBread[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rawToppings = (item as { toppings?: unknown }).toppings;
    if (!Array.isArray(rawToppings)) continue;
    const valid = rawToppings.filter(
      (t): t is ToppingId => typeof t === 'string' && VALID_TOPPING_SET.has(t)
    );
    list.push({ toppings: valid.slice(0, 5) });
  }
  return list.slice(-MAX_SHOWCASE_BREADS);
}

export function readBakeryProgress(): BakeryProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { demoSeen: false, completedCount: 0, showcaseBreads: [] };
    const p = JSON.parse(raw) as Partial<BakeryProgress>;
    return {
      demoSeen: p.demoSeen === true,
      completedCount: typeof p.completedCount === 'number' && p.completedCount >= 0 ? p.completedCount : 0,
      showcaseBreads: sanitizeShowcaseBreads(p.showcaseBreads),
    };
  } catch {
    return { demoSeen: false, completedCount: 0, showcaseBreads: [] };
  }
}

export function writeBakeryProgress(p: BakeryProgress) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        demoSeen: p.demoSeen,
        completedCount: p.completedCount,
        showcaseBreads: sanitizeShowcaseBreads(p.showcaseBreads),
      })
    );
  } catch {
    /* 저장 실패해도 놀이는 계속 */
  }
}

/** 부탁 개수: 첫 방문 2개, 이후 1~3 순환(아이 화면엔 그림만, 숫자 없음) */
export function pickRequestCount(completedCount: number): 1 | 2 | 3 {
  if (completedCount === 0) return 2;
  const cycle: Array<1 | 2 | 3> = [3, 1, 2];
  return cycle[(completedCount - 1) % cycle.length];
}
