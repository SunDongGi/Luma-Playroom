// 에피소드 2 전용 권한 인터페이스 isUnlocked('ep02') 및 개발용 토글
// 주의: 에피소드 1 저장 키를 건드리지 않고 ep02_ 접두사 키만 사용한다.

export type EpisodeEntitlementId = 'ep01' | 'ep02';

const EP02_DEV_UNLOCK_KEY = 'ep02_dev_unlocked';

/** 개발용 에피소드 2 잠금 해제 토글 값 읽기 */
export function getEp02DevUnlocked(): boolean {
  try {
    return window.localStorage.getItem(EP02_DEV_UNLOCK_KEY) === 'true';
  } catch {
    return false;
  }
}

/** 개발용 에피소드 2 잠금 해제 토글 값 저장 */
export function setEp02DevUnlocked(unlocked: boolean): void {
  try {
    window.localStorage.setItem(EP02_DEV_UNLOCK_KEY, unlocked ? 'true' : 'false');
  } catch {
    // 스토리지 예외 무시
  }
}

/** 에피소드 권한 조회 인터페이스 (추후 실제 구독 결제 연동 지점) */
export function isEpisodeUnlocked(
  episodeId: EpisodeEntitlementId,
  globalSubscriptionUnlocked = false
): boolean {
  if (episodeId === 'ep01') return true;
  if (episodeId === 'ep02') {
    return globalSubscriptionUnlocked || getEp02DevUnlocked();
  }
  return false;
}
