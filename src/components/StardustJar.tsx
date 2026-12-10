// R1-7: 별가루 숫자 대신 작은 유리병이 차오르는 시각 표현 (Zero-Text UX)
// - 가득 차면(30단위) 반짝 빛난 뒤 다시 바닥부터 차오르며, 줄어드는 연출 없이 긍정 보상만 표시한다.

import React from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

interface StardustJarProps {
  stardust: number;
  capacity?: number;
}

export const StardustJar: React.FC<StardustJarProps> = ({ stardust, capacity = 30 }) => {
  const remainder = stardust % capacity;
  const isFullCycle = stardust > 0 && remainder === 0;
  const fillRatio = isFullCycle ? 1 : remainder / capacity;
  const fillHeight = Math.max(4, Math.round(fillRatio * 30));

  return (
    <motion.div
      key={`jar-${stardust}`}
      data-stardust-jar="true"
      data-jar-fill={Math.round(fillRatio * 100)}
      animate={isFullCycle ? { scale: [1, 1.18, 1] } : { scale: [1, 1.08, 1] }}
      transition={{ duration: 0.35 }}
      aria-label="별가루 유리병"
      className="relative w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center"
    >
      <svg viewBox="0 0 48 54" className="w-11 h-12" aria-hidden="true">
        {/* 유리병 코르크 뚜껑 */}
        <rect x="16" y="4" width="16" height="7" rx="3" fill="#F7C6A3" stroke="#5B4558" strokeWidth="2.8" />
        {/* 유리병 몸통 클립 */}
        <defs>
          <clipPath id="stardust-jar-clip">
            <rect x="10" y="13" width="28" height="34" rx="10" />
          </clipPath>
        </defs>
        <rect x="10" y="13" width="28" height="34" rx="10" fill="#FFFDF8" />
        {/* 차오르는 파스텔 별가루 액체 */}
        <g clipPath="url(#stardust-jar-clip)">
          <rect
            x="10"
            y={47 - fillHeight}
            width="28"
            height={fillHeight}
            fill="#FFB52E"
            opacity="0.88"
          />
          <circle cx="18" cy={Math.max(18, 44 - fillHeight + 5)} r="2.2" fill="#FFFDF8" />
          <circle cx="28" cy={Math.max(20, 44 - fillHeight + 10)} r="1.8" fill="#FFFDF8" />
        </g>
        {/* 유리병 외곽선 & 반사광 */}
        <rect x="10" y="13" width="28" height="34" rx="10" fill="none" stroke="#5B4558" strokeWidth="3" />
        <line x1="15" y1="18" x2="15" y2="34" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
      </svg>

      {isFullCycle && (
        <Sparkles className="w-5 h-5 absolute -top-1.5 -right-1.5 text-[#5B4558] fill-[#FFB52E] animate-soft-twinkle" />
      )}
    </motion.div>
  );
};
