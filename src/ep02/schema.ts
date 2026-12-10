// 에피소드 2(반짝 씨앗) 전용 스키마 정의 (에피소드 1 타입·저장 키와 완전 분리)

export type Ep02SceneId = 's1' | 's2' | 's3' | 's4' | 's5' | 's6';

export type Ep02SceneKind =
  | 'morning_seed'
  | 'plant_seed'
  | 'sunlight_wake'
  | 'cloud_rain'
  | 'sprout_coloring'
  | 'flower_bubbles';

export interface Ep02NarrationLine {
  id: string;
  speaker: 'narrator' | 'fairy';
  text: string;
  audioUrl?: string;
}

export interface Ep02CommonConfig {
  /** 자석 스냅 허용 반경 (px) */
  snapRadiusPx: number;
  /** 원위치 복귀 애니메이션 시간 (ms) */
  returnDurationMs: number;
  /** 시각 힌트 표시 대기 시간 (초) */
  hintVisualSec: number;
  /** 자동 보조 발동 대기 시간 (초) */
  autoAssistSec: number;
  /** 초당 최대 섬광 횟수 (저자극 안전 기준 <= 3) */
  maxFlashPerSec: number;
  /** 음성 재생 실패 시 무음으로 진행 허용 */
  silentFallbackOnAudioError: boolean;
}

export interface Ep02SceneConfig {
  id: Ep02SceneId;
  kind: Ep02SceneKind;
  requiresUnlock: boolean;
  narration: Ep02NarrationLine;
  hint: Ep02NarrationLine;
  palette?: string[];
  targetBubbles?: number;
}

export interface Ep02DataSchema {
  schemaVersion: 1;
  episodeId: 'ep02';
  episodeNumber: 2;
  title: string;
  themeColor: string;
  accentColor: string;
  storagePrefix: 'ep02_';
  previewAllowedScenes: Ep02SceneId[];
  common: Ep02CommonConfig;
  scenes: Ep02SceneConfig[];
  previewEnding: {
    narration: Ep02NarrationLine;
  };
  reward: {
    stickerId: string;
    stickerLabel: string;
  };
}

/** 런타임 스키마 검증기 (손상·누락 시 안전하게 실패 원인 반환) */
export function validateEp02Schema(raw: unknown): raw is Ep02DataSchema {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== 1 || obj.episodeId !== 'ep02') return false;
  if (typeof obj.storagePrefix !== 'string' || !obj.storagePrefix.startsWith('ep02_')) {
    return false;
  }
  const common = obj.common as Record<string, unknown> | undefined;
  if (
    !common ||
    typeof common.snapRadiusPx !== 'number' ||
    typeof common.returnDurationMs !== 'number' ||
    typeof common.hintVisualSec !== 'number' ||
    typeof common.autoAssistSec !== 'number' ||
    typeof common.maxFlashPerSec !== 'number'
  ) {
    return false;
  }
  if (!Array.isArray(obj.scenes) || obj.scenes.length !== 6) return false;
  return true;
}
