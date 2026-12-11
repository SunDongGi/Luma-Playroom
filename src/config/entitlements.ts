// 무료/구독 권한 및 별가루 보상 정책 중앙 설정 파일
// 추후 유아 테스트 결과에 따라 이 파일의 상수만 조정하면 앱 전체에 즉시 반영된다.

export const ENTITLEMENTS_CONFIG = {
  /** 2026-12-11 사용자 결정: 당분간 유나 전용(스토어 출시·유료 보류) → 모든 도안·자리·스티커 열림. 출시 결정 시 false */
  PERSONAL_BUILD_ALL_UNLOCKED: true,
  /** 무지개 구름 성 마을의 전체 구름 요정 자리 수 (7색 = 7명) */
  TOTAL_FAIRY_SLOTS: 7,
  /** 무료 상태에서 색칠할 수 있는 구름 요정 도안 수 (앞에서부터 N개) */
  FREE_COLORING_TEMPLATES: 2,
  /** 무료 상태에서 마을에 입주할 수 있는 구름 요정 수 (앞에서부터 N자리) */
  FREE_VILLAGE_FAIRIES: 2,
  /** 무료 상태에서 별가루 없이 즉시 사용할 수 있는 기본 스티커 수 */
  FREE_STICKER_COUNT: 5,
  /** 그림자 퍼즐 1판 완성 시 누적되는 별가루 보상 (차감/실패 없음) */
  PUZZLE_COMPLETE_STARDUST_REWARD: 15,
  /** 소리 버블 1개 터뜨릴 때 누적되는 별가루 보상 */
  BUBBLE_POP_STARDUST_REWARD: 1,
} as const;

/** 특정 구름 요정 슬롯(0~6)의 입주 가능 여부 */
export function isFairySlotUnlocked(slotIndex: number, isSubscribed: boolean): boolean {
  if (isSubscribed || ENTITLEMENTS_CONFIG.PERSONAL_BUILD_ALL_UNLOCKED) return true;
  return slotIndex >= 0 && slotIndex < ENTITLEMENTS_CONFIG.FREE_VILLAGE_FAIRIES;
}

/** 색칠북 도안 인덱스의 이용 가능 여부 */
export function isColoringTemplateUnlocked(templateIndex: number, isSubscribed: boolean): boolean {
  if (isSubscribed || ENTITLEMENTS_CONFIG.PERSONAL_BUILD_ALL_UNLOCKED) return true;
  return templateIndex >= 0 && templateIndex < ENTITLEMENTS_CONFIG.FREE_COLORING_TEMPLATES;
}

/** 마을 꾸미기 스티커 인덱스의 이용 가능 여부 */
export function isStickerUnlocked(stickerIndex: number, isSubscribed: boolean): boolean {
  if (isSubscribed || ENTITLEMENTS_CONFIG.PERSONAL_BUILD_ALL_UNLOCKED) return true;
  return stickerIndex >= 0 && stickerIndex < ENTITLEMENTS_CONFIG.FREE_STICKER_COUNT;
}
