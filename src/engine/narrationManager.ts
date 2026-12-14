// v3 내레이션 및 캐릭터 음성·터치 피드백 공용 매니저
// - 각 대사는 { id, speaker: 'narrator' | 'fairy', text, audioUrl? } 구조로 관리한다.
// - audioUrl이 있으면 실제 녹음 파일을 재생하고, 아직 없을 때는 브라우저 SpeechSynthesis(한국어 여성 톤 우선)
//   또는 부드러운 캐릭터 차임으로 자동 폴백한다.

import { NarrationLine } from '../content/episodes/types';
import type { LumaWord } from '../content/village/luma';
import { soundEngine } from '../utils/soundEngine';
import { getVoiceUrl } from '../content/voiceManifest';
import {
  hasParentVoice,
  loadParentVoiceBlob,
  preloadParentVoiceIds,
} from './parentVoiceStorage';

export interface NarrationState {
  currentLine: NarrationLine | null;
  isSpeaking: boolean;
}

type NarrationListener = (state: NarrationState) => void;

/** 지원 기기에서 가벼운 촉각 피드백(햅틱) + 효과음을 함께 출력하는 공용 터치 피드백 */
export function triggerTouchFeedback(
  kind: 'tap' | 'sparkle' | 'harp' | 'celebrate' = 'tap',
  pitchStep?: number
): void {
  soundEngine.unlock();

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(kind === 'celebrate' ? [18, 30, 18] : 12);
    } catch {
      // 일부 브라우저의 진동 정책 예외 무시
    }
  }

  if (kind === 'sparkle') {
    soundEngine.playSparkle(pitchStep);
  } else if (kind === 'harp') {
    soundEngine.playHarpGlissando(pitchStep ?? 1);
  } else if (kind === 'celebrate') {
    soundEngine.playCelebration();
  } else {
    soundEngine.playTap(pitchStep);
  }
}

type QueuedNarrationItem = {
  line: NarrationLine;
  delayMs: number;
};

export interface LumaEchoOptions {
  /** true면 기존 대사·큐를 비우고 즉시 재생(아이의 새 탭 반응 우선). 기본 false(진행 중 대사 뒤에 이어서 재생) */
  interrupt?: boolean;
  /** true면 루마 영어 재생 후 translationDelayMs 뒤에 몽실 한국어 통역을 이어서 재생 */
  includeTranslation?: boolean;
  /** 루마 영어 종료 후 몽실 통역까지 대기 시간(ms). 기본 1000ms */
  translationDelayMs?: number;
}

class NarrationManager {
  private currentLine: NarrationLine | null = null;
  private isSpeaking = false;
  private activeAudio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private speakToken = 0;
  private fallbackTimer: number | null = null;
  private queue: QueuedNarrationItem[] = [];
  private queueTimer: number | null = null;
  private listeners = new Set<NarrationListener>();

  constructor() {
    // 앱 시작 시 부모 녹음 ID 목록만 메모리에 캐시
    void preloadParentVoiceIds();
  }

  private revokeActiveObjectUrl() {
    if (this.activeObjectUrl) {
      try {
        URL.revokeObjectURL(this.activeObjectUrl);
      } catch {
        // 무시
      }
      this.activeObjectUrl = null;
    }
  }

  public subscribe(listener: NarrationListener): () => void {
    this.listeners.add(listener);
    listener({ currentLine: this.currentLine, isSpeaking: this.isSpeaking });
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): NarrationState {
    return { currentLine: this.currentLine, isSpeaking: this.isSpeaking };
  }

  /**
   * 현재 재생 중이거나 큐에 쌓인 모든 대사가 끝난 뒤 afterIdleMs 후에 onIdle을 1회 호출한다.
   * 안전장치로 최대 maxWaitMs(기본 15초)가 지나면 즉시 호출한다. (#81)
   * anchorLineId를 지정하면, 앞선 대사 큐가 끝나고 해당 완료 대사가 실제 재생을 시작할 때부터
   * maxWaitMs(15초) 안전장치를 카운트해 완료 대사·luma-thank-you가 잘리지 않게 보장한다.
   * 반환된 cleanup 함수를 호출하면 대기를 취소한다.
   */
  public waitForIdle(
    onIdle: () => void,
    afterIdleMs = 1000,
    maxWaitMs = 15000,
    anchorLineId?: string
  ): () => void {
    if (typeof window === 'undefined') return () => {};
    let settled = false;
    let idleTimer: number | null = null;
    let maxTimer: number | null = null;
    let hardCapTimer: number | null = null;
    let anchorStarted = !anchorLineId;
    let unsub: (() => void) | null = null;

    const cleanup = () => {
      if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
        idleTimer = null;
      }
      if (maxTimer !== null) {
        window.clearTimeout(maxTimer);
        maxTimer = null;
      }
      if (hardCapTimer !== null) {
        window.clearTimeout(hardCapTimer);
        hardCapTimer = null;
      }
      if (unsub) {
        unsub();
        unsub = null;
      }
    };

    const fire = (reason: 'idle' | 'max' | 'hardcap') => {
      if (settled) return;
      settled = true;
      if (import.meta.env.DEV) {
        console.info(`[audio-trace] waitForIdle:fire reason=${reason} t=${Math.round(performance.now())}`);
      }
      cleanup();
      onIdle();
    };

    if (anchorStarted) {
      maxTimer = window.setTimeout(() => fire('max'), maxWaitMs);
    } else {
      hardCapTimer = window.setTimeout(() => fire('hardcap'), maxWaitMs + 10000);
    }

    const checkState = (state: NarrationState) => {
      if (settled) return;
      if (!anchorStarted && state.currentLine?.id === anchorLineId) {
        anchorStarted = true;
        maxTimer = window.setTimeout(() => fire('max'), maxWaitMs);
      }
      const busy = state.isSpeaking || this.queue.length > 0 || this.queueTimer !== null;
      if (!busy) {
        if (idleTimer === null) {
          idleTimer = window.setTimeout(() => fire('idle'), afterIdleMs);
        }
      } else if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
        idleTimer = null;
      }
    };

    unsub = this.subscribe(checkState);

    return () => {
      settled = true;
      cleanup();
    };
  }

  private emit() {
    const snapshot = this.getState();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  /** 재생 중인 오디오/음성 합성과 대기 큐를 즉시 중단·초기화 */
  public stop() {
    this.speakToken += 1;
    this.queue = [];

    if (this.queueTimer !== null) {
      window.clearTimeout(this.queueTimer);
      this.queueTimer = null;
    }

    if (this.fallbackTimer !== null) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }

    if (this.activeAudio) {
      try {
        if (import.meta.env.DEV && !this.activeAudio.paused && !this.activeAudio.ended) {
          console.info(
            `[audio-trace] pause id=${this.currentLine?.id ?? 'unknown'} cur=${this.activeAudio.currentTime.toFixed(2)} dur=${(this.activeAudio.duration || 0).toFixed(2)} t=${Math.round(performance.now())}`
          );
        }
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // 오디오 정지 예외 무시
      }
      this.activeAudio = null;
    }
    this.revokeActiveObjectUrl();

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // 음성 합성 취소 예외 무시
      }
    }

    if (this.isSpeaking) {
      this.isSpeaking = false;
      this.emit();
    }
  }

  /** 한국어 여성 톤 우선 음성 선택 */
  private pickKoreanFemaleVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const koVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ko'));
    if (koVoices.length === 0) return null;

    const preferredNames = ['yuna', 'sora', 'seoyeon', 'google 한국의', 'heami', 'female'];
    const preferred = koVoices.find((v) =>
      preferredNames.some((kw) => v.name.toLowerCase().includes(kw))
    );
    return preferred ?? koVoices[0];
  }

  /** SpeechSynthesis 미지원/실패 시 부드러운 캐릭터 차임 폴백 */
  private playCharacterChimeFallback(line: NarrationLine, token: number) {
    if (this.speakToken !== token) return;
    soundEngine.unlock();
    if (line.speaker === 'luma') {
      soundEngine.playSparkle(4);
    } else if (line.speaker === 'fairy') {
      soundEngine.playMusicBoxNote(659.25, 0.13, 0.45, 0);
      soundEngine.playMusicBoxNote(880.0, 0.12, 0.5, 0.08);
    } else {
      soundEngine.playMarimba(440.0, 0.14, 0.38, 0);
      soundEngine.playMarimba(523.25, 0.13, 0.42, 0.09);
    }

    this.fallbackTimer = window.setTimeout(() => {
      this.fallbackTimer = null;
      this.finishCurrent(token);
    }, line.speaker === 'luma' ? 500 : 1100);
  }

  /** 현재 대사 종료 후 대기 큐의 다음 항목을 순서대로 재생 */
  private finishCurrent(token: number) {
    if (this.speakToken !== token) return;

    const next = this.queue.shift();
    if (!next) {
      this.isSpeaking = false;
      this.emit();
      return;
    }

    if (next.delayMs > 0 && typeof window !== 'undefined') {
      this.queueTimer = window.setTimeout(() => {
        this.queueTimer = null;
        if (this.speakToken !== token) return;
        this.playLineInternal(next.line, token);
      }, next.delayMs);
    } else {
      this.playLineInternal(next.line, token);
    }
  }

  /** 대사 즉시 재생(기존 대사·큐를 비우고 새 반응 우선): 부모 녹음 → 파일 음성 → (비-루마만) TTS → 차임 */
  public speak(line: NarrationLine) {
    this.stop();
    const token = this.speakToken;
    this.playLineInternal(line, token);
  }

  /** 현재 대사가 재생 중이면 뒤에 순서대로 이어서 재생, 비어 있으면 즉시(또는 delayMs 후) 재생 */
  public enqueue(line: NarrationLine, delayMs = 0) {
    if (soundEngine.isMuted() || typeof window === 'undefined') return;
    if (!this.isSpeaking && this.queue.length === 0 && this.queueTimer === null) {
      const token = this.speakToken;
      if (delayMs > 0) {
        this.isSpeaking = true;
        this.emit();
        this.queueTimer = window.setTimeout(() => {
          this.queueTimer = null;
          if (this.speakToken !== token) return;
          this.playLineInternal(line, token);
        }, delayMs);
      } else {
        this.playLineInternal(line, token);
      }
      return;
    }
    this.queue.push({ line, delayMs });
  }

  /** 기존 대사·큐를 비우고 여러 대사를 순서대로 재생 */
  public speakSequence(items: Array<NarrationLine | { line: NarrationLine; delayMs?: number }>) {
    this.stop();
    if (items.length === 0) return;
    const normalized: QueuedNarrationItem[] = items.map((it) =>
      'line' in it ? { line: it.line, delayMs: it.delayMs ?? 0 } : { line: it, delayMs: 0 }
    );
    const first = normalized.shift()!;
    this.queue.push(...normalized);
    const token = this.speakToken;
    if (first.delayMs > 0 && typeof window !== 'undefined') {
      this.isSpeaking = true;
      this.emit();
      this.queueTimer = window.setTimeout(() => {
        this.queueTimer = null;
        if (this.speakToken !== token) return;
        this.playLineInternal(first.line, token);
      }, first.delayMs);
    } else {
      this.playLineInternal(first.line, token);
    }
  }

  /**
   * 루마 영어 단어 메아리 재생 헬퍼 (#72)
   * - 루마 영어(음성 파일 전용, TTS 폴백 금지) → 필요 시 1초 뒤 몽실 한국어 통역
   */
  public speakLumaEcho(word: LumaWord, options?: LumaEchoOptions) {
    const interrupt = options?.interrupt ?? false;
    const includeTranslation = options?.includeTranslation ?? false;
    const translationDelayMs = options?.translationDelayMs ?? 1000;

    const lumaLine: NarrationLine = {
      id: word.id,
      speaker: 'luma',
      text: word.en,
    };
    const koLine: NarrationLine = {
      id: word.koId,
      speaker: 'fairy',
      text: word.ko,
    };

    if (interrupt) {
      if (includeTranslation) {
        this.speakSequence([lumaLine, { line: koLine, delayMs: translationDelayMs }]);
      } else {
        this.speak(lumaLine);
      }
      return;
    }

    // 기존 몽실 대사와 겹치지 않도록 큐에 순서대로 붙인다
    this.enqueue(lumaLine, this.isSpeaking ? 250 : 0);
    if (includeTranslation) {
      this.enqueue(koLine, translationDelayMs);
    }
  }

  private playLineInternal(line: NarrationLine, token: number) {
    if (this.speakToken !== token) return;
    this.currentLine = line;
    this.isSpeaking = true;
    this.emit();

    if (soundEngine.isMuted() || typeof window === 'undefined') {
      this.queue = [];
      this.isSpeaking = false;
      this.emit();
      return;
    }

    // 1. 부모 목소리 녹음(IndexedDB) 최우선 재생
    if (hasParentVoice(line.id)) {
      void loadParentVoiceBlob(line.id).then((blob) => {
        if (this.speakToken !== token) return;
        if (!blob) {
          this.playFileOrFallback(line, token);
          return;
        }
        const blobUrl = URL.createObjectURL(blob);
        this.activeObjectUrl = blobUrl;
        const audio = new Audio(blobUrl);
        this.activeAudio = audio;
        const cleanup = () => {
          if (this.activeAudio === audio) {
            this.activeAudio = null;
            this.revokeActiveObjectUrl();
          }
        };
        audio.onended = () => {
          cleanup();
          this.finishCurrent(token);
        };
        audio.onerror = () => {
          cleanup();
          if (this.speakToken === token) {
            this.playFileOrFallback(line, token);
          }
        };
        audio.play().catch(() => {
          cleanup();
          if (this.speakToken === token) {
            this.playFileOrFallback(line, token);
          }
        });
      });
      return;
    }

    this.playFileOrFallback(line, token);
  }

  private playFileOrFallback(line: NarrationLine, token: number) {
    if (this.speakToken !== token) return;

    // 2. 사전 생성 파일 음성(audioUrl / getVoiceUrl) 재생
    const resolvedAudioUrl = line.audioUrl ?? getVoiceUrl(line.id);
    if (resolvedAudioUrl) {
      const audio = new Audio(resolvedAudioUrl);
      this.activeAudio = audio;
      if (import.meta.env.DEV) {
        console.info(`[audio-trace] play id=${line.id} t=${Math.round(performance.now())}`);
      }
      audio.onended = () => {
        if (import.meta.env.DEV) {
          console.info(
            `[audio-trace] ended id=${line.id} dur=${(audio.duration || 0).toFixed(2)} t=${Math.round(performance.now())}`
          );
        }
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.finishCurrent(token);
        }
      };
      audio.onerror = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.handleFileFallback(line, token);
        }
      };
      audio.play().catch(() => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.handleFileFallback(line, token);
        }
      });
      return;
    }

    this.handleFileFallback(line, token);
  }

  /** 파일 재생 불가 시 폴백: 루마는 브라우저 TTS(한국어 억양) 절대 금지, 비-루마만 TTS 허용 */
  private handleFileFallback(line: NarrationLine, token: number) {
    if (this.speakToken !== token) return;
    if (line.speaker === 'luma') {
      // 루마 대사는 음성 파일만 재생 (TTS 폴백 금지 — 조용한 반짝 차임 후 다음 큐 진행)
      this.playCharacterChimeFallback(line, token);
      return;
    }
    this.speakWithSynthesisOrChime(line, token);
  }

  private speakWithSynthesisOrChime(line: NarrationLine, token: number) {
    if (this.speakToken !== token) return;
    if (line.speaker === 'luma') {
      this.playCharacterChimeFallback(line, token);
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utterance = new SpeechSynthesisUtterance(line.text);
        utterance.lang = 'ko-KR';
        const voice = this.pickKoreanFemaleVoice();
        if (voice) {
          utterance.voice = voice;
        }
        // 내레이터는 포근하고 차분한 톤, 구름 요정은 조금 더 밝고 귀여운 톤
        utterance.rate = line.speaker === 'fairy' ? 1.0 : 0.94;
        utterance.pitch = line.speaker === 'fairy' ? 1.24 : 1.06;
        utterance.volume = 0.88;

        // 시작 차임을 살짝 곁들여 대사 전환을 부드럽게 인지시킴
        if (line.speaker === 'fairy') {
          soundEngine.playSparkle(2);
        }

        utterance.onend = () => {
          this.finishCurrent(token);
        };
        utterance.onerror = () => {
          this.playCharacterChimeFallback(line, token);
        };

        window.speechSynthesis.speak(utterance);
        return;
      } catch {
        // SpeechSynthesis 오류 시 캐릭터 차임으로 자동 폴백
      }
    }

    this.playCharacterChimeFallback(line, token);
  }

  /** 마지막 대사 다시 듣기 */
  public replay() {
    if (!this.currentLine) return;
    soundEngine.unlock();
    this.speak(this.currentLine);
  }
}

export const narrationManager = new NarrationManager();
