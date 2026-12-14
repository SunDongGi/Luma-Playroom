// 47번·82번 로컬 플레이 로그 (docs/game-bible-v1.md §12)
// - 기기 안 localStorage에만 저장. 외부 전송 없음. 숫자는 부모 화면에서만 보여준다.
// - 이벤트: 장소 진입(enter), 물체 탭(tap), 하품 도달(yawn), 잠자리 선택(bedtime_choice),
//   끝 화면 도달(star_end), 루마 첫 만남(first_meet). 10분 이상 공백이면 새 세션으로 본다.

const KEY = 'luma_playroom_playlog_v1';
const FIRST_MEET_DATE_KEY = 'luma_first_met_date_v1';
const MAX_EVENTS = 600;
const SESSION_GAP_MS = 10 * 60 * 1000;

export type PlayLogKind = 'enter' | 'tap' | 'yawn' | 'bedtime_choice' | 'star_end' | 'first_meet';
export type BedtimeChoice = 'sleep' | 'more';

export interface PlayLogEvent {
  t: number;
  k: PlayLogKind;
  /** 장소(화면) id */
  p: string;
  /** 탭한 물체 id 또는 선택값 (tap / bedtime_choice일 때) */
  o?: string;
}

function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function readFirstMeetDate(): string | null {
  try {
    return window.localStorage.getItem(FIRST_MEET_DATE_KEY);
  } catch {
    return null;
  }
}

function writeFirstMeetDateIfEmpty(): void {
  try {
    if (!window.localStorage.getItem(FIRST_MEET_DATE_KEY)) {
      window.localStorage.setItem(FIRST_MEET_DATE_KEY, formatLocalDate(new Date()));
    }
  } catch {
    // 저장 실패해도 놀이는 막지 않음
  }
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
  recordYawn() {
    const events = read();
    events.push({ t: Date.now(), k: 'yawn', p: 'hub' });
    write(events);
  },
  recordBedtimeChoice(choice: BedtimeChoice) {
    const events = read();
    events.push({ t: Date.now(), k: 'bedtime_choice', p: 'hub', o: choice });
    write(events);
  },
  recordStarEnd() {
    const events = read();
    events.push({ t: Date.now(), k: 'star_end', p: 'hub' });
    write(events);
  },
  recordFirstMeet() {
    writeFirstMeetDateIfEmpty();
    const events = read();
    events.push({ t: Date.now(), k: 'first_meet', p: 'hub' });
    write(events);
  },
  getFirstMeetDate(): string | null {
    return readFirstMeetDate();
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
    const placeOrder: string[] = [];
    let transitions = 0;
    let longestIdleMs = 0;
    for (let i = 0; i < session.length; i += 1) {
      const ev = session[i];
      const nextT = i + 1 < session.length ? session[i + 1].t : ev.t;
      const gap = nextT - ev.t;
      perPlace[ev.p] = (perPlace[ev.p] ?? 0) + gap;
      if (gap > longestIdleMs) longestIdleMs = gap;
      if (ev.k === 'enter') {
        if (i > 0) transitions += 1;
        if (placeOrder.length === 0 || placeOrder[placeOrder.length - 1] !== ev.p) {
          placeOrder.push(ev.p);
        }
      }
    }
    if (placeOrder.length === 0) {
      placeOrder.push(first.p);
    }
    const lastTap = [...session].reverse().find((e) => e.k === 'tap');
    const lumaTapCount = session.filter((e) => e.k === 'tap' && e.o === 'luma').length;
    const reachedYawn = session.some((e) => e.k === 'yawn');
    const bedtimeChoices = session
      .filter((e) => e.k === 'bedtime_choice' && (e.o === 'sleep' || e.o === 'more'))
      .map((e) => e.o as BedtimeChoice);
    const reachedStarEnd = session.some((e) => e.k === 'star_end');

    return {
      startedAt: first.t,
      totalMs: last.t - first.t,
      perPlaceMs: perPlace,
      placeOrder,
      transitions,
      tapCount: session.filter((e) => e.k === 'tap').length,
      lumaTapCount,
      reachedYawn,
      bedtimeChoices,
      reachedStarEnd,
      firstMeetDate: readFirstMeetDate(),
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
  placeOrder: string[];
  transitions: number;
  tapCount: number;
  lumaTapCount: number;
  reachedYawn: boolean;
  bedtimeChoices: BedtimeChoice[];
  reachedStarEnd: boolean;
  firstMeetDate: string | null;
  longestIdleMs: number;
  lastPlace: string;
  lastTapObject: string | null;
}

export const PLACE_LABELS: Record<string, string> = {
  hub: '마을',
  theater: '이야기 극장',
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
