import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface Particle {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  rotate: number;
  scale: number;
  color: string;
  shape: 'star' | 'heart' | 'sparkle' | 'circle';
  delay: number;
}

const RAINBOW_PASTEL_COLORS = [
  '#FF9BB3', // pastel rose pink
  '#FFB79B', // pastel peach coral
  '#FFE28A', // butter yellow
  '#A5E0B5', // pastel mint
  '#9AD7F5', // baby sky blue
  '#B6BEFA', // periwinkle
  '#D6B2F7', // fairy lavender
];

interface ConfettiStarsProps {
  burstKey: number;
  originX?: number; // percentage 0..100
  originY?: number; // percentage 0..100
  count?: number;
}

export const ConfettiStars: React.FC<ConfettiStarsProps> = ({
  burstKey,
  originX = 50,
  originY = 46,
  count = 38,
}) => {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (burstKey === 0) return;

    const generated: Particle[] = Array.from({ length: count }, (_, idx) => {
      const angle = (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.45;
      const dist = 110 + Math.random() * 290;
      const shapes: Array<'star' | 'heart' | 'sparkle' | 'circle'> = [
        'heart',
        'star',
        'sparkle',
        'heart',
        'star',
        'circle',
      ];
      return {
        id: burstKey * 1000 + idx,
        x: originX + (Math.random() - 0.5) * 14,
        y: originY + (Math.random() - 0.5) * 10,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - 70 + Math.random() * 115,
        rotate: (Math.random() - 0.5) * 380,
        scale: 0.78 + Math.random() * 0.85,
        color: RAINBOW_PASTEL_COLORS[idx % RAINBOW_PASTEL_COLORS.length],
        shape: shapes[idx % shapes.length],
        delay: Math.random() * 0.16,
      };
    });

    setParticles(generated);
    const timer = window.setTimeout(() => {
      setParticles([]);
    }, 1850);

    return () => window.clearTimeout(timer);
  }, [burstKey, originX, originY, count]);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {particles.map((p) => (
          <motion.div
            key={p.id}
            initial={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              x: 0,
              y: 0,
              scale: 0.2,
              opacity: 1,
              rotate: 0,
            }}
            animate={{
              x: p.tx,
              y: p.ty,
              scale: [0.2, p.scale * 1.15, p.scale, 0.3],
              opacity: [1, 1, 0.92, 0],
              rotate: p.rotate,
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 1.5,
              delay: p.delay,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            {p.shape === 'heart' && (
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                <path
                  d="M16 27.5 C16 27.5 4.5 20.2 4.5 11.8 C4.5 7.4 8 4.5 11.8 4.5 C14.1 4.5 15.4 5.8 16 7 C16.6 5.8 17.9 4.5 20.2 4.5 C24 4.5 27.5 7.4 27.5 11.8 C27.5 20.2 16 27.5 16 27.5 Z"
                  fill={p.color}
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            {p.shape === 'star' && (
              <svg width="30" height="30" viewBox="0 0 32 32" fill="none">
                <path
                  d="M16 2.5L19.9 10.6L28.8 11.8L22.3 18L23.9 26.8L16 22.5L8.1 26.8L9.7 18L3.2 11.8L12.1 10.6L16 2.5Z"
                  fill={p.color}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            {p.shape === 'sparkle' && (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2C12.8 7.5 16.5 11.2 22 12C16.5 12.8 12.8 16.5 12 22C11.2 16.5 7.5 12.8 2 12C7.5 11.2 11.2 7.5 12 2Z"
                  fill={p.color}
                />
              </svg>
            )}
            {p.shape === 'circle' && (
              <div
                className="w-4 h-4 rounded-full border-2 border-white/90"
                style={{ backgroundColor: p.color }}
              />
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
