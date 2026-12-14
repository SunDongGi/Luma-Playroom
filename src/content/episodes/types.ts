// v3 데이터 기반 에피소드 타입 정의
// 2화 이후는 이 타입을 따르는 데이터 파일(ep02.ts ~ ep07.ts)과 에셋만 추가하면 코드 수정 없이 확장된다.

/** v3 6단계 에피소드 상태 머신 단계 */
export type EpisodeStep =
  | 'intro'          // 1. 도입
  | 'color_hunt'     // 2. 색 찾기
  | 'wake_coloring'  // 3. 색칠로 깨우기 (몸 → 구름 귀 → 장식)
  | 'play_wish'      // 4. 함께 놀기
  | 'build_house'    // 5. 마을 집 짓기
  | 'bedtime_ending'; // 6. 잠자리 엔딩

export const EPISODE_STEPS: readonly EpisodeStep[] = [
  'intro',
  'color_hunt',
  'wake_coloring',
  'play_wish',
  'build_house',
  'bedtime_ending',
] as const;

/** Today Story 3라운드 번호 */
export type EpisodeRoundId = 1 | 2 | 3;

/** 에피소드 확장(에피소드 2 대비)용 라운드 데이터 정의: 순서·놀이 종류·음성·배경·힌트 시간 분리 */
export interface EpisodeRoundConfig {
  roundId: EpisodeRoundId;
  steps: EpisodeStep[];
  playKinds: string[];
  voiceLineIds: string[];
  backgroundTheme: string;
  /** 무입력 시각 힌트 대기 시간(초) — 임시값, 데이터로 분리 */
  hintVisualSec: number;
}

/** 내레이션 및 구름 요정·루마 대사 표준 구조 */
export interface NarrationLine {
  id: string;
  speaker: 'narrator' | 'fairy' | 'luma';
  text: string;
  /** 실제 성우 녹음 파일 경로 (추후 파일만 넣으면 SpeechSynthesis 대신 즉시 재생) */
  audioUrl?: string;
}

/** 단계별 진입·10초 힌트·완료 대사 묶음 */
export interface StepScriptBundle {
  enter: NarrationLine;
  enterFollowUp?: NarrationLine;
  hint: NarrationLine;
  complete: NarrationLine;
  extraLine?: NarrationLine;
}

/** 2단계(색 찾기) 숨은 구역 정의 (구름 언덕, 꽃밭, 호수) */
export interface ColorHuntSpot {
  id: 'cloud' | 'flower' | 'lake' | string;
  x: number; // %
  y: number; // %
  shape: 'cloud' | 'flower' | 'lake';
}

/** 3단계(색칠로 깨우기) 파츠 순서 정의: 반드시 몸 → 구름 귀 → 장식 (날개 파츠 금지) */
export interface WakeColoringPartStep {
  order: 1 | 2 | 3;
  partKey: 'body' | 'ears' | 'decor';
  /** 한 번에 하이라이트되는 SVG 영역 ID 목록 */
  regionIds: string[];
  /** 기본 추천 파스텔 채우기 색상 */
  defaultFillHex: string;
  promptLine: NarrationLine;
  hintLine: NarrationLine;
}

export type HouseRoofStyle = 'dome' | 'pointed' | 'scallop';
export type HouseDoorStyle = 'arch' | 'round' | 'star';

export interface HouseRoofOption {
  id: HouseRoofStyle;
  color: string;
  accentColor: string;
}

export interface HouseDoorOption {
  id: HouseDoorStyle;
  color: string;
}

/** 단일 에피소드 메타데이터 및 6단계 데이터 정의 */
export interface EpisodeDefinition {
  id: string;
  episodeNumber: number;
  /** 내부 관리 및 부모 설정용 제목 (플레이 화면 노출 금지) */
  title: string;
  /** 7색 구름 요정 인덱스 (0~6) */
  fairyColorIndex: number;
  /** 매직 색칠북 도안 ID */
  coloringTemplateId: string;
  /** 에피소드 대표 파스텔 색상 */
  themeColor: string;
  /** 분홍/대표 계열 보너스 반짝이 색상 목록 */
  themeBoostColors: string[];
  /** 무료 체험 포함 여부 */
  isFree: boolean;
  /** 6단계별 내레이션·요정 대본 */
  scripts: Record<EpisodeStep, StepScriptBundle>;
  /** 2단계: 색 찾기 스팟 */
  colorHunt: {
    targetColorHex: string;
    spots: ColorHuntSpot[];
  };
  /** 3단계: 색칠로 깨우기 3단계 파츠 순서 (몸 → 구름 귀 → 장식) */
  wakeColoringParts: [WakeColoringPartStep, WakeColoringPartStep, WakeColoringPartStep];
  /** 4단계: 함께 놀기 소원 미니 상호작용 */
  wishPlay: {
    wishKind: 'water_flowers' | 'star_chime' | 'bubble_dance';
    targetTaps: number;
  };
  /** 5단계: 마을 집 짓기 옵션 (지붕 3종 + 문 3종) */
  houseBuild: {
    wallColor: string;
    roofOptions: HouseRoofOption[];
    doorOptions: HouseDoorOption[];
    restoredZoneColor: string;
  };
  /** 6단계: 다음 화 예고 요정 색상 */
  nextEpisodeTeaserColor: string;
  /** 완료 시 지급되는 별 개수 */
  starReward: number;
}
