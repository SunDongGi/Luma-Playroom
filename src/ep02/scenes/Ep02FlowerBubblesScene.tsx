// 에피소드 2 s6 꽃 피우기와 방울 5개(bubble_pop 에피소드 모듈) (EP2-6)
// - 기존 Rainbow Bubble Pop 카드(SoundBubblePop.tsx) 코드를 수정하지 않는 ep02 전용 모듈
// - 저자극 안전 기준: 섬광/버스트 시각 효과는 common.maxFlashPerSec(초당 3회 이하, 최소 334ms 간격)로 엄격 제한

import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { FingerGuideHint } from '../../components/FingerGuideHint';
import { soundEngine } from '../../utils/soundEngine';
import { useEp02IdleAssist } from '../inputLayer';
import { Ep02CommonConfig } from '../schema';

const PLUM = '#5B4558';

const BUBBLE_SPOTS = [
  { id: 0, left: '18%', top: '26%', color: '#FF9BB8' },
  { id: 1, left: '80%', top: '24%', color: '#8CCBF2' },
  { id: 2, left: '16%', top: '62%', color: '#FFE282' },
  { id: 3, left: '82%', top: '60%', color: '#7FD8C3' },
  { id: 4, left: '50%', top: '18%', color: '#D5B5F7' },
] as const;

interface Ep02FlowerBubblesSceneProps {
  common: Ep02CommonConfig;
  sproutFills: Record<string, string>;
  targetBubbles?: number;
  onComplete: () => void;
}

export const Ep02FlowerBubblesScene: React.FC<Ep02FlowerBubblesSceneProps> = ({
  common,
  sproutFills,
  targetBubbles = 5,
  onComplete,
}) => {
  const bubbles = useMemo(() => BUBBLE_SPOTS.slice(0, Math.min(5, Math.max(1, targetBubbles))), [targetBubbles]);
  const [poppedIds, setPoppedIds] = useState<number[]>([]);
  const [flashActive, setFlashActive] = useState(false);
  const lastFlashAtRef = useRef<number>(0);
  const completedRef = useRef(false);

  // 초당 maxFlashPerSec(3회) 이하 제한: 최소 334ms 간격 미만이면 시각 섬광 스킵
  const minFlashIntervalMs = Math.ceil(1000 / Math.max(1, Math.min(3, common.maxFlashPerSec)));

  const triggerSafeSparkle = () => {
    const now = performance.now();
    if (now - lastFlashAtRef.current < minFlashIntervalMs) return;
    lastFlashAtRef.current = now;
    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 180);
  };

  const popBubble = (id: number) => {
    if (completedRef.current || poppedIds.includes(id)) return;
    soundEngine.unlock();
    soundEngine.playBubblePop(id % 7);
    triggerSafeSparkle();

    const next = [...poppedIds, id];
    setPoppedIds(next);

    if (next.length >= bubbles.length) {
      completedRef.current = true;
      soundEngine.playCelebration();
      window.setTimeout(() => {
        onComplete();
      }, 900);
    }
  };

  const remainingBubble = bubbles.find((b) => !poppedIds.includes(b.id)) ?? null;

  const idleAssist = useEp02IdleAssist({
    active: !completedRef.current,
    common,
    resetKey: poppedIds.length,
    onAutoAssist: () => {
      if (completedRef.current || !remainingBubble) return;
      popBubble(remainingBubble.id);
    },
  });

  const petalColor = sproutFills.bud ?? '#FF9BB8';
  const leafColor = sproutFills.leafLeft ?? '#7FD8C3';
  const potColor = sproutFills.pot ?? '#FFE282';

  return (
    <motion.div
      key="ep02-s6"
      data-ep02-scene="s6-flower-bubbles"
      data-popped-count={poppedIds.length}
      data-max-flash-per-sec={Math.min(3, common.maxFlashPerSec)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative w-full h-full max-w-4xl rounded-[38px] bg-[#FFFDF8] border-[3px] border-[#5B4558] toy-card-shadow flex items-center justify-center overflow-hidden"
    >
      {/* 중앙에 활짝 핀 반짝 꽃 (s5에서 칠한 색상 유지) */}
      <motion.div
        animate={flashActive ? { scale: 1.08 } : { scale: 1 }}
        transition={{ duration: 0.18 }}
        className="relative w-64 h-64 flex items-center justify-center pointer-events-none"
      >
        <svg viewBox="0 0 260 260" className="w-full h-full">
          {/* 꽃잎 5장 */}
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="130"
              cy="62"
              rx="22"
              ry="32"
              transform={`rotate(${deg} 130 96)`}
              fill={petalColor}
              stroke={PLUM}
              strokeWidth="5.5"
            />
          ))}
          <circle cx="130" cy="96" r="22" fill="#FFB52E" stroke={PLUM} strokeWidth="5.5" />
          {/* 줄기 + 잎 */}
          <rect x="122" y="118" width="16" height="66" rx="8" fill={leafColor} stroke={PLUM} strokeWidth="5" />
          <path d="M122 152 C86 152 72 132 82 118 C100 118 118 132 124 148 Z" fill={leafColor} stroke={PLUM} strokeWidth="5" />
          <path d="M138 152 C174 152 188 132 178 118 C160 118 142 132 136 148 Z" fill={leafColor} stroke={PLUM} strokeWidth="5" />
          {/* 화분 */}
          <path d="M84 182 L176 182 L166 238 L94 238 Z" fill={potColor} stroke={PLUM} strokeWidth="5.5" strokeLinejoin="round" />
        </svg>
      </motion.div>

      {/* 방울 5개 (72px 이상 터치 영역, 섬광 초당 3회 이하) */}
      <AnimatePresence>
        {bubbles.map((b) => {
          if (poppedIds.includes(b.id)) return null;
          const isHintTarget = remainingBubble?.id === b.id;
          return (
            <motion.button
              key={b.id}
              type="button"
              data-ep02-bubble={b.id}
              aria-label={`반짝 방울 ${b.id + 1}`}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, y: [0, -8, 0] }}
              exit={{ scale: 1.35, opacity: 0 }}
              transition={{
                y: { duration: 2.6 + b.id * 0.25, repeat: Infinity, ease: 'easeInOut' },
                duration: 0.22,
              }}
              onClick={() => {
                idleAssist.resetIdle();
                popBubble(b.id);
              }}
              style={{ left: b.left, top: b.top, backgroundColor: b.color }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-[88px] h-[88px] rounded-full border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center text-[#5B4558] cursor-pointer"
            >
              <Sparkles className="w-9 h-9 stroke-[2.4]" />
              {isHintTarget && idleAssist.showVisualHint && (
                <FingerGuideHint visible={true} className="absolute -bottom-5 -right-5" />
              )}
            </motion.button>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );
};
