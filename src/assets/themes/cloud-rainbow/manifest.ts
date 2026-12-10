// 구름 무지개 테마(cloud-rainbow) 통합 에셋 매니페스트 및 조회 매니저

import { COLORING_ASSETS } from './coloringAssets';
import { PUZZLE_ASSETS } from './puzzleAssets';
import { STICKER_ASSETS } from './stickerAssets';
import { AssetCategory, ThemeAssetManifestItem } from './types';

/** 7명의 구름 요정을 구분하는 머리 위 무지개 조각 7색 파스텔 팔레트 */
export const FAIRY_RAINBOW_PALETTE = [
  '#FF9BB8', // 0: 빨강(로즈 핑크) 요정
  '#FFB399', // 1: 주황(피치 코랄) 요정
  '#FFE282', // 2: 노랑(버터 옐로) 요정
  '#A3E0B5', // 3: 초록(파스텔 민트) 요정
  '#96D6F5', // 4: 파랑(하늘 블루) 요정
  '#B6BEFA', // 5: 남색(페리윙클) 요정
  '#D5B5F7', // 6: 보라(라벤더) 요정
] as const;

/** 테마 전체 에셋 매니페스트 */
export const CLOUD_RAINBOW_MANIFEST: ThemeAssetManifestItem[] = [
  ...COLORING_ASSETS,
  ...PUZZLE_ASSETS,
  ...STICKER_ASSETS,
];

/** 카테고리별 에셋 목록 조회 */
export function getAssetsByCategory(category: AssetCategory): ThemeAssetManifestItem[] {
  return CLOUD_RAINBOW_MANIFEST.filter((item) => item.category === category);
}

/** 카테고리와 ID로 단일 에셋 조회 */
export function getAssetById(
  category: AssetCategory,
  id: string
): ThemeAssetManifestItem | undefined {
  return CLOUD_RAINBOW_MANIFEST.find((item) => item.category === category && item.id === id);
}

/** 7색 인덱스(0~6)에 해당하는 구름 요정 색칠 도안 조회 */
export function getColoringAssetByFairyIndex(fairyColorIndex: number): ThemeAssetManifestItem {
  return (
    COLORING_ASSETS.find((item) => item.fairyColorIndex === fairyColorIndex) ?? COLORING_ASSETS[0]
  );
}

/** 색칠 도안 ID로부터 7색 요정 슬롯 인덱스(0~6) 조회 */
export function getFairyIndexByTemplateId(templateId: string): number {
  const found = COLORING_ASSETS.find((item) => item.id === templateId);
  return found && found.fairyColorIndex >= 0 ? found.fairyColorIndex : 0;
}
