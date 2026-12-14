// 하루 마무리 하품 → 잠자리 → 밤하늘 별 1개 오버레이 (#75, docs/game-bible-v1.md §5)
// - 아이 화면 금지 원칙 엄수: 글자·숫자·타이머·물음표·자물쇠·실패 표시 없음.
// - 하품: 재워 주기(달+이불 그림) / 조금만 더(해+놀이 그림, 1회만 허용)
// - 잠자리: 마을 불빛이 서서히 꺼짐 + luma-good-night + 밤하늘에 별 1개 켜짐 → 끝 화면.

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { MongsilArt } from '../../ep02/art/Ep02Characters';
import { LumaCharacter } from './LumaCharacter';
import { LUMA_EXTRA } from '../../content/village/luma';
import { narrationManager } from '../../engine/narrationManager';
import { readNightStarCount, recordNightStarDay } from '../../engine/nightStars';
import { soundEngine } from '../../utils/soundEngine';

export type BedtimeStage = 'idle' | 'yawn' | 'sleeping' | 'star_end';

const INK = '#5B4558';

// 밤하늘에 별을 배치할 고정 좌표 목록(숫자 없이 그림으로만 누적 표현, 최대 24개 #84)
const STAR_POSITIONS: ReadonlyArray<{ x: number; y: number; size: number }> = [
  { x: 50, y: 24, size: 38 },
  { x: 34, y: 20, size: 28 },
  { x: 66, y: 21, size: 30 },
  { x: 22, y: 30, size: 24 },
  { x: 78, y: 29, size: 26 },
  { x: 42, y: 14, size: 22 },
  { x: 59, y: 15, size: 24 },
  { x: 16, y: 18, size: 20 },
  { x: 85, y: 18, size: 22 },
  { x: 29, y: 36, size: 22 },
  { x: 71, y: 35, size: 22 },
  { x: 48, y: 36, size: 20 },
  { x: 11, y: 28, size: 18 },
  { x: 89, y: 27, size: 19 },
  { x: 25, y: 12, size: 19 },
  { x: 74, y: 12, size: 20 },
  { x: 38, y: 28, size: 18 },
  { x: 62, y: 29, size: 18 },
  { x: 19, y: 40, size: 17 },
  { x: 81, y: 39, size: 18 },
  { x: 53, y: 10, size: 17 },
  { x: 33, y: 9, size: 16 },
  { x: 67, y: 9, size: 16 },
  { x: 45, y: 42, size: 17 },
];

function readStarCount(): number {
  return Math.min(readNightStarCount(), STAR_POSITIONS.length);
}

function incrementStarCount(): number {
  return Math.min(recordNightStarDay(), STAR_POSITIONS.length);
}

export interface BedtimeFlowOverlayProps {
  stage: BedtimeStage;
  /** '조금만 더' 버튼 사용 여부 (1회만 허용) */
  snoozeUsed: boolean;
  onChooseSleep: () => void;
  onChooseMore: () => void;
  onFinishToStarEnd: () => void;
}

const StarSvg: React.FC<{ highlight?: boolean }> = ({ highlight = false }) => (
  <svg viewBox="0 0 60 60" className="w-full h-full overflow-visible" aria-hidden="true">
    <path
      d="M30 6 L36 22 L53 23 L40 33 L44 50 L30 40 L16 50 L20 33 L7 23 L24 22 Z"
      fill={highlight ? '#FFF08A' : '#FFE27A'}
      stroke={highlight ? '#FFFFFF' : '#F6C96B'}
      strokeWidth={highlight ? '3' : '2'}
      strokeLinejoin="round"
    />
  </svg>
);

export const BedtimeFlowOverlay: React.FC<BedtimeFlowOverlayProps> = ({
  stage,
  snoozeUsed,
  onChooseSleep,
  onChooseMore,
  onFinishToStarEnd,
}) => {
  const [starCount, setStarCount] = useState<number>(() => readStarCount());
  const [lightsOutStep, setLightsOutStep] = useState(0);

  useEffect(() => {
    if (stage !== 'sleeping') {
      setLightsOutStep(0);
      return;
    }

    // 마을 불빛이 서서히 꺼짐 → 루마 Good night! → 밤하늘 별 1개 켜짐
    soundEngine.playMusicBoxNote(523.25, 0.14, 0.7, 0);
    soundEngine.playMusicBoxNote(392.0, 0.13, 0.8, 0.35);

    const t1 = window.setTimeout(() => setLightsOutStep(1), 600);
    const t2 = window.setTimeout(() => {
      setLightsOutStep(2);
      narrationManager.speak({
        id: LUMA_EXTRA.goodNight.id,
        speaker: 'luma',
        text: LUMA_EXTRA.goodNight.en,
      });
    }, 1500);
    const t3 = window.setTimeout(() => {
      const updated = incrementStarCount();
      setStarCount(updated);
      soundEngine.playHarpGlissando(2);
      onFinishToStarEnd();
    }, 4200);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [stage, onFinishToStarEnd]);

  if (stage === 'idle') return null;

  // 1) 하품 단계: 허브 화면을 유지한 채 부드러운 노을 빛 + 재워 주기 / 조금만 더(1회) 그림 버튼
  if (stage === 'yawn') {
    return (
      <AnimatePresence>
        <motion.div
          key="yawn-overlay"
          data-bedtime-yawn="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 pointer-events-none flex flex-col items-center justify-end pb-10"
          style={{
            background:
              'linear-gradient(180deg, rgba(62,58,107,0.18) 0%, rgba(255,180,138,0.22) 60%, rgba(62,58,107,0.34) 100%)',
          }}
        >
          {/* 졸린 몽실 하품 카드 (글자 없음) */}
          <motion.div
            initial={{ y: 40, scale: 0.9, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            className="pointer-events-auto rounded-[40px] bg-white/95 border-[4px] border-[#5B4558] toy-card-shadow px-7 py-5 flex items-center gap-6"
          >
            {/* 하품하는 몽실 + 머리 위 루마 */}
            <motion.div
              animate={{ scaleY: [1, 1.06, 0.96, 1], rotate: [0, -4, 4, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="relative w-24 h-24 shrink-0"
            >
              <LumaCharacter interactive={false} mood="happy" />
              <MongsilArt className="w-full h-full" />
            </motion.div>

            {/* 재워 주기 버튼 (달+별 그림, 글자 없음, 108px >= 104px) */}
            <motion.button
              type="button"
              data-yawn-sleep="true"
              aria-label="재워 주기"
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playHarpGlissando(2);
                onChooseSleep();
              }}
              className="w-[108px] h-[108px] rounded-full bg-[#3E3A6B] border-[4px] border-[#5B4558] text-[#FFE282] toy-btn-shadow flex items-center justify-center cursor-pointer"
            >
              <Moon className="w-12 h-12 fill-[#FFE282]" />
            </motion.button>

            {/* 조금만 더 버튼 (해 그림, 1회만 표시, 글자 없음, 108px >= 104px) */}
            {!snoozeUsed && (
              <motion.button
                type="button"
                data-yawn-more="true"
                aria-label="조금만 더"
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playTap(4);
                  onChooseMore();
                }}
                className="w-[108px] h-[108px] rounded-full bg-[#FFE282] border-[4px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
              >
                <Sun className="w-12 h-12 stroke-[2.5]" />
              </motion.button>
            )}
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  // 2) 잠자리(불빛 꺼짐 + luma-good-night) & 3) 밤하늘 별 1개 끝 화면
  const visibleStars = STAR_POSITIONS.slice(0, Math.max(starCount, stage === 'star_end' ? 1 : 0));

  return (
    <motion.div
      key="bedtime-night-screen"
      data-bedtime-stage={stage}
      data-bedtime-end={stage === 'star_end' ? 'true' : 'false'}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.9 }}
      className="fixed inset-0 z-50 overflow-hidden flex flex-col items-center justify-end pb-12"
      style={{
        background:
          lightsOutStep >= 1 || stage === 'star_end'
            ? 'linear-gradient(180deg, #1A1838 0%, #2C2957 58%, #3F3970 100%)'
            : 'linear-gradient(180deg, #2D2959 0%, #48427D 65%, #655B98 100%)',
        transition: 'background 1.2s ease',
      }}
    >
      {/* 은은한 초승달 */}
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute right-[10%] top-[10%] w-20 h-20 text-[#FFF0A8]"
      >
        <Moon className="w-full h-full fill-[#FFF0A8] opacity-90" />
      </motion.div>

      {/* 밤하늘 별들 (숫자 없이 그림으로만 표시, 마지막 별이 오늘 새로 켜진 별) */}
      <div className="pointer-events-none absolute inset-0" data-night-stars={visibleStars.length}>
        {visibleStars.map((pos, idx) => {
          const isNewest = stage === 'star_end' && idx === visibleStars.length - 1;
          return (
            <motion.div
              key={idx}
              initial={isNewest ? { scale: 0, opacity: 0, rotate: -60 } : { opacity: 0.6 }}
              animate={
                isNewest
                  ? { scale: [0, 1.35, 1], opacity: 1, rotate: 0 }
                  : { scale: [0.92, 1.06, 0.92], opacity: [0.65, 1, 0.65] }
              }
              transition={
                isNewest
                  ? { duration: 1.1, ease: [0.22, 1, 0.36, 1] }
                  : { duration: 3 + (idx % 3), repeat: Infinity, ease: 'easeInOut' }
              }
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                width: `${pos.size}px`,
                height: `${pos.size}px`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <StarSvg highlight={isNewest} />
            </motion.div>
          );
        })}
      </div>

      {/* 마을 불빛이 하나씩 꺼지는 실루엣 언덕 */}
      <svg
        viewBox="0 0 1000 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-[32%]"
        aria-hidden="true"
      >
        <path d="M0 90 Q260 20 520 75 T1000 60 L1000 220 L0 220 Z" fill="#25214A" />
        {/* 작은 마을 창문 불빛 3개 — lightsOutStep 진행에 따라 차례로 꺼짐 */}
        {[
          { x: 180, y: 120, offAt: 1 },
          { x: 760, y: 112, offAt: 1 },
          { x: 840, y: 132, offAt: 2 },
        ].map((w, i) => (
          <rect
            key={i}
            x={w.x}
            y={w.y}
            width="24"
            height="28"
            rx="6"
            fill={lightsOutStep >= w.offAt || stage === 'star_end' ? '#363163' : '#FFE282'}
            style={{ transition: 'fill 0.8s ease' }}
          />
        ))}
      </svg>

      {/* 잠든 몽실 + 머리 위 루마 + 포근한 이불 */}
      <div className="relative z-10 flex flex-col items-center">
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          className="relative w-40 h-40"
        >
          <LumaCharacter interactive={false} mood="happy" />
          <MongsilArt className="w-full h-full" />
          {/* 포근한 파스텔 이불 덮임 */}
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 1.0, ease: 'easeOut' }}
            className="absolute inset-x-1 bottom-0 h-[52%] rounded-t-[36px] rounded-b-[20px] bg-gradient-to-b from-[#FFD6E6] to-[#D5B5F7] border-[4px] border-[#5B4558]"
            style={{ boxShadow: `0 6px 0 ${INK}` }}
          />
        </motion.div>
      </div>
    </motion.div>
  );
};
