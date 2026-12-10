import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, RotateCw } from 'lucide-react';
import { AnimalPuzzleArt, PuzzlePieceId } from './AnimalPuzzleArt';
import { ConfettiStars } from './ConfettiStars';
import { ENTITLEMENTS_CONFIG } from '../config/entitlements';
import { addVillageExhibitionItem } from '../engine/villageStorage';
import { DungsilArt } from '../ep02/art/Ep02Characters';
import { soundEngine } from '../utils/soundEngine';

interface AnimalShadowPuzzleProps {
  onGoHome: () => void;
  stardust: number;
  onEarnStardust: (amount: number) => void;
}

const ALL_PIECES: PuzzlePieceId[] = ['baby-unicorn', 'cloud-fairy', 'rainbow-cloud'];

// Extra-forgiving magnetic snap radius so 4-year-old hands effortlessly land pieces
const MAGNETIC_PREVIEW_RADIUS = 215;
const MAGNETIC_SNAP_RADIUS = 225;

function shufflePieces(arr: PuzzlePieceId[]): PuzzlePieceId[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // Ensure tray order differs visually from target silhouette order for playful discovery
  if (copy.length >= 2 && copy.every((item, idx) => item === arr[idx])) {
    return [...copy.slice(1), copy[0]];
  }
  return copy;
}

interface SnapBurstParticle {
  id: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  color: string;
  shape: 'heart' | 'star';
  scale: number;
}

interface DragState {
  piece: PuzzlePieceId;
  pointerId: number;
  x: number;
  y: number;
  renderX: number;
  renderY: number;
  offsetX: number;
  offsetY: number;
  nearTarget: boolean;
}

const SNAP_COLORS = ['#FF9BB8', '#FFE282', '#D5B5F7', '#96D6F5', '#A3E0B5', '#FFB399'];

export const AnimalShadowPuzzle: React.FC<AnimalShadowPuzzleProps> = ({
  onGoHome,
  stardust,
  onEarnStardust,
}) => {
  const [pieceCount, setPieceCount] = useState<2 | 3>(2);
  const activePieces = ALL_PIECES.slice(0, pieceCount);
  const [trayOrder, setTrayOrder] = useState<PuzzlePieceId[]>(() =>
    shufflePieces(ALL_PIECES.slice(0, 2))
  );
  const [placed, setPlaced] = useState<Record<PuzzlePieceId, boolean>>({
    'baby-unicorn': false,
    'cloud-fairy': false,
    'rainbow-cloud': false,
  });
  const [drag, setDrag] = useState<DragState | null>(null);
  const [snapBursts, setSnapBursts] = useState<SnapBurstParticle[]>([]);
  const [confettiBurst, setConfettiBurst] = useState<number>(0);
  const [flyingStarsKey, setFlyingStarsKey] = useState<number>(0);

  const targetRefs = useRef<Record<PuzzlePieceId, HTMLDivElement | null>>({
    'baby-unicorn': null,
    'cloud-fairy': null,
    'rainbow-cloud': null,
  });
  const particleIdRef = useRef<number>(0);
  const rewardedThisRoundRef = useRef<boolean>(false);

  const placedCount = activePieces.filter((p) => placed[p]).length;
  const allPlaced = placedCount === activePieces.length;

  const handleSelectPieceCount = (nextCount: 2 | 3) => {
    soundEngine.unlock();
    soundEngine.playTap(nextCount + 2);
    setPieceCount(nextCount);
    setPlaced({
      'baby-unicorn': false,
      'cloud-fairy': false,
      'rainbow-cloud': false,
    });
    setTrayOrder(shufflePieces(ALL_PIECES.slice(0, nextCount)));
  };

  useEffect(() => {
    if (allPlaced && !rewardedThisRoundRef.current) {
      rewardedThisRoundRef.current = true;
      const timer = window.setTimeout(() => {
        soundEngine.playCelebration();
        setConfettiBurst((k) => k + 1);
        setFlyingStarsKey((k) => k + 1);
        onEarnStardust(ENTITLEMENTS_CONFIG.PUZZLE_COMPLETE_STARDUST_REWARD);
        addVillageExhibitionItem({
          source: 'puzzle',
          title: 'puzzle-complete',
          accentColor: '#8CCBF2',
        });
      }, 260);
      return () => window.clearTimeout(timer);
    }
    if (!allPlaced) {
      rewardedThisRoundRef.current = false;
    }
  }, [allPlaced, onEarnStardust]);

  const spawnLocalHeartsAndStars = (cx: number, cy: number) => {
    const burst: SnapBurstParticle[] = Array.from({ length: 16 }, (_, idx) => {
      const angle = (Math.PI * 2 * idx) / 16 + (Math.random() - 0.5) * 0.3;
      const dist = 58 + Math.random() * 76;
      return {
        id: ++particleIdRef.current,
        cx,
        cy,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - 14,
        color: SNAP_COLORS[idx % SNAP_COLORS.length],
        shape: idx % 2 === 0 ? 'heart' : 'star',
        scale: 0.8 + Math.random() * 0.5,
      };
    });

    setSnapBursts((prev) => [...prev, ...burst]);
    window.setTimeout(() => {
      const ids = new Set(burst.map((b) => b.id));
      setSnapBursts((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 950);
  };

  const getTargetMetrics = (
    piece: PuzzlePieceId,
    cx: number,
    cy: number
  ): { dist: number; targetCx: number; targetCy: number; snapRadius: number } => {
    const el = targetRefs.current[piece];
    if (!el) {
      return { dist: Infinity, targetCx: cx, targetCy: cy, snapRadius: MAGNETIC_SNAP_RADIUS };
    }
    const rect = el.getBoundingClientRect();
    const targetCx = rect.left + rect.width / 2;
    const targetCy = rect.top + rect.height / 2;
    const dist = Math.hypot(cx - targetCx, cy - targetCy);
    // Scale tolerance with target box size while guaranteeing >= 225px
    const snapRadius = Math.max(MAGNETIC_SNAP_RADIUS, Math.max(rect.width, rect.height) * 1.05);
    return { dist, targetCx, targetCy, snapRadius };
  };

  const handlePiecePointerDown = (
    piece: PuzzlePieceId,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (placed[piece]) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture errors
    }
    soundEngine.unlock();
    soundEngine.playWoodPick();

    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    setDrag({
      piece,
      pointerId: e.pointerId,
      x: centerX,
      y: centerY,
      renderX: centerX,
      renderY: centerY,
      offsetX: e.clientX - centerX,
      offsetY: e.clientY - centerY,
      nearTarget: false,
    });
  };

  const handlePiecePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();
    const nextX = e.clientX - drag.offsetX;
    const nextY = e.clientY - drag.offsetY;
    const { dist, targetCx, targetCy, snapRadius } = getTargetMetrics(drag.piece, nextX, nextY);
    const previewRadius = Math.max(MAGNETIC_PREVIEW_RADIUS, snapRadius - 8);
    const isNear = dist < previewRadius;

    // Gentle magnetic attraction pull toward the silhouette center when within range
    const pullStrength = isNear ? Math.min(0.38, (1 - dist / previewRadius) * 0.45) : 0;
    const renderX = nextX + (targetCx - nextX) * pullStrength;
    const renderY = nextY + (targetCy - nextY) * pullStrength;

    setDrag((prev) =>
      prev
        ? {
            ...prev,
            x: nextX,
            y: nextY,
            renderX,
            renderY,
            nearTarget: isNear,
          }
        : null
    );
  };

  const handlePiecePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    const hasCoords = !(e.type === 'pointercancel' && e.clientX === 0 && e.clientY === 0);
    const finalX = hasCoords ? e.clientX - drag.offsetX : drag.x;
    const finalY = hasCoords ? e.clientY - drag.offsetY : drag.y;
    const { dist, targetCx, targetCy, snapRadius } = getTargetMetrics(
      drag.piece,
      finalX,
      finalY
    );

    if (dist <= snapRadius || drag.nearTarget) {
      const newCount = placedCount + 1;
      setPlaced((prev) => ({ ...prev, [drag.piece]: true }));
      soundEngine.playHarpGlissando(newCount);
      spawnLocalHeartsAndStars(targetCx, targetCy);
    } else {
      soundEngine.playSoftReturn();
    }

    setDrag(null);
  };

  const handlePlayAgain = () => {
    soundEngine.unlock();
    soundEngine.playHarpGlissando(3);
    setPlaced({
      'baby-unicorn': false,
      'cloud-fairy': false,
      'rainbow-cloud': false,
    });
    setTrayOrder(shufflePieces(ALL_PIECES.slice(0, pieceCount)));
  };

  return (
    <div
      style={{ touchAction: 'none' }}
      className="relative w-full h-full bg-pastel-cream flex flex-col justify-between overflow-hidden touch-none"
    >
      <ConfettiStars burstKey={confettiBurst} originX={50} originY={42} count={46} />

      {/* W3 퍼즐 완성 썸네일 0.8초 포물선 마을 이사 연출 */}
      <AnimatePresence>
        {flyingStarsKey > 0 && allPlaced && (
          <motion.div
            key={`puzzle-fly-${flyingStarsKey}`}
            data-puzzle-fly-village="true"
            initial={{ left: '50%', top: '48%', scale: 1, opacity: 1 }}
            animate={{
              left: ['50%', '72%', '90%'],
              top: ['48%', '18%', '8%'],
              scale: [1, 0.78, 0.3],
              opacity: [1, 1, 0],
            }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full bg-[#8CCBF2] border-[3px] border-[#5B4558] toy-card-shadow p-2"
          >
            <AnimalPuzzleArt piece="baby-unicorn" mode="colored" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Local Heart & Star Snap Particles */}
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
        <AnimatePresence>
          {snapBursts.map((p) => (
            <motion.div
              key={p.id}
              initial={{ x: p.cx, y: p.cy, scale: 0.3, opacity: 1 }}
              animate={{
                x: p.cx + p.tx,
                y: p.cy + p.ty,
                scale: [0.3, p.scale * 1.15, 0.25],
                opacity: [1, 1, 0],
                rotate: p.shape === 'star' ? 160 : 25,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              {p.shape === 'heart' ? (
                <svg width="26" height="26" viewBox="0 0 32 32">
                  <path
                    d="M16 27.5 C16 27.5 4.5 20.2 4.5 11.8 C4.5 7.4 8 4.5 11.8 4.5 C14.1 4.5 15.4 5.8 16 7 C16.6 5.8 17.9 4.5 20.2 4.5 C24 4.5 27.5 7.4 27.5 11.8 C27.5 20.2 16 27.5 16 27.5 Z"
                    fill={p.color}
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                  />
                </svg>
              ) : (
                <svg width="26" height="26" viewBox="0 0 32 32">
                  <path
                    d="M16 2.5L19.9 10.6L28.8 11.8L22.3 18L23.9 26.8L16 22.5L8.1 26.8L9.7 18L3.2 11.8L12.1 10.6L16 2.5Z"
                    fill={p.color}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                </svg>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Top Bar: Big Home Button + Visual Star Progress Dots (Zero Text) */}
      <div className="relative z-20 flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            soundEngine.unlock();
            soundEngine.playTap(2);
            onGoHome();
          }}
          aria-label="Home"
          className="w-[72px] h-[72px] rounded-full bg-white border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
        >
          <Home className="w-8 h-8 stroke-[2.5]" />
        </motion.button>

        {/* 2/3 조각 썸네일 선택기 (기본 2조각, 글자 없음) + 별 진행 표시 */}
        <div className="flex items-center gap-3">
          <div
            data-puzzle-piece-selector={pieceCount}
            className="flex items-center gap-1.5 bg-white/95 p-1.5 rounded-full border-[3px] border-[#5B4558] toy-btn-shadow"
          >
            {([2, 3] as const).map((cnt) => {
              const active = pieceCount === cnt;
              return (
                <button
                  key={cnt}
                  type="button"
                  data-piece-count-btn={cnt}
                  aria-label={`${cnt}조각 퍼즐`}
                  onClick={() => handleSelectPieceCount(cnt)}
                  className={`min-w-16 h-12 px-3 rounded-full border-2 flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#FFB52E] border-[#5B4558]'
                      : 'bg-[#FAF4FA] border-transparent'
                  }`}
                >
                  {Array.from({ length: cnt }, (_, d) => (
                    <span
                      key={d}
                      className="w-3.5 h-3.5 rounded-full bg-[#5B4558]"
                    />
                  ))}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 bg-white/95 px-5 py-2.5 rounded-full border-[3px] border-[#5B4558] toy-btn-shadow">
            {activePieces.map((id, i) => {
              const lit = i < placedCount;
              return (
                <motion.div
                  key={id}
                  animate={lit ? { scale: [1, 1.32, 1], rotate: [0, 12, 0] } : { scale: 1 }}
                  transition={{ duration: 0.45 }}
                >
                  <svg width="32" height="32" viewBox="0 0 32 32">
                    <path
                      d="M16 3L19.9 11L28.6 12.2L22.3 18.2L23.8 26.8L16 22.6L8.2 26.8L9.7 18.2L3.4 12.2L12.1 11L16 3Z"
                      fill={lit ? '#FFB52E' : 'none'}
                      stroke="#5B4558"
                      strokeWidth="2.4"
                      strokeDasharray={lit ? undefined : '4 3'}
                      strokeLinejoin="round"
                    />
                  </svg>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* 우측 상단 누적 별가루 보상 카운터 */}
        <motion.div
          key={`dust-${stardust}`}
          initial={{ scale: 1 }}
          animate={{ scale: [1, 1.18, 1] }}
          transition={{ duration: 0.35 }}
          data-stardust-counter={stardust}
          aria-label={`별가루 ${stardust}`}
          className="h-14 px-4 rounded-full bg-white/92 border-[3px] border-[#F7DFAC] toy-btn-shadow flex items-center gap-2"
        >
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
            <path
              d="M16 2.5L19.9 10.6L28.8 11.8L22.3 18L23.9 26.8L16 22.5L8.1 26.8L9.7 18L3.2 11.8L12.1 10.6L16 2.5Z"
              fill="#FFE282"
              stroke="#D9A726"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-display text-lg font-bold text-[#6B506E] tabular-nums">
            {stardust}
          </span>
        </motion.div>
      </div>

      {/* 퍼즐 완성 시 우측 상단 별가루 카운터로 날아가는 별가루 보상 연출 */}
      {flyingStarsKey > 0 && (
        <div
          key={flyingStarsKey}
          className="pointer-events-none fixed inset-0 z-45 overflow-hidden"
          aria-hidden="true"
        >
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <motion.div
              key={idx}
              initial={{
                left: `${42 + idx * 3}%`,
                top: '44%',
                scale: 0.5,
                opacity: 1,
              }}
              animate={{
                left: '90%',
                top: '5%',
                scale: [0.6, 1.25, 0.5],
                opacity: [1, 1, 0],
                rotate: 220,
              }}
              transition={{
                duration: 0.85,
                delay: idx * 0.07,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <svg width="28" height="28" viewBox="0 0 32 32">
                <path
                  d="M16 2.5L19.9 10.6L28.8 11.8L22.3 18L23.9 26.8L16 22.5L8.1 26.8L9.7 18L3.2 11.8L12.1 10.6L16 2.5Z"
                  fill="#FFE282"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </svg>
            </motion.div>
          ))}
        </div>
      )}

      {/* W5 마지막 조각 완성 시 숨은 친구(둥실) 깜짝 등장 */}
      <AnimatePresence>
        {allPlaced && (
          <motion.div
            key="puzzle-hidden-friend"
            data-puzzle-hidden-friend="true"
            initial={{ y: 120, opacity: 0, scale: 0.7 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 230, damping: 16 }}
            className="pointer-events-none fixed bottom-5 right-6 z-40 w-40 h-28 rounded-[28px] bg-white/95 border-[3px] border-[#5B4558] toy-card-shadow p-2 flex items-center justify-center"
          >
            <DungsilArt />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Pastel Storybook Puzzle Board with 3 Shadows */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-10 gap-5 sm:gap-7 min-h-0">
        <div
          className={`w-full max-w-4xl bg-[#FAF1FA]/95 border-[3px] border-[#5B4558] rounded-[40px] px-5 sm:px-10 py-6 sm:py-8 toy-card-shadow grid ${
            pieceCount === 2 ? 'grid-cols-2' : 'grid-cols-3'
          } gap-4 sm:gap-8 items-center justify-items-center`}
        >
          {activePieces.map((piece) => {
            const isPlaced = placed[piece];
            const isNear = drag?.piece === piece && drag.nearTarget;

            return (
              <div
                key={piece}
                data-puzzle-target={piece}
                ref={(el) => {
                  targetRefs.current[piece] = el;
                }}
                className={`relative w-[135px] h-[135px] sm:w-[195px] sm:h-[188px] lg:w-[220px] lg:h-[210px] rounded-[30px] flex items-center justify-center p-2 transition-all duration-200 ${
                  isNear
                    ? 'bg-[#FFEAF3] ring-4 ring-[#FF9BB8] scale-[1.05]'
                    : 'bg-[#F3E8F6]/70'
                }`}
              >
                {/* Silhouette Shadow */}
                <div className="w-full h-full pointer-events-none">
                  <AnimalPuzzleArt piece={piece} mode="shadow" highlighted={isNear} />
                </div>

                {/* Snapped Full-Color Piece */}
                <AnimatePresence>
                  {isPlaced && (
                    <motion.div
                      initial={{ scale: 0.72, opacity: 0.5 }}
                      animate={
                        allPlaced
                          ? {
                              scale: [1, 1.07, 1],
                              rotate: [0, -3, 3, 0],
                              opacity: 1,
                            }
                          : {
                              scale: [0.85, 1.15, 0.96, 1.03, 1],
                              opacity: 1,
                            }
                      }
                      transition={
                        allPlaced
                          ? { duration: 1.2, repeat: Infinity, repeatDelay: 0.8 }
                          : { duration: 0.48, ease: [0.16, 1, 0.3, 1] }
                      }
                      className="absolute inset-2 pointer-events-none drop-shadow-md"
                    >
                      <AnimalPuzzleArt piece={piece} mode="colored" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Bottom Tray of Draggable Pieces OR Big Play Again Arrow Button */}
        <div className="w-full max-w-3xl h-[165px] sm:h-[192px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            {allPlaced ? (
              <motion.button
                key="play-again"
                type="button"
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.7, opacity: 0 }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={handlePlayAgain}
                aria-label="Play again"
                className="w-[96px] h-[96px] rounded-full bg-[#FF9BB8] border-[5px] border-white text-white toy-card-shadow flex items-center justify-center cursor-pointer"
              >
                <RotateCw className="w-12 h-12 stroke-[3]" />
              </motion.button>
            ) : (
              <motion.div
                key="piece-tray"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className="w-full bg-white/85 border-[3px] border-[#E7D8EC] rounded-[34px] px-6 py-3 grid grid-cols-3 gap-4 items-center justify-items-center toy-btn-shadow"
              >
                {trayOrder.map((piece) => {
                  const isPlaced = placed[piece];
                  const isBeingDragged = drag?.piece === piece;

                  return (
                    <div
                      key={piece}
                      className="w-[128px] h-[128px] sm:w-[162px] sm:h-[156px] flex items-center justify-center"
                    >
                      {!isPlaced && (
                        <div
                          data-puzzle-piece={piece}
                          aria-label={`Drag ${piece} puzzle piece`}
                          onPointerDown={(e) => handlePiecePointerDown(piece, e)}
                          onPointerMove={handlePiecePointerMove}
                          onPointerUp={handlePiecePointerUp}
                          onPointerCancel={handlePiecePointerUp}
                          style={{ touchAction: 'none' }}
                          className={`w-full h-full p-1 touch-none cursor-grab active:cursor-grabbing transition-transform ${
                            isBeingDragged
                              ? 'opacity-0 scale-95'
                              : 'hover:scale-105 drop-shadow-md'
                          }`}
                        >
                          <AnimalPuzzleArt piece={piece} mode="colored" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Active Floating Dragged Piece */}
      {drag && (
        <div
          className={`pointer-events-none fixed z-50 w-[160px] h-[155px] sm:w-[205px] sm:h-[198px] -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl transition-transform duration-75 ${
            drag.nearTarget ? 'scale-110' : 'scale-105'
          }`}
          style={{
            left: drag.renderX,
            top: drag.renderY,
          }}
        >
          <AnimalPuzzleArt piece={drag.piece} mode="colored" />
        </div>
      )}
    </div>
  );
};
