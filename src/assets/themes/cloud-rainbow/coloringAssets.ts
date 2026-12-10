// 파츠 분리형 7색 구름 요정 색칠 도안 매니페스트 (빨·주·노·초·파·남·보 7명)
// 모든 도안은 공용 '살아나기' 애니메이션이 자동 적용되도록 표준 파츠 그룹 ID
// (part-body, part-head, part-ear-l, part-ear-r, part-rainbow-crest, part-tail, part-eyes)를 준수한다.

import { SvgDetailElement, SvgPartDef, ThemeAssetManifestItem } from './types';

const INK = '#5B4558';

/** 구름 요정 공용 순한 표정 디테일 (눈은 part-eyes, 볼터치·미소는 part-head, 별가루 점은 part-tail) */
function createCloudFairyDetails(tailSparkleColor: string, eyeRy = 16): SvgDetailElement[] {
  return [
    { groupId: 'part-eyes', shapeType: 'ellipse', cx: 266, cy: 206, rx: 14, ry: eyeRy, fill: INK },
    { groupId: 'part-eyes', shapeType: 'circle', cx: 271, cy: 200, r: 5, fill: '#FFFFFF' },
    { groupId: 'part-eyes', shapeType: 'circle', cx: 262, cy: 212, r: 2.6, fill: '#FFFFFF' },
    { groupId: 'part-eyes', shapeType: 'ellipse', cx: 334, cy: 206, rx: 14, ry: eyeRy, fill: INK },
    { groupId: 'part-eyes', shapeType: 'circle', cx: 329, cy: 200, r: 5, fill: '#FFFFFF' },
    { groupId: 'part-eyes', shapeType: 'circle', cx: 338, cy: 212, r: 2.6, fill: '#FFFFFF' },
    { groupId: 'part-head', shapeType: 'ellipse', cx: 242, cy: 224, rx: 13, ry: 8, fill: '#FFA8C2', opacity: 0.72 },
    { groupId: 'part-head', shapeType: 'ellipse', cx: 358, cy: 224, rx: 13, ry: 8, fill: '#FFA8C2', opacity: 0.72 },
    {
      groupId: 'part-head',
      shapeType: 'path',
      d: 'M289 228 C294 237 306 237 311 228',
      fill: 'none',
      stroke: INK,
      strokeWidth: 5.5,
      strokeLinecap: 'round',
    },
    { groupId: 'part-tail', shapeType: 'circle', cx: 438, cy: 278, r: 4.5, fill: '#FFE282' },
    { groupId: 'part-tail', shapeType: 'circle', cx: 488, cy: 336, r: 4, fill: tailSparkleColor },
  ];
}

interface FairyVariantSpec {
  id: string;
  title: string;
  fairyColorIndex: number;
  isPremium: boolean;
  crestColor: string;
  crestAccent: string;
  earTint: string;
  bangsTint: string;
  bodyTint: string;
  tailTint: string;
  earStyle: 'round' | 'perky' | 'droopy';
  bellyCharm: 'star' | 'cloud' | 'drop';
  eyeRy?: number;
}

function buildCloudFairyAsset(spec: FairyVariantSpec): ThemeAssetManifestItem {
  const earPaths: Record<FairyVariantSpec['earStyle'], { l: string; r: string }> = {
    round: {
      l: 'M218 176 C174 158 140 178 144 212 C134 236 156 266 188 258 C206 254 218 240 226 224 Z',
      r: 'M382 176 C426 158 460 178 456 212 C466 236 444 266 412 258 C394 254 382 240 374 224 Z',
    },
    perky: {
      l: 'M220 172 C176 132 134 150 144 188 C132 212 154 244 186 238 C204 234 218 224 226 210 Z',
      r: 'M380 172 C424 132 466 150 456 188 C468 212 446 244 414 238 C396 234 382 224 374 210 Z',
    },
    droopy: {
      l: 'M216 178 C168 172 138 202 146 238 C142 266 168 290 198 278 C214 270 222 252 226 232 Z',
      r: 'M384 178 C432 172 462 202 454 238 C458 266 432 290 402 278 C386 270 378 252 374 232 Z',
    },
  };

  const bellyCharmPart: SvgPartDef =
    spec.bellyCharm === 'cloud'
      ? {
          id: 'bellyCharm',
          groupId: 'part-body',
          shapeType: 'path',
          d: 'M272 344 C258 344 252 334 256 324 C260 314 272 310 282 314 C290 302 310 302 318 314 C328 310 340 314 344 324 C348 334 342 344 328 344 Z',
        }
      : spec.bellyCharm === 'drop'
      ? {
          id: 'bellyCharm',
          groupId: 'part-body',
          shapeType: 'path',
          d: 'M300 302 C314 316 320 328 320 338 C320 350 311 358 300 358 C289 358 280 350 280 338 C280 328 286 316 300 302 Z',
        }
      : {
          id: 'bellyCharm',
          groupId: 'part-body',
          shapeType: 'path',
          d: 'M300 302 L306 316 L321 318 L310 328 L313 342 L300 335 L287 342 L290 328 L279 318 L294 316 Z',
        };

  return {
    id: spec.id,
    title: spec.title,
    category: 'coloring',
    fairyColorIndex: spec.fairyColorIndex,
    isPremium: spec.isPremium,
    parts: [
      {
        id: 'tail',
        groupId: 'part-tail',
        shapeType: 'path',
        d: 'M370 304 C410 290 452 302 464 330 C474 356 446 378 414 372 C394 368 378 356 368 340 Z',
      },
      {
        id: 'tailStar',
        groupId: 'part-tail',
        shapeType: 'path',
        d: 'M468 272 L474 285 L488 287 L477 296 L480 310 L468 303 L456 310 L459 296 L448 287 L462 285 Z',
      },
      {
        id: 'earLeft',
        groupId: 'part-ear-l',
        shapeType: 'path',
        d: earPaths[spec.earStyle].l,
      },
      {
        id: 'earRight',
        groupId: 'part-ear-r',
        shapeType: 'path',
        d: earPaths[spec.earStyle].r,
      },
      {
        id: 'body',
        groupId: 'part-body',
        shapeType: 'path',
        d: 'M222 288 C204 300 206 330 226 342 C220 368 246 390 276 382 C290 392 310 392 324 382 C354 390 380 368 374 342 C394 330 396 300 378 288 C364 264 336 254 300 254 C264 254 236 264 222 288 Z',
      },
      bellyCharmPart,
      {
        id: 'head',
        groupId: 'part-head',
        shapeType: 'path',
        d: 'M210 196 C206 146 244 114 300 114 C356 114 394 146 390 196 C386 246 352 274 300 274 C248 274 214 246 210 196 Z',
      },
      {
        id: 'cloudBangs',
        groupId: 'part-head',
        shapeType: 'path',
        d: 'M214 176 C216 130 252 106 300 106 C348 106 384 130 386 176 C370 162 350 156 334 166 C318 152 282 152 266 166 C250 156 230 162 214 176 Z',
      },
      {
        id: 'crestOuter',
        groupId: 'part-rainbow-crest',
        shapeType: 'path',
        d: 'M248 114 A52 52 0 0 1 352 114 L334 114 A34 34 0 0 0 266 114 Z',
      },
      {
        id: 'crestInner',
        groupId: 'part-rainbow-crest',
        shapeType: 'path',
        d: 'M266 114 A34 34 0 0 1 334 114 Z',
      },
    ],
    svgData: {
      viewBox: '0 0 600 460',
      outlineWidth: 7,
      details: createCloudFairyDetails(spec.crestColor, spec.eyeRy),
      previewFills: {
        head: '#FFFDFD',
        cloudBangs: spec.bangsTint,
        body: spec.bodyTint,
        bellyCharm: spec.crestAccent,
        earLeft: spec.earTint,
        earRight: spec.earTint,
        tail: spec.tailTint,
        tailStar: '#FFE282',
        crestOuter: spec.crestColor,
        crestInner: spec.crestAccent,
      },
    },
  };
}

export const COLORING_ASSETS: ThemeAssetManifestItem[] = [
  // 0: 빨강 무지개 조각 구름 요정 (무료)
  buildCloudFairyAsset({
    id: 'cloud-fairy-red',
    title: '빨강 구름 요정',
    fairyColorIndex: 0,
    isPremium: false,
    crestColor: '#FF9BB8',
    crestAccent: '#FFE282',
    earTint: '#FFE8F0',
    bangsTint: '#FDE8F3',
    bodyTint: '#FFF7FB',
    tailTint: '#F7E4F5',
    earStyle: 'round',
    bellyCharm: 'star',
  }),
  // 1: 주황 무지개 조각 구름 요정 (무료)
  buildCloudFairyAsset({
    id: 'cloud-fairy-orange',
    title: '주황 구름 요정',
    fairyColorIndex: 1,
    isPremium: false,
    crestColor: '#FFB399',
    crestAccent: '#FFE282',
    earTint: '#FFEDE4',
    bangsTint: '#FFF0E6',
    bodyTint: '#FFF9F5',
    tailTint: '#FFE9DC',
    earStyle: 'perky',
    bellyCharm: 'cloud',
    eyeRy: 15,
  }),
  // 2: 노랑 무지개 조각 구름 요정 (구독)
  buildCloudFairyAsset({
    id: 'cloud-fairy-yellow',
    title: '노랑 구름 요정',
    fairyColorIndex: 2,
    isPremium: true,
    crestColor: '#FFE282',
    crestAccent: '#FFB399',
    earTint: '#FFF4CC',
    bangsTint: '#FFF6D6',
    bodyTint: '#FFFDF2',
    tailTint: '#FFF0C2',
    earStyle: 'perky',
    bellyCharm: 'star',
  }),
  // 3: 초록 무지개 조각 구름 요정 (구독)
  buildCloudFairyAsset({
    id: 'cloud-fairy-green',
    title: '초록 구름 요정',
    fairyColorIndex: 3,
    isPremium: true,
    crestColor: '#A3E0B5',
    crestAccent: '#FFE282',
    earTint: '#E4F7EA',
    bangsTint: '#EAF9EE',
    bodyTint: '#F5FCF7',
    tailTint: '#DFF5E6',
    earStyle: 'round',
    bellyCharm: 'cloud',
  }),
  // 4: 파랑 무지개 조각 구름 요정 (구독)
  buildCloudFairyAsset({
    id: 'cloud-fairy-blue',
    title: '파랑 구름 요정',
    fairyColorIndex: 4,
    isPremium: true,
    crestColor: '#96D6F5',
    crestAccent: '#B6BEFA',
    earTint: '#E2F3FF',
    bangsTint: '#E8F6FF',
    bodyTint: '#F4FAFF',
    tailTint: '#E5EBFF',
    earStyle: 'droopy',
    bellyCharm: 'drop',
  }),
  // 5: 남색 무지개 조각 구름 요정 (구독)
  buildCloudFairyAsset({
    id: 'cloud-fairy-indigo',
    title: '남색 구름 요정',
    fairyColorIndex: 5,
    isPremium: true,
    crestColor: '#B6BEFA',
    crestAccent: '#96D6F5',
    earTint: '#EAEBFF',
    bangsTint: '#EEF0FF',
    bodyTint: '#F7F8FF',
    tailTint: '#E5E7FF',
    earStyle: 'droopy',
    bellyCharm: 'star',
  }),
  // 6: 보라 무지개 조각 구름 요정 (구독)
  buildCloudFairyAsset({
    id: 'cloud-fairy-violet',
    title: '보라 구름 요정',
    fairyColorIndex: 6,
    isPremium: true,
    crestColor: '#D5B5F7',
    crestAccent: '#FF9BB8',
    earTint: '#F2E7FF',
    bangsTint: '#F5ECFF',
    bodyTint: '#FAF5FF',
    tailTint: '#EFE2FC',
    earStyle: 'round',
    bellyCharm: 'drop',
  }),
];
