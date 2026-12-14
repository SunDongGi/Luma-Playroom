// v3 Today Story 3라운드 구조 및 로컬 저장(스키마 버전) 진행 엔진
// - 저장 필드(7개): schemaVersion, episodeId, completedRounds, stars, stickers, decorations, updatedAt
// - 라운드 완료마다 자동 저장, 이어서 하기, 손상/버전 불일치 시 자동 초기화 (내보내기 코드 없음)
// - 라운드 순서·놀이 종류·음성·배경·힌트 시간(5초 임시값)을 데이터 테이블로 분리해 에피소드 2 확장에 대비

import { useCallback, useEffect, useState } from 'react';
import { ColoredArtworkData } from '../assets/themes/cloud-rainbow';
import {
  EPISODES,
  EPISODE_STEPS,
  EpisodeDefinition,
  EpisodeRoundConfig,
  EpisodeRoundId,
  EpisodeStep,
  getEpisodeById,
  getNextEpisodeDefinition,
} from '../content/episodes';

export const EPISODE_SCHEMA_VERSION = 3;
const EPISODE_STATE_STORAGE_KEY = 'luma_playroom_v3_episode_state';

/** 에피소드별 3라운드 구성 데이터 (순서·놀이 종류·음성·배경·시각 힌트 초 수 분리) */
export const EPISODE_ROUND_CONFIGS: Record<string, EpisodeRoundConfig[]> = {
  ep01: [
    {
      roundId: 1,
      steps: ['intro', 'color_hunt'],
      playKinds: ['pet_fairy', 'tap_collect_3'],
      voiceLineIds: ['ep01-intro-enter-1', 'ep01-intro-enter-2', 'ep01-hunt-enter'],
      backgroundTheme: 'bg-rainbow-sky',
      hintVisualSec: 5,
    },
    {
      roundId: 2,
      steps: ['wake_coloring', 'play_wish'],
      playKinds: ['part_coloring_3', 'water_flowers_3'],
      voiceLineIds: ['ep01-color-enter', 'ep01-wish-enter'],
      backgroundTheme: 'bg-pastel-cream',
      hintVisualSec: 5,
    },
    {
      roundId: 3,
      steps: ['build_house', 'bedtime_ending'],
      playKinds: ['build_house_decor', 'cover_blanket_sleep'],
      voiceLineIds: ['ep01-house-enter', 'ep01-bedtime-enter', 'ep01-bedtime-next'],
      backgroundTheme: 'bg-gradient-to-b from-[#3B3869] via-[#5F548E] to-[#9E7DA8]',
      hintVisualSec: 5,
    },
  ],
};

export function getEpisodeRounds(episodeId: string): EpisodeRoundConfig[] {
  return EPISODE_ROUND_CONFIGS[episodeId] ?? EPISODE_ROUND_CONFIGS.ep01;
}

export function getRoundConfigForStep(
  episodeId: string,
  step: EpisodeStep
): EpisodeRoundConfig {
  const rounds = getEpisodeRounds(episodeId);
  return rounds.find((r) => r.steps.includes(step)) ?? rounds[0];
}

export function getResumeStepForRounds(
  episodeId: string,
  completedRounds: EpisodeRoundId[]
): EpisodeStep {
  const rounds = getEpisodeRounds(episodeId);
  const nextRound = rounds.find((r) => !completedRounds.includes(r.roundId));
  return nextRound ? nextRound.steps[0] : rounds[0].steps[0];
}

export interface EpisodeHouseState {
  roofStyle: 'dome' | 'pointed' | 'scallop';
  doorStyle: 'arch' | 'round' | 'star';
  roofColor: string;
  wallColor: string;
  doorColor: string;
  builtAt: number;
}

export interface EpisodeParentSettings {
  /** 하루 한 편 제한 켜기/끄기 (끄면 테스트용 다음 화/다시 보기 즉시 열기) */
  dailyLimitEnabled: boolean;
  /** 화면 하단 부모용 작은 자막 표시 여부 (기본 OFF) */
  subtitlesEnabled: boolean;
}

export interface EpisodeProgressState {
  /** 로컬 저장 스키마 버전 */
  schemaVersion: number;
  /** 현재 에피소드 ID */
  episodeId: string;
  /** 완료된 라운드 번호 목록 (1 | 2 | 3) */
  completedRounds: EpisodeRoundId[];
  /** 모은 별 개수 */
  stars: number;
  /** 획득/배치 스티커 ID 목록 */
  stickers: string[];
  /** 에피소드별 집 꾸미기 상태 */
  decorations: Record<string, EpisodeHouseState>;
  /** 마지막 저장 시각 (epoch ms) */
  updatedAt: number;
  /** 내부 상태 머신 확장 필드 */
  currentStep: EpisodeStep;
  completedEpisodeIds: string[];
  fairyColorings: Record<string, ColoredArtworkData>;
  lastCompletedDate: string | null;
  settings: EpisodeParentSettings;
}

/** 로컬 타임존 기준 YYYY-MM-DD 문자열 반환 */
export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultEpisodeState(): EpisodeProgressState {
  return {
    schemaVersion: EPISODE_SCHEMA_VERSION,
    episodeId: EPISODES[0].id,
    completedRounds: [],
    stars: 0,
    stickers: [],
    decorations: {},
    updatedAt: Date.now(),
    currentStep: 'intro',
    completedEpisodeIds: [],
    fairyColorings: {},
    lastCompletedDate: null,
    settings: {
      dailyLimitEnabled: false,
      subtitlesEnabled: false, // 기본 OFF (부모 설정 게이트에서 켜기 가능)
    },
  };
}

/** 저장 데이터 무결성 검증 — 손상·스키마 버전 불일치 시 안전하게 초기화 */
function isValidSavedState(raw: unknown): raw is Partial<EpisodeProgressState> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== EPISODE_SCHEMA_VERSION) return false;
  if (typeof obj.episodeId !== 'string' || obj.episodeId.length === 0) return false;
  if (!Array.isArray(obj.completedRounds)) return false;
  if (
    !obj.completedRounds.every(
      (r) => r === 1 || r === 2 || r === 3
    )
  ) {
    return false;
  }
  if (typeof obj.stars !== 'number' || !Number.isFinite(obj.stars) || obj.stars < 0) return false;
  if (!Array.isArray(obj.stickers)) return false;
  if (!obj.decorations || typeof obj.decorations !== 'object' || Array.isArray(obj.decorations)) {
    return false;
  }
  if (typeof obj.updatedAt !== 'number' || !Number.isFinite(obj.updatedAt)) return false;
  return true;
}

export function loadEpisodeProgress(): EpisodeProgressState {
  const defaults = createDefaultEpisodeState();
  if (typeof window === 'undefined') return defaults;

  try {
    const raw = window.localStorage.getItem(EPISODE_STATE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);

    if (!isValidSavedState(parsed)) {
      // 손상되었거나 구 스키마 버전인 경우 깨끗하게 초기화
      window.localStorage.removeItem(EPISODE_STATE_STORAGE_KEY);
      return defaults;
    }

    const completedRounds = parsed.completedRounds as EpisodeRoundId[];
    const validStep = EPISODE_STEPS.includes(parsed.currentStep as EpisodeStep)
      ? (parsed.currentStep as EpisodeStep)
      : getResumeStepForRounds(parsed.episodeId!, completedRounds);

    return {
      ...defaults,
      ...parsed,
      schemaVersion: EPISODE_SCHEMA_VERSION,
      episodeId: parsed.episodeId!,
      completedRounds,
      stars: parsed.stars!,
      stickers: parsed.stickers!.filter((s): s is string => typeof s === 'string'),
      decorations: parsed.decorations as Record<string, EpisodeHouseState>,
      updatedAt: parsed.updatedAt!,
      currentStep: validStep,
      completedEpisodeIds: Array.isArray(parsed.completedEpisodeIds)
        ? parsed.completedEpisodeIds
        : [],
      fairyColorings: parsed.fairyColorings ?? {},
      lastCompletedDate: parsed.lastCompletedDate ?? null,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    try {
      window.localStorage.removeItem(EPISODE_STATE_STORAGE_KEY);
    } catch {
      // 스토리지 접근 불가 무시
    }
    return defaults;
  }
}

export function saveEpisodeProgress(state: EpisodeProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: EpisodeProgressState = {
      ...state,
      schemaVersion: EPISODE_SCHEMA_VERSION,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(EPISODE_STATE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // 스토리지 예외 무시
  }
}

export function getNextEpisodeStep(step: EpisodeStep): EpisodeStep | null {
  const idx = EPISODE_STEPS.indexOf(step);
  if (idx < 0 || idx >= EPISODE_STEPS.length - 1) return null;
  return EPISODE_STEPS[idx + 1];
}

export function isDailyLimitReachedToday(state: EpisodeProgressState): boolean {
  if (!state.settings.dailyLimitEnabled) return false;
  return state.lastCompletedDate === getTodayDateString();
}

/** Today Story 3라운드 상태 머신 React 훅 */
export function useEpisodeEngine() {
  const [state, setState] = useState<EpisodeProgressState>(loadEpisodeProgress);

  useEffect(() => {
    saveEpisodeProgress(state);
  }, [state]);

  const currentEpisode: EpisodeDefinition = getEpisodeById(state.episodeId);
  const nextEpisode: EpisodeDefinition = getNextEpisodeDefinition(state.completedEpisodeIds);
  const rounds = getEpisodeRounds(currentEpisode.id);
  const currentRoundConfig = getRoundConfigForStep(currentEpisode.id, state.currentStep);
  const stepIndex = EPISODE_STEPS.indexOf(state.currentStep);
  // 85번: 이야기 극장에서 하루 한 편 잠금을 쓰지 않는다 (언제든 새 편·다시 보기 가능)
  const dailyLimitReached = false;
  const hasInProgressRounds =
    state.completedRounds.length > 0 && state.completedRounds.length < rounds.length;

  /** 에피소드 시작 또는 진행 중 라운드 이어서 하기 */
  const startEpisode = useCallback((episodeId?: string, forceRestart = false) => {
    setState((prev) => {
      const targetId = episodeId ?? prev.episodeId;
      const isDifferentEpisode = targetId !== prev.episodeId;

      if (forceRestart || isDifferentEpisode) {
        return {
          ...prev,
          episodeId: targetId,
          completedRounds: [],
          currentStep: getEpisodeRounds(targetId)[0].steps[0],
          updatedAt: Date.now(),
        };
      }

      const resumeStep = getResumeStepForRounds(targetId, prev.completedRounds);
      return {
        ...prev,
        episodeId: targetId,
        currentStep: resumeStep,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const goToStep = useCallback((step: EpisodeStep) => {
    setState((prev) => ({
      ...prev,
      currentStep: step,
      updatedAt: Date.now(),
    }));
  }, []);

  /** 다음 단계로 이동하며 라운드 마지막 단계 통과 시 해당 라운드 완료 자동 저장 */
  const advanceStep = useCallback(() => {
    setState((prev) => {
      const roundCfg = getRoundConfigForStep(prev.episodeId, prev.currentStep);
      const isLastStepOfRound =
        roundCfg.steps[roundCfg.steps.length - 1] === prev.currentStep;

      const nextCompletedRounds =
        isLastStepOfRound && !prev.completedRounds.includes(roundCfg.roundId)
          ? [...prev.completedRounds, roundCfg.roundId]
          : prev.completedRounds;

      const nextStep = getNextEpisodeStep(prev.currentStep);
      return {
        ...prev,
        completedRounds: nextCompletedRounds,
        currentStep: nextStep ?? prev.currentStep,
        updatedAt: Date.now(),
      };
    });
  }, []);

  const saveFairyColoring = useCallback((episodeId: string, artwork: ColoredArtworkData) => {
    setState((prev) => ({
      ...prev,
      fairyColorings: {
        ...prev.fairyColorings,
        [episodeId]: artwork,
      },
      updatedAt: Date.now(),
    }));
  }, []);

  const saveHouseDecoration = useCallback((episodeId: string, house: EpisodeHouseState) => {
    setState((prev) => ({
      ...prev,
      decorations: {
        ...prev.decorations,
        [episodeId]: house,
      },
      updatedAt: Date.now(),
    }));
  }, []);

  const syncStickers = useCallback((stickerIds: string[]) => {
    setState((prev) => ({
      ...prev,
      stickers: stickerIds,
      updatedAt: Date.now(),
    }));
  }, []);

  const completeCurrentEpisode = useCallback((starBonus = 0, earnedStickerId?: string) => {
    setState((prev) => {
      const alreadyCompleted = prev.completedEpisodeIds.includes(prev.episodeId);
      const nextCompleted = alreadyCompleted
        ? prev.completedEpisodeIds
        : [...prev.completedEpisodeIds, prev.episodeId];
      const nextStickers =
        earnedStickerId && !prev.stickers.includes(earnedStickerId)
          ? [...prev.stickers, earnedStickerId]
          : prev.stickers;

      return {
        ...prev,
        completedRounds: [1, 2, 3],
        completedEpisodeIds: nextCompleted,
        stars: prev.stars + Math.max(0, starBonus),
        stickers: nextStickers,
        lastCompletedDate: getTodayDateString(),
        currentStep: 'intro',
        updatedAt: Date.now(),
      };
    });
  }, []);

  const updateSettings = useCallback((partial: Partial<EpisodeParentSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
      updatedAt: Date.now(),
    }));
  }, []);

  return {
    state,
    currentEpisode,
    nextEpisode,
    rounds,
    currentRoundConfig,
    stepIndex,
    dailyLimitReached,
    hasInProgressRounds,
    startEpisode,
    goToStep,
    advanceStep,
    saveFairyColoring,
    saveHouseDecoration,
    syncStickers,
    completeCurrentEpisode,
    updateSettings,
  };
}
