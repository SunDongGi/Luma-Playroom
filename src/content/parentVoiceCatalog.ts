// 부모 목소리 녹음 화면용 대사 카탈로그 (#68)
// - voiceManifest의 VOICE_LINE_IDS에 대해 실제 대사 텍스트(BAKERY/BATH/PICNIC/HUB/EP01)를 매칭한다.

import { NarrationLine } from './episodes/types';
import { EPISODE_01 } from './episodes/ep01';
import { BAKERY_LINES } from './village/bakery';
import { BATH_LINES } from './village/bath';
import { HUB_LINES } from './village/hub';
import { PICNIC_LINES } from './village/picnic';
import { VOICE_LINE_IDS } from './voiceManifest';

export type VoiceCategory = 'bakery' | 'bath' | 'picnic' | 'hub' | 'ep01';

export interface VoiceCatalogEntry {
  id: string;
  category: VoiceCategory;
  categoryLabel: string;
  line: NarrationLine;
  recommended: boolean;
}

/** 지시서 §68 추천 10줄 ID 순서 */
export const RECOMMENDED_VOICE_IDS: readonly string[] = [
  'bakery-thanks',
  'bakery-baked',
  'bath-clean',
  'bath-foam-done',
  'picnic-match',
  'picnic-done',
  'bakery-together',
  'picnic-together',
  'hub-greet-first',
  'ep01-bedtime-complete',
];

const CATEGORY_LABELS: Record<VoiceCategory, string> = {
  bakery: '구름 빵집',
  bath: '무지개 목욕탕',
  picnic: '꽃밭 소풍',
  hub: '마을 허브',
  ep01: '1화 이야기',
};

function inferCategory(id: string): VoiceCategory {
  if (id.startsWith('bakery-')) return 'bakery';
  if (id.startsWith('bath-')) return 'bath';
  if (id.startsWith('picnic-')) return 'picnic';
  if (id.startsWith('hub-')) return 'hub';
  return 'ep01';
}

function collectAllKnownLines(): Map<string, NarrationLine> {
  const map = new Map<string, NarrationLine>();
  const add = (line: NarrationLine | undefined) => {
    if (line && line.id) map.set(line.id, line);
  };

  Object.values(BAKERY_LINES).forEach(add);
  Object.values(BATH_LINES).forEach(add);
  Object.values(PICNIC_LINES).forEach(add);
  Object.values(HUB_LINES).forEach(add);

  // EP01 대사 전체 수집
  const scripts = EPISODE_01.scripts;
  Object.values(scripts).forEach((stepScript) => {
    if (Array.isArray(stepScript.enter)) {
      stepScript.enter.forEach(add);
    } else {
      add(stepScript.enter);
    }
    if ('hint' in stepScript && stepScript.hint) {
      add(stepScript.hint);
    }
    if ('complete' in stepScript && stepScript.complete) {
      add(stepScript.complete);
    }
    if ('nextEpisodeTease' in stepScript && stepScript.nextEpisodeTease) {
      add(stepScript.nextEpisodeTease as NarrationLine);
    }
  });

  return map;
}

const KNOWN_LINES = collectAllKnownLines();
const RECOMMENDED_SET = new Set(RECOMMENDED_VOICE_IDS);

/** 전체 녹음 가능 대사 목록 (voiceManifest 기준) */
export const ALL_VOICE_CATALOG: readonly VoiceCatalogEntry[] = VOICE_LINE_IDS.map((id) => {
  const category = inferCategory(id);
  const existing = KNOWN_LINES.get(id);
  const line: NarrationLine = existing ?? {
    id,
    speaker: 'fairy',
    text: id,
  };
  return {
    id,
    category,
    categoryLabel: CATEGORY_LABELS[category],
    line,
    recommended: RECOMMENDED_SET.has(id),
  };
});

/** 상단 고정 추천 10줄 */
export const RECOMMENDED_VOICE_CATALOG: readonly VoiceCatalogEntry[] = RECOMMENDED_VOICE_IDS
  .map((id) => ALL_VOICE_CATALOG.find((entry) => entry.id === id))
  .filter((entry): entry is VoiceCatalogEntry => Boolean(entry));
