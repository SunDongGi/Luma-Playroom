import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home } from 'lucide-react';
import { ColoredArtworkData, FAIRY_RAINBOW_PALETTE } from '../assets/themes/cloud-rainbow';
import { ENTITLEMENTS_CONFIG } from '../config/entitlements';
import {
  REACTION_KIT,
  ReactionAudioLimiter,
  ReactionSparkleLimiter,
  makeReactionKey,
} from '../engine/reactionKit';
import { MujiArt } from '../ep02/art/Ep02Characters';
import { ColoringArtworkSvg } from './ColoringTemplates';
import { soundEngine } from '../utils/soundEngine';

interface SoundBubblePopProps {
  onGoHome: () => void;
  villageFairies: Record<number, ColoredArtworkData>;
  onEarnStardust: (amount: number) => void;
}

type BubbleCharm = 'heart' | 'star' | 'crown' | 'butterfly';

interface RainbowColorTheme {
  fill: string;
  border: string;
  confetti: string;
  charmAccent: string;
}

// 7-Color Pastel Rainbow Bubble Palette
const RAINBOW_THEMES: RainbowColorTheme[] = [
  { fill: 'rgba(255, 198, 214, 0.72)', border: '#FF9BB8', confetti: '#FF8FB3', charmAccent: '#FF8FB3' }, // Pastel Red/Rose
  { fill: 'rgba(255, 217, 194, 0.72)', border: '#FFB48F', confetti: '#FFA87D', charmAccent: '#FFA87D' }, // Pastel Orange/Peach
  { fill: 'rgba(255, 241, 189, 0.74)', border: '#F5D56E', confetti: '#FFE075', charmAccent: '#F7C948' }, // Butter Yellow
  { fill: 'rgba(204, 242, 214, 0.72)', border: '#95D9AA', confetti: '#8FD9A8', charmAccent: '#7DC996' }, // Mint Green
  { fill: 'rgba(202, 236, 255, 0.74)', border: '#8ECDF2', confetti: '#86CAF0', charmAccent: '#72BEEA' }, // Baby Sky Blue
  { fill: 'rgba(214, 219, 255, 0.74)', border: '#A4B0F7', confetti: '#9FA9F7', charmAccent: '#8E99F0' }, // Soft Indigo/Periwinkle
  { fill: 'rgba(235, 214, 255, 0.74)', border: '#C9A4F5', confetti: '#C89FF5', charmAccent: '#BC8FF0' }, // Pastel Violet/Lavender
];

const CHARMS: BubbleCharm[] = ['heart', 'star', 'crown', 'butterfly'];
const INK = '#5B4558';

interface BubbleItem {
  id: number;
  x: number;       // percentage 8..92
  y: number;       // percentage 0..115
  size: number;    // px (94 / 112 / 130 — 3단계 크기)
  sizeTier: 'small' | 'medium' | 'large';
  speed: number;   // % per second
  swayAmp: number;
  swayPhase: number;
  themeIdx: number;
  charm: BubbleCharm;
}

const BUBBLE_SIZE_TIERS = [
  { tier: 'small' as const, size: 94, pitchOffset: 5 },
  { tier: 'medium' as const, size: 112, pitchOffset: 3 },
  { tier: 'large' as const, size: 130, pitchOffset: 0 },
];
const MUJI_COOLDOWN_MS = 30000;

interface PopBurst {
  id: number;
  x: number; // %
  y: number; // %
  size: number;
  borderColor: string;
  particles: Array<{
    dx: number;
    dy: number;
    color: string;
    shape: 'star' | 'heart' | 'dot';
    rot: number;
  }>;
}

const BubbleCharmSvg: React.FC<{ charm: BubbleCharm; accent: string }> = ({ charm, accent }) => {
  if (charm === 'heart') {
    return (
      <svg viewBox="0 0 48 48" className="w-12 h-12">
        <path
          d="M24 39 C24 39 8 28.5 8 17.5 C8 11.8 12.6 8 17.6 8 C20.6 8 22.8 9.7 24 12 C25.2 9.7 27.4 8 30.4 8 C35.4 8 40 11.8 40 17.5 C40 28.5 24 39 24 39 Z"
          fill={accent}
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <ellipse cx="16" cy="15" rx="3" ry="1.8" transform="rotate(-30 16 15)" fill="#FFFFFF" opacity="0.7" />
      </svg>
    );
  }
  if (charm === 'star') {
    return (
      <svg viewBox="0 0 48 48" className="w-12 h-12">
        <path
          d="M24 6 L29.4 17.4 L42 19.2 L32.8 27.8 L35 40.2 L24 34.2 L13 40.2 L15.2 27.8 L6 19.2 L18.6 17.4 Z"
          fill="#FFE282"
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="23" r="1.8" fill={INK} />
        <circle cx="28" cy="23" r="1.8" fill={INK} />
        <path d="M22 27 C23.2 28.8 24.8 28.8 26 27" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (charm === 'crown') {
    return (
      <svg viewBox="0 0 48 48" className="w-12 h-12">
        <path
          d="M9 34 L6 16 L17 24 L24 11 L31 24 L42 16 L39 34 Z"
          fill="#FFE282"
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="26" r="3.4" fill="#FF9BB8" stroke={INK} strokeWidth="2" />
        <circle cx="15" cy="28" r="2.2" fill="#96D6F5" />
        <circle cx="33" cy="28" r="2.2" fill="#D5B5F7" />
      </svg>
    );
  }
  // Butterfly
  return (
    <svg viewBox="0 0 48 48" className="w-12 h-12">
      <ellipse cx="15" cy="20" rx="10" ry="8" transform="rotate(-22 15 20)" fill={accent} stroke={INK} strokeWidth="3" />
      <ellipse cx="33" cy="20" rx="10" ry="8" transform="rotate(22 33 20)" fill={accent} stroke={INK} strokeWidth="3" />
      <ellipse cx="17" cy="31" rx="7.5" ry="6" transform="rotate(18 17 31)" fill="#FFE282" stroke={INK} strokeWidth="2.8" />
      <ellipse cx="31" cy="31" rx="7.5" ry="6" transform="rotate(-18 31 31)" fill="#FFE282" stroke={INK} strokeWidth="2.8" />
      <rect x="22" y="14" width="4" height="22" rx="2" fill={INK} />
      <path d="M23 14 C21 10 18 9 16 10 M25 14 C27 10 30 9 32 10" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
};

export const SoundBubblePop: React.FC<SoundBubblePopProps> = ({
  onGoHome,
  villageFairies,
  onEarnStardust,
}) => {
  const [bubbles, setBubbles] = useState<BubbleItem[]>([]);
  const [bursts, setBursts] = useState<PopBurst[]>([]);
  const [greetingFairy, setGreetingFairy] = useState<{
    slotIndex: number;
    artwork: ColoredArtworkData;
    key: number;
  } | null>(null);
  const idRef = useRef<number>(1);
  const colorSeqRef = useRef<number>(0);
  const greetingTimerRef = useRef<number | null>(null);
  const mujiTimerRef = useRef<number | null>(null);
  const lastMujiAtRef = useRef<number>(-MUJI_COOLDOWN_MS);
  const audioLimiterRef = useRef(new ReactionAudioLimiter());
  const sparkleLimiterRef = useRef(new ReactionSparkleLimiter());
  const [showMujiPeek, setShowMujiPeek] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (greetingTimerRef.current) window.clearTimeout(greetingTimerRef.current);
      if (mujiTimerRef.current) window.clearTimeout(mujiTimerRef.current);
    };
  }, []);

  const createBubble = (initialY?: number, initialX?: number): BubbleItem => {
    const id = idRef.current++;
    const themeIdx = colorSeqRef.current++ % RAINBOW_THEMES.length;
    const tierDef = BUBBLE_SIZE_TIERS[id % BUBBLE_SIZE_TIERS.length];
    return {
      id,
      x: initialX ?? 10 + Math.random() * 80,
      y: initialY ?? 104 + Math.random() * 14,
      size: tierDef.size,
      sizeTier: tierDef.tier,
      speed: 6.8 + Math.random() * 4.4,
      swayAmp: 1.6 + Math.random() * 2.2,
      swayPhase: Math.random() * Math.PI * 2,
      themeIdx,
      charm: CHARMS[id % CHARMS.length],
    };
  };

  useEffect(() => {
    // Seed initial gentle rainbow bubbles spread across the sky
    const seeded: BubbleItem[] = Array.from({ length: 8 }, (_, idx) =>
      createBubble(22 + idx * 11, 12 + ((idx * 17) % 76))
    );
    setBubbles(seeded);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      setBubbles((prev) => {
        const moved = prev
          .map((b) => ({
            ...b,
            y: b.y - b.speed * dt,
            swayPhase: b.swayPhase + dt * 1.65,
          }))
          .filter((b) => b.y > -16);

        // Keep 8 to 10 calm floating bubbles on screen
        if (moved.length < 9 && Math.random() < dt * 2.4) {
          moved.push(createBubble());
        }
        return moved;
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handlePopBubble = (bubble: BubbleItem, e: React.PointerEvent) => {
    e.stopPropagation();
    soundEngine.unlock();

    // 크기 3단계에 따른 음 높이 + 반응 키트 소리 동시 4개 / 같은 음 80ms 간격 제한
    const tierOffset =
      bubble.sizeTier === 'small' ? 5 : bubble.sizeTier === 'medium' ? 3 : 0;
    const noteIdx = (bubble.themeIdx + tierOffset) % 7;
    const sfxKey = makeReactionKey('sfx', 'bubble', 'pop', `${bubble.sizeTier}_${noteIdx}`);
    if (audioLimiterRef.current.canPlay(sfxKey)) {
      soundEngine.playBubblePop(noteIdx);
    }
    onEarnStardust(ENTITLEMENTS_CONFIG.BUBBLE_POP_STARDUST_REWARD);

    // 별 방울 팝 시 무지 등장 (1마리, 30초 간격)
    if (bubble.charm === 'star' && !showMujiPeek) {
      const now = performance.now();
      if (now - lastMujiAtRef.current >= MUJI_COOLDOWN_MS) {
        lastMujiAtRef.current = now;
        setShowMujiPeek(true);
        if (mujiTimerRef.current) window.clearTimeout(mujiTimerRef.current);
        mujiTimerRef.current = window.setTimeout(() => {
          setShowMujiPeek(false);
        }, REACTION_KIT.COMPLETE_DURATION_MS);
      }
    }

    // 해당 색상의 구름 요정이 이미 마을에 입주해 있으면 화면 한쪽에서 얼굴을 내밀어 인사!
    const residentFairy = villageFairies[bubble.themeIdx];
    if (residentFairy) {
      soundEngine.playHarpGlissando((bubble.themeIdx % 3) + 1);
      setGreetingFairy({
        slotIndex: bubble.themeIdx,
        artwork: residentFairy,
        key: Date.now(),
      });
      if (greetingTimerRef.current) {
        window.clearTimeout(greetingTimerRef.current);
      }
      greetingTimerRef.current = window.setTimeout(() => {
        setGreetingFairy(null);
      }, 2400);
    }

    const theme = RAINBOW_THEMES[bubble.themeIdx];
    const displayX = bubble.x + Math.sin(bubble.swayPhase) * bubble.swayAmp;

    // 반짝임 초당 3회 이하 & 화면 파티클 총합 24개 상한 유지 (버스트당 6개 × 최대 4버스트 = 24개)
    const burstId = idRef.current++;
    setBubbles((prev) => prev.filter((b) => b.id !== bubble.id));

    if (sparkleLimiterRef.current.canFlash()) {
      const particles = Array.from({ length: 6 }, (_, idx) => {
        const angle = (Math.PI * 2 * idx) / 6 + (Math.random() - 0.5) * 0.3;
        const dist = 46 + Math.random() * 52;
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          color: RAINBOW_THEMES[(bubble.themeIdx + idx) % RAINBOW_THEMES.length].confetti,
          shape: REACTION_KIT.PARTICLE_KINDS[idx % 3],
          rot: (Math.random() - 0.5) * 240,
        };
      });

      setBursts((prev) => [
        ...prev.slice(-3),
        {
          id: burstId,
          x: displayX,
          y: bubble.y,
          size: bubble.size,
          borderColor: theme.border,
          particles,
        },
      ]);

      window.setTimeout(() => {
        setBursts((prev) => prev.filter((burst) => burst.id !== burstId));
      }, 820);
    }
  };

  // Tapping open sky gently spawns a fresh rainbow bubble right there!
  const handleSkyTap = (e: React.PointerEvent<HTMLDivElement>) => {
    soundEngine.unlock();
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(15, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    soundEngine.playSparkle();
    setBubbles((prev) => [...prev.slice(-11), createBubble(yPct, xPct)]);
  };

  return (
    <div
      onPointerDown={handleSkyTap}
      style={{ touchAction: 'none' }}
      className="relative w-full h-full bg-fairy-meadow overflow-hidden touch-none select-none"
    >
      {/* Fluffy Sky Clouds (무지개 아치는 홈 배경 한 곳에만 유지) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute top-10 left-[12%] w-40 opacity-80 animate-gentle-float">
          <svg viewBox="0 0 160 76" className="w-full h-auto">
            <path d="M32 64 C16 64 6 52 10 38 C14 24 28 18 42 22 C52 6 82 4 98 20 C114 14 136 24 138 40 C140 54 128 64 112 64 Z" fill="#FFFFFF" />
          </svg>
        </div>
        <div
          className="absolute top-20 right-[12%] w-36 opacity-75 animate-gentle-float"
          style={{ animationDelay: '2s' }}
        >
          <svg viewBox="0 0 160 76" className="w-full h-auto">
            <path d="M32 64 C16 64 6 52 10 38 C14 24 28 18 42 22 C52 6 82 4 98 20 C114 14 136 24 138 40 C140 54 128 64 112 64 Z" fill="#FFFFFF" />
          </svg>
        </div>
      </div>

      {/* 별 방울 팝 시 무지 깜짝 등장 (1마리, 30초 간격, 2.5초 표시) */}
      <AnimatePresence>
        {showMujiPeek && (
          <motion.div
            key="muji-peek"
            data-bubble-muji-peek="true"
            initial={{ x: -160, opacity: 0, rotate: -10 }}
            animate={{ x: 0, opacity: 1, rotate: 0 }}
            exit={{ x: -160, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 18 }}
            className="pointer-events-none fixed bottom-5 left-5 z-30 w-40 h-36 rounded-[30px] bg-white/95 border-[3px] border-[#5B4558] toy-card-shadow p-2 flex items-center justify-center"
          >
            <MujiArt />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top-Left Big Home Button (Zero Text) */}
      <div className="relative z-30 p-4 sm:p-5 inline-block" onPointerDown={(e) => e.stopPropagation()}>
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            soundEngine.playTap(2);
            onGoHome();
          }}
          aria-label="Home"
          className="w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
        >
          <Home className="w-8 h-8 stroke-[2.5]" />
        </motion.button>
      </div>

      {/* Floating 7-Color Pastel Rainbow Bubbles */}
      {bubbles.map((b) => {
        const theme = RAINBOW_THEMES[b.themeIdx];
        const xPos = b.x + Math.sin(b.swayPhase) * b.swayAmp;

        return (
          <button
            key={b.id}
            type="button"
            data-bubble-color-index={b.themeIdx}
            aria-label={`Pop ${b.charm} bubble`}
            onPointerDown={(e) => handlePopBubble(b, e)}
            style={{
              left: `${xPos}%`,
              top: `${b.y}%`,
              width: b.size,
              height: b.size,
              backgroundColor: theme.fill,
              borderColor: theme.border,
              boxShadow:
                'inset 0 8px 18px rgba(255,255,255,0.85), inset 0 -6px 14px rgba(180,140,210,0.18), 0 10px 24px -8px rgba(130,98,145,0.22)',
            }}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3.5px] flex items-center justify-center cursor-pointer active:scale-90 transition-transform backdrop-blur-[1px]"
          >
            {/* Pearlescent Soap Bubble Highlight Arc */}
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute inset-0 w-full h-full"
            >
              <path
                d="M24 38 C28 24 42 18 54 19"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="6.5"
                strokeLinecap="round"
                opacity="0.9"
              />
              <circle cx="20" cy="49" r="3.6" fill="#FFFFFF" opacity="0.88" />
            </svg>

            {/* Cute Charm Inside Bubble (Heart, Star, Crown, or Butterfly) */}
            <div className="pointer-events-none scale-95">
              <BubbleCharmSvg charm={b.charm} accent={theme.charmAccent} />
            </div>
          </button>
        );
      })}

      {/* Sparkly Rainbow Confetti Pop Bursts */}
      <div className="pointer-events-none absolute inset-0 z-[25] overflow-hidden" aria-hidden="true">
        <AnimatePresence>
          {bursts.map((burst) => (
            <div
              key={burst.id}
              className="absolute"
              style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
            >
              {/* Expanding Bubble Pop Ring */}
              <motion.div
                initial={{ scale: 0.7, opacity: 0.9 }}
                animate={{ scale: 1.65, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.42, ease: 'easeOut' }}
                style={{
                  width: burst.size,
                  height: burst.size,
                  borderColor: burst.borderColor,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px]"
              />

              {/* Rainbow Stars, Hearts & Sparkle Dots */}
              {burst.particles.map((p, idx) => (
                <motion.div
                  key={idx}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
                  animate={{
                    x: p.dx,
                    y: p.dy,
                    scale: [0.4, 1.2, 0.3],
                    opacity: [1, 1, 0],
                    rotate: p.rot,
                  }}
                  transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                >
                  {p.shape === 'star' && (
                    <svg width="24" height="24" viewBox="0 0 28 28">
                      <path
                        d="M14 2L17.4 9.2L25.2 10.3L19.5 15.7L20.9 23.5L14 19.8L7.1 23.5L8.5 15.7L2.8 10.3L10.6 9.2L14 2Z"
                        fill={p.color}
                        stroke="#FFFFFF"
                        strokeWidth="1.8"
                      />
                    </svg>
                  )}
                  {p.shape === 'heart' && (
                    <svg width="22" height="22" viewBox="0 0 28 28">
                      <path
                        d="M14 24 C14 24 4 17.6 4 10.4 C4 6.6 7 4 10.3 4 C12.3 4 13.4 5.1 14 6.2 C14.6 5.1 15.7 4 17.7 4 C21 4 24 6.6 24 10.4 C24 17.6 14 24 14 24 Z"
                        fill={p.color}
                        stroke="#FFFFFF"
                        strokeWidth="1.8"
                      />
                    </svg>
                  )}
                  {p.shape === 'dot' && (
                    <div
                      className="w-3.5 h-3.5 rounded-full border-2 border-white"
                      style={{ backgroundColor: p.color }}
                    />
                  )}
                </motion.div>
              ))}
            </div>
          ))}
        </AnimatePresence>
      </div>
      {/* 입주한 구름 요정이 해당 색상 버블 팝에 반응해 얼굴을 내밀어 인사하는 연출 */}
      <AnimatePresence>
        {greetingFairy && (
          <motion.div
            key={greetingFairy.key}
            data-bubble-greeting-fairy={greetingFairy.slotIndex}
            initial={{ y: 150, opacity: 0, scale: 0.78, rotate: -10 }}
            animate={{ y: 0, opacity: 1, scale: 1, rotate: [0, -6, 6, 0] }}
            exit={{ y: 150, opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed bottom-2 right-6 z-30 w-[190px] h-[175px] rounded-[36px] bg-white/85 border-[4px] shadow-xl p-2 flex items-center justify-center backdrop-blur-xs"
            style={{ borderColor: FAIRY_RAINBOW_PALETTE[greetingFairy.slotIndex] }}
          >
            <ColoringArtworkSvg
              templateId={greetingFairy.artwork.templateId}
              fills={greetingFairy.artwork.fills}
              strokesByRegion={greetingFairy.artwork.strokesByRegion}
              animated={true}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
