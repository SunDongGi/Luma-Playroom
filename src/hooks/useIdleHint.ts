// 무입력 감지 및 시각 힌트 공용 훅 (기본 5초 임시값, 라운드 데이터 hintVisualSec으로 주입 가능)
// - 5초 무입력 시 시각 신호(깜빡이는 손가락 가이드)를 우선 표시해 무음 환경에서도 동작한다.
// - 필요 시 음성 힌트(speakHint)를 보조로 재생할 수 있다.

import { useCallback, useEffect, useRef, useState } from 'react';
import { NarrationLine } from '../content/episodes/types';
import { narrationManager } from '../engine/narrationManager';

export const DEFAULT_HINT_VISUAL_MS = 5000;

interface UseIdleHintOptions {
  /** 힌트 감지 활성화 여부 */
  active: boolean;
  /** 무입력 대기 시간 (기본 5,000ms = 5초, 데이터 값으로 분리 주입 권장) */
  timeoutMs?: number;
  /** 힌트 시 보조 재생할 짧은 요정 대사 */
  hintLine?: NarrationLine | null;
  /** 시각 신호 외에 음성 힌트도 함께 재생할지 여부 (기본 false: 시각 신호 우선) */
  speakHint?: boolean;
  /** 단계나 목표 오브젝트가 바뀔 때 타이머를 초기화하기 위한 키 */
  resetKey?: string | number;
}

export function useIdleHint({
  active,
  timeoutMs = DEFAULT_HINT_VISUAL_MS,
  hintLine,
  speakHint = false,
  resetKey,
}: UseIdleHintOptions) {
  const [showHint, setShowHint] = useState(false);
  const timerRef = useRef<number | null>(null);
  const hintLineRef = useRef<NarrationLine | null | undefined>(hintLine);
  hintLineRef.current = hintLine;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleHint = useCallback(() => {
    clearTimer();
    if (!active) return;

    timerRef.current = window.setTimeout(() => {
      setShowHint(true);
      if (speakHint && hintLineRef.current) {
        narrationManager.speak(hintLineRef.current);
      }
    }, timeoutMs);
  }, [active, clearTimer, speakHint, timeoutMs]);

  const resetIdle = useCallback(() => {
    setShowHint(false);
    scheduleHint();
  }, [scheduleHint]);

  useEffect(() => {
    setShowHint(false);
    if (!active) {
      clearTimer();
      return;
    }
    scheduleHint();
    return clearTimer;
  }, [active, resetKey, scheduleHint, clearTimer]);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    const handleUserActivity = () => {
      resetIdle();
    };

    window.addEventListener('pointerdown', handleUserActivity, { capture: true, passive: true });
    window.addEventListener('keydown', handleUserActivity, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUserActivity, { capture: true });
      window.removeEventListener('keydown', handleUserActivity, { capture: true });
    };
  }, [active, resetIdle]);

  return {
    showHint,
    resetIdle,
  };
}
