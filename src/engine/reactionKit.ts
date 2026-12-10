// W1 공통 반응 키트 모듈 (모든 놀이 카드·에피소드 공용)
// - 탭 튀김 350ms, 파티클 3종(화면 24개 상한), 표정 3종, 완성 2.5초
// - 소리 동시 4개 상한 · 같은 음 80ms 간격 · 반짝임 초당 3회 이하
// - 키 이름 규칙: {종류}_{주체}_{동작}_{변형}

export type ReactionParticleKind = 'star' | 'heart' | 'dot';
export type ReactionExpressionKind = 'happy' | 'surprised' | 'cozy';

export const REACTION_KIT = {
  TAP_BOUNCE_MS: 350,
  MAX_PARTICLES: 24,
  PARTICLE_KINDS: ['star', 'heart', 'dot'] as readonly ReactionParticleKind[],
  EXPRESSIONS: ['happy', 'surprised', 'cozy'] as readonly ReactionExpressionKind[],
  COMPLETE_DURATION_MS: 2500,
  MAX_CONCURRENT_SOUNDS: 4,
  SAME_NOTE_MIN_GAP_MS: 80,
  MAX_SPARKLES_PER_SEC: 3,
  MIN_SPARKLE_INTERVAL_MS: Math.ceil(1000 / 3),
} as const;

/** 표준 키 이름 생성기: {종류}_{주체}_{동작}_{변형} */
export function makeReactionKey(
  kind: 'sfx' | 'fx' | 'anim' | 'expr',
  subject: string,
  action: string,
  variant: string
): string {
  return `${kind}_${subject}_${action}_${variant}`;
}

/** 소리 동시 4개 & 같은 음 80ms 간격 제한기 */
export class ReactionAudioLimiter {
  private activeCount = 0;
  private lastNoteTime = new Map<string, number>();

  canPlay(noteKey: string, durationMs = 220): boolean {
    const now = performance.now();
    const prev = this.lastNoteTime.get(noteKey) ?? 0;
    if (now - prev < REACTION_KIT.SAME_NOTE_MIN_GAP_MS) return false;
    if (this.activeCount >= REACTION_KIT.MAX_CONCURRENT_SOUNDS) return false;

    this.lastNoteTime.set(noteKey, now);
    this.activeCount += 1;
    window.setTimeout(() => {
      this.activeCount = Math.max(0, this.activeCount - 1);
    }, durationMs);
    return true;
  }
}

/** 반짝임 초당 3회 이하 스로틀 */
export class ReactionSparkleLimiter {
  private lastAt = 0;

  canFlash(): boolean {
    const now = performance.now();
    if (now - this.lastAt < REACTION_KIT.MIN_SPARKLE_INTERVAL_MS) return false;
    this.lastAt = now;
    return true;
  }
}

/** 화면 전체 파티클 24개 상한 유지 */
export function clampParticles<T>(items: T[], max = REACTION_KIT.MAX_PARTICLES): T[] {
  if (items.length <= max) return items;
  return items.slice(items.length - max);
}
