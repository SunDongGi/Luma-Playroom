// 47번 로컬 플레이 로그 (회의 #11-2 추가 항목)
// - 기기 안 localStorage에만 저장. 외부 전송 없음. 숫자는 부모 화면에서만 보여준다.
// - 이벤트: 장소 진입(enter), 물체 탭(tap). 10분 이상 공백이면 새 세션으로 본다.

const KEY = 'luma_playroom_playlog_v1';
const MAX_EVENTS = 600;
const SESSION_GAP_MS = 10 * 60 * 1000;

export type PlayLogKind = 'enter' | 'tap';
export interface PlayLogEvent {
  t: number;
  k: PlayLogKind;
  /** 장소(화면) id */
  p: string;
  /** 탭한 물체 id (tap일 때) */
  o?: string;
}

function read(): PlayLogEvent[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PlayLogEvent[]) : [];
  } catch {
    return [];
  }
}

function write(events: PlayLogEvent[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(events.slice(-MAX_EVENTS)));
  } catch {
    // 저장 실패해도 놀이는 막지 않음
  }
}

let lastPlace = 'hub';
let lastTapWriteAt = 0;

export const playLog = {
  enter(place: string) {
    lastPlace = place;
    const events = read();
    events.push({ t: Date.now(), k: 'enter', p: place });
    write(events);
  },
  tap(objectId: string, place = lastPlace) {
    // 쓰기 부하를 줄이기 위해 250ms 안 연타는 하나로 본다
    const now = Date.now();
    if (now - lastTapWriteAt < 250) return;
    lastTapWriteAt = now;
    const events = read();
    events.push({ t: now, k: 'tap', p: place, o: objectId });
    write(events);
  },
  clear() {
    write([]);
  },
  /** 가장 최근 세션 요약(부모 화면 전용) */
  summarizeLastSession(): PlaySessionSummary | null {
    const events = read();
    if (events.length === 0) return null;
    let start = events.length - 1;
    while (start > 0 && events[start].t - events[start - 1].t < SESSION_GAP_MS) start -= 1;
    const session = events.slice(start);
    const first = session[0];
    const last = session[session.length - 1];
    const perPlace: Record<string, number> = {};
    let transitions = 0;
    let longestIdleMs = 0;
    for (let i = 0; i < session.length; i += 1) {
      const ev = session[i];
      const nextT = i + 1 < session.length ? session[i + 1].t : ev.t;
      const gap = nextT - ev.t;
      perPlace[ev.p] = (perPlace[ev.p] ?? 0) + gap;
      if (gap > longestIdleMs) longestIdleMs = gap;
      if (ev.k === 'enter' && i > 0) transitions += 1;
    }
    const lastTap = [...session].reverse().find((e) => e.k === 'tap');
    return {
      startedAt: first.t,
      totalMs: last.t - first.t,
      perPlaceMs: perPlace,
      transitions,
      tapCount: session.filter((e) => e.k === 'tap').length,
      longestIdleMs,
      lastPlace: last.p,
      lastTapObject: lastTap?.o ?? null,
    };
  },
};

export interface PlaySessionSummary {
  startedAt: number;
  totalMs: number;
  perPlaceMs: Record<string, number>;
  transitions: number;
  tapCount: number;
  longestIdleMs: number;
  lastPlace: string;
  lastTapObject: string | null;
}

export const PLACE_LABELS: Record<string, string> = {
  hub: '마을',
  episode: '이야기 극장(1화)',
  bakery: '구름 빵집',
  bath: '무지개 목욕탕',
  picnic: '꽃밭 소풍',
  coloring: '화가의 집(색칠)',
  puzzle: '장난감 가게(퍼즐)',
  bubbles: '방울 분수(버블)',
  stickers: '무지개 광장(스티커)',
  home: '이전 홈(카드)',
};
