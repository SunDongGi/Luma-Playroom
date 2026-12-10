// 무지개 구름 성 마을 (중심 모듈)
// - 7색 구름 요정 7명의 자리를 아치형으로 배치하고, 입주 요정·반짝이는 빈 액자·잠긴 자리를 구분한다.
// - 무료 상태에서도 요정 2명 입주 + 기본 스티커 5종을 별가루 없이 즉시 꾸밀 수 있으며,
//   모든 배치 상태는 localStorage에 자동 저장된다.

import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Home, Camera, RotateCcw, Lock, Sparkles } from 'lucide-react';
import {
  ColoredArtworkData,
  FAIRY_RAINBOW_PALETTE,
  STICKER_ASSETS,
  getAssetById,
} from '../assets/themes/cloud-rainbow';
import {
  ENTITLEMENTS_CONFIG,
  isFairySlotUnlocked,
  isStickerUnlocked,
} from '../config/entitlements';
import {
  VILLAGE_SLOTS_PER_HILL,
  VillageExhibitionItem,
  loadVillageItemsState,
} from '../engine/villageStorage';
import {
  ColoringArtworkSvg,
  renderDetailElement,
  renderPartShape,
} from './ColoringTemplates';
import { ConfettiStars } from './ConfettiStars';
import { soundEngine } from '../utils/soundEngine';

export interface PlacedVillageSticker {
  id: number;
  assetId: string;
  x: number; // %
  y: number; // %
  scale: number;
  rotate: number;
}

interface StickerPlaygroundProps {
  onGoHome: () => void;
  isUnlocked: boolean;
  stardust: number;
  villageFairies: Record<number, ColoredArtworkData>;
  placedStickers: PlacedVillageSticker[];
  onChangePlacedStickers: React.Dispatch<React.SetStateAction<PlacedVillageSticker[]>>;
  onOpenColoringForFairy: (fairyIndex: number) => void;
  onRequestParents: () => void;
}

const INK = '#5B4558';

/** 7색 구름 요정 7명의 무지개 아치형 마을 자리 좌표 (% 기준) */
const FAIRY_SLOT_POSITIONS: Array<{ x: number; y: number }> = [
  { x: 14, y: 58 }, // 0: 빨강 (무료)
  { x: 26, y: 34 }, // 1: 주황 (무료)
  { x: 41, y: 24 }, // 2: 노랑 (구독)
  { x: 59, y: 24 }, // 3: 초록 (구독)
  { x: 74, y: 34 }, // 4: 파랑 (구독)
  { x: 86, y: 58 }, // 5: 남색 (구독)
  { x: 50, y: 66 }, // 6: 보라 (구독, 성 앞마당)
];

/** 매니페스트 항목으로부터 스티커 SVG 렌더링 */
const StickerGraphic: React.FC<{ assetId: string }> = ({ assetId }) => {
  const asset = getAssetById('sticker', assetId) ?? STICKER_ASSETS[0];
  const outlineWidth = asset.svgData.outlineWidth ?? 4.5;

  return (
    <svg viewBox={asset.svgData.viewBox} className="w-full h-full">
      {asset.parts.map((part) => (
        <g key={part.id} data-part-group={part.groupId}>
          {renderPartShape(part, {
            fill: part.defaultFill ?? '#FFFDFD',
            stroke: INK,
            strokeWidth: outlineWidth,
            strokeLinejoin: 'round',
            strokeLinecap: 'round',
          })}
        </g>
      ))}
      {asset.svgData.details && (
        <g data-part-details="true">
          {asset.svgData.details.map((detail, idx) => renderDetailElement(detail, idx))}
        </g>
      )}
    </svg>
  );
};

/** 아직 입주하지 않은 빈 액자용 구름 요정 실루엣 */
const EmptyFairySilhouette: React.FC<{ accentColor: string }> = ({ accentColor }) => (
  <svg viewBox="0 0 240 230" className="w-full h-full opacity-80">
    <g
      fill="#FFFFFF"
      fillOpacity="0.65"
      stroke={accentColor}
      strokeWidth="5.5"
      strokeDasharray="9 7"
      strokeLinejoin="round"
    >
      <path d="M72 88 C44 76 24 90 28 112 C22 128 36 146 58 140 C68 136 74 128 78 118 Z" />
      <path d="M168 88 C196 76 216 90 212 112 C218 128 204 146 182 140 C172 136 166 128 162 118 Z" />
      <path d="M78 148 C68 156 68 174 80 182 C78 198 94 210 112 204 C120 210 130 210 138 204 C156 210 172 198 170 182 C182 174 182 156 172 148 C162 134 146 128 120 128 C94 128 86 134 78 148 Z" />
      <path d="M68 100 C66 66 90 48 120 48 C150 48 174 66 172 100 C170 132 150 148 120 148 C90 148 70 132 68 100 Z" />
      <path d="M90 50 A30 30 0 0 1 150 50 Z" fill={accentColor} fillOpacity="0.35" />
    </g>
  </svg>
);

export const StickerPlayground: React.FC<StickerPlaygroundProps> = ({
  onGoHome,
  isUnlocked,
  stardust,
  villageFairies,
  placedStickers,
  onChangePlacedStickers,
  onOpenColoringForFairy,
  onRequestParents,
}) => {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dancingSlot, setDancingSlot] = useState<number | null>(null);
  const [confettiBurst, setConfettiBurst] = useState<number>(0);
  const [exhibitionItems] = useState<VillageExhibitionItem[]>(() => loadVillageItemsState().items);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const draggedOverThresholdRef = useRef<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const idRef = useRef<number>(Date.now());

  const handleFairySlotClick = (slotIndex: number) => {
    soundEngine.unlock();
    const resident = villageFairies[slotIndex];
    const unlocked = isFairySlotUnlocked(slotIndex, isUnlocked);

    // 1. 이미 입주한 구름 요정 터치 → 통통 춤추며 인사 + 오르골/하프 소리
    if (resident) {
      soundEngine.playHarpGlissando((slotIndex % 3) + 1);
      setDancingSlot(slotIndex);
      setConfettiBurst((k) => k + 1);
      window.setTimeout(() => {
        setDancingSlot((cur) => (cur === slotIndex ? null : cur));
      }, 950);
      return;
    }

    // 2. 열려 있는 빈 액자 터치 → 해당 요정의 매직 색칠북으로 바로 이동
    if (unlocked) {
      soundEngine.playTap(slotIndex + 3);
      onOpenColoringForFairy(slotIndex);
      return;
    }

    // 3. 잠긴 자리 터치 → 부모 관문(구독 체험 목업) 열기
    soundEngine.playTap(1);
    onRequestParents();
  };

  const handleAddSticker = (assetId: string, idx: number) => {
    soundEngine.unlock();
    if (!isStickerUnlocked(idx, isUnlocked)) {
      soundEngine.playTap(1);
      onRequestParents();
      return;
    }

    soundEngine.playHarpGlissando((idx % 3) + 1);
    const id = ++idRef.current;
    const isCharacter =
      assetId === 'sticker-baby-unicorn' ||
      assetId === 'sticker-cloud-fairy' ||
      assetId === 'sticker-rainbow-cloud';

    onChangePlacedStickers((prev) => [
      ...prev.slice(-24),
      {
        id,
        assetId,
        x: 20 + Math.random() * 60,
        y: 34 + Math.random() * 42,
        scale: isCharacter ? 1.05 : 0.85,
        rotate: (Math.random() - 0.5) * 14,
      },
    ]);
  };

  const handleStickerPointerDown = (id: number, e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 합성 이벤트 예외 무시
    }
    soundEngine.unlock();
    soundEngine.playWoodPick();
    setDraggingId(id);
    onChangePlacedStickers((prev) => {
      const target = prev.find((s) => s.id === id);
      if (!target) return prev;
      return [...prev.filter((s) => s.id !== id), target];
    });
  };

  const handleStickerPointerMove = (id: number, e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingId !== id || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(12, Math.min(84, ((e.clientY - rect.top) / rect.height) * 100));
    onChangePlacedStickers((prev) => prev.map((s) => (s.id === id ? { ...s, x, y } : s)));
  };

  const handleStickerPointerUp = (id: number) => {
    if (draggingId === id) {
      soundEngine.playTap(5);
      setDraggingId(null);
    }
  };

  return (
    <div
      style={{ touchAction: 'none' }}
      className="relative w-full h-full bg-fairy-meadow flex flex-col justify-between overflow-hidden touch-none"
    >
      <ConfettiStars burstKey={confettiBurst} originX={50} originY={46} count={40} />

      {/* 파스텔 무지개 구름 성 마을 무대 */}
      <div ref={stageRef} className="relative flex-1 w-full overflow-hidden">
        <svg
          viewBox="0 0 1200 620"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          {/* 중앙 파스텔 구름 성 (무지개 아치는 홈 배경 한 곳에만 유지) */}
          <g transform="translate(415, 195)">
            <rect x="44" y="132" width="64" height="175" rx="8" fill="#FDE8F3" stroke={INK} strokeWidth="5" />
            <path d="M32 136 L76 62 L120 136 Z" fill="#D5B8FA" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <rect x="262" y="132" width="64" height="175" rx="8" fill="#FDE8F3" stroke={INK} strokeWidth="5" />
            <path d="M250 136 L294 62 L338 136 Z" fill="#D5B8FA" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <rect x="100" y="114" width="170" height="193" rx="10" fill="#FFF9FC" stroke={INK} strokeWidth="5" />
            <path d="M132 114 L185 26 L238 114 Z" fill="#FFA8C6" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M185 26 V4 L214 14 L185 24" fill="#FFE282" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
            <path d="M150 307 V232 A35 35 0 0 1 220 232 V307 Z" fill="#C9E7FA" stroke={INK} strokeWidth="5" />
            <path
              d="M185 144 L190 156 L203 158 L193 167 L196 180 L185 173 L174 180 L177 167 L167 158 L180 156 Z"
              fill="#FFE282"
              stroke={INK}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          </g>

          {/* 부드러운 파스텔 언덕 */}
          <path d="M-40 530 Q300 440 620 510 T1240 490 L1240 640 L-40 640 Z" fill="#D7F0DC" />
          <path d="M-40 565 Q420 495 820 555 T1240 530 L1240 640 L-40 640 Z" fill="#C6E7CE" />
        </svg>

        {/* 상단 컨트롤: 홈 + 누적 별가루 뱃지 + 스티커 초기화/축하 카메라 (64x64px 이상) */}
        <div className="relative z-30 flex items-center justify-between px-5 pt-4">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playTap(2);
              onGoHome();
            }}
            aria-label="Home"
            className="w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
          >
            <Home className="w-8 h-8 stroke-[2.5]" />
          </motion.button>

          {/* 누적 별가루 표시 (차감 없음, 아이콘 + 숫자) */}
          <div
            data-stardust-counter={stardust}
            aria-label={`별가루 ${stardust}`}
            className="h-14 px-5 rounded-full bg-white/95 border-[3px] border-[#5B4558] toy-btn-shadow flex items-center gap-2.5"
          >
            <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
              <path
                d="M16 2.5L19.9 10.6L28.8 11.8L22.3 18L23.9 26.8L16 22.5L8.1 26.8L9.7 18L3.2 11.8L12.1 10.6L16 2.5Z"
                fill="#FFB52E"
                stroke="#5B4558"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-display text-xl font-bold text-[#5B4558] tabular-nums">
              {stardust}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playSoftReturn();
                onChangePlacedStickers([]);
              }}
              aria-label="Clear stickers"
              className="w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-7 h-7 stroke-[2.5]" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playCameraSave();
                setConfettiBurst((k) => k + 1);
              }}
              aria-label="Celebrate sticker scene"
              className="w-[72px] h-[72px] rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
            >
              <Camera className="w-8 h-8 stroke-[2.5]" />
            </motion.button>
          </div>
        </div>

        {/* 7색 구름 요정 7명의 마을 자리 (입주 요정 / 반짝이는 빈 액자 / 잠긴 자리) */}
        {Array.from({ length: ENTITLEMENTS_CONFIG.TOTAL_FAIRY_SLOTS }, (_, slotIndex) => {
          const pos = FAIRY_SLOT_POSITIONS[slotIndex];
          const accent = FAIRY_RAINBOW_PALETTE[slotIndex];
          const resident = villageFairies[slotIndex];
          const unlocked = isFairySlotUnlocked(slotIndex, isUnlocked);
          const isDancing = dancingSlot === slotIndex;
          const slotState = resident ? 'occupied' : unlocked ? 'empty' : 'locked';

          return (
            <motion.button
              key={slotIndex}
              type="button"
              data-fairy-slot={slotIndex}
              data-fairy-slot-state={slotState}
              data-village-artwork={resident ? resident.artworkId : undefined}
              aria-label={
                resident
                  ? `입주한 구름 요정 ${slotIndex + 1} 인사하기`
                  : unlocked
                  ? `빈 액자 ${slotIndex + 1} 색칠하기`
                  : `잠긴 구름 요정 자리 ${slotIndex + 1}`
              }
              onClick={() => handleFairySlotClick(slotIndex)}
              animate={
                isDancing
                  ? { y: [0, -22, 0, -14, 0], scale: [1, 1.15, 0.96, 1.1, 1], rotate: [0, -8, 8, -4, 0] }
                  : { y: 0, scale: 1, rotate: 0 }
              }
              transition={{ duration: 0.85, ease: 'easeInOut' }}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                borderColor: resident ? '#FFFFFF' : accent,
              }}
              className={`absolute z-15 -translate-x-1/2 -translate-y-1/2 w-[112px] h-[112px] sm:w-[128px] sm:h-[128px] rounded-[32px] flex items-center justify-center p-1.5 cursor-pointer transition-shadow ${
                resident
                  ? 'bg-white/45 border-[3px] shadow-md backdrop-blur-[1px]'
                  : unlocked
                  ? 'bg-white/60 border-[3px] border-dashed shadow-sm'
                  : 'bg-white/50 border-[3px] border-dashed opacity-90'
              }`}
            >
              {resident ? (
                <div className="w-full h-full pointer-events-none">
                  <ColoringArtworkSvg
                    templateId={resident.templateId}
                    fills={resident.fills}
                    strokesByRegion={resident.strokesByRegion}
                    animated={true}
                  />
                </div>
              ) : (
                <div className="relative w-full h-full flex items-center justify-center pointer-events-none">
                  <EmptyFairySilhouette accentColor={accent} />
                  {unlocked ? (
                    <span
                      className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-white border-2 shadow-sm flex items-center justify-center animate-soft-twinkle"
                      style={{ borderColor: accent }}
                    >
                      <Sparkles className="w-4 h-4" style={{ color: accent }} />
                    </span>
                  ) : (
                    <span className="absolute -top-2 -right-2 w-10 h-10 rounded-full bg-[#FFE28A] border-[3px] border-white shadow-md flex items-center justify-center">
                      <Lock className="w-5 h-5 text-[#5B4558] stroke-[2.5]" />
                    </span>
                  )}
                </div>
              )}

              {/* 하단 7색 구분 점 */}
              <span
                className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full border-[3px] border-white shadow-sm"
                style={{ backgroundColor: accent }}
              />
            </motion.button>
          );
        })}

        {/* W2 전시 슬롯 8칸 (점선 원 + 풀, 물음표·자물쇠·숫자 없음, 드래그 12px 이상 시 탭 반응 차단) */}
        <div
          data-village-exhibition-slots="8"
          className="absolute bottom-3 inset-x-6 z-10 flex items-center justify-center gap-3 pointer-events-auto"
          onPointerDown={(e) => {
            pointerStartRef.current = { x: e.clientX, y: e.clientY };
            draggedOverThresholdRef.current = false;
          }}
          onPointerMove={(e) => {
            if (!pointerStartRef.current) return;
            if (
              Math.hypot(
                e.clientX - pointerStartRef.current.x,
                e.clientY - pointerStartRef.current.y
              ) >= 12
            ) {
              draggedOverThresholdRef.current = true;
            }
          }}
        >
          {Array.from({ length: VILLAGE_SLOTS_PER_HILL }, (_, slotIdx) => {
            const item = exhibitionItems[slotIdx];
            return (
              <motion.button
                key={slotIdx}
                type="button"
                data-exhibition-slot={slotIdx}
                data-slot-source={item?.source ?? 'empty'}
                aria-label={item ? item.title : `전시 자리 ${slotIdx + 1}`}
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  if (draggedOverThresholdRef.current) return;
                  soundEngine.unlock();
                  soundEngine.playTap((slotIdx % 6) + 2);
                }}
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                  item
                    ? 'bg-white border-[3px] border-[#5B4558] toy-btn-shadow'
                    : 'bg-white/55 border-2 border-dashed border-[#5B4558]/45'
                }`}
              >
                {item ? (
                  <span
                    className="w-9 h-9 rounded-full border-2 border-[#5B4558] flex items-center justify-center"
                    style={{ backgroundColor: item.accentColor }}
                  >
                    <Sparkles className="w-5 h-5 text-[#5B4558]" />
                  </span>
                ) : (
                  <svg viewBox="0 0 36 36" className="w-7 h-7" aria-hidden="true">
                    <path
                      d="M18 26 V16 M18 22 C13 18 11 14 14 11 C17 13 18 17 18 22 Z M18 22 C23 18 25 14 22 11 C19 13 18 17 18 22 Z"
                      fill="#7FD8C3"
                      stroke="#5B4558"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* 배치된 드래그 가능 꾸미기 소품 스티커들 */}
        {placedStickers.map((s) => (
          <motion.div
            key={s.id}
            data-placed-sticker={s.assetId}
            initial={{ scale: 0.25, opacity: 0 }}
            animate={{ scale: draggingId === s.id ? s.scale * 1.12 : s.scale, opacity: 1, rotate: s.rotate }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            onPointerDown={(e) => handleStickerPointerDown(s.id, e)}
            onPointerMove={(e) => handleStickerPointerMove(s.id, e)}
            onPointerUp={() => handleStickerPointerUp(s.id)}
            onPointerCancel={() => handleStickerPointerUp(s.id)}
            style={{ left: `${s.x}%`, top: `${s.y}%`, touchAction: 'none' }}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2 w-[96px] h-[96px] sm:w-[112px] sm:h-[112px] touch-none cursor-grab active:cursor-grabbing drop-shadow-lg"
          >
            <StickerGraphic assetId={s.assetId} />
          </motion.div>
        ))}
      </div>

      {/* 하단 글자 없는 스티커 트레이 (무료 5종 즉시 꾸미기 + 잠긴 스티커 자물쇠) */}
      <div className="relative z-30 px-4 pb-4 pt-2 flex justify-center shrink-0">
        <div
          data-scrollable="true"
          style={{ touchAction: 'pan-x' }}
          className="max-w-full bg-white/92 border-[3px] border-[#E8D8EE] rounded-[30px] px-3 py-2 flex items-center gap-2.5 overflow-x-auto overscroll-x-contain no-scrollbar toy-card-shadow"
        >
          {STICKER_ASSETS.map((item, idx) => {
            const unlocked = isStickerUnlocked(idx, isUnlocked);
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={() => handleAddSticker(item.id, idx)}
                aria-label={unlocked ? `Add ${item.title}` : `Locked ${item.title}`}
                data-sticker-locked={unlocked ? 'false' : 'true'}
                className={`relative shrink-0 w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-[20px] border-2 p-1.5 flex items-center justify-center cursor-pointer ${
                  unlocked
                    ? 'bg-[#FAF2FA] hover:bg-[#FFF0F6] border-[#EADAEF]'
                    : 'bg-[#F3EEF5] border-[#E2D6E8] opacity-80'
                }`}
              >
                <StickerGraphic assetId={item.id} />
                {!unlocked && (
                  <span className="absolute -top-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#FFE28A] border-2 border-white shadow-sm flex items-center justify-center">
                    <Lock className="w-3.5 h-3.5 text-[#5B4558] stroke-[2.6]" />
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
