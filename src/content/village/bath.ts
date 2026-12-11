// 무지개 목욕탕 데이터 (시나리오: docs/scenarios-v2.md §2)
import type { NarrationLine } from '../episodes/types';

export const BATH_LINES: Record<string, NarrationLine> = {
  arrive: { id: 'bath-arrive', speaker: 'narrator', text: '둥실이가 흙탕물에서 놀다 왔대!' },
  askWash: { id: 'bath-ask-wash', speaker: 'fairy', text: '우리가 둥실이 씻겨 줄까?' },
  demo: { id: 'bath-demo', speaker: 'fairy', text: '몽실이가 먼저 해 볼게! 문질문질~ 거품 뽀글뽀글!' },
  yourTurn: { id: 'bath-your-turn', speaker: 'fairy', text: '이제 네가 문질문질 해 줘!' },
  request: { id: 'bath-request', speaker: 'fairy', text: '거품 먼저, 그다음엔 물로 쏴아~' },
  foamDone: { id: 'bath-foam-done', speaker: 'fairy', text: '거품 가득! 이제 물로 씻어 볼까?' },
  showerEarly: { id: 'bath-shower-early', speaker: 'narrator', text: '앗 차가워! 히히, 거품도 해 줄래?' },
  duck: { id: 'bath-duck', speaker: 'narrator', text: '꽥꽥!' },
  together: { id: 'bath-together', speaker: 'fairy', text: '몽실이랑 같이 하자!' },
  clean: { id: 'bath-clean', speaker: 'narrator', text: '반짝반짝! 둥실이가 깨끗해졌어. 고마워!' },
  toVillage: { id: 'bath-to-village', speaker: 'fairy', text: '우리 마을로 가자!' },
};

const STORAGE_KEY = 'luma_playroom_bath_v1';

export interface BathProgress {
  demoSeen: boolean;
  completedCount: number;
}

export function readBathProgress(): BathProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { demoSeen: false, completedCount: 0 };
    const p = JSON.parse(raw) as Partial<BathProgress>;
    return {
      demoSeen: p.demoSeen === true,
      completedCount: typeof p.completedCount === 'number' && p.completedCount >= 0 ? p.completedCount : 0,
    };
  } catch {
    return { demoSeen: false, completedCount: 0 };
  }
}

export function writeBathProgress(p: BathProgress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* 저장 실패해도 놀이는 계속 */
  }
}
