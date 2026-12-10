// 매니페스트 기반 그림자 퍼즐 및 캐릭터 SVG 렌더러
// src/assets/themes/cloud-rainbow/puzzleAssets.ts의 파츠 정의를 그대로 읽어 렌더링한다.

import React from 'react';
import { PUZZLE_ASSETS, getAssetById } from '../assets/themes/cloud-rainbow';
import { renderDetailElement, renderPartShape } from './ColoringTemplates';

export type PuzzlePieceId = 'baby-unicorn' | 'cloud-fairy' | 'rainbow-cloud';

interface AnimalPuzzleArtProps {
  piece: PuzzlePieceId;
  mode: 'shadow' | 'colored';
  highlighted?: boolean;
}

const INK = '#5B4558';

export const AnimalPuzzleArt: React.FC<AnimalPuzzleArtProps> = ({
  piece,
  mode,
  highlighted = false,
}) => {
  const asset = getAssetById('puzzle', piece) ?? PUZZLE_ASSETS[0];
  const shadowFill = highlighted ? '#FBE3F0' : '#EAE0EE';
  const shadowStroke = highlighted ? '#E58BB4' : '#C9B8D1';
  const outlineWidth = asset.svgData.outlineWidth ?? 5.5;

  if (mode === 'shadow') {
    return (
      <svg viewBox={asset.svgData.viewBox} className="w-full h-full">
        <g
          fill={shadowFill}
          stroke={shadowStroke}
          strokeWidth={5}
          strokeDasharray={highlighted ? '0' : '8 6'}
          strokeLinejoin="round"
          className="transition-colors duration-200"
        >
          {asset.parts.map((part) => (
            <g key={part.id} data-part-group={part.groupId}>
              {renderPartShape(part, {})}
            </g>
          ))}
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox={asset.svgData.viewBox} className="w-full h-full">
      {asset.parts.map((part) => (
        <g key={part.id} data-part-group={part.groupId}>
          {renderPartShape(part, {
            fill: part.defaultFill ?? '#FFFDFD',
            stroke: INK,
            strokeWidth: outlineWidth,
            strokeLinejoin: 'round',
            strokeLinecap: 'round',
          })}
        </g>
      ))}
      {asset.svgData.details && (
        <g data-part-details="true">
          {asset.svgData.details.map((detail, idx) => renderDetailElement(detail, idx))}
        </g>
      )}
    </svg>
  );
};
