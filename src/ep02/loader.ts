// 에피소드 2(ep02.json) 전용 로더 (스키마 검증 포함)

import rawEp02 from './ep02.json';
import { Ep02DataSchema, Ep02SceneConfig, Ep02SceneId, validateEp02Schema } from './schema';

export interface Ep02LoadResult {
  ok: boolean;
  data: Ep02DataSchema | null;
  error: string | null;
}

let cachedEp02: Ep02DataSchema | null = null;

/** ep02.json을 로드하고 스키마 유효성을 검증해 반환 */
export function loadEp02Data(): Ep02LoadResult {
  if (cachedEp02) {
    return { ok: true, data: cachedEp02, error: null };
  }
  if (!validateEp02Schema(rawEp02)) {
    return {
      ok: false,
      data: null,
      error: 'ep02.json 스키마 검증에 실패했습니다.',
    };
  }
  cachedEp02 = rawEp02;
  return { ok: true, data: cachedEp02, error: null };
}

/** 씬 ID로 ep02 씬 설정 조회 */
export function getEp02Scene(
  data: Ep02DataSchema,
  sceneId: Ep02SceneId
): Ep02SceneConfig | undefined {
  return data.scenes.find((s) => s.id === sceneId);
}
