// 무지개 구름 성 마을 (중심 모듈)
// - 7색 구름 요정 7명의 자리를 아치형으로 배치하고, 입주 요정·반짝이는 빈 액자·잠긴 자리를 구분한다.
// - 무료 상태에서도 요정 2명 입주 + 기본 스티커 5종을 별가루 없이 즉시 꾸밀 수 있으며,
//   모든 배치 상태는 localStorage에 자동 저장된다.

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Camera, RotateCcw, Sparkles, PaintBucket, Puzzle } from 'lucide-react';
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
  ExhibitionPuzzlePieceId,
  VILLAGE_SLOTS_PER_HILL,
  VillageExhibitionItem,
  loadMediaFromIndexedDb,
  loadVillageItemsState,
} from '../engine/villageStorage';
import { AnimalPuzzleArt } from './AnimalPuzzleArt';
import {
  ColoringArtworkSvg,
  renderDetailElement,
  renderPartShape,
} from './ColoringTemplates';
import { ConfettiStars } from './ConfettiStars';
import { StardustJar } from './StardustJar';
import { MongsilArt } from '../ep02/art/Ep02Characters';
import { soundEngine } from '../utils/soundEngine';
import { usePalmRejection } from '../engine/usePalmRejection';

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
  // R1-8: 전시 칸별 IndexedDB에 저장된 실제 색칠 작품 데이터 캐시
  const [exhibitionArtworks, setExhibitionArtworks] = useState<Record<string, ColoredArtworkData>>({});

  useEffect(() => {
    let cancelled = false;
    const coloringItems = exhibitionItems.filter((it) => it.source === 'coloring' && it.mediaKey);
    if (coloringItems.length === 0) return;

    Promise.all(
      coloringItems.map(async (it) => {
        const raw = await loadMediaFromIndexedDb(it.mediaKey);
        if (!raw) return null;
        try {
          const parsed = JSON.parse(raw) as ColoredArtworkData;
          if (parsed && typeof parsed.templateId === 'string' && parsed.fills) {
            return [it.id, parsed] as const;
          }
        } catch {
          // 손상된 페이로드는 폴백 렌더링으로 안전하게 처리
        }
        return null;
      })
    ).then((entries) => {
      if (cancelled) return;
      const next: Record<string, ColoredArtworkData> = {};
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      if (Object.keys(next).length > 0) {
        setExhibitionArtworks(next);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [exhibitionItems]);

  /** R1-8: 전시 항목에서 실제 색칠 작품(ColoredArtworkData) 복원 (IndexedDB → 마을 입주작 → 기본 도안 순 폴백) */
  const resolveExhibitionArtwork = (item: VillageExhibitionItem): ColoredArtworkData | null => {
    const fromIdb = exhibitionArtworks[item.id];
    if (fromIdb) return fromIdb;

    const candidateTemplateId = item.templateId || item.title;
    const matchedVillageFairy = Object.values(villageFairies).find(
      (art) => art.templateId === candidateTemplateId
    );
    if (matchedVillageFairy) return matchedVillageFairy;

    const asset = getAssetById('coloring', candidateTemplateId);
    if (asset) {
      const fills: Record<string, string> = { ...(asset.svgData.previewFills ?? {}) };
      if (item.accentColor) {
        fills['part-body'] = item.accentColor;
      }
      return {
        version: 2,
        artworkId: item.id,
        templateId: asset.id,
        fills,
        strokesByRegion: {},
        updatedAt: Date.now(),
      };
    }

    const firstFairy = Object.values(villageFairies)[0];
    return firstFairy ?? null;
  };

  /** R1-8: 전시 항목에서 맞춘 퍼즐 조각 ID 복원 */
  const resolveExhibitionPuzzlePiece = (item: VillageExhibitionItem): ExhibitionPuzzlePieceId => {
    if (
      item.puzzlePiece === 'baby-unicorn' ||
      item.puzzlePiece === 'cloud-fairy' ||
      item.puzzlePiece === 'rainbow-cloud'
    ) {
      return item.puzzlePiece;
    }
    if (item.title === 'cloud-fairy' || item.title === 'rainbow-cloud') {
      return item.title;
    }
    return 'baby-unicorn';
  };
  const [zoomedItem, setZoomedItem] = useState<VillageExhibitionItem | null>(null);
  const [hintUnlockTarget, setHintUnlockTarget] = useState<'coloring' | 'puzzle' | null>(null);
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

    // 3. 잠긴 자리 터치 → R1-9: 자물쇠 대신 몽실이 갸웃하며 열리는 놀이 카드 아이콘 안내
    soundEngine.playTap(2);
    setHintUnlockTarget('coloring');
    window.setTimeout(() => {
      setHintUnlockTarget((cur) => (cur === 'coloring' ? null : cur));
    }, 2200);
  };

  const handleAddSticker = (assetId: string, idx: number) => {
    soundEngine.unlock();
    if (!isStickerUnlocked(idx, isUnlocked)) {
      soundEngine.playTap(2);
      setHintUnlockTarget('puzzle');
      window.setTimeout(() => {
        setHintUnlockTarget((cur) => (cur === 'puzzle' ? null : cur));
      }, 2200);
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

  const palm = usePalmRejection({
    onPalmDemote: () => setDraggingId(null),
  });

  const handleStickerPointerDown = (id: number, e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!palm.handlePointerDown(e)) return;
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
    if (!palm.handlePointerMove(e)) return;
    if (draggingId !== id || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(12, Math.min(84, ((e.clientY - rect.top) / rect.height) * 100));
    onChangePlacedStickers((prev) => prev.map((s) => (s.id === id ? { ...s, x, y } : s)));
  };

  const handleStickerPointerUp = (id: number, e: React.PointerEvent<HTMLDivElement>) => {
    if (!palm.handlePointerEnd(e)) return;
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

          {/* R1-7: 별가루 숫자 대신 작은 유리병이 차오르는 그림 */}
          <StardustJar stardust={stardust} />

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
                      className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-white border-2 border-[#5B4558] flex items-center justify-center animate-soft-twinkle"
                    >
                      <Sparkles className="w-4 h-4 text-[#5B4558] fill-[#FFB52E]" />
                    </span>
                  ) : (
                    /* R1-9: 자물쇠 제거 → 흐린 실루엣 + 2~3초마다 작은 반짝임 */
                    <motion.span
                      data-silhouette-twinkle="true"
                      animate={{ opacity: [0.25, 1, 0.25], scale: [0.85, 1.15, 0.85] }}
                      transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute -top-1.5 -right-1.5 w-7 h-7 rounded-full bg-white/90 border-2 border-[#5B4558]/50 flex items-center justify-center"
                    >
                      <Sparkles className="w-4 h-4 text-[#5B4558] fill-[#FFB52E]" />
                    </motion.span>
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
                  if (item) {
                    setZoomedItem(item);
                    setConfettiBurst((k) => k + 1);
                  }
                }}
                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                  item
                    ? 'bg-white border-[3px] border-[#5B4558] toy-btn-shadow'
                    : 'bg-white/55 border-2 border-dashed border-[#5B4558]/45'
                }`}
              >
                {item ? (
                  /* R1-8: 전시 칸에 실제로 칠한 그림 또는 맞춘 퍼즐 썸네일 표시 */
                  <span
                    data-exhibition-thumb={item.source}
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-[#5B4558] flex items-center justify-center overflow-hidden p-0.5 bg-[#FFFDF9]"
                  >
                    {item.source === 'coloring' ? (
                      (() => {
                        const artwork = resolveExhibitionArtwork(item);
                        return artwork ? (
                          <div className="w-full h-full pointer-events-none">
                            <ColoringArtworkSvg
                              templateId={artwork.templateId}
                              fills={artwork.fills}
                              strokesByRegion={artwork.strokesByRegion}
                              animated={false}
                            />
                          </div>
                        ) : (
                          <span
                            className="w-full h-full rounded-full"
                            style={{ backgroundColor: item.accentColor }}
                          />
                        );
                      })()
                    ) : (
                      <div className="w-full h-full pointer-events-none">
                        <AnimalPuzzleArt
                          piece={resolveExhibitionPuzzlePiece(item)}
                          mode="colored"
                        />
                      </div>
                    )}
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
            onPointerUp={(e) => handleStickerPointerUp(s.id, e)}
            onPointerCancel={(e) => handleStickerPointerUp(s.id, e)}
            onLostPointerCapture={(e) => handleStickerPointerUp(s.id, e)}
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
                  <motion.span
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 2.5, repeat: Infinity }}
                    className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-white/90 border-2 border-[#5B4558]/50 flex items-center justify-center"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#5B4558] fill-[#FFB52E]" />
                  </motion.span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* R1-8: 전시 칸 결과물 탭 시 확대 + 반짝임 오버레이 */}
      <AnimatePresence>
        {zoomedItem && (
          <motion.div
            key="exhibition-zoom"
            data-exhibition-zoom="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomedItem(null)}
            className="fixed inset-0 z-50 bg-[#5B4558]/30 backdrop-blur-xs flex items-center justify-center p-6 cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.5, rotate: -6 }}
              animate={{ scale: [0.95, 1.08, 1], rotate: [0, 3, 0] }}
              exit={{ scale: 0.6, opacity: 0 }}
              className="w-56 h-56 rounded-[36px] bg-white border-[4px] border-[#5B4558] toy-card-shadow flex flex-col items-center justify-center gap-3 p-5"
            >
              <div
                data-exhibition-zoom-art={zoomedItem.source}
                className="w-36 h-36 rounded-[28px] border-[3px] border-[#5B4558] bg-[#FFFDF9] flex items-center justify-center overflow-hidden p-2"
              >
                {zoomedItem.source === 'coloring' ? (
                  (() => {
                    const artwork = resolveExhibitionArtwork(zoomedItem);
                    return artwork ? (
                      <div className="w-full h-full pointer-events-none">
                        <ColoringArtworkSvg
                          templateId={artwork.templateId}
                          fills={artwork.fills}
                          strokesByRegion={artwork.strokesByRegion}
                          animated={true}
                        />
                      </div>
                    ) : (
                      <span
                        className="w-24 h-24 rounded-full"
                        style={{ backgroundColor: zoomedItem.accentColor }}
                      />
                    );
                  })()
                ) : (
                  <div className="w-full h-full pointer-events-none">
                    <AnimalPuzzleArt
                      piece={resolveExhibitionPuzzlePiece(zoomedItem)}
                      mode="colored"
                    />
                  </div>
                )}
              </div>
              <Sparkles className="w-8 h-8 text-[#5B4558] fill-[#FFB52E] animate-soft-twinkle" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* R1-9: 실루엣 탭 시 몽실 갸웃 + 열리는 놀이 카드 아이콘 안내 (글자·숫자·?·자물쇠 없음) */}
      <AnimatePresence>
        {hintUnlockTarget && (
          <motion.div
            key="unlock-hint-popup"
            data-silhouette-hint-popup={hintUnlockTarget}
            initial={{ y: 40, opacity: 0, scale: 0.8 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="pointer-events-none fixed bottom-28 left-1/2 -translate-x-1/2 z-50 bg-white border-[3px] border-[#5B4558] rounded-[30px] px-5 py-3 toy-card-shadow flex items-center gap-4"
          >
            <motion.div
              animate={{ rotate: [0, -10, 8, 0] }}
              transition={{ duration: 0.8 }}
              className="w-16 h-16"
            >
              <MongsilArt />
            </motion.div>
            <div className="w-16 h-16 rounded-[20px] bg-[#FFB52E] border-[3px] border-[#5B4558] flex items-center justify-center text-[#5B4558]">
              {hintUnlockTarget === 'coloring' ? (
                <PaintBucket className="w-8 h-8 stroke-[2.5]" />
              ) : (
                <Puzzle className="w-8 h-8 stroke-[2.5]" />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
