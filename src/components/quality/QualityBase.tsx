// 18.5 품질 공통 기반 컴포넌트 (품질 회의 #9)
// (1) GroundShadow: 자두색 #5B4558 15% 스티커형 바닥 그림자
// (2) IdleBreathingWrapper: 호흡 1.00~1.03배 3초 + 눈 깜빡임 3~5초 무작위 + Reduce Motion 시 정지
// (3) LightingOverlay: 조명 오버레이 3종(아침 #FFE9B8, 노을 #FFB48A, 밤 #3E3A6B) + 하이라이트 1개

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

export type LightingPreset = 'morning' | 'sunset' | 'night';

export const LIGHTING_PRESETS: Record<
  LightingPreset,
  { label: string; tintHex: string; opacity: number; highlightOpacity: number }
> = {
  morning: { label: '아침', tintHex: '#FFE9B8', opacity: 0.24, highlightOpacity: 0.34 },
  sunset: { label: '노을', tintHex: '#FFB48A', opacity: 0.32, highlightOpacity: 0.28 },
  night: { label: '밤', tintHex: '#3E3A6B', opacity: 0.42, highlightOpacity: 0.22 },
};

/** (1) 스티커형 바닥 그림자 (#5B4558 15%) */
export const GroundShadow: React.FC<{ className?: string }> = ({ className = 'w-44 h-7' }) => (
  <div
    data-quality-ground-shadow="true"
    aria-hidden="true"
    style={{ backgroundColor: 'rgba(91, 69, 88, 0.15)' }}
    className={`rounded-full pointer-events-none ${className}`}
  />
);

/** (2) 대기 동작 래퍼: 호흡 1.00~1.03배(3초) + 3~5초 무작위 눈 깜빡임 + Reduce Motion 지원 */
export const IdleBreathingWrapper: React.FC<{
  children: (state: { isBlinking: boolean; reducedMotion: boolean }) => React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setIsBlinking(false);
      return;
    }
    let blinkTimer = 0;
    let endTimer = 0;
    const scheduleBlink = () => {
      const delayMs = 3000 + Math.floor(Math.random() * 2000); // 3~5초 무작위
      blinkTimer = window.setTimeout(() => {
        setIsBlinking(true);
        endTimer = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 160);
      }, delayMs);
    };
    scheduleBlink();
    return () => {
      window.clearTimeout(blinkTimer);
      window.clearTimeout(endTimer);
    };
  }, [reducedMotion]);

  return (
    <motion.div
      data-quality-idle-breathing="true"
      data-blinking={isBlinking ? 'true' : 'false'}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      animate={reducedMotion ? { scale: 1 } : { scale: [1, 1.03, 1] }}
      transition={reducedMotion ? undefined : { duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '50% 85%' }}
      className={className}
    >
      {children({ isBlinking, reducedMotion })}
    </motion.div>
  );
};

/** (4) 조명 오버레이 3종(아침/노을/밤) + 상단 하이라이트 1개 */
export const LightingOverlay: React.FC<{ preset: LightingPreset }> = ({ preset }) => {
  const cfg = LIGHTING_PRESETS[preset];
  return (
    <div
      data-quality-lighting-overlay={preset}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden transition-all duration-500"
    >
      {/* 색온도 틴트 레이어 */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{ backgroundColor: cfg.tintHex, opacity: cfg.opacity }}
      />
      {/* 상단 하이라이트 1개 */}
      <div
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[260px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 70%)',
          opacity: cfg.highlightOpacity,
        }}
      />
    </div>
  );
};
