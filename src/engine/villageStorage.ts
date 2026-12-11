// W2 마을 전시 저장소 (IndexedDB 원본/썸네일 + localStorage village_items 메타데이터)
// - 기존 village_fairies_v2 / village_stickers_v2 키와 완전 공존(호환 유지)
// - 언덕 4개 × 8칸 = 최대 32칸 전시, 초과 시 오래된 항목은 삭제하지 않고 album으로 이동
// - 저장 실패 시에도 예외를 던지지 않고 놀이 진행을 막지 않는다.

export const VILLAGE_ITEMS_KEY = 'village_items';
export const VILLAGE_SLOTS_PER_HILL = 8;
export const VILLAGE_MAX_HILLS = 4;
export const VILLAGE_MAX_SLOTS = VILLAGE_SLOTS_PER_HILL * VILLAGE_MAX_HILLS; // 32

export type ExhibitionPuzzlePieceId = 'baby-unicorn' | 'cloud-fairy' | 'rainbow-cloud';

export interface VillageExhibitionItem {
  id: string;
  source: 'coloring' | 'puzzle';
  title: string;
  accentColor: string;
  /** 색칠 작품 원본 템플릿 ID (구버전 데이터 하위 호환을 위해 선택 필드) */
  templateId?: string;
  /** 맞춘 퍼즐 대표 조각 ID (구버전 데이터 하위 호환을 위해 선택 필드) */
  puzzlePiece?: ExhibitionPuzzlePieceId;
  /** IndexedDB 미디어 키 (localStorage에는 경로/키만 저장) */
  mediaKey: string;
  createdAt: string;
}

export interface VillageItemsState {
  schemaVersion: 1;
  items: VillageExhibitionItem[];
  album: VillageExhibitionItem[];
}

const DEFAULT_STATE: VillageItemsState = {
  schemaVersion: 1,
  items: [],
  album: [],
};

const IDB_NAME = 'luma_playroom_media_v1';
const IDB_STORE = 'thumbnails';

/** IndexedDB에 썸네일/원본 데이터 저장 (실패 시 조용히 무시해 진행 차단 금지) */
export async function saveMediaToIndexedDb(key: string, payload: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return false;
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => {
        try {
          const db = req.result;
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(payload, key);
          tx.oncomplete = () => {
            db.close();
            resolve(true);
          };
          tx.onerror = () => {
            db.close();
            resolve(false);
          };
        } catch {
          resolve(false);
        }
      };
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/** IndexedDB에서 썸네일/원본 데이터 로드 (실패·미존재 시 null 반환) */
export async function loadMediaFromIndexedDb(key: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return null;
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => {
        try {
          const db = req.result;
          const tx = db.transaction(IDB_STORE, 'readonly');
          const getReq = tx.objectStore(IDB_STORE).get(key);
          getReq.onsuccess = () => {
            const val = typeof getReq.result === 'string' ? getReq.result : null;
            db.close();
            resolve(val);
          };
          getReq.onerror = () => {
            db.close();
            resolve(null);
          };
        } catch {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/** localStorage village_items 메타데이터 로드 */
export function loadVillageItemsState(): VillageItemsState {
  try {
    const raw = window.localStorage.getItem(VILLAGE_ITEMS_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<VillageItemsState>;
    if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.items)) {
      return { ...DEFAULT_STATE };
    }
    return {
      schemaVersion: 1,
      items: parsed.items,
      album: Array.isArray(parsed.album) ? parsed.album : [],
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

/** 새 결과물을 마을 전시 슬롯에 추가 (32칸 초과 시 가장 오래된 항목을 앨범으로 이동, 삭제 안 함) */
export function addVillageExhibitionItem(
  item: Omit<VillageExhibitionItem, 'id' | 'mediaKey' | 'createdAt'>,
  thumbnailSvg?: string
): VillageItemsState {
  const current = loadVillageItemsState();
  const id = `vi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const mediaKey = `idb://${IDB_NAME}/${IDB_STORE}/${id}`;
  const created: VillageExhibitionItem = {
    ...item,
    id,
    mediaKey,
    createdAt: new Date().toISOString(),
  };

  const nextItems = [...current.items, created];
  const nextAlbum = [...current.album];
  while (nextItems.length > VILLAGE_MAX_SLOTS) {
    const oldest = nextItems.shift();
    if (oldest) nextAlbum.push(oldest);
  }

  const nextState: VillageItemsState = {
    schemaVersion: 1,
    items: nextItems,
    album: nextAlbum,
  };

  try {
    window.localStorage.setItem(VILLAGE_ITEMS_KEY, JSON.stringify(nextState));
  } catch {
    // 저장 실패해도 진행을 막지 않음
  }

  if (thumbnailSvg) {
    void saveMediaToIndexedDb(mediaKey, thumbnailSvg);
  }

  return nextState;
}
