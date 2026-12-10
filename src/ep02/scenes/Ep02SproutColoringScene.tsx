// 에피소드 2 s5 새싹 색칠(sprout_coloring) 전용 씬 모듈 (EP2-5)
// - 기존 색칠북 카드(MagicColoringBook.tsx) 코드를 수정하지 않고 5색 팔레트·한 번 탭 채우기 UI만 독립 구성
// - 1화 6.5 규칙 적용: 전체 영역 80%(5개 중 4개) 채우면 완료, 5초 무입력 시 남은 영역 손가락 힌트, 10초 무입력 시 남은 영역 자동 채움

import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { FingerGuideHint } from '../../components/FingerGuideHint';
import { soundEngine } from '../../utils/soundEngine';
import { useEp02IdleAssist } from '../inputLayer';
import { Ep02CommonConfig } from '../schema';

type SproutRegionId = 'pot' | 'stem' | 'leafLeft' | 'leafRight' | 'bud';

const ALL_REGIONS: Array<{ id: SproutRegionId; hintPos: string; defaultColor: string }> = [
  { id: 'leafLeft', hintPos: 'left-[35%] top-[44%]', defaultColor: '#A3E0B5' },
  { id: 'leafRight', hintPos: 'left-[65%] top-[44%]', defaultColor: '#A3E0B5' },
  { id: 'bud', hintPos: 'left-[50%] top-[24%]', defaultColor: '#FF9BB8' },
  { id: 'stem', hintPos: 'left-[50%] top-[58%]', defaultColor: '#A3E0B5' },
  { id: 'pot', hintPos: 'left-[50%] top-[78%]', defaultColor: '#FFE282' },
];

const PLUM = '#5B4558';

interface Ep02SproutColoringSceneProps {
  common: Ep02CommonConfig;
  palette: string[];
  onComplete: (fills: Record<string, string>) => void;
}

export const Ep02SproutColoringScene: React.FC<Ep02SproutColoringSceneProps> = ({
  common,
  palette,
  onComplete,
}) => {
  const colors = palette.length >= 4 ? palette.slice(0, 5) : ['#A3E0B5', '#FFE282', '#FF9BB8', '#96D6F5', '#D5B5F7'];
  const [selectedColor, setSelectedColor] = useState<string>(colors[0]);
  const [fills, setFills] = useState<Partial<Record<SproutRegionId, string>>>({});
  const completedRef = useRef(false);

  const remainingRegion = useMemo(
    () => ALL_REGIONS.find((r) => !fills[r.id]) ?? null,
    [fills]
  );

  const finishColoring = (finalFills: Partial<Record<SproutRegionId, string>>) => {
    if (completedRef.current) return;
    completedRef.current = true;
    soundEngine.unlock();
    soundEngine.playCelebration();
    const record: Record<string, string> = {};
    ALL_REGIONS.forEach((r) => {
      record[r.id] = finalFills[r.id] ?? r.defaultColor;
    });
    window.setTimeout(() => {
      onComplete(record);
    }, 950);
  };

  const idleAssist = useEp02IdleAssist({
    active: !completedRef.current,
    common,
    resetKey: Object.keys(fills).length,
    onAutoAssist: () => {
      if (completedRef.current) return;
      // 10초 무입력 시 남은 영역 자동 채움 후 완료 진행
      const filled: Partial<Record<SproutRegionId, string>> = { ...fills };
      ALL_REGIONS.forEach((r) => {
        if (!filled[r.id]) filled[r.id] = r.defaultColor;
      });
      setFills(filled);
      finishColoring(filled);
    },
  });

  const handleTapRegion = (regionId: SproutRegionId) => {
    if (completedRef.current) return;
    idleAssist.resetIdle();
    soundEngine.unlock();
    soundEngine.playBucketFill(Math.max(0, colors.indexOf(selectedColor)));

    const nextFills: Partial<Record<SproutRegionId, string>> = {
      ...fills,
      [regionId]: selectedColor,
    };
    setFills(nextFills);

    const coloredCount = ALL_REGIONS.filter((r) => Boolean(nextFills[r.id])).length;
    if (coloredCount / ALL_REGIONS.length >= 0.8) {
      finishColoring(nextFills);
    }
  };

  return (
    <motion.div
      key="ep02-s5"
      data-ep02-scene="s5-sprout-coloring"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative w-full h-full max-w-4xl rounded-[38px] bg-[#FFFDF8] border-[3px] border-[#5B4558] toy-card-shadow flex items-center justify-between gap-6 px-6 py-5"
    >
      {/* 좌측 5색 파스텔 팔레트 (72x72px 이상, 한 번 탭 선택) */}
      <div className="flex flex-col gap-3 shrink-0">
        {colors.map((hex, idx) => {
          const active = selectedColor === hex;
          return (
            <motion.button
              key={hex}
              type="button"
              data-ep02-color={hex}
              aria-label={`색상 ${idx + 1}`}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                idleAssist.resetIdle();
                soundEngine.unlock();
                soundEngine.playTap(idx + 2);
                setSelectedColor(hex);
              }}
              style={{ backgroundColor: hex }}
              className={`w-[72px] h-[72px] rounded-[22px] border-[3px] toy-btn-shadow cursor-pointer transition-transform ${
                active ? 'border-[#5B4558] scale-108 ring-4 ring-[#FFB52E]' : 'border-[#5B4558]/50'
              }`}
            />
          );
        })}
      </div>

      {/* 중앙 새싹 SVG 도안 (5개 영역 한 번 탭 채우기) */}
      <div className="relative flex-1 h-full flex items-center justify-center">
        <svg viewBox="0 0 360 340" className="w-full h-full max-w-[420px] max-h-[380px]">
          {/* 꽃봉오리 (bud) */}
          <path
            data-sprout-region="bud"
            onClick={() => handleTapRegion('bud')}
            d="M180 42 C210 66 218 96 196 114 C188 120 172 120 164 114 C142 96 150 66 180 42 Z"
            fill={fills.bud ?? '#FFFFFF'}
            stroke={PLUM}
            strokeWidth="6"
            strokeLinejoin="round"
            className="cursor-pointer"
          />
          {/* 왼쪽 잎 (leafLeft) */}
          <path
            data-sprout-region="leafLeft"
            onClick={() => handleTapRegion('leafLeft')}
            d="M172 162 C112 162 84 128 96 98 C128 96 164 120 176 154 Z"
            fill={fills.leafLeft ?? '#FFFFFF'}
            stroke={PLUM}
            strokeWidth="6"
            strokeLinejoin="round"
            className="cursor-pointer"
          />
          {/* 오른쪽 잎 (leafRight) */}
          <path
            data-sprout-region="leafRight"
            onClick={() => handleTapRegion('leafRight')}
            d="M188 162 C248 162 276 128 264 98 C232 96 196 120 184 154 Z"
            fill={fills.leafRight ?? '#FFFFFF'}
            stroke={PLUM}
            strokeWidth="6"
            strokeLinejoin="round"
            className="cursor-pointer"
          />
          {/* 줄기 (stem) */}
          <rect
            data-sprout-region="stem"
            onClick={() => handleTapRegion('stem')}
            x="168"
            y="114"
            width="24"
            height="104"
            rx="12"
            fill={fills.stem ?? '#FFFFFF'}
            stroke={PLUM}
            strokeWidth="6"
            className="cursor-pointer"
          />
          {/* 화분 (pot) */}
          <path
            data-sprout-region="pot"
            onClick={() => handleTapRegion('pot')}
            d="M110 218 L250 218 L234 308 L126 308 Z"
            fill={fills.pot ?? '#FFFFFF'}
            stroke={PLUM}
            strokeWidth="6"
            strokeLinejoin="round"
            className="cursor-pointer"
          />
          <rect x="98" y="206" width="164" height="24" rx="12" fill={fills.pot ?? '#FFF5EC'} stroke={PLUM} strokeWidth="6" />
        </svg>

        {idleAssist.showVisualHint && remainingRegion && (
          <FingerGuideHint
            visible={true}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${remainingRegion.hintPos}`}
          />
        )}
      </div>
    </motion.div>
  );
};
