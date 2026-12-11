// v3 내레이션 및 캐릭터 음성·터치 피드백 공용 매니저
// - 각 대사는 { id, speaker: 'narrator' | 'fairy', text, audioUrl? } 구조로 관리한다.
// - audioUrl이 있으면 실제 녹음 파일을 재생하고, 아직 없을 때는 브라우저 SpeechSynthesis(한국어 여성 톤 우선)
//   또는 부드러운 캐릭터 차임으로 자동 폴백한다.

import { NarrationLine } from '../content/episodes/types';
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

class NarrationManager {
  private currentLine: NarrationLine | null = null;
  private isSpeaking = false;
  private activeAudio: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private speakToken = 0;
  private fallbackTimer: number | null = null;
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

  private emit() {
    const snapshot = this.getState();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  /** 재생 중인 오디오/음성 합성을 즉시 중단 */
  public stop() {
    this.speakToken += 1;

    if (this.fallbackTimer !== null) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }

    if (this.activeAudio) {
      try {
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
  private playCharacterChimeFallback(line: NarrationLine) {
    soundEngine.unlock();
    if (line.speaker === 'fairy') {
      soundEngine.playMusicBoxNote(659.25, 0.13, 0.45, 0);
      soundEngine.playMusicBoxNote(880.0, 0.12, 0.5, 0.08);
    } else {
      soundEngine.playMarimba(440.0, 0.14, 0.38, 0);
      soundEngine.playMarimba(523.25, 0.13, 0.42, 0.09);
    }

    this.fallbackTimer = window.setTimeout(() => {
      this.isSpeaking = false;
      this.fallbackTimer = null;
      this.emit();
    }, 1100);
  }

  /** 대사 재생: 부모 녹음(IndexedDB) → 파일 음성(getVoiceUrl) → SpeechSynthesis → 차임 폴백 */
  public speak(line: NarrationLine) {
    this.stop();
    const token = this.speakToken;
    this.currentLine = line;
    this.isSpeaking = true;
    this.emit();

    if (soundEngine.isMuted() || typeof window === 'undefined') {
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
          if (this.speakToken === token) {
            this.isSpeaking = false;
            this.emit();
          }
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
      audio.onended = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.isSpeaking = false;
          this.emit();
        }
      };
      audio.onerror = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.speakWithSynthesisOrChime(line);
        }
      };
      audio.play().catch(() => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.speakWithSynthesisOrChime(line);
        }
      });
      return;
    }

    this.speakWithSynthesisOrChime(line);
  }

  private speakWithSynthesisOrChime(line: NarrationLine) {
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
          this.isSpeaking = false;
          this.emit();
        };
        utterance.onerror = () => {
          this.playCharacterChimeFallback(line);
        };

        window.speechSynthesis.speak(utterance);
        return;
      } catch {
        // SpeechSynthesis 오류 시 캐릭터 차임으로 자동 폴백
      }
    }

    this.playCharacterChimeFallback(line);
  }

  /** 마지막 대사 다시 듣기 */
  public replay() {
    if (!this.currentLine) return;
    soundEngine.unlock();
    this.speak(this.currentLine);
  }
}

export const narrationManager = new NarrationManager();
