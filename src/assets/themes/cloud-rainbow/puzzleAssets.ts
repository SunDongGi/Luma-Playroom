// 그림자 퍼즐 조각 매니페스트 (구름 요정, 아기 유니콘, 무지개 구름)
// 하트 날개·하트 요정 요소를 제거하고 오리지널 구름 요정(Cloud Fairy) 시그니처로 통일한다.

import { ThemeAssetManifestItem } from './types';

const INK = '#5B4558';

export const PUZZLE_ASSETS: ThemeAssetManifestItem[] = [
  // 1. 오리지널 아기 유니콘 퍼즐 조각
  {
    id: 'baby-unicorn',
    title: '아기 유니콘',
    category: 'puzzle',
    fairyColorIndex: 4,
    isPremium: false,
    parts: [
      {
        id: 'horn',
        groupId: 'part-horn',
        shapeType: 'path',
        d: 'M150 48 L186 16 L170 60 Z',
        defaultFill: '#FFE28A',
      },
      {
        id: 'ear',
        groupId: 'part-ear-l',
        shapeType: 'path',
        d: 'M124 54 C118 32 138 30 146 48 Z',
        defaultFill: '#FFD3E4',
      },
      {
        id: 'tail',
        groupId: 'part-tail',
        shapeType: 'path',
        d: 'M58 134 C24 128 16 158 28 182 C38 200 58 190 62 170 Z',
        defaultFill: '#D5B8FA',
      },
      {
        id: 'mane',
        groupId: 'part-mane',
        shapeType: 'path',
        d: 'M124 64 C98 56 86 78 102 96 C82 102 84 128 106 132 Z',
        defaultFill: '#FFA8C6',
      },
      {
        id: 'leg1',
        groupId: 'part-leg-1',
        shapeType: 'rect',
        x: 66,
        y: 158,
        width: 22,
        height: 44,
        rx: 11,
        defaultFill: '#FFF7FB',
      },
      {
        id: 'leg2',
        groupId: 'part-leg-2',
        shapeType: 'rect',
        x: 102,
        y: 160,
        width: 22,
        height: 42,
        rx: 11,
        defaultFill: '#FFF7FB',
      },
      {
        id: 'leg3',
        groupId: 'part-leg-3',
        shapeType: 'rect',
        x: 144,
        y: 158,
        width: 22,
        height: 44,
        rx: 11,
        defaultFill: '#FFF7FB',
      },
      {
        id: 'hoof1',
        groupId: 'part-hoof-1',
        shapeType: 'rect',
        x: 66,
        y: 186,
        width: 22,
        height: 16,
        rx: 8,
        defaultFill: '#D5B8FA',
      },
      {
        id: 'hoof2',
        groupId: 'part-hoof-2',
        shapeType: 'rect',
        x: 102,
        y: 186,
        width: 22,
        height: 16,
        rx: 8,
        defaultFill: '#D5B8FA',
      },
      {
        id: 'hoof3',
        groupId: 'part-hoof-3',
        shapeType: 'rect',
        x: 144,
        y: 186,
        width: 22,
        height: 16,
        rx: 8,
        defaultFill: '#D5B8FA',
      },
      {
        id: 'body',
        groupId: 'part-body',
        shapeType: 'path',
        d: 'M56 142 C54 114 80 104 114 108 C124 86 130 62 146 50 C166 40 194 48 204 72 C214 94 206 112 186 116 C172 118 164 114 162 118 C178 130 190 146 186 168 C182 188 154 190 118 190 C80 190 58 176 56 142 Z',
        defaultFill: '#FFFDFD',
      },
      {
        id: 'maneStar',
        groupId: 'part-mane-star',
        shapeType: 'path',
        d: 'M110 72 L114 82 L124 83 L116 90 L118 100 L110 95 L102 100 L104 90 L96 83 L106 82 Z',
        defaultFill: '#FFE28A',
      },
      {
        id: 'hipStar',
        groupId: 'part-hip-star',
        shapeType: 'path',
        d: 'M90 134 L95 145 L107 146 L98 154 L100 166 L90 160 L80 166 L82 154 L73 146 L85 145 Z',
        defaultFill: '#FFE28A',
      },
    ],
    svgData: {
      viewBox: '0 0 240 230',
      outlineWidth: 5.5,
      details: [
        { shapeType: 'ellipse', cx: 166, cy: 78, rx: 8, ry: 9.5, fill: INK },
        { shapeType: 'circle', cx: 169, cy: 74, r: 3, fill: '#FFFFFF' },
        { shapeType: 'circle', cx: 163, cy: 82, r: 1.8, fill: '#FFFFFF' },
        { shapeType: 'ellipse', cx: 156, cy: 92, rx: 7.5, ry: 4.5, fill: '#FFA4C0', opacity: 0.75 },
        {
          shapeType: 'path',
          d: 'M182 99 C188 104 196 102 200 96',
          fill: 'none',
          stroke: INK,
          strokeWidth: 4.5,
          strokeLinecap: 'round',
        },
      ],
    },
  },

  // 2. 오리지널 구름 요정(Cloud Fairy) 퍼즐 조각
  // - 날개 대신 양옆 구름 귀, 몽글한 구름 몸체, 머리 위 작은 무지개 조각, 별가루 구름 꼬리
  {
    id: 'cloud-fairy',
    title: '구름 요정',
    category: 'puzzle',
    fairyColorIndex: 0,
    isPremium: false,
    parts: [
      // 별가루가 흩날리는 구름 꼬리
      {
        id: 'tail',
        groupId: 'part-tail',
        shapeType: 'path',
        d: 'M158 158 C182 148 206 156 212 174 C216 190 198 202 178 196 C166 192 158 184 154 174 Z',
        defaultFill: '#EAE0FC',
      },
      // 양옆의 구름 귀 (좌/우)
      {
        id: 'earLeft',
        groupId: 'part-ear-l',
        shapeType: 'path',
        d: 'M72 88 C44 76 24 90 28 112 C22 128 36 146 58 140 C68 136 74 128 78 118 Z',
        defaultFill: '#EAF5FF',
      },
      {
        id: 'earRight',
        groupId: 'part-ear-r',
        shapeType: 'path',
        d: 'M168 88 C196 76 216 90 212 112 C218 128 204 146 182 140 C172 136 166 128 162 118 Z',
        defaultFill: '#EAF5FF',
      },
      // 몽글한 구름 실루엣 몸체
      {
        id: 'body',
        groupId: 'part-body',
        shapeType: 'path',
        d: 'M78 148 C68 156 68 174 80 182 C78 198 94 210 112 204 C120 210 130 210 138 204 C156 210 172 198 170 182 C182 174 182 156 172 148 C162 134 146 128 120 128 C94 128 86 134 78 148 Z',
        defaultFill: '#FFF7FB',
      },
      // 몸체 중앙 작은 별 장식
      {
        id: 'bellyStar',
        groupId: 'part-belly-star',
        shapeType: 'path',
        d: 'M120 156 L124 165 L134 166 L127 173 L129 183 L120 178 L111 183 L113 173 L106 166 L116 165 Z',
        defaultFill: '#FFE282',
      },
      // 둥근 구름 요정 머리
      {
        id: 'head',
        groupId: 'part-head',
        shapeType: 'path',
        d: 'M68 100 C66 66 90 48 120 48 C150 48 174 66 172 100 C170 132 150 148 120 148 C90 148 70 132 68 100 Z',
        defaultFill: '#FFFDFD',
      },
      // 머리 위 작은 무지개 조각 (3겹)
      {
        id: 'rainbowCrestOuter',
        groupId: 'part-rainbow-crest',
        shapeType: 'path',
        d: 'M90 50 A30 30 0 0 1 150 50 L140 50 A20 20 0 0 0 100 50 Z',
        defaultFill: '#FF9BB8',
      },
      {
        id: 'rainbowCrestMid',
        groupId: 'part-rainbow-crest-mid',
        shapeType: 'path',
        d: 'M100 50 A20 20 0 0 1 140 50 L131 50 A11 11 0 0 0 109 50 Z',
        defaultFill: '#FFE282',
      },
      {
        id: 'rainbowCrestInner',
        groupId: 'part-rainbow-crest-inner',
        shapeType: 'path',
        d: 'M109 50 A11 11 0 0 1 131 50 Z',
        defaultFill: '#96D6F5',
      },
      // 꼬리 위 별가루 별
      {
        id: 'tailStar',
        groupId: 'part-tail-star',
        shapeType: 'path',
        d: 'M202 132 L206 140 L215 141 L208 147 L210 156 L202 151 L194 156 L196 147 L189 141 L198 140 Z',
        defaultFill: '#FFE282',
      },
    ],
    svgData: {
      viewBox: '0 0 240 230',
      outlineWidth: 5.5,
      details: [
        { shapeType: 'ellipse', cx: 100, cy: 104, rx: 8.5, ry: 10, fill: INK },
        { shapeType: 'circle', cx: 103, cy: 100, r: 3.2, fill: '#FFFFFF' },
        { shapeType: 'ellipse', cx: 140, cy: 104, rx: 8.5, ry: 10, fill: INK },
        { shapeType: 'circle', cx: 137, cy: 100, r: 3.2, fill: '#FFFFFF' },
        { shapeType: 'ellipse', cx: 86, cy: 115, rx: 7.5, ry: 4.5, fill: '#FFA4BF', opacity: 0.78 },
        { shapeType: 'ellipse', cx: 154, cy: 115, rx: 7.5, ry: 4.5, fill: '#FFA4BF', opacity: 0.78 },
        {
          shapeType: 'path',
          d: 'M113 117 C116 123 124 123 127 117',
          fill: 'none',
          stroke: INK,
          strokeWidth: 4.5,
          strokeLinecap: 'round',
        },
      ],
    },
  },

  // 3. 웃는 무지개 구름 퍼즐 조각
  {
    id: 'rainbow-cloud',
    title: '웃는 무지개 구름',
    category: 'puzzle',
    fairyColorIndex: 2,
    isPremium: false,
    parts: [
      {
        id: 'band1',
        groupId: 'part-rainbow-1',
        shapeType: 'path',
        d: 'M36 148 A84 84 0 0 1 204 148 L190 148 A70 70 0 0 0 50 148 Z',
        defaultFill: '#FFA3B8',
      },
      {
        id: 'band2',
        groupId: 'part-rainbow-2',
        shapeType: 'path',
        d: 'M50 148 A70 70 0 0 1 190 148 L176 148 A56 56 0 0 0 64 148 Z',
        defaultFill: '#FFE28A',
      },
      {
        id: 'band3',
        groupId: 'part-rainbow-3',
        shapeType: 'path',
        d: 'M64 148 A56 56 0 0 1 176 148 L162 148 A42 42 0 0 0 78 148 Z',
        defaultFill: '#AEE3BA',
      },
      {
        id: 'band4',
        groupId: 'part-rainbow-4',
        shapeType: 'path',
        d: 'M78 148 A42 42 0 0 1 162 148 L148 148 A28 28 0 0 0 92 148 Z',
        defaultFill: '#B6C9FA',
      },
      {
        id: 'cloudBody',
        groupId: 'part-body',
        shapeType: 'path',
        d: 'M44 198 C24 198 14 182 18 164 C22 148 38 138 56 142 C68 118 104 114 124 132 C146 116 180 124 188 146 C206 146 222 162 218 180 C214 192 200 198 186 198 Z',
        defaultFill: '#FFFDFD',
      },
      {
        id: 'cloudStar',
        groupId: 'part-star-charm',
        shapeType: 'path',
        d: 'M186 112 L190 121 L200 122 L193 129 L195 139 L186 134 L177 139 L179 129 L172 122 L182 121 Z',
        defaultFill: '#FFE282',
      },
    ],
    svgData: {
      viewBox: '0 0 240 230',
      outlineWidth: 5.5,
      details: [
        { shapeType: 'ellipse', cx: 94, cy: 164, rx: 6.5, ry: 7.5, fill: INK },
        { shapeType: 'circle', cx: 96, cy: 161, r: 2.2, fill: '#FFFFFF' },
        { shapeType: 'ellipse', cx: 146, cy: 164, rx: 6.5, ry: 7.5, fill: INK },
        { shapeType: 'circle', cx: 148, cy: 161, r: 2.2, fill: '#FFFFFF' },
        { shapeType: 'ellipse', cx: 78, cy: 174, rx: 9, ry: 5.5, fill: '#FFA4BF', opacity: 0.72 },
        { shapeType: 'ellipse', cx: 162, cy: 174, rx: 9, ry: 5.5, fill: '#FFA4BF', opacity: 0.72 },
        {
          shapeType: 'path',
          d: 'M111 171 C116 179 124 179 129 171',
          fill: 'none',
          stroke: INK,
          strokeWidth: 5,
          strokeLinecap: 'round',
        },
      ],
    },
  },
];
