// 46번 반응 동사 소품 래퍼: 감싼 그림을 1·2·3탭마다 다르게 반응시키고 재질별 파티클·소리를 낸다.
// 사용: <ReactiveProp verb="bounce" material="flower" render={({ open, colorIndex }) => <svg .../>} />

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'motion/react';
import {
  MATERIAL_PARTICLE_COLORS,
  ReactionMaterial,
  ReactionTier,
  ReactionVerb,
  TIER_PARTICLE_COUNT,
  nextTier,
  playMaterialSound,
  reserveParticles,
  verbDurationSec,
  verbKeyframes,
} from '../../engine/reactionVerbs';
import { soundEngine } from '../../utils/soundEngine';

export interface ReactivePropState {
  tier: ReactionTier;
  tapCount: number;
  open: boolean;
  colorIndex: number;
}

interface ReactivePropProps {
  id: string;
  verb: ReactionVerb;
  /** 2탭째부터 섞이는 보조 동사(없으면 주 동사만) */
  secondaryVerb?: ReactionVerb;
  material: ReactionMaterial;
  /** colorCycle 동사가 돌 색 개수(렌더 쪽에서 colorIndex로 사용) */
  colorCount?: number;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel: string;
  render: (state: ReactivePropState) => React.ReactNode;
  onReact?: (id: string, state: ReactivePropState) => void;
  /** 바닥 그림자 숨기기 */
  noShadow?: boolean;
}

interface Particle {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  color: string;
  size: number;
}

let particleSeq = 0;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const h = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', h);
    return () => mq.removeEventListener?.('change', h);
  }, []);
  return reduced;
}

const ParticleShape: React.FC<{ material: ReactionMaterial; color: string; size: number }> = ({
  material,
  color,
  size,
}) => {
  const stroke = '#5B4558';
  switch (material) {
    case 'star':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20">
          <path d="M10 1 L12.6 7 L19 7.6 L14 11.8 L15.6 18.4 L10 15 L4.4 18.4 L6 11.8 L1 7.6 L7.4 7 Z" fill={color} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'flower':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20">
          <ellipse cx="10" cy="10" rx="5" ry="8.5" fill={color} stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case 'water':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20">
          <path d="M10 2 C14 8 16 11 16 13.5 C16 17 13.3 19 10 19 C6.7 19 4 17 4 13.5 C4 11 6 8 10 2 Z" fill={color} stroke={stroke} strokeWidth="1.3" />
          <circle cx="8" cy="13" r="1.6" fill="#FFFFFF" />
        </svg>
      );
    case 'wood':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20">
          <path d="M3 17 C3 8 9 3 17 3 C17 11 12 17 3 17 Z" fill={color} stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case 'cloud':
      return (
        <svg width={size} height={size} viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="7" fill={color} stroke="#D8CBE6" strokeWidth="1.4" />
        </svg>
      );
    case 'candy':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 20 20">
          <rect x="7" y="2" width="6" height="16" rx="3" fill={color} stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
  }
};

export const ReactiveProp: React.FC<ReactivePropProps> = ({
  id,
  verb,
  secondaryVerb,
  material,
  colorCount = 1,
  className = '',
  style,
  ariaLabel,
  render,
  onReact,
  noShadow = false,
}) => {
  const controls = useAnimationControls();
  const reducedMotion = usePrefersReducedMotion();
  const [state, setState] = useState<ReactivePropState>({ tier: 3, tapCount: 0, open: false, colorIndex: 0 });
  const stateRef = useRef<ReactivePropState>(state);
  const [particles, setParticles] = useState<Particle[]>([]);
  const busyUntilRef = useRef(0);

  const handleTap = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      soundEngine.unlock();
      const now = performance.now();
      // 연타는 받되 동작은 겹치지 않게(최소 120ms 간격)
      if (now < busyUntilRef.current) return;
      busyUntilRef.current = now + 120;

      const prev = stateRef.current;
      const tier = nextTier(prev.tier);
      const next: ReactivePropState = {
        tier,
        tapCount: prev.tapCount + 1,
        open: verb === 'openClose' || secondaryVerb === 'openClose' ? !prev.open : prev.open,
        colorIndex:
          verb === 'colorCycle' || (secondaryVerb === 'colorCycle' && tier >= 2)
            ? (prev.colorIndex + 1) % Math.max(1, colorCount)
            : prev.colorIndex,
      };
      stateRef.current = next;
      setState(next);

      // 움직임: 1탭=주 동사 약하게, 2탭=주 동사 크게, 3탭=보조 동사(있으면) 크게 + 특수
      const useVerb: ReactionVerb = tier === 3 && secondaryVerb ? secondaryVerb : verb;
      if (reducedMotion) {
        controls.start({ opacity: [1, 0.7, 1], transition: { duration: 0.3 } });
      } else {
        controls.start({
          ...verbKeyframes(useVerb, tier),
          transition: { duration: verbDurationSec(useVerb, tier), ease: 'easeOut' },
        });
      }

      playMaterialSound(material, tier);

      const granted = reserveParticles(TIER_PARTICLE_COUNT[tier]);
      if (granted > 0) {
        const colors = MATERIAL_PARTICLE_COLORS[material];
        const born: Particle[] = Array.from({ length: granted }, (_, i) => {
          const angle = -Math.PI / 2 + (i / granted - 0.5) * Math.PI * (tier === 3 ? 1.8 : 1.2);
          const dist = 40 + Math.random() * 30 + tier * 12;
          particleSeq += 1;
          return {
            id: particleSeq,
            dx: Math.cos(angle) * dist,
            dy: Math.sin(angle) * dist,
            rot: (Math.random() - 0.5) * 220,
            color: colors[(i + tier) % colors.length],
            size: 12 + Math.random() * 8 + (tier === 3 ? 4 : 0),
          };
        });
        setParticles((p) => [...p, ...born]);
        const ids = new Set(born.map((b) => b.id));
        window.setTimeout(() => setParticles((p) => p.filter((x) => !ids.has(x.id))), 900);
      }

      onReact?.(id, next);
    },
    [colorCount, controls, id, material, onReact, reducedMotion, secondaryVerb, verb]
  );

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      data-reactive-prop={id}
      data-verb={verb}
      data-material={material}
      data-tier={state.tier}
      onPointerDown={handleTap}
      className={`absolute touch-manipulation select-none cursor-pointer bg-transparent border-0 p-0 ${className}`}
      style={{ WebkitTapHighlightColor: 'transparent', ...style }}
    >
      {!noShadow && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[-4%] w-[70%] h-[10%] rounded-full"
          style={{ backgroundColor: 'rgba(91, 69, 88, 0.15)' }}
        />
      )}
      <motion.span
        animate={controls}
        className="block w-full h-full"
        style={{ transformOrigin: '50% 100%' }}
      >
        {render(state)}
      </motion.span>
      <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/3">
        {particles.map((p) => (
          <motion.span
            key={p.id}
            className="absolute"
            initial={{ x: 0, y: 0, opacity: 1, scale: 0.6, rotate: 0 }}
            animate={{ x: p.dx, y: p.dy, opacity: 0, scale: 1, rotate: p.rot }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            style={{ marginLeft: -p.size / 2, marginTop: -p.size / 2 }}
          >
            <ParticleShape material={material} color={p.color} size={p.size} />
          </motion.span>
        ))}
      </span>
    </button>
  );
};
