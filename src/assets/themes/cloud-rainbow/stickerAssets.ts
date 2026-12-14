// 마을 꾸미기 스티커 매니페스트
// 캐릭터 스티커(구름 요정, 아기 유니콘, 무지개 구름)와 일반 소품 스티커(왕관, 하트, 별, 나비, 별봉, 꽃)로 구성한다.
// 하트는 규칙에 따라 마을 꾸미기용 일반 소품 스티커 1종으로만 제한한다.

import { PUZZLE_ASSETS } from './puzzleAssets';
import { ThemeAssetManifestItem } from './types';

const INK = '#5B4558';

const characterStickers: ThemeAssetManifestItem[] = PUZZLE_ASSETS.map((item) => ({
  ...item,
  id: `sticker-${item.id}`,
  category: 'sticker',
  isPremium: true,
}));

const propStickers: ThemeAssetManifestItem[] = [
  {
    id: 'sticker-crown',
    title: '반짝 왕관',
    category: 'sticker',
    fairyColorIndex: -1,
    isPremium: true,
    parts: [
      {
        id: 'crown',
        groupId: 'part-crown',
        shapeType: 'path',
        d: 'M14 58 L8 24 L27 38 L40 16 L53 38 L72 24 L66 58 Z',
        defaultFill: '#FFE282',
      },
    ],
    svgData: {
      viewBox: '0 0 80 80',
      outlineWidth: 4.5,
      details: [
        { shapeType: 'circle', cx: 40, cy: 44, r: 6, fill: '#FF9BB8', stroke: INK, strokeWidth: 2.8 },
        { shapeType: 'circle', cx: 24, cy: 46, r: 4, fill: '#96D6F5' },
        { shapeType: 'circle', cx: 56, cy: 46, r: 4, fill: '#D5B5F7' },
      ],
    },
  },
  // 마을 꾸미기용 일반 소품 스티커로 제한된 하트 소품
  {
    id: 'sticker-heart',
    title: '하트 소품',
    category: 'sticker',
    fairyColorIndex: -1,
    isPremium: true,
    parts: [
      {
        id: 'heart',
        groupId: 'part-prop-heart',
        shapeType: 'path',
        d: 'M40 66 C40 66 12 48 12 29 C12 19 20 13 28.5 13 C33.5 13 37.5 16 40 20 C42.5 16 46.5 13 51.5 13 C60 13 68 19 68 29 C68 48 40 66 40 66 Z',
        defaultFill: '#FF9BB8',
      },
    ],
    svgData: {
      viewBox: '0 0 80 80',
      outlineWidth: 4.5,
      details: [
        {
          shapeType: 'ellipse',
          cx: 26,
          cy: 25,
          rx: 5,
          ry: 3,
          transform: 'rotate(-30 26 25)',
          fill: '#FFFFFF',
          opacity: 0.7,
        },
      ],
    },
  },
  {
    id: 'sticker-star',
    title: '웃는 별',
    category: 'sticker',
    fairyColorIndex: -1,
    isPremium: true,
    parts: [
      {
        id: 'star',
        groupId: 'part-prop-star',
        shapeType: 'path',
        d: 'M40 10 L49 29 L70 32 L54.5 46.5 L58.5 67 L40 57 L21.5 67 L25.5 46.5 L10 32 L31 29 Z',
        defaultFill: '#FFE282',
      },
    ],
    svgData: {
      viewBox: '0 0 80 80',
      outlineWidth: 4.5,
      details: [
        { shapeType: 'circle', cx: 34, cy: 39, r: 3, fill: INK },
        { shapeType: 'circle', cx: 46, cy: 39, r: 3, fill: INK },
        {
          shapeType: 'path',
          d: 'M36 46 C38 49 42 49 44 46',
          fill: 'none',
          stroke: INK,
          strokeWidth: 3,
          strokeLinecap: 'round',
        },
      ],
    },
  },
  {
    id: 'sticker-butterfly',
    title: '파스텔 나비',
    category: 'sticker',
    fairyColorIndex: -1,
    isPremium: true,
    parts: [
      {
        id: 'wingTopL',
        groupId: 'part-wing-tl',
        shapeType: 'ellipse',
        cx: 24,
        cy: 33,
        rx: 17,
        ry: 13,
        transform: 'rotate(-20 24 33)',
        defaultFill: '#D5B5F7',
      },
      {
        id: 'wingTopR',
        groupId: 'part-wing-tr',
        shapeType: 'ellipse',
        cx: 56,
        cy: 33,
        rx: 17,
        ry: 13,
        transform: 'rotate(20 56 33)',
        defaultFill: '#D5B5F7',
      },
      {
        id: 'wingBotL',
        groupId: 'part-wing-bl',
        shapeType: 'ellipse',
        cx: 28,
        cy: 51,
        rx: 12,
        ry: 10,
        transform: 'rotate(15 28 51)',
        defaultFill: '#FFA8C6',
      },
      {
        id: 'wingBotR',
        groupId: 'part-wing-br',
        shapeType: 'ellipse',
        cx: 52,
        cy: 51,
        rx: 12,
        ry: 10,
        transform: 'rotate(-15 52 51)',
        defaultFill: '#FFA8C6',
      },
      {
        id: 'body',
        groupId: 'part-body',
        shapeType: 'rect',
        x: 37,
        y: 24,
        width: 6,
        height: 36,
        rx: 3,
        defaultFill: INK,
      },
    ],
    svgData: {
      viewBox: '0 0 80 80',
      outlineWidth: 4,
    },
  },
  {
    id: 'sticker-wand',
    title: '별가루 지팡이',
    category: 'sticker',
    fairyColorIndex: -1,
    isPremium: true,
    parts: [
      {
        id: 'stick',
        groupId: 'part-wand-stick',
        shapeType: 'path',
        d: 'M15 62 L42 35 L49 42 L22 69 Z',
        defaultFill: '#D5B5F7',
      },
      {
        id: 'starTip',
        groupId: 'part-wand-star',
        shapeType: 'path',
        d: 'M52 10 L57 23 L71 25 L60 34 L63 48 L52 41 L41 48 L44 34 L33 25 L47 23 Z',
        defaultFill: '#FFE282',
      },
    ],
    svgData: {
      viewBox: '0 0 80 80',
      outlineWidth: 4,
    },
  },
  {
    id: 'sticker-flower',
    title: '파스텔 꽃',
    category: 'sticker',
    fairyColorIndex: -1,
    isPremium: true,
    parts: [
      { id: 'petal1', groupId: 'part-petal-1', shapeType: 'circle', cx: 40, cy: 22, r: 13, defaultFill: '#FFA8C6' },
      { id: 'petal2', groupId: 'part-petal-2', shapeType: 'circle', cx: 57, cy: 34, r: 13, defaultFill: '#FFA8C6' },
      { id: 'petal3', groupId: 'part-petal-3', shapeType: 'circle', cx: 51, cy: 54, r: 13, defaultFill: '#FFA8C6' },
      { id: 'petal4', groupId: 'part-petal-4', shapeType: 'circle', cx: 29, cy: 54, r: 13, defaultFill: '#FFA8C6' },
      { id: 'petal5', groupId: 'part-petal-5', shapeType: 'circle', cx: 23, cy: 34, r: 13, defaultFill: '#FFA8C6' },
      { id: 'center', groupId: 'part-flower-center', shapeType: 'circle', cx: 40, cy: 40, r: 11, defaultFill: '#FFE282' },
    ],
    svgData: {
      viewBox: '0 0 80 80',
      outlineWidth: 3.8,
    },
  },
];

export const STICKER_ASSETS: ThemeAssetManifestItem[] = [
  ...characterStickers,
  ...propStickers,
];
