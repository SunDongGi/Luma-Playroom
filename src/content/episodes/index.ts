// 에피소드 데이터 레지스트리
// 추후 2~7화(ep02.ts ~ ep07.ts)는 데이터 파일만 추가해 이 배열에 등록하면 엔진 수정 없이 자동 확장된다.

import { EPISODE_01 } from './ep01';
import { EpisodeDefinition } from './types';

export * from './types';

export const EPISODES: readonly EpisodeDefinition[] = [EPISODE_01];

export function getEpisodeById(episodeId: string): EpisodeDefinition {
  return EPISODES.find((ep) => ep.id === episodeId) ?? EPISODES[0];
}

export function getNextEpisodeDefinition(completedIds: string[]): EpisodeDefinition {
  const uncompleted = EPISODES.find((ep) => !completedIds.includes(ep.id));
  return uncompleted ?? EPISODES[EPISODES.length - 1];
}
