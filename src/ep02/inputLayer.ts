// 에피소드 2 전용 공통 입력 계층 (EP2-2)
// - 모든 수치(자석 스냅 반경, 원위치 복귀 시간, 5초 시각 힌트, 10초 자동 보조, 무음 폴백)는
//   ep02.json의 common 설정에서 읽어 사용한다.
// - 에피소드 1 코드 및 저장 키에 영향을 주지 않는다.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Ep02CommonConfig, Ep02NarrationLine } from './schema';

export interface Point2D {
  x: number;
  y: number;
}

export interface SnapEvaluationResult {
  snapped: boolean;
  distancePx: number;
  returnDurationMs: number;
}

/** 자석 스냅 판정 (ep02.json common.snapRadiusPx 기준) */
export function evaluateMagneticSnap(
  pointer: Point2D,
  targetRect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'> | null | undefined,
  common: Ep02CommonConfig
): SnapEvaluationResult {
  if (!targetRect) {
    return {
      snapped: false,
      distancePx: Number.POSITIVE_INFINITY,
      returnDurationMs: common.returnDurationMs,
    };
  }
  const centerX = targetRect.left + targetRect.width / 2;
  const centerY = targetRect.top + targetRect.height / 2;
  const distancePx = Math.hypot(pointer.x - centerX, pointer.y - centerY);
  return {
    snapped: distancePx <= common.snapRadiusPx,
    distancePx: Math.round(distancePx),
    returnDurationMs: common.returnDurationMs,
  };
}

/** 원위치 복귀 트랜지션 스타일 생성 (ep02.json common.returnDurationMs 기준) */
export function getSpringReturnStyle(common: Ep02CommonConfig): React.CSSProperties {
  return {
    transition: `transform ${common.returnDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
  };
}

export interface UseEp02IdleAssistOptions {
  active: boolean;
  common: Ep02CommonConfig;
  resetKey?: string | number;
  onAutoAssist?: () => void;
}

export interface UseEp02IdleAssistResult {
  /** 5초(common.hintVisualSec) 무입력 시 true */
  showVisualHint: boolean;
  /** 10초(common.autoAssistSec) 무입력으로 자동 보조가 실행되었는지 여부 */
  autoAssisted: boolean;
  /** 사용자 입력 발생 시 타이머 즉시 초기화 */
  resetIdle: () => void;
}

/** 5초 시각 힌트 + 10초 자동 보조 공용 훅 (수치는 ep02.json common 값 사용) */
export function useEp02IdleAssist({
  active,
  common,
  resetKey,
  onAutoAssist,
}: UseEp02IdleAssistOptions): UseEp02IdleAssistResult {
  const [showVisualHint, setShowVisualHint] = useState(false);
  const [autoAssisted, setAutoAssisted] = useState(false);
  const [tick, setTick] = useState(0);
  const onAutoAssistRef = useRef(onAutoAssist);
  onAutoAssistRef.current = onAutoAssist;

  const resetIdle = useCallback(() => {
    setShowVisualHint(false);
    setAutoAssisted(false);
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    setShowVisualHint(false);
    setAutoAssisted(false);
  }, [resetKey]);

  useEffect(() => {
    if (!active) {
      setShowVisualHint(false);
      return;
    }

    const hintMs = Math.max(1000, common.hintVisualSec * 1000);
    const assistMs = Math.max(hintMs + 1000, common.autoAssistSec * 1000);

    const hintTimer = window.setTimeout(() => {
      setShowVisualHint(true);
    }, hintMs);

    const assistTimer = window.setTimeout(() => {
      setShowVisualHint(false);
      setAutoAssisted(true);
      onAutoAssistRef.current?.();
    }, assistMs);

    return () => {
      window.clearTimeout(hintTimer);
      window.clearTimeout(assistTimer);
    };
  }, [active, common.hintVisualSec, common.autoAssistSec, resetKey, tick]);

  return { showVisualHint, autoAssisted, resetIdle };
}

export interface Ep02SpeechResult {
  played: boolean;
  fallbackSilent: boolean;
}

/** 음성 재생 시도 — 실패·차단·오류 시 common.silentFallbackOnAudioError에 따라 무음으로 안전 진행 */
export function speakEp02Safely(
  line: Ep02NarrationLine,
  common: Ep02CommonConfig
): Promise<Ep02SpeechResult> {
  return new Promise((resolve) => {
    const finishSilent = () => {
      resolve({ played: false, fallbackSilent: common.silentFallbackOnAudioError });
    };

    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        finishSilent();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(line.text);
      utterance.lang = 'ko-KR';
      utterance.rate = 0.94;
      utterance.pitch = line.speaker === 'fairy' ? 1.15 : 1.02;

      let settled = false;
      const done = (played: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(safetyTimer);
        resolve({ played, fallbackSilent: !played && common.silentFallbackOnAudioError });
      };

      // iOS Safari 등에서 onend가 누락돼도 진행이 절대 막히지 않도록 안전 타임아웃 보장
      const safetyTimer = window.setTimeout(() => done(false), 4500);
      utterance.onend = () => done(true);
      utterance.onerror = () => done(false);

      window.speechSynthesis.speak(utterance);
    } catch {
      finishSilent();
    }
  });
}
