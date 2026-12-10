// 에피소드 2 전용 완료 처리 및 꽃 스티커 도감 로컬 저장소 (EP2-7)
// - 모든 저장 키는 'ep02_' 접두사를 사용해 에피소드 1 저장 키와 완전 분리한다.
// - 잠금(구독 해지) 시 도감 화면에서는 ep02 스티커를 숨기되, 로컬 기록은 삭제하지 않고 유지하여
//   잠금 해제 시 즉시 복원되도록 한다.

export const EP02_PROGRESS_KEY = 'ep02_progress_v1';
export const EP02_STICKERS_KEY = 'ep02_flower_stickers_v1';

export interface Ep02ProgressRecord {
  schemaVersion: 1;
  episodeId: 'ep02';
  completed: boolean;
  completedAt: string | null;
  playCount: number;
  updatedAt: string;
}

export interface Ep02FlowerStickerRecord {
  id: string;
  label: string;
  petalColor: string;
  leafColor: string;
  potColor: string;
  earnedAt: string;
}

const DEFAULT_PROGRESS: Ep02ProgressRecord = {
  schemaVersion: 1,
  episodeId: 'ep02',
  completed: false,
  completedAt: null,
  playCount: 0,
  updatedAt: new Date(0).toISOString(),
};

/** ep02 진행 기록 로드 (손상 시 안전 초기화) */
export function loadEp02Progress(): Ep02ProgressRecord {
  try {
    const raw = window.localStorage.getItem(EP02_PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<Ep02ProgressRecord>;
    if (parsed.schemaVersion !== 1 || parsed.episodeId !== 'ep02') {
      return { ...DEFAULT_PROGRESS };
    }
    return {
      schemaVersion: 1,
      episodeId: 'ep02',
      completed: Boolean(parsed.completed),
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : null,
      playCount: typeof parsed.playCount === 'number' ? parsed.playCount : 0,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

/** 로컬에 보존된 전체 ep02 꽃 스티커 기록 로드 (잠금 여부와 무관하게 기록 유지) */
export function loadStoredEp02Stickers(): Ep02FlowerStickerRecord[] {
  try {
    const raw = window.localStorage.getItem(EP02_STICKERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Ep02FlowerStickerRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as Ep02FlowerStickerRecord).id === 'string'
    );
  } catch {
    return [];
  }
}

/** 도감 표시용 ep02 스티커 목록 조회 — 잠금 시 숨김([]), 해제 시 보존 기록 복원 */
export function getVisibleEp02Stickers(isEp02Unlocked: boolean): Ep02FlowerStickerRecord[] {
  if (!isEp02Unlocked) return [];
  return loadStoredEp02Stickers();
}

/** ep02 완료 처리 + 꽃 스티커 도감 저장 (ep02_ 접두사 키 사용) */
export function saveEp02Completion(
  sproutFills: Record<string, string>,
  stickerId = 'ep02_sparkle_flower',
  stickerLabel = '반짝 꽃 스티커'
): { progress: Ep02ProgressRecord; stickers: Ep02FlowerStickerRecord[] } {
  const now = new Date().toISOString();
  const prev = loadEp02Progress();
  const nextProgress: Ep02ProgressRecord = {
    schemaVersion: 1,
    episodeId: 'ep02',
    completed: true,
    completedAt: prev.completedAt ?? now,
    playCount: prev.playCount + 1,
    updatedAt: now,
  };

  const prevStickers = loadStoredEp02Stickers();
  const newSticker: Ep02FlowerStickerRecord = {
    id: stickerId,
    label: stickerLabel,
    petalColor: sproutFills.bud ?? '#FF9BB8',
    leafColor: sproutFills.leafLeft ?? '#7FD8C3',
    potColor: sproutFills.pot ?? '#FFE282',
    earnedAt: now,
  };

  // 동일 ID 스티커는 최신 색칠 결과로 갱신
  const nextStickers = [
    ...prevStickers.filter((s) => s.id !== stickerId),
    newSticker,
  ];

  try {
    window.localStorage.setItem(EP02_PROGRESS_KEY, JSON.stringify(nextProgress));
    window.localStorage.setItem(EP02_STICKERS_KEY, JSON.stringify(nextStickers));
  } catch {
    // 스토리지 예외 무시
  }

  return { progress: nextProgress, stickers: nextStickers };
}
