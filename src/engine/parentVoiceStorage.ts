// 부모 목소리 녹음 로컬 저장소 (#68)
// - IndexedDB(luma_playroom_parent_voice_v1, key = line id, value = Blob)에 기기 내부 전용 저장
// - 외부 서버/클라우드 전송 없음
// - 앱 시작 시 저장된 id 목록만 메모리에 캐시해 narrationManager에서 빠르게 판별한다.

const DB_NAME = 'luma_playroom_parent_voice_v1';
const DB_VERSION = 1;
const STORE_NAME = 'voices';

const cachedVoiceIds = new Set<string>();
let preloadPromise: Promise<Set<string>> | null = null;

function openVoiceDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/** 앱 시작 시 IndexedDB에 저장된 부모 녹음 ID 목록만 메모리에 캐시 */
export function preloadParentVoiceIds(): Promise<Set<string>> {
  if (preloadPromise) return preloadPromise;
  preloadPromise = (async () => {
    const db = await openVoiceDb();
    if (!db) return cachedVoiceIds;
    return new Promise<Set<string>>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAllKeys();
        req.onsuccess = () => {
          cachedVoiceIds.clear();
          if (Array.isArray(req.result)) {
            for (const key of req.result) {
              if (typeof key === 'string') cachedVoiceIds.add(key);
            }
          }
          db.close();
          resolve(cachedVoiceIds);
        };
        req.onerror = () => {
          db.close();
          resolve(cachedVoiceIds);
        };
      } catch {
        db.close();
        resolve(cachedVoiceIds);
      }
    });
  })();
  return preloadPromise;
}

/** 동기 캐시 기준 부모 녹음 존재 여부 */
export function hasParentVoice(lineId: string): boolean {
  return cachedVoiceIds.has(lineId);
}

/** 현재 캐시된 부모 녹음 ID 목록 반환 */
export function getCachedParentVoiceIds(): string[] {
  return Array.from(cachedVoiceIds);
}

/** 부모 목소리 Blob을 IndexedDB에 저장하고 캐시에 반영 */
export async function saveParentVoice(lineId: string, blob: Blob): Promise<boolean> {
  const db = await openVoiceDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, lineId);
      tx.oncomplete = () => {
        cachedVoiceIds.add(lineId);
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

/** 재생 직전에 해당 대사 ID의 Blob을 IndexedDB에서 로드 */
export async function loadParentVoiceBlob(lineId: string): Promise<Blob | null> {
  const db = await openVoiceDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(lineId);
      req.onsuccess = () => {
        const result = req.result instanceof Blob ? req.result : null;
        db.close();
        resolve(result);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

/** 부모 목소리 녹음 삭제 (원래 파일/TTS 음성으로 복귀) */
export async function deleteParentVoice(lineId: string): Promise<boolean> {
  const db = await openVoiceDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(lineId);
      tx.oncomplete = () => {
        cachedVoiceIds.delete(lineId);
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

/** MediaRecorder 지원 코덱 우선순위: audio/webm;codecs=opus → audio/mp4 */
export function pickSupportedAudioMimeType(): string | undefined {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return undefined;
  }
  if (typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = ['audio/webm;codecs=opus', 'audio/mp4'];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // 일부 브라우저 예외 무시
    }
  }
  return undefined;
}
