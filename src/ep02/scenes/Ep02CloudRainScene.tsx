// 에피소드 2 s4 구름 비(cloud_rain) 전용 씬 모듈 (EP2-4)
// - 둥실(#8CCBF2 납작한 구름형)을 씨앗 화분 위로 끌면 단일 동작으로 자동 비가 내린다.
// - 공통 입력 계층(src/ep02/inputLayer.ts)의 자석 스냅·원위치 복귀·5초 힌트·10초 자동 보조를 그대로 사용한다.

import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { FingerGuideHint } from '../../components/FingerGuideHint';
import { soundEngine } from '../../utils/soundEngine';
import { DungsilArt, FlowerPotArt } from '../art/Ep02Characters';
import {
  evaluateMagneticSnap,
  getSpringReturnStyle,
  useEp02IdleAssist,
} from '../inputLayer';
import { Ep02CommonConfig } from '../schema';

interface Ep02CloudRainSceneProps {
  common: Ep02CommonConfig;
  onComplete: () => void;
}

export const Ep02CloudRainScene: React.FC<Ep02CloudRainSceneProps> = ({
  common,
  onComplete,
}) => {
  const potRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [cloudOffset, setCloudOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [raining, setRaining] = useState(false);
  const completedRef = useRef(false);

  const triggerAutoRain = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsDragging(false);
    setRaining(true);
    setCloudOffset({ x: 0, y: 0 });
    soundEngine.unlock();
    soundEngine.playHarpGlissando(3);
    window.setTimeout(() => {
      soundEngine.playCelebration();
      onComplete();
    }, 1250);
  };

  const idleAssist = useEp02IdleAssist({
    active: !raining,
    common,
    resetKey: raining ? 'done' : 'rain-idle',
    onAutoAssist: triggerAutoRain,
  });

  const handleCloudPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (raining) return;
    e.preventDefault();
    idleAssist.resetIdle();
    soundEngine.unlock();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 합성 이벤트 무시
    }
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  };

  const handleCloudPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current || raining) return;
    setCloudOffset({
      x: e.clientX - dragOriginRef.current.x,
      y: e.clientY - dragOriginRef.current.y,
    });

    // 드래그 도중 씨앗 화분 위로 올라오면 단일 동작으로 즉시 자동 비 시작
    const snap = evaluateMagneticSnap(
      { x: e.clientX, y: e.clientY },
      potRef.current?.getBoundingClientRect(),
      common
    );
    if (snap.snapped) {
      triggerAutoRain();
    }
  };

  const handleCloudPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || raining) return;
    setIsDragging(false);
    const moved =
      dragOriginRef.current &&
      Math.hypot(e.clientX - dragOriginRef.current.x, e.clientY - dragOriginRef.current.y);
    const snap = evaluateMagneticSnap(
      { x: e.clientX, y: e.clientY },
      potRef.current?.getBoundingClientRect(),
      common
    );

    if (snap.snapped || (moved !== null && moved < 16)) {
      triggerAutoRain();
    } else {
      soundEngine.playSoftReturn();
      setCloudOffset({ x: 0, y: 0 });
    }
  };

  return (
    <motion.div
      key="ep02-s4"
      data-ep02-scene="s4-cloud-rain"
      data-raining={raining ? 'true' : 'false'}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative w-full h-full max-w-4xl rounded-[38px] bg-[#FFFDF8] border-[3px] border-[#5B4558] toy-card-shadow flex flex-col items-center justify-between py-6 px-8 overflow-hidden"
    >
      {/* 상단 드래그 가능한 구름 친구 '둥실' (씨앗 위로 끌면 자동 비) */}
      <div className="relative w-full flex items-center justify-center min-h-[160px]">
        <div
          data-ep02-action="s4-dungsil"
          onPointerDown={handleCloudPointerDown}
          onPointerMove={handleCloudPointerMove}
          onPointerUp={handleCloudPointerUp}
          style={{
            touchAction: 'none',
            transform: raining
              ? 'translate3d(0px, 16px, 0)'
              : `translate3d(${cloudOffset.x - 140}px, ${cloudOffset.y}px, 0)`,
            ...(isDragging ? {} : getSpringReturnStyle(common)),
          }}
          className="relative w-56 h-36 cursor-grab active:cursor-grabbing z-20"
        >
          <DungsilArt raining={raining} />
          <FingerGuideHint
            visible={idleAssist.showVisualHint && !raining}
            className="absolute -bottom-3 -right-3"
          />
        </div>
      </div>

      {/* 하단 씨앗 화분 (자동 비 타깃) */}
      <div
        ref={potRef}
        data-ep02-action="s4-pot"
        onClick={() => {
          idleAssist.resetIdle();
          triggerAutoRain();
        }}
        className="relative w-48 h-44 flex items-center justify-center cursor-pointer"
      >
        <FlowerPotArt hasSeed={true} />
      </div>
    </motion.div>
  );
};
