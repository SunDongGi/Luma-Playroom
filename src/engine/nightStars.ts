// 84번 흔적 저장 2단계: 밤하늘 별 누적 (논 날만큼 쌓임, 그림만·숫자 없음, 기기 localStorage 전용)

const STAR_DAYS_KEY = 'luma_night_star_days_v1';
const LEGACY_STAR_COUNT_KEY = 'luma_night_stars_v1';
export const MAX_NIGHT_STARS = 24;

function formatTodayLocal(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function readPlayedStarDays(): string[] {
  try {
    const raw = window.localStorage.getItem(STAR_DAYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique = new Set<string>();
    for (const item of parsed) {
      if (typeof item === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item)) {
        unique.add(item);
      }
    }
    return Array.from(unique).sort();
  } catch {
    return [];
  }
}

function readLegacyCount(): number {
  try {
    const n = Number(window.localStorage.getItem(LEGACY_STAR_COUNT_KEY) || '0');
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

/** 현재까지 밤하늘에 쌓인 별 개수 (논 날 수와 기존 카운트 중 큰 값, 최대 24개) */
export function readNightStarCount(): number {
  const days = readPlayedStarDays().length;
  const legacy = readLegacyCount();
  return Math.min(Math.max(days, legacy), MAX_NIGHT_STARS);
}

/** 오늘 논 날(또는 잠자리 완료 날)을 기록하고 누적 별 개수를 반환한다 */
export function recordNightStarDay(dateStr = formatTodayLocal()): number {
  const days = readPlayedStarDays();
  if (!days.includes(dateStr)) {
    days.push(dateStr);
    days.sort();
  }
  const nextCount = Math.min(Math.max(days.length, readLegacyCount()), MAX_NIGHT_STARS);
  try {
    window.localStorage.setItem(STAR_DAYS_KEY, JSON.stringify(days.slice(-MAX_NIGHT_STARS)));
    window.localStorage.setItem(LEGACY_STAR_COUNT_KEY, String(nextCount));
  } catch {
    // 저장 불가 환경 무시
  }
  return nextCount;
}
