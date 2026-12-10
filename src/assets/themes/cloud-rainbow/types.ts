// 구름 무지개 테마(cloud-rainbow) 에셋 매니페스트 및 작품 직렬화 타입 정의
// 추후 디자이너가 제작한 고품질 SVG로 교체할 때 게임 로직 수정 없이 동작하도록 구조를 표준화한다.

export type AssetCategory = 'coloring' | 'puzzle' | 'sticker';

/** 공용 캐릭터형 '살아나기' 애니메이션에서 사용하는 표준 파츠 그룹 ID */
export type StandardPartGroupId =
  | 'part-body'
  | 'part-head'
  | 'part-ear-l'
  | 'part-ear-r'
  | 'part-rainbow-crest'
  | 'part-tail'
  | 'part-eyes'
  | 'part-bg'
  | string;

/**
 * 색칠·퍼즐·스티커의 각 개별 채우기 영역(파츠) 정의
 * 모든 영역은 고유 id와 대응하는 <clipPath>를 가지며,
 * 애니메이션 단위인 groupId(<g id="part-...">) 아래에 묶여 렌더링된다.
 */
export interface SvgPartDef {
  /** 영역 고유 식별자 (예: 'body', 'head', 'earLeft', 'crest1') — <clipPath> 및 채우기 키로 사용 */
  id: string;
  /** 소속 SVG 파츠 그룹 ID (예: 'part-body', 'part-head', 'part-ear-l', 'part-ear-r', 'part-rainbow-crest', 'part-tail') */
  groupId: StandardPartGroupId;
  /** 기본 채우기 색상 (퍼즐 컬러 모드·썸네일·스티커에서 사용) */
  defaultFill?: string;
  /** SVG 도형 타입 */
  shapeType: 'path' | 'circle' | 'ellipse' | 'rect';
  /** path 도형의 d 속성 */
  d?: string;
  /** circle / ellipse 중심 좌표 및 반지름 */
  cx?: number;
  cy?: number;
  r?: number;
  rx?: number;
  ry?: number;
  /** rect 좌표 및 크기 */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  /** 선택적 SVG transform 속성 */
  transform?: string;
}

/**
 * 파츠 위에 올라가는 눈·볼터치·미소 등 표정/장식 디테일 요소
 * groupId를 지정하면 해당 파츠(<g id="part-eyes"> 등)와 함께 살아 움직인다.
 */
export interface SvgDetailElement {
  /** 소속 파츠 그룹 ID (예: 'part-eyes', 'part-head', 'part-tail') */
  groupId?: StandardPartGroupId;
  shapeType: 'path' | 'circle' | 'ellipse' | 'rect';
  d?: string;
  cx?: number;
  cy?: number;
  r?: number;
  rx?: number;
  ry?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeLinecap?: 'round' | 'butt' | 'square';
  strokeLinejoin?: 'round' | 'bevel' | 'miter';
  opacity?: number;
  transform?: string;
}

/**
 * SVG 렌더링 데이터
 */
export interface AssetSvgData {
  viewBox: string;
  /** 외곽선 두께 (기본값: 7) */
  outlineWidth?: number;
  /** 표정·눈·볼터치 등 색칠되지 않는 상단 디테일 요소 */
  details?: SvgDetailElement[];
  /** 썸네일 미리보기용 파츠별 파스텔 색상 맵 */
  previewFills?: Record<string, string>;
  /** 추후 외부 고품질 SVG 원본 마크업을 직접 주입할 때 사용하는 확장 슬롯 */
  rawSvg?: string;
}

/**
 * 구름 무지개 테마 매니페스트 항목 표준 타입
 */
export interface ThemeAssetManifestItem {
  id: string;
  /** 내부 관리 및 접근성(aria-label) 전용 이름 (플레이 화면 UI에는 노출하지 않음) */
  title: string;
  category: AssetCategory;
  /** 7색 구름 요정 구분 인덱스 (0: 빨강, 2: 노랑, 4: 파랑 등, 해당 없으면 -1) */
  fairyColorIndex: number;
  /** 구독 전용 프리미엄 여부 */
  isPremium: boolean;
  /** 채우기 영역 정의 목록 (뒤→앞 그리기 순서) */
  parts: SvgPartDef[];
  /** SVG 뷰박스·디테일·확장 원본 데이터 */
  svgData: AssetSvgData;
}

/** 벡터 브러시 도구 종류 */
export type BrushToolKind = 'crayon' | 'rainbow' | 'sparkle';

/** SVG viewBox 좌표계의 단일 점 */
export interface VectorPoint {
  x: number;
  y: number;
}

/** 반짝이·무지개 브러시 획 위에 저장되는 별가루 스탬프 */
export interface VectorSparkleStamp {
  x: number;
  y: number;
  size: number;
  color: string;
}

/**
 * 특정 SVG 영역의 <clipPath> 안에 저장되는 벡터 브러시 획
 * 직렬화 가능한 순수 JSON 구조로 localStorage에 저장된다.
 */
export interface VectorBrushStroke {
  id: string;
  regionId: string;
  tool: BrushToolKind;
  color: string;
  rainbowStartHue?: number;
  strokeWidth: number;
  points: VectorPoint[];
  sparkles?: VectorSparkleStamp[];
}

/**
 * 아이가 색칠한 작품 전체 직렬화 상태
 * 각 영역의 단색 채우기 값(fills)과 브러시 획 배열(strokesByRegion)을 함께 보존해
 * '살아나기' 애니메이션과 마을 배치 시 그대로 재현한다.
 */
export interface ColoredArtworkData {
  version: 2;
  artworkId: string;
  templateId: string;
  fills: Record<string, string>;
  strokesByRegion: Record<string, VectorBrushStroke[]>;
  updatedAt: number;
}
