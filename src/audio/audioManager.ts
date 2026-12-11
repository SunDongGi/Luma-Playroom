// 유아용 저자극 Web Audio API 오디오 매니저
// - iOS/iPadOS Safari 첫 터치(touchstart/pointerdown)에서 즉시 AudioContext 잠금을 해제한다.
// - 사전 생성한 무음 버퍼와 펜타토닉 마림바·오르골·하프 글리산도 합성으로 목표 지연 100ms 이하를 유지한다.
// - 개발 모드(import.meta.env.DEV)에서 터치→재생 지연을 콘솔로 확인할 수 있는 가벼운 로깅 옵션을 제공한다.

const PENTATONIC_HZ = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
];

const LATENCY_DEBUG_STORAGE_KEY = 'luma_audio_debug';

type AudioWorkCallback = (ctx: AudioContext) => void;

class AudioManager {
  private ctx: AudioContext | null = null;
  private silentUnlockBuffer: AudioBuffer | null = null;
  private muted = false;
  private noteIndex = 0;
  private unlocked = false;
  private audioSessionConfigured = false;
  private listenersBound = false;
  private latencyLoggingEnabled = false;
  private lastInteractionTs = 0;
  private lastLatencyMs: number | null = null;

  constructor() {
    this.initDebugFlag();
    this.bindGlobalUnlockListeners();
  }

  /** 개발 모드에서 로컬 스토리지 플래그로 지연 로깅 옵션 초기화 */
  private initDebugFlag() {
    if (!import.meta.env.DEV || typeof window === 'undefined') return;
    try {
      this.latencyLoggingEnabled =
        window.localStorage.getItem(LATENCY_DEBUG_STORAGE_KEY) === 'true';
    } catch {
      this.latencyLoggingEnabled = false;
    }
    // 개발자 도구 콘솔에서 쉽게 지연 로깅을 켜고 끌 수 있도록 전역 참조 제공
    (window as unknown as { __lumaAudioManager?: AudioManager }).__lumaAudioManager = this;
  }

  /** 개발 모드 터치→재생 지연 로깅 활성화/비활성화 */
  public setLatencyLogging(enabled: boolean) {
    this.latencyLoggingEnabled = enabled;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LATENCY_DEBUG_STORAGE_KEY, String(enabled));
      } catch {
        // 스토리지 접근 불가 환경 무시
      }
    }
  }

  public isLatencyLoggingEnabled(): boolean {
    return this.latencyLoggingEnabled;
  }

  /** 가장 최근에 측정된 터치→재생 지연 시간(ms) 반환 */
  public getLastLatencyMs(): number | null {
    return this.lastLatencyMs;
  }

  /** 터치/포인터 입력 시작 시각 기록 (지연 측정용) */
  public markInteractionStart() {
    if (typeof performance !== 'undefined') {
      this.lastInteractionTs = performance.now();
    }
  }

  private recordAndLogLatency(label: string) {
    if (!import.meta.env.DEV || this.lastInteractionTs <= 0) return;
    const delta = performance.now() - this.lastInteractionTs;
    // 최근 2초 이내의 사용자 터치와 연결된 재생만 지연으로 기록
    if (delta >= 0 && delta < 2000) {
      this.lastLatencyMs = Math.round(delta * 100) / 100;
      if (this.latencyLoggingEnabled) {
        console.debug(
          `[AudioManager] ${label} 터치→재생 지연: ${this.lastLatencyMs.toFixed(2)}ms (목표 <= 100ms)`
        );
      }
    }
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      // 잠금 해제용 1샘플 무음 버퍼 사전 준비
      this.silentUnlockBuffer = this.ctx.createBuffer(1, 1, 22050);
    }
    return this.ctx;
  }

  /**
   * 캡처 단계 전역 리스너를 등록해 iOS Safari 첫 터치 시점(touchstart/pointerdown)에
   * React 핸들러보다 먼저 AudioContext 잠금을 해제한다.
   */
  public bindGlobalUnlockListeners() {
    if (this.listenersBound || typeof window === 'undefined') return;
    this.listenersBound = true;

    const handleGesture = () => {
      this.markInteractionStart();
      this.unlock();
    };

    const events = ['touchstart', 'touchend', 'pointerdown', 'mousedown', 'keydown'] as const;
    events.forEach((evt) => {
      window.addEventListener(evt, handleGesture, { capture: true, passive: true });
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.ctx) {
        const state = this.ctx.state as string;
        if (state === 'suspended' || state === 'interrupted') {
          this.unlocked = false;
        }
      }
    });
  }

  /**
   * iOS Safari Web Audio 하드웨어 파이프라인을 동기적으로 깨운다.
   * iOS 16.4+/17+에서는 navigator.audioSession.type = 'playback'을 1회 설정해
   * 물리 무음 스위치 상태에서도 웹 오디오·음성이 재생되도록 한다.
   */
  public unlock() {
    if (!this.audioSessionConfigured && typeof navigator !== 'undefined') {
      this.audioSessionConfigured = true;
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession) {
        try {
          nav.audioSession.type = 'playback';
        } catch {
          // 미지원 브라우저·제한 환경 무시
        }
      }
    }

    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    const state = ctx.state as string;
    const needsResume = state === 'suspended' || state === 'interrupted';

    if (needsResume) {
      ctx.resume().catch(() => {
        // 사용자 제스처 외부 호출 시 예외 무시
      });
    }

    if (!this.unlocked || needsResume) {
      try {
        const buffer = this.silentUnlockBuffer ?? ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        if (ctx.state === 'running') {
          this.unlocked = true;
        }
      } catch {
        // WebKit 초기화 과도기 예외 무시
      }
    }
  }

  /**
   * AudioContext가 실행 중이면 즉시 스케줄링하고, 첫 터치 직후 resume 중이면
   * resume 완료 즉시 재생해 첫 효과음이 누락되지 않게 한다.
   */
  private withRunningContext(label: string, work: AudioWorkCallback) {
    if (this.muted) return;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;

    const state = ctx.state as string;
    if (state === 'running') {
      this.unlocked = true;
      this.recordAndLogLatency(label);
      work(ctx);
      return;
    }

    if (state === 'suspended' || state === 'interrupted') {
      ctx
        .resume()
        .then(() => {
          this.unlocked = true;
          if (!this.muted) {
            this.recordAndLogLatency(label);
            work(ctx);
          }
        })
        .catch(() => {
          // 제스처 이전 호출 무시
        });
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  /** 따뜻한 나무 마림바 / 칼림바 단음 */
  public playMarimba(freq?: number, volume = 0.2, duration = 0.45, delay = 0) {
    const baseFreq = freq ?? PENTATONIC_HZ[(this.noteIndex++ % 6) + 2];

    this.withRunningContext('marimba', (ctx) => {
      const now = ctx.currentTime + delay;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(baseFreq, now);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(baseFreq * 2, now);

      const gain1 = ctx.createGain();
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain1.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      const gain2 = ctx.createGain();
      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(volume * 0.22, now + 0.006);
      gain2.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.35);

      osc1.connect(gain1);
      osc2.connect(gain2);
      gain1.connect(ctx.destination);
      gain2.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.04);
      osc2.stop(now + duration * 0.4 + 0.04);
    });
  }

  /** 맑고 은은한 오르골 / 첼레스타 종소리 */
  public playMusicBoxNote(freq: number, volume = 0.16, duration = 0.75, delay = 0) {
    this.withRunningContext('music-box', (ctx) => {
      const now = ctx.currentTime + delay;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 3, now);

      const gain1 = ctx.createGain();
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(volume, now + 0.007);
      gain1.gain.exponentialRampToValueAtTime(0.0007, now + duration);

      const gain2 = ctx.createGain();
      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(volume * 0.14, now + 0.004);
      gain2.gain.exponentialRampToValueAtTime(0.0004, now + duration * 0.28);

      osc1.connect(gain1);
      osc2.connect(gain2);
      gain1.connect(ctx.destination);
      gain2.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.05);
      osc2.stop(now + duration * 0.32 + 0.05);
    });
  }

  /** 버튼 및 카드용 부드러운 터치 효과음 */
  public playTap(pitchStep?: number) {
    const idx =
      pitchStep !== undefined
        ? Math.abs(pitchStep) % PENTATONIC_HZ.length
        : 4 + (this.noteIndex++ % 4);
    this.playMarimba(PENTATONIC_HZ[idx], 0.17, 0.34);
  }

  /** 나무 퍼즐 조각 집기 효과음 */
  public playWoodPick() {
    this.playMarimba(440.0, 0.15, 0.24);
  }

  /** 부드럽게 제자리로 돌아갈 때의 순한 효과음 (경고음 금지) */
  public playSoftReturn() {
    this.playMarimba(329.63, 0.14, 0.28);
  }

  /** 페인트통 채우기 효과음 */
  public playBucketFill(colorIndex = 0) {
    const idx = (colorIndex % 6) + 2;
    const base = PENTATONIC_HZ[idx];
    this.playMarimba(base, 0.18, 0.42);
    this.playMusicBoxNote(base * 1.5, 0.1, 0.45, 0.05);
  }

  /** 무지개·반짝이 브러시 별가루 효과음 */
  public playSparkle(step?: number) {
    const highNotes = [659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const freq =
      step !== undefined
        ? highNotes[Math.abs(step) % highNotes.length]
        : highNotes[Math.floor(Math.random() * highNotes.length)];
    this.playMusicBoxNote(freq, 0.085, 0.36);
  }

  /** 무지개 버블 팝 효과음 + 펜타토닉 오르골 음 */
  public playBubblePop(noteIdx?: number) {
    const musicBoxScale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const pick =
      noteIdx !== undefined
        ? Math.abs(noteIdx) % musicBoxScale.length
        : this.noteIndex++ % musicBoxScale.length;

    this.withRunningContext('bubble-pop', (ctx) => {
      const now = ctx.currentTime;

      const popOsc = ctx.createOscillator();
      const popGain = ctx.createGain();
      popOsc.type = 'sine';
      popOsc.frequency.setValueAtTime(360, now);
      popOsc.frequency.exponentialRampToValueAtTime(920, now + 0.06);

      popGain.gain.setValueAtTime(0.001, now);
      popGain.gain.linearRampToValueAtTime(0.18, now + 0.009);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      popOsc.connect(popGain);
      popGain.connect(ctx.destination);
      popOsc.start(now);
      popOsc.stop(now + 0.085);
    });

    this.playMusicBoxNote(musicBoxScale[pick], 0.16, 0.72, 0.02);
  }

  /** 퍼즐 조각 맞추기 성공 시 하프 글리산도 화음 */
  public playHarpGlissando(placedCount = 1) {
    const arpeggios = [
      [392.0, 493.88, 587.33, 783.99, 987.77],
      [440.0, 523.25, 659.25, 880.0, 1046.5],
      [523.25, 659.25, 783.99, 1046.5, 1318.51],
    ];
    const notes = arpeggios[(placedCount - 1) % arpeggios.length];
    notes.forEach((freq, i) => {
      this.playMusicBoxNote(freq, 0.14, 0.65, i * 0.055);
      this.playMarimba(freq * 0.5, 0.08, 0.45, i * 0.055);
    });
  }

  /** 완성 축하 멜로디 (오르골 + 마림바) */
  public playCelebration() {
    const notes = [
      { f: 523.25, t: 0.0, d: 0.5 },
      { f: 587.33, t: 0.07, d: 0.5 },
      { f: 659.25, t: 0.14, d: 0.5 },
      { f: 783.99, t: 0.21, d: 0.55 },
      { f: 880.0, t: 0.28, d: 0.55 },
      { f: 1046.5, t: 0.36, d: 0.9 },
      { f: 1318.51, t: 0.43, d: 0.95 },
    ];
    notes.forEach(({ f, t, d }) => {
      this.playMusicBoxNote(f, 0.15, d, t);
    });
    this.playMarimba(523.25, 0.16, 0.6, 0.36);
    this.playMarimba(783.99, 0.14, 0.7, 0.43);
  }

  /** 카메라 촬영·축하 효과음 */
  public playCameraSave() {
    this.playMusicBoxNote(1046.5, 0.12, 0.2, 0);
    this.playCelebration();
  }
}

export const audioManager = new AudioManager();
