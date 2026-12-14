// 장소별 루마 메아리 제어 공용 훅 (#74)
// - 아이 행동 직후에만 호출한다(시범 중 금지).
// - 같은 단어 연속 3번 금지(최대 2연속까지만 허용).
// - 몽실 한국어 통역은 단어마다 한 판에 처음 1번만, 1초 뒤 재생.
// - 기존 몽실 대사와 겹치지 않도록 narrationManager 큐(speakLumaEcho)를 사용한다.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LUMA_EXTRA, LUMA_WORDS } from '../content/village/luma';
import { narrationManager } from './narrationManager';

export type LumaWordKey = keyof typeof LUMA_WORDS;

const MIN_ECHO_COOLDOWN_MS = 1400;

export function useLumaEcho() {
  const [celebrateKey, setCelebrateKey] = useState(0);
  const [mood, setMood] = useState<'happy' | 'surprised'>('happy');

  const translatedRef = useRef<Set<string>>(new Set());
  const lastWordRef = useRef<string | null>(null);
  const consecutiveRef = useRef<number>(0);
  const lastEchoAtRef = useRef<number>(0);
  const moodTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (moodTimerRef.current !== null) {
        window.clearTimeout(moodTimerRef.current);
      }
    };
  }, []);

  const flashMood = useCallback((nextMood: 'happy' | 'surprised', durationMs = 700) => {
    if (moodTimerRef.current !== null) window.clearTimeout(moodTimerRef.current);
    setMood(nextMood);
    setCelebrateKey((k) => k + 1);
    moodTimerRef.current = window.setTimeout(() => {
      setMood('happy');
      moodTimerRef.current = null;
    }, durationMs);
  }, []);

  /**
   * 아이 행동 직후 루마 영어 메아리 재생
   * @returns 실제로 메아리가 큐에 들어갔으면 true, 연속 3번 제한/쿨다운으로 스킵되었으면 false
   */
  const triggerEcho = useCallback(
    (wordKey: LumaWordKey, opts?: { interrupt?: boolean }): boolean => {
      const word = LUMA_WORDS[wordKey];
      if (!word) return false;

      const now = Date.now();
      if (now - lastEchoAtRef.current < MIN_ECHO_COOLDOWN_MS) return false;

      // 같은 단어 연속 3번 금지 (2번 연속까지 허용)
      if (lastWordRef.current === wordKey) {
        if (consecutiveRef.current >= 2) return false;
        consecutiveRef.current += 1;
      } else {
        lastWordRef.current = wordKey;
        consecutiveRef.current = 1;
      }
      lastEchoAtRef.current = now;

      const includeTranslation = !translatedRef.current.has(wordKey);
      if (includeTranslation) {
        translatedRef.current.add(wordKey);
      }

      narrationManager.speakLumaEcho(word, {
        interrupt: opts?.interrupt ?? false,
        includeTranslation,
        translationDelayMs: 1000,
      });
      flashMood('surprised', 750);
      return true;
    },
    [flashMood]
  );

  /** 장소 완료 후 자동 귀환(9초) 전에 루마 'Thank you!' 재생 */
  const triggerThankYou = useCallback(() => {
    narrationManager.enqueue(
      {
        id: LUMA_EXTRA.thankYou.id,
        speaker: 'luma',
        text: LUMA_EXTRA.thankYou.en,
      },
      450
    );
    flashMood('happy', 1000);
  }, [flashMood]);

  return useMemo(
    () => ({
      mood,
      celebrateKey,
      triggerEcho,
      triggerThankYou,
    }),
    [mood, celebrateKey, triggerEcho, triggerThankYou]
  );
}
