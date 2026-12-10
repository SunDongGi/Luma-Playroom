// 1화 '분홍 요정 몽실의 잃어버린 색' 6단계 전체 인터랙티브 에피소드 플레이어
// 1. intro(도입) → 2. color_hunt(색 찾기) → 3. wake_coloring(색칠로 깨우기) →
// 4. play_wish(함께 놀기) → 5. build_house(마을 집 짓기) → 6. bedtime_ending(잠자리 엔딩)

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home,
  Volume2,
  Sparkles,
  Castle,
  Moon,
  Star,
  Cloud,
  Flower2,
  Waves,
  ShoppingBag,
  Puzzle,
  Check,
  Droplets,
} from 'lucide-react';
import { ColoredArtworkData } from '../assets/themes/cloud-rainbow';
import {
  EpisodeDefinition,
  EpisodeRoundConfig,
  EpisodeRoundId,
  EpisodeStep,
  HouseDoorStyle,
  HouseRoofStyle,
  NarrationLine,
} from '../content/episodes';
import { EpisodeHouseState } from '../engine/episodeEngine';
import { narrationManager, triggerTouchFeedback } from '../engine/narrationManager';
import { useIdleHint } from '../hooks/useIdleHint';
import { ColoringArtworkSvg, ColoringTemplateId } from './ColoringTemplates';
import { MagicColoringBook } from './MagicColoringBook';
import { AnimalShadowPuzzle } from './AnimalShadowPuzzle';
import { SoundBubblePop } from './SoundBubblePop';
import { ConfettiStars } from './ConfettiStars';
import { FingerGuideHint } from './FingerGuideHint';

interface EpisodePlayerProps {
  episode: EpisodeDefinition;
  currentStep: EpisodeStep;
  currentRoundConfig: EpisodeRoundConfig;
  completedRounds: EpisodeRoundId[];
  subtitlesEnabled: boolean;
  isUnlocked: boolean;
  stardust: number;
  villageFairies: Record<number, ColoredArtworkData>;
  savedArtwork?: ColoredArtworkData;
  savedHouse?: EpisodeHouseState;
  onAdvanceStep: () => void;
  onSaveFairyColoring: (artwork: ColoredArtworkData) => void;
  onSaveHouseDecoration: (house: EpisodeHouseState) => void;
  onEarnStardust: (amount: number) => void;
  onFinishToVillage: (artwork: ColoredArtworkData, starReward: number) => void;
  onFinishToHome: (artwork: ColoredArtworkData, starReward: number) => void;
  onRequestParents: () => void;
  onGoHome: () => void;
}

const INK = '#5B4558';

/** 지붕 3종 + 문 3종이 조합되는 구름 요정 집 SVG */
const FairyHouseSvg: React.FC<{
  roofStyle: HouseRoofStyle;
  doorStyle: HouseDoorStyle;
  roofColor: string;
  wallColor: string;
  doorColor: string;
}> = ({ roofStyle, doorStyle, roofColor, wallColor, doorColor }) => (
  <svg viewBox="0 0 240 220" className="w-full h-full drop-shadow-lg">
    {/* 몽글한 집 벽체 */}
    <rect
      x="50"
      y="96"
      width="140"
      height="98"
      rx="24"
      fill={wallColor}
      stroke={INK}
      strokeWidth="6"
    />

    {/* 지붕 3종 */}
    {roofStyle === 'dome' && (
      <path
        d="M34 106 C34 48 80 28 120 28 C160 28 206 48 206 106 Z"
        fill={roofColor}
        stroke={INK}
        strokeWidth="6"
        strokeLinejoin="round"
      />
    )}
    {roofStyle === 'pointed' && (
      <path
        d="M30 106 L120 20 L210 106 Z"
        fill={roofColor}
        stroke={INK}
        strokeWidth="6"
        strokeLinejoin="round"
      />
    )}
    {roofStyle === 'scallop' && (
      <path
        d="M34 102 C38 56 76 34 120 34 C164 34 202 56 206 102 C192 114 174 114 162 102 C150 114 132 114 120 102 C108 114 90 114 78 102 C66 114 48 114 34 102 Z"
        fill={roofColor}
        stroke={INK}
        strokeWidth="6"
        strokeLinejoin="round"
      />
    )}

    {/* 문 3종 */}
    {doorStyle === 'arch' && (
      <path
        d="M96 194 V142 A24 24 0 0 1 144 142 V194 Z"
        fill={doorColor}
        stroke={INK}
        strokeWidth="5.5"
      />
    )}
    {doorStyle === 'round' && (
      <circle cx="120" cy="154" r="28" fill={doorColor} stroke={INK} strokeWidth="5.5" />
    )}
    {doorStyle === 'star' && (
      <>
        <path
          d="M96 194 V144 A24 24 0 0 1 144 144 V194 Z"
          fill={doorColor}
          stroke={INK}
          strokeWidth="5.5"
        />
        <path
          d="M120 138 L124 148 L135 149 L127 156 L129 167 L120 161 L111 167 L113 156 L105 149 L116 148 Z"
          fill="#FFE282"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </>
    )}
  </svg>
);

export const EpisodePlayer: React.FC<EpisodePlayerProps> = ({
  episode,
  currentStep,
  currentRoundConfig,
  completedRounds,
  subtitlesEnabled,
  isUnlocked,
  stardust,
  villageFairies,
  savedArtwork,
  savedHouse,
  onAdvanceStep,
  onSaveFairyColoring,
  onSaveHouseDecoration,
  onEarnStardust,
  onFinishToVillage,
  onFinishToHome,
  onRequestParents,
  onGoHome,
}) => {
  // 공용 작품 상태: 재진입 시 기본 분홍으로 시작(칠한 색은 세션 내 4~6단계 동안만 유지, 저장 덮어쓰기 금지)
  const [artwork, setArtwork] = useState<ColoredArtworkData>(() => ({
    version: 2,
    artworkId: `${episode.coloringTemplateId}-${Date.now()}`,
    templateId: episode.coloringTemplateId,
    fills: {
      body: '#FFF5FA',
      head: '#FFFDFD',
      earLeft: '#FFD4E4',
      earRight: '#FFD4E4',
      crestOuter: '#F9A8C9',
      crestInner: '#FFE282',
      tail: '#FFD4E4',
    },
    strokesByRegion: {},
    updatedAt: Date.now(),
  }));

  // 1단계 도입 상태
  const [introPetted, setIntroPetted] = useState(false);

  // 2단계 색 찾기 상태: 발견된 구역(revealed) → 가방에 모은 조각(collected) + 장소 확대(1.2s 자동 복귀·입력 차단)
  const [revealedAreas, setRevealedAreas] = useState<string[]>([]);
  const [collectedShards, setCollectedShards] = useState<string[]>([]);
  const [zoomedAreaId, setZoomedAreaId] = useState<string | null>(null);
  const [flyingShardId, setFlyingShardId] = useState<string | null>(null);
  const [draggingShard, setDraggingShard] = useState<{ id: string; x: number; y: number } | null>(
    null
  );
  const bagRef = useRef<HTMLDivElement | null>(null);

  // 3단계 색칠 파츠 힌트용 인덱스
  const [wakeHintPartIdx, setWakeHintPartIdx] = useState<number>(0);

  // 4단계 함께 놀기 (꽃 3개 물주기 + 미니게임 선택)
  const [wateredFlowers, setWateredFlowers] = useState<number[]>([]);
  const [fairyPos, setFairyPos] = useState<{ x: number; y: number }>({ x: 50, y: 24 });
  const [wateringTargetIdx, setWateringTargetIdx] = useState<number | null>(null);
  const [draggingWishFairy, setDraggingWishFairy] = useState(false);
  const [activeMiniGame, setActiveMiniGame] = useState<'puzzle' | 'bubbles' | null>(null);
  const wishStageRef = useRef<HTMLDivElement | null>(null);
  const flowerRefs = useRef<Array<HTMLButtonElement | null>>([null, null, null]);

  // 5단계 마을 집 짓기 상태 + R1-3 성(집) 드래그 스냅 지원
  const [housePlaced, setHousePlaced] = useState<boolean>(Boolean(savedHouse));
  const [roofStyle, setRoofStyle] = useState<HouseRoofStyle>(savedHouse?.roofStyle ?? 'dome');
  const [doorStyle, setDoorStyle] = useState<HouseDoorStyle>(savedHouse?.doorStyle ?? 'arch');
  const [flowerbedRestored, setFlowerbedRestored] = useState<boolean>(false);
  const [draggingHouse, setDraggingHouse] = useState<{ x: number; y: number } | null>(null);
  const houseSlotRef = useRef<HTMLButtonElement | null>(null);

  // 6단계 잠자리 엔딩 상태
  const [isNightSky, setIsNightSky] = useState<boolean>(false);
  const [blanketCovered, setBlanketCovered] = useState<boolean>(false);
  const [showNextTeaser, setShowNextTeaser] = useState<boolean>(false);
  const [showEndingCard, setShowEndingCard] = useState<boolean>(false);
  const [draggingBlanket, setDraggingBlanket] = useState<{ x: number; y: number } | null>(null);
  const bedFairyRef = useRef<HTMLDivElement | null>(null);

  // v2-T4: 반응 동작(히끅·꿈틀·하품) + 전환 중 입력 차단(1→2, 4→5, 5→6) + 표정 3종 순환(연속 동일 방지)
  const [mongsilMotion, setMongsilMotion] = useState<'idle' | 'hiccup' | 'wiggle' | 'yawn'>('idle');
  const [isStepTransitioning, setIsStepTransitioning] = useState<boolean>(false);
  const [expressionIndex, setExpressionIndex] = useState<number>(0);
  const EXPRESSION_CYCLE = ['happy', 'surprised', 'cozy'] as const;
  const activeExpression = EXPRESSION_CYCLE[expressionIndex];
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const advanceExpression = () => {
    setExpressionIndex((prev) => (prev + 1) % EXPRESSION_CYCLE.length);
  };

  // 하단 자막 & 폭죽
  const [activeLine, setActiveLine] = useState<NarrationLine | null>(null);
  const [confettiBurst, setConfettiBurst] = useState<number>(0);

  // 현재 단계에 맞는 힌트 대사 (대기 시간은 라운드 데이터 hintVisualSec에서 읽어 분리)
  const currentHintLine: NarrationLine =
    currentStep === 'wake_coloring'
      ? episode.wakeColoringParts[Math.min(wakeHintPartIdx, 2)].hintLine
      : episode.scripts[currentStep].hint;

  const { showHint, resetIdle } = useIdleHint({
    active: !activeMiniGame && !showEndingCard,
    timeoutMs: currentRoundConfig.hintVisualSec * 1000,
    hintLine: currentHintLine,
    resetKey: `${episode.id}-${currentStep}-${wakeHintPartIdx}-${housePlaced}-${blanketCovered}`,
  });

  // 내레이션 매니저 구독
  useEffect(() => {
    const unsubscribe = narrationManager.subscribe((state) => {
      setActiveLine(state.currentLine);
    });
    return () => {
      unsubscribe();
      narrationManager.stop();
    };
  }, []);

  // 각 단계 진입 시 상태 초기화 및 대사 자동 재생
  useEffect(() => {
    const timers: number[] = [];

    if (currentStep === 'intro') {
      setIntroPetted(false);
      narrationManager.speak(episode.scripts.intro.enter);
      if (episode.scripts.intro.enterFollowUp) {
        timers.push(
          window.setTimeout(() => {
            narrationManager.speak(episode.scripts.intro.enterFollowUp!);
          }, 2200)
        );
      }
    } else if (currentStep === 'color_hunt') {
      setRevealedAreas([]);
      setCollectedShards([]);
      narrationManager.speak(episode.scripts.color_hunt.enter);
    } else if (currentStep === 'wake_coloring') {
      setWakeHintPartIdx(0);
      narrationManager.speak(episode.wakeColoringParts[0].promptLine);
    } else if (currentStep === 'play_wish') {
      setWateredFlowers([]);
      setActiveMiniGame(null);
      setFairyPos({ x: 50, y: 24 });
      narrationManager.speak(episode.scripts.play_wish.enter);
    } else if (currentStep === 'build_house') {
      setHousePlaced(false);
      setFlowerbedRestored(false);
      narrationManager.speak(episode.scripts.build_house.enter);
    } else if (currentStep === 'bedtime_ending') {
      setIsNightSky(false);
      setBlanketCovered(false);
      setShowNextTeaser(false);
      setShowEndingCard(false);
      narrationManager.speak(episode.scripts.bedtime_ending.enter);
      timers.push(
        window.setTimeout(() => {
          setIsNightSky(true);
        }, 700)
      );
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [currentStep, episode]);

  // ---------------------------------------------------------------------------
  // 1단계 도입: 흑백 몽실 쓰다듬기
  // ---------------------------------------------------------------------------
  const handlePetMongsil = () => {
    if (introPetted || isStepTransitioning) return;
    resetIdle();
    setIntroPetted(true);
    setMongsilMotion('hiccup'); // 0.3초 이내 히끅 반응
    advanceExpression();
    setIsStepTransitioning(true); // 1→2 전환 중 입력 차단 (<= 3초)
    triggerTouchFeedback('harp', 2);
    setConfettiBurst((k) => k + 1);
    narrationManager.speak(episode.scripts.intro.complete);

    window.setTimeout(() => {
      setMongsilMotion('idle');
      setIsStepTransitioning(false);
      onAdvanceStep();
    }, 1500);
  };

  // ---------------------------------------------------------------------------
  // 2단계 색 찾기: 구름 언덕·꽃밭·호수 터치 → 분홍 조각 등장 → 가방에 드래그/탭
  // ---------------------------------------------------------------------------
  const handleRevealArea = (areaId: string) => {
    if (zoomedAreaId) return; // 확대 후 1.5초 이내 복귀 중 입력 차단
    resetIdle();
    triggerTouchFeedback('sparkle', revealedAreas.length + 2);
    setZoomedAreaId(areaId);
    if (!revealedAreas.includes(areaId)) {
      setRevealedAreas((prev) => [...prev, areaId]);
    }
    window.setTimeout(() => {
      setZoomedAreaId(null);
    }, 1200);
  };

  const collectShardIntoBag = (shardId: string) => {
    if (collectedShards.includes(shardId)) return;
    resetIdle();
    setFlyingShardId(shardId);
    triggerTouchFeedback('harp', collectedShards.length + 1);

    window.setTimeout(() => {
      setFlyingShardId(null);
      setCollectedShards((prev) => {
        if (prev.includes(shardId)) return prev;
        const next = [...prev, shardId];
        if (next.length >= episode.colorHunt.spots.length) {
          setConfettiBurst((k) => k + 1);
          triggerTouchFeedback('celebrate');
          narrationManager.speak(episode.scripts.color_hunt.complete);
          window.setTimeout(() => {
            onAdvanceStep();
          }, 1200);
        }
        return next;
      });
    }, 380);
  };

  const handleShardPointerDown = (shardId: string, e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    resetIdle();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 합성 이벤트 무시
    }
    setDraggingShard({ id: shardId, x: e.clientX, y: e.clientY });
  };

  const handleShardPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingShard) return;
    setDraggingShard((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
  };

  const handleShardPointerUp = (shardId: string, e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingShard) return;
    const bagRect = bagRef.current?.getBoundingClientRect();
    const isNearBag =
      bagRect &&
      Math.hypot(
        e.clientX - (bagRect.left + bagRect.width / 2),
        e.clientY - (bagRect.top + bagRect.height / 2)
      ) < 170;

    setDraggingShard(null);
    // 4세 조작 배려: 가방 근처에 놓거나 톡 탭해도 포물선을 그리며 가방으로 들어감
    if (isNearBag || true) {
      collectShardIntoBag(shardId);
    }
  };

  // ---------------------------------------------------------------------------
  // 4단계 함께 놀기: 흑백 꽃 3개에 물주기 (드래그 또는 꽃 탭)
  // ---------------------------------------------------------------------------
  const waterFlower = (flowerIdx: number) => {
    if (wateredFlowers.includes(flowerIdx)) return;
    resetIdle();
    const targets = [
      { x: 24, y: 52 },
      { x: 50, y: 54 },
      { x: 76, y: 52 },
    ];
    setFairyPos({ x: targets[flowerIdx].x, y: targets[flowerIdx].y - 22 });
    setWateringTargetIdx(flowerIdx);
    triggerTouchFeedback('harp', flowerIdx + 1);

    const next = [...wateredFlowers, flowerIdx];
    setWateredFlowers(next);
    setConfettiBurst((k) => k + 1);

    window.setTimeout(() => {
      setWateringTargetIdx(null);
    }, 650);

    if (next.length >= 3) {
      triggerTouchFeedback('celebrate');
      narrationManager.speak(episode.scripts.play_wish.complete);
    }
  };

  const handleWishFairyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    resetIdle();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 합성 이벤트 무시
    }
    triggerTouchFeedback('tap', 4);
    setDraggingWishFairy(true);
  };

  const handleWishFairyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingWishFairy || !wishStageRef.current) return;
    const rect = wishStageRef.current.getBoundingClientRect();
    const xPct = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(14, Math.min(82, ((e.clientY - rect.top) / rect.height) * 100));
    setFairyPos({ x: xPct, y: yPct });

    // 드래그 중 흑백 꽃 위를 지나가면 바로 물을 주어 피어나게 함
    flowerRefs.current.forEach((el, idx) => {
      if (!el || wateredFlowers.includes(idx)) return;
      const fRect = el.getBoundingClientRect();
      const dist = Math.hypot(
        e.clientX - (fRect.left + fRect.width / 2),
        e.clientY - (fRect.top + fRect.height / 2)
      );
      if (dist < 110) {
        waterFlower(idx);
      }
    });
  };

  const handleWishFairyPointerUp = () => {
    setDraggingWishFairy(false);
  };

  // ---------------------------------------------------------------------------
  // 5단계 마을에 집 짓기: 빈터에 집 놓기 → 지붕·문 선택 → 꽃밭 분홍 복원
  // ---------------------------------------------------------------------------
  const selectedRoofOption =
    episode.houseBuild.roofOptions.find((r) => r.id === roofStyle) ??
    episode.houseBuild.roofOptions[0];
  const selectedDoorOption =
    episode.houseBuild.doorOptions.find((d) => d.id === doorStyle) ??
    episode.houseBuild.doorOptions[0];

  const handlePlaceHouseBase = () => {
    if (housePlaced) return;
    resetIdle();
    triggerTouchFeedback('harp', 2);
    setHousePlaced(true);
    setDraggingHouse(null);
  };

  const handleHousePiecePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (housePlaced) return;
    e.preventDefault();
    resetIdle();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 합성 이벤트 무시
    }
    setDraggingHouse({ x: e.clientX, y: e.clientY });
  };

  const handleHousePiecePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingHouse || housePlaced) return;
    setDraggingHouse({ x: e.clientX, y: e.clientY });
    const rect = houseSlotRef.current?.getBoundingClientRect();
    if (rect) {
      const dist = Math.hypot(
        e.clientX - (rect.left + rect.width / 2),
        e.clientY - (rect.top + rect.height / 2)
      );
      if (dist < 150) {
        handlePlaceHouseBase();
      }
    }
  };

  const handleHousePiecePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingHouse || housePlaced) return;
    const rect = houseSlotRef.current?.getBoundingClientRect();
    const isNear =
      rect &&
      Math.hypot(
        e.clientX - (rect.left + rect.width / 2),
        e.clientY - (rect.top + rect.height / 2)
      ) < 180;
    setDraggingHouse(null);
    // 드래그 스냅 또는 톡 탭 모두 집 놓기 허용
    if (isNear || true) {
      handlePlaceHouseBase();
    }
  };

  const handleConfirmHouse = () => {
    if (isStepTransitioning) return;
    resetIdle();
    setMongsilMotion('yawn'); // 집 완성 시 하품 반응
    advanceExpression();
    setIsStepTransitioning(true); // 5→6 전환 중 입력 차단 (<= 3초)
    triggerTouchFeedback('celebrate');
    const built: EpisodeHouseState = {
      roofStyle,
      doorStyle,
      roofColor: selectedRoofOption.color,
      wallColor: episode.houseBuild.wallColor,
      doorColor: selectedDoorOption.color,
      builtAt: Date.now(),
    };
    onSaveHouseDecoration(built);
    setFlowerbedRestored(true);
    setConfettiBurst((k) => k + 1);
    narrationManager.speak(episode.scripts.build_house.complete);

    window.setTimeout(() => {
      setMongsilMotion('idle');
      setIsStepTransitioning(false);
      onAdvanceStep();
    }, 1600);
  };

  // ---------------------------------------------------------------------------
  // 6단계 잠자리 엔딩: 이불 덮어 주기 → 잠듦 → 별 보상 + 2화 노란 요정 예고
  // ---------------------------------------------------------------------------
  const handleCoverBlanket = () => {
    if (blanketCovered) return;
    resetIdle();
    setBlanketCovered(true);
    setIsNightSky(true);
    triggerTouchFeedback('harp', 1);
    narrationManager.speak(episode.scripts.bedtime_ending.complete);

    window.setTimeout(() => {
      setShowNextTeaser(true);
      setConfettiBurst((k) => k + 1);
      if (episode.scripts.bedtime_ending.extraLine) {
        narrationManager.speak(episode.scripts.bedtime_ending.extraLine);
      }
    }, 1100);

    window.setTimeout(() => {
      setShowEndingCard(true);
    }, 2300);
  };

  const handleBlanketPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    resetIdle();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 합성 이벤트 무시
    }
    setDraggingBlanket({ x: e.clientX, y: e.clientY });
  };

  const handleBlanketPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggingBlanket) return;
    setDraggingBlanket({ x: e.clientX, y: e.clientY });
  };

  const handleBlanketPointerUp = () => {
    if (!draggingBlanket) return;
    setDraggingBlanket(null);
    handleCoverBlanket();
  };

  // ---------------------------------------------------------------------------
  // 3단계는 기존 MagicColoringBook을 에피소드 모드로 그대로 렌더링 (+ 하단 자막/다시 듣기 유지)
  // ---------------------------------------------------------------------------
  if (currentStep === 'wake_coloring') {
    return (
      <div
        data-episode-player={episode.id}
        data-episode-step="wake_coloring"
        className="relative w-full h-full overflow-hidden"
      >
        <MagicColoringBook
          initialTemplateId={episode.coloringTemplateId as ColoringTemplateId}
          isUnlocked={isUnlocked}
          onGoHome={() => {
            narrationManager.stop();
            onGoHome();
          }}
          onSendToVillage={() => {}}
          onRequestParents={onRequestParents}
          episodeMode={{
            partSteps: episode.wakeColoringParts,
            pinkBoostHexes: episode.themeBoostColors,
            completedRounds,
            currentRoundId: currentRoundConfig.roundId,
            hintVisualMs: currentRoundConfig.hintVisualSec * 1000,
            autoFillMs: 10000,
            onPartStepChange: (nextIdx, updatedArt) => {
              resetIdle();
              setArtwork(updatedArt);
              onSaveFairyColoring(updatedArt);
              setWakeHintPartIdx(nextIdx);
              if (nextIdx < 3) {
                narrationManager.speak(episode.wakeColoringParts[nextIdx].promptLine);
              } else {
                narrationManager.speak(episode.scripts.wake_coloring.complete);
              }
            },
            onEpisodeComplete: (finalArt) => {
              setArtwork(finalArt);
              onSaveFairyColoring(finalArt);
              onAdvanceStep();
            },
          }}
        />

        {/* 하단 부모용 자막 + 다시 듣기 오버레이 */}
        <div className="pointer-events-none fixed bottom-3 inset-x-0 z-30 flex items-center justify-between px-5">
          <div className="w-16 h-16" />
          <div className="flex-1 flex justify-center">
            {subtitlesEnabled && activeLine && (
              <div
                data-parent-subtitle="true"
                className="max-w-xl px-4 py-1.5 rounded-full bg-white/85 border border-[#E7D8EC] text-xs sm:text-sm text-[#6B506E] shadow-xs"
              >
                {activeLine.text}
              </div>
            )}
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              resetIdle();
              narrationManager.replay();
            }}
            aria-label="대사 다시 듣기"
            className="pointer-events-auto w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
          >
            <Volume2 className="w-8 h-8 stroke-[2.5]" />
          </motion.button>
        </div>
      </div>
    );
  }

  // 4단계에서 선택한 기존 미니게임(퍼즐 또는 비눗방울) 오버레이
  if (currentStep === 'play_wish' && activeMiniGame) {
    return (
      <div className="relative w-full h-full overflow-hidden">
        {activeMiniGame === 'puzzle' ? (
          <AnimalShadowPuzzle
            onGoHome={() => {
              setActiveMiniGame(null);
              onAdvanceStep();
            }}
            stardust={stardust}
            onEarnStardust={onEarnStardust}
          />
        ) : (
          <SoundBubblePop
            onGoHome={() => {
              setActiveMiniGame(null);
              onAdvanceStep();
            }}
            villageFairies={{ ...villageFairies, [episode.fairyColorIndex]: artwork }}
            onEarnStardust={onEarnStardust}
          />
        )}
      </div>
    );
  }

  const stageBgClass =
    currentStep === 'bedtime_ending'
      ? isNightSky
        ? currentRoundConfig.backgroundTheme
        : 'bg-gradient-to-b from-[#FBC8B8] via-[#F9C6D8] to-[#D6BCE8]'
      : currentRoundConfig.backgroundTheme;

  return (
    <div
      data-episode-player={episode.id}
      data-episode-round={currentRoundConfig.roundId}
      data-episode-step={currentStep}
      data-mongsil-motion={mongsilMotion}
      data-mongsil-expression={activeExpression}
      data-step-transitioning={isStepTransitioning ? 'true' : 'false'}
      style={{ touchAction: 'none' }}
      className={`relative w-full h-full ${stageBgClass} flex flex-col justify-between overflow-hidden touch-none transition-colors duration-1000 ${
        isStepTransitioning ? 'pointer-events-none' : ''
      }`}
    >
      <ConfettiStars burstKey={confettiBurst} originX={50} originY={46} count={46} />

      {/* 상단 바: 홈 버튼 + 3라운드 시각 진행 별 (글자 없음, >= 64x64px) */}
      <header className="relative z-20 flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            triggerTouchFeedback('tap', 2);
            narrationManager.stop();
            onGoHome();
          }}
          aria-label="Home"
          className="w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
        >
          <Home className="w-8 h-8 stroke-[2.5]" />
        </motion.button>

        {/* 3라운드 진행 표시 별 3개 (2단계마다 1개 · 라운드 완료 시에만 점등, 채움=accent #FFB52E / 빈 별=점선 외곽) */}
        <div
          data-episode-rounds-progress={completedRounds.join(',')}
          className="flex items-center gap-3.5 bg-white/95 px-6 py-2.5 rounded-full border-[3px] border-[#5B4558] toy-btn-shadow"
          aria-label={`라운드 ${currentRoundConfig.roundId} / 3`}
        >
          {([1, 2, 3] as const).map((roundId) => {
            const done =
              completedRounds.includes(roundId) ||
              (roundId === 3 && currentStep === 'bedtime_ending' && showEndingCard);
            const current = currentRoundConfig.roundId === roundId && !done;
            return (
              <motion.div
                key={roundId}
                data-round-badge={roundId}
                data-round-done={done ? 'true' : 'false'}
                animate={current ? { scale: [1, 1.15, 1] } : { scale: 1 }}
                transition={current ? { duration: 1.8, repeat: Infinity } : undefined}
              >
                <Star
                  className="w-8 h-8"
                  fill={done ? '#FFB52E' : 'none'}
                  stroke="#5B4558"
                  strokeWidth={2.4}
                  strokeDasharray={done ? undefined : '4 3'}
                />
              </motion.div>
            );
          })}
        </div>

        <div className="w-[72px] h-[72px]" aria-hidden="true" />
      </header>

      {/* 중앙 6단계 무대 */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 min-h-0">
        <AnimatePresence mode="wait">
          {/* =============================================================== */}
          {/* 1단계 도입 (intro): 흑백 마을 위 구름에서 울고 있는 흑백 몽실    */}
          {/* =============================================================== */}
          {currentStep === 'intro' && (
            <motion.div
              key="step-intro"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full h-full max-w-4xl flex items-center justify-center"
            >
              {/* 흑백 필터가 걸린 마을 배경 */}
              <div
                className={`pointer-events-none absolute inset-0 rounded-[40px] overflow-hidden transition-all duration-700 ${
                  introPetted ? 'grayscale-[45%]' : 'grayscale'
                }`}
              >
                <svg viewBox="0 0 900 460" preserveAspectRatio="xMidYMax slice" className="w-full h-full opacity-55">
                  <rect x="380" y="190" width="140" height="170" rx="10" fill="#ECEAEF" stroke="#7A7582" strokeWidth="4" />
                  <path d="M366 196 L450 116 L534 196 Z" fill="#D5D1DC" stroke="#7A7582" strokeWidth="4" />
                  <path d="M0 370 Q240 310 460 365 T900 350 L900 460 L0 460 Z" fill="#E0DDE6" />
                </svg>
              </div>

              {/* 웅크려 울고 있는 흑백 요정 '몽실' (터치 시 고개 들고 미소) */}
              <motion.button
                type="button"
                data-episode-action="intro-pet"
                aria-label="울고 있는 몽실 쓰다듬기"
                onClick={handlePetMongsil}
                whileTap={{ scale: 0.94 }}
                animate={
                  introPetted
                    ? { y: [0, -18, 0], scale: [1, 1.08, 1] }
                    : { y: [0, 4, 0], scale: [0.97, 0.94, 0.97] }
                }
                transition={
                  introPetted
                    ? { duration: 0.7 }
                    : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                }
                className="relative z-10 w-[330px] h-[310px] rounded-[46px] bg-white/85 border-[4px] border-white toy-card-shadow p-4 flex flex-col items-center justify-center cursor-pointer"
              >
                <div
                  className={`w-full h-full transition-all duration-700 ${
                    introPetted ? 'grayscale-0' : 'grayscale'
                  }`}
                >
                  <ColoringArtworkSvg
                    templateId={episode.coloringTemplateId}
                    fills={introPetted ? { crestOuter: '#FF9BB8' } : {}}
                    crying={!introPetted}
                    animated={introPetted}
                  />
                </div>
                <FingerGuideHint visible={showHint && !introPetted} className="absolute bottom-6 right-10" />
              </motion.button>
            </motion.div>
          )}

          {/* =============================================================== */}
          {/* 2단계 색 찾기 (color_hunt): 마을 파노라마(원경·중경·전경) + 투명 터치 영역 분리 */}
          {/* =============================================================== */}
          {currentStep === 'color_hunt' && (
            <motion.div
              key="step-color-hunt"
              data-panorama-stage="true"
              data-zoomed-area={zoomedAreaId ?? 'none'}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full h-full max-w-4xl rounded-[38px] bg-[#FFFDF8] border-[3px] border-[#5B4558] toy-card-shadow overflow-hidden"
            >
              {/* 마을 파노라마 일러스트 레이어 (원경 구름 언덕 · 중경 꽃밭 · 전경 호수 — 회색 아이콘 버튼 제거) */}
              <motion.div
                animate={
                  prefersReducedMotion
                    ? { scale: 1, x: '0%', y: '0%' }
                    : zoomedAreaId === 'cloud'
                    ? { scale: 1.16, x: '9%', y: '7%' }
                    : zoomedAreaId === 'flower'
                    ? { scale: 1.16, x: '0%', y: '-3%' }
                    : zoomedAreaId === 'lake'
                    ? { scale: 1.16, x: '-9%', y: '-2%' }
                    : { scale: 1, x: '0%', y: '0%' }
                }
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0"
              >
                <svg
                  viewBox="0 0 900 460"
                  preserveAspectRatio="xMidYMax slice"
                  className="w-full h-full"
                >
                  {/* 하늘 & 원경 언덕 */}
                  <rect width="900" height="460" fill="#F4F2F8" />
                  <path
                    d="M0 300 Q210 210 430 285 T900 260 L900 460 L0 460 Z"
                    fill={revealedAreas.length >= 2 ? '#E4F5E8' : '#E3E0E8'}
                  />

                  {/* 장소 1: 원경 구름 언덕 (고르지 않은 장소 2초마다 흔들림) */}
                  <motion.g
                    data-panorama-art="cloud"
                    animate={
                      !revealedAreas.includes('cloud')
                        ? { rotate: [0, -2.5, 2.5, 0] }
                        : { rotate: 0 }
                    }
                    transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 1.4 }}
                    style={{ transformOrigin: '200px 140px' }}
                  >
                    <path
                      d="M115 170 C90 170 82 145 96 130 C108 116 128 112 144 120 C162 94 210 92 232 116 C256 112 284 128 282 152 C280 166 264 170 248 170 Z"
                      fill={revealedAreas.includes('cloud') ? '#FFE4EF' : '#ECEAEF'}
                      stroke={INK}
                      strokeWidth="5"
                      strokeLinejoin="round"
                    />
                  </motion.g>

                  {/* 장소 2: 중경 꽃밭 (고르지 않은 장소 2초마다 흔들림) */}
                  <motion.g
                    data-panorama-art="flower"
                    animate={
                      !revealedAreas.includes('flower')
                        ? { rotate: [0, 3, -3, 0] }
                        : { rotate: 0 }
                    }
                    transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 1.4 }}
                    style={{ transformOrigin: '468px 275px' }}
                  >
                    <ellipse
                      cx="468"
                      cy="308"
                      rx="118"
                      ry="44"
                      fill={revealedAreas.includes('flower') ? '#D7F2DF' : '#DCD9E2'}
                      stroke={INK}
                      strokeWidth="4.5"
                    />
                    {[420, 468, 516].map((cx, fIdx) => (
                      <g key={cx}>
                        <line x1={cx} y1="296" x2={cx} y2="258" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
                        <circle
                          cx={cx}
                          cy={250 - (fIdx === 1 ? 8 : 0)}
                          r="16"
                          fill={revealedAreas.includes('flower') ? '#FF9BB8' : '#CFCBD6'}
                          stroke={INK}
                          strokeWidth="4.5"
                        />
                        <circle cx={cx} cy={250 - (fIdx === 1 ? 8 : 0)} r="6" fill="#FFB52E" />
                      </g>
                    ))}
                  </motion.g>

                  {/* 장소 3: 전경 호수 (고르지 않은 장소 2초마다 흔들림) */}
                  <motion.g
                    data-panorama-art="lake"
                    animate={
                      !revealedAreas.includes('lake')
                        ? { scale: [1, 1.04, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 1.4 }}
                    style={{ transformOrigin: '702px 248px' }}
                  >
                    <ellipse
                      cx="702"
                      cy="248"
                      rx="116"
                      ry="52"
                      fill={revealedAreas.includes('lake') ? '#BCE5FA' : '#D5D8E2'}
                      stroke={INK}
                      strokeWidth="5"
                    />
                    <path
                      d="M648 246 Q674 234 700 246 T752 246"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                  </motion.g>
                </svg>
              </motion.div>

              {/* 마을 회색판 투명도 1.0 → 0.0 (조각을 모을수록 마을 채도 점진 복원) */}
              <div
                data-village-gray-overlay={Math.max(0, 1 - collectedShards.length / 3).toFixed(2)}
                style={{ opacity: Math.max(0, 1 - collectedShards.length / 3) * 0.65 }}
                className="pointer-events-none absolute inset-0 bg-[#9E9AA6] mix-blend-saturation transition-opacity duration-700 z-[5]"
              />

              {/* 그림과 분리된 투명 터치 영역 (>= 96x96px, 가장자리 5% 금지) */}
              {episode.colorHunt.spots.map((spot, idx) => {
                const isRevealed = revealedAreas.includes(spot.id);
                const isCollected = collectedShards.includes(spot.id);
                const isFlying = flyingShardId === spot.id;
                const clampedX = Math.max(12, Math.min(88, spot.x));
                const clampedY = Math.max(16, Math.min(72, spot.y));

                return (
                  <div
                    key={spot.id}
                    style={{ left: `${clampedX}%`, top: `${clampedY}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
                  >
                    <button
                      type="button"
                      data-hunt-area={spot.id}
                      disabled={Boolean(zoomedAreaId)}
                      aria-label={`색 찾기 장소 ${spot.id}`}
                      onClick={() => handleRevealArea(spot.id)}
                      className={`relative rounded-full bg-transparent cursor-pointer flex items-center justify-center focus-visible:outline-4 focus-visible:outline-[#FFB52E] ${
                        spot.id === 'lake' ? 'w-36 h-36' : 'w-28 h-28'
                      }`}
                    >
                      {!isRevealed && (
                        <Sparkles className="w-7 h-7 text-[#5B4558] fill-[#FFB52E] animate-soft-twinkle" />
                      )}
                      {!isRevealed && idx === 0 && revealedAreas.length === 0 && (
                        <FingerGuideHint visible={showHint} className="absolute -bottom-4 -right-4" />
                      )}
                    </button>

                    {/* 장소 터치 후 나타나는 분홍 색 조각 */}
                    <AnimatePresence>
                      {isRevealed && !isCollected && (
                        <motion.button
                          key={`shard-${spot.id}`}
                          type="button"
                          data-color-shard={spot.id}
                          aria-label={`분홍 색 조각 ${spot.id} 담기`}
                          initial={{ scale: 0.2, y: 12, opacity: 0 }}
                          animate={
                            isFlying
                              ? { y: 150, scale: 0.4, opacity: 0 }
                              : { scale: [1, 1.12, 1], y: -14, opacity: 1 }
                          }
                          exit={{ scale: 0, opacity: 0 }}
                          transition={
                            isFlying
                              ? { duration: 0.36, ease: 'easeIn' }
                              : { duration: 1.4, repeat: Infinity }
                          }
                          onPointerDown={(e) => handleShardPointerDown(spot.id, e)}
                          onPointerMove={handleShardPointerMove}
                          onPointerUp={(e) => handleShardPointerUp(spot.id, e)}
                          className="mt-1 w-[72px] h-[72px] rounded-full bg-[#FF9BB8] border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center text-[#5B4558] cursor-grab active:cursor-grabbing touch-none"
                        >
                          <Sparkles className="w-8 h-8 fill-[#FFB52E] text-[#5B4558]" />
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}

              {/* 하단 요정 가방 (분홍 조각 3개 수집) */}
              <div
                ref={bagRef}
                data-fairy-bag="true"
                className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white/95 border-[3px] border-[#F8CEE0] rounded-full px-6 py-3 toy-card-shadow flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-full bg-[#FFF0F6] flex items-center justify-center text-[#E688B0]">
                  <ShoppingBag className="w-7 h-7 stroke-[2.4]" />
                </div>
                <div className="flex items-center gap-2.5">
                  {[0, 1, 2].map((idx) => {
                    const filled = idx < collectedShards.length;
                    return (
                      <motion.div
                        key={idx}
                        data-bag-slot={idx}
                        animate={filled ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                        className="w-10 h-10 rounded-full border-[3px] border-white shadow-inner"
                        style={{ backgroundColor: filled ? '#FF9BB8' : '#EFE7F2' }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* 드래그 중인 분홍 색 조각 */}
              {draggingShard && (
                <div
                  style={{ left: draggingShard.x, top: draggingShard.y }}
                  className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-[#FF9BB8] border-[4px] border-white shadow-xl flex items-center justify-center text-white"
                >
                  <Sparkles className="w-8 h-8 fill-[#FFE282]" />
                </div>
              )}
            </motion.div>
          )}

          {/* =============================================================== */}
          {/* 4단계 함께 놀기 (play_wish): 꽃 물주기 + 미니게임/집짓기 선택     */}
          {/* =============================================================== */}
          {currentStep === 'play_wish' && (
            <motion.div
              key="step-play-wish"
              ref={wishStageRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full h-full max-w-4xl rounded-[40px] bg-white/50 border-[3px] border-[#E7D8EC] overflow-hidden"
            >
              {/* 살아난 몽실 (드래그 가능, 아이가 칠한 면 색·브러시 획 유지) */}
              <motion.div
                data-draggable-fairy="true"
                onPointerDown={handleWishFairyPointerDown}
                onPointerMove={handleWishFairyPointerMove}
                onPointerUp={handleWishFairyPointerUp}
                onPointerCancel={handleWishFairyPointerUp}
                animate={{ left: `${fairyPos.x}%`, top: `${fairyPos.y}%` }}
                transition={draggingWishFairy ? { duration: 0.05 } : { type: 'spring', stiffness: 220, damping: 18 }}
                style={{ touchAction: 'none' }}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 w-[175px] h-[160px] cursor-grab active:cursor-grabbing"
              >
                <div
                  data-fairy-glow="true"
                  className="w-full h-full drop-shadow-[0_0_16px_rgba(255,181,46,0.65)]"
                >
                  <ColoringArtworkSvg
                    templateId={artwork.templateId}
                    fills={artwork.fills}
                    strokesByRegion={artwork.strokesByRegion}
                    animated={true}
                  />
                </div>
                {wateringTargetIdx !== null && (
                  <motion.div
                    initial={{ y: 0, opacity: 1 }}
                    animate={{ y: 42, opacity: 0 }}
                    transition={{ duration: 0.55 }}
                    className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[#96D6F5]"
                  >
                    <Droplets className="w-9 h-9 fill-[#96D6F5]" />
                  </motion.div>
                )}
              </motion.div>

              {/* 흑백 꽃 3개 → 물 주면 분홍빛으로 개화 (하단 선택 버튼 3개와 겹치지 않도록 상단 여백 확보) */}
              {[
                { idx: 0, left: '24%', top: '52%' },
                { idx: 1, left: '50%', top: '54%' },
                { idx: 2, left: '76%', top: '52%' },
              ].map((fl) => {
                const bloomed = wateredFlowers.includes(fl.idx);
                return (
                  <motion.button
                    key={fl.idx}
                    ref={(el) => {
                      flowerRefs.current[fl.idx] = el;
                    }}
                    type="button"
                    data-wish-flower={fl.idx}
                    data-flower-bloomed={bloomed ? 'true' : 'false'}
                    aria-label={`꽃 물주기 ${fl.idx + 1}`}
                    onClick={() => waterFlower(fl.idx)}
                    animate={bloomed ? { scale: [1, 1.24, 1.1] } : { scale: [1, 1.05, 1] }}
                    transition={bloomed ? { duration: 0.5 } : { duration: 2, repeat: Infinity }}
                    style={{ left: fl.left, top: fl.top }}
                    className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-[4px] border-white toy-card-shadow flex items-center justify-center cursor-pointer transition-colors duration-500 ${
                      bloomed ? 'bg-[#FFE3EF]' : 'bg-[#ECEAEF] grayscale'
                    }`}
                  >
                    <Flower2
                      className={`w-14 h-14 stroke-[2.2] ${
                        bloomed ? 'text-[#FF78A8] fill-[#FFB3CD]' : 'text-[#8D8696]'
                      }`}
                    />
                    {!bloomed && fl.idx === 0 && wateredFlowers.length === 0 && (
                      <FingerGuideHint visible={showHint} className="absolute -top-6 -right-4" />
                    )}
                  </motion.button>
                );
              })}

              {/* 3개 꽃 개화 완료 시 선택 버튼: 퍼즐 / 비눗방울 / 바로 5단계 집 짓기 */}
              <AnimatePresence>
                {wateredFlowers.length >= 3 && (
                  <motion.div
                    initial={{ y: 40, opacity: 0, scale: 0.9 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    className="absolute inset-x-0 bottom-5 z-30 flex items-center justify-center gap-5"
                  >
                    <motion.button
                      type="button"
                      data-wish-choice="puzzle"
                      aria-label="그림자 퍼즐 한 판 더 놀기"
                      whileHover={{ scale: 1.07 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => {
                        triggerTouchFeedback('tap', 3);
                        setActiveMiniGame('puzzle');
                      }}
                      className="w-20 h-20 rounded-full bg-[#C4A5F5] border-[3px] border-[#5B4558] text-[#5B4558] toy-card-shadow flex items-center justify-center cursor-pointer"
                    >
                      <Puzzle className="w-10 h-10 stroke-[2.4]" />
                    </motion.button>

                    <motion.button
                      type="button"
                      data-wish-choice="bubbles"
                      aria-label="비눗방울 한 판 더 놀기"
                      whileHover={{ scale: 1.07 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => {
                        triggerTouchFeedback('tap', 5);
                        setActiveMiniGame('bubbles');
                      }}
                      className="w-20 h-20 rounded-full bg-[#86CAF0] border-[3px] border-[#5B4558] text-[#5B4558] toy-card-shadow flex items-center justify-center cursor-pointer"
                    >
                      <Sparkles className="w-10 h-10 stroke-[2.4]" />
                    </motion.button>

                    <motion.button
                      type="button"
                      data-wish-choice="next-house"
                      aria-label="마을에 집 지으러 가기"
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => {
                        if (isStepTransitioning) return;
                        setIsStepTransitioning(true);
                        setMongsilMotion('wiggle');
                        advanceExpression();
                        triggerTouchFeedback('harp', 3);
                        window.setTimeout(() => {
                          setMongsilMotion('idle');
                          setIsStepTransitioning(false);
                          onAdvanceStep();
                        }, 650);
                      }}
                      className="w-24 h-24 rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] text-[#5B4558] toy-card-shadow flex items-center justify-center cursor-pointer"
                    >
                      <Castle className="w-11 h-11 stroke-[2.4]" />
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* =============================================================== */}
          {/* 5단계 노을 언덕 집 짓기 (build_house): 노을 하늘 + 언덕 회색 집 → 지붕·문·창문 불빛 */}
          {/* =============================================================== */}
          {currentStep === 'build_house' && (
            <motion.div
              key="step-build-house"
              data-sunset-hill-stage="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full h-full max-w-4xl rounded-[38px] bg-gradient-to-b from-[#FFD4BE] via-[#FFE6D8] to-[#FFF4EB] border-[3px] border-[#5B4558] toy-card-shadow overflow-hidden flex flex-col items-center justify-between py-5 px-6"
            >
              {/* 노을 언덕 & 꽃밭 레이어 (집 완성 시 꽃밭 채도 복원) */}
              <div
                data-flowerbed-restored={flowerbedRestored ? 'true' : 'false'}
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-44 transition-all duration-1000 ${
                  flowerbedRestored
                    ? 'bg-gradient-to-t from-[#FFD6E6]/90 via-[#E5F7E8]/80 to-transparent grayscale-0'
                    : 'bg-gradient-to-t from-[#DFDCE4]/85 to-transparent grayscale'
                }`}
              />

              {/* 빈터 집 실루엣 / 완성 중인 집 (R1-3: 점선 칸 탭 + 성 드래그 스냅 모두 지원) */}
              <div className="relative z-10 flex-1 flex items-center justify-center w-full">
                {!housePlaced ? (
                  <motion.button
                    ref={houseSlotRef}
                    type="button"
                    data-house-slot="true"
                    aria-label="빈터에 집 놓기"
                    onClick={handlePlaceHouseBase}
                    animate={{ scale: [1, 1.04, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="relative w-[240px] h-[220px] rounded-[36px] bg-white/70 border-[4px] border-dashed border-[#5B4558] flex items-center justify-center cursor-pointer"
                  >
                    <Castle className="w-24 h-24 text-[#5B4558]/40 stroke-[1.8]" />
                    <FingerGuideHint visible={showHint} className="absolute -bottom-4 -right-4" />
                  </motion.button>
                ) : (
                  <motion.div
                    initial={{ scale: 0.65, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                    className="w-[240px] h-[220px]"
                  >
                    <FairyHouseSvg
                      roofStyle={roofStyle}
                      doorStyle={doorStyle}
                      roofColor={selectedRoofOption.color}
                      wallColor={episode.houseBuild.wallColor}
                      doorColor={selectedDoorOption.color}
                    />
                  </motion.div>
                )}
              </div>

              {/* 하단 조작 패널: 집 놓기 버튼 OR 지붕 3종 + 문 3종 + 완료 버튼 */}
              <div className="relative z-20 flex items-center justify-center gap-4 bg-white/92 border-[3px] border-[#E7D8EC] rounded-[32px] px-5 py-3 toy-card-shadow">
                {!housePlaced ? (
                  <motion.button
                    type="button"
                    data-house-piece="base"
                    aria-label="구름 집 놓기"
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.92 }}
                    onPointerDown={handleHousePiecePointerDown}
                    onPointerMove={handleHousePiecePointerMove}
                    onPointerUp={handleHousePiecePointerUp}
                    onClick={handlePlaceHouseBase}
                    style={{ touchAction: 'none' }}
                    className="w-20 h-20 rounded-[24px] bg-[#FFB52E] border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
                  >
                    <Castle className="w-10 h-10 stroke-[2.4]" />
                  </motion.button>
                ) : (
                  <>
                    {/* 지붕 3종 */}
                    <div className="flex items-center gap-2">
                      {episode.houseBuild.roofOptions.map((opt) => (
                        <motion.button
                          key={opt.id}
                          type="button"
                          data-roof-choice={opt.id}
                          aria-label={`지붕 모양 ${opt.id}`}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => {
                            resetIdle();
                            triggerTouchFeedback('tap', 4);
                            setRoofStyle(opt.id);
                          }}
                          style={{ backgroundColor: opt.color }}
                          className={`w-16 h-16 rounded-[20px] border-[3px] flex items-center justify-center cursor-pointer ${
                            roofStyle === opt.id ? 'border-[#5B4558] scale-105 shadow-md' : 'border-white'
                          }`}
                        >
                          <svg viewBox="0 0 40 40" className="w-9 h-9">
                            {opt.id === 'dome' && (
                              <path d="M6 28 C6 12 14 8 20 8 C26 8 34 12 34 28 Z" fill="#FFFFFF" />
                            )}
                            {opt.id === 'pointed' && (
                              <path d="M5 29 L20 7 L35 29 Z" fill="#FFFFFF" />
                            )}
                            {opt.id === 'scallop' && (
                              <path d="M6 26 C8 12 14 10 20 10 C26 10 32 12 34 26 Q27 32 20 26 Q13 32 6 26 Z" fill="#FFFFFF" />
                            )}
                          </svg>
                        </motion.button>
                      ))}
                    </div>

                    <div className="w-[2px] h-12 bg-[#E8D8EE] rounded-full" />

                    {/* 문 3종 */}
                    <div className="flex items-center gap-2">
                      {episode.houseBuild.doorOptions.map((opt) => (
                        <motion.button
                          key={opt.id}
                          type="button"
                          data-door-choice={opt.id}
                          aria-label={`문 모양 ${opt.id}`}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => {
                            resetIdle();
                            triggerTouchFeedback('tap', 6);
                            setDoorStyle(opt.id);
                          }}
                          style={{ backgroundColor: opt.color }}
                          className={`w-16 h-16 rounded-[20px] border-[3px] flex items-center justify-center cursor-pointer ${
                            doorStyle === opt.id ? 'border-[#5B4558] scale-105 shadow-md' : 'border-white'
                          }`}
                        >
                          <svg viewBox="0 0 40 40" className="w-8 h-8">
                            {opt.id === 'arch' && (
                              <path d="M12 32 V18 A8 8 0 0 1 28 18 V32 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
                            )}
                            {opt.id === 'round' && (
                              <circle cx="20" cy="20" r="10" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
                            )}
                            {opt.id === 'star' && (
                              <path
                                d="M20 8 L23 16 L32 17 L25 23 L27 32 L20 27 L13 32 L15 23 L8 17 L17 16 Z"
                                fill="#FFFFFF"
                                stroke={INK}
                                strokeWidth="2.5"
                              />
                            )}
                          </svg>
                        </motion.button>
                      ))}
                    </div>

                    {/* 집 완성 확인 버튼 */}
                    <motion.button
                      type="button"
                      data-episode-action="confirm-house"
                      aria-label="집 완성하기"
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={handleConfirmHouse}
                      className="w-16 h-16 rounded-full bg-[#A3E0B5] border-[3px] border-white text-[#355A40] toy-btn-shadow flex items-center justify-center cursor-pointer ml-1"
                    >
                      <Check className="w-9 h-9 stroke-[3]" />
                    </motion.button>
                  </>
                )}
              </div>

              {/* 드래그 중인 집(성) 고스트 */}
              {draggingHouse && !housePlaced && (
                <div
                  style={{ left: draggingHouse.x, top: draggingHouse.y }}
                  className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-[26px] bg-[#FFB52E] border-[3px] border-[#5B4558] text-[#5B4558] shadow-xl flex items-center justify-center"
                >
                  <Castle className="w-12 h-12 stroke-[2.4]" />
                </div>
              )}
            </motion.div>
          )}

          {/* =============================================================== */}
          {/* 6단계 잠자리 엔딩 (bedtime_ending): ep02 아침 방과 동일 배치 + 따뜻한 밤 조명 + 이불 위 씨앗 2회 반짝 예고 */}
          {/* =============================================================== */}
          {currentStep === 'bedtime_ending' && (
            <motion.div
              key="step-bedtime"
              data-bedroom-lighting={isNightSky ? 'night' : 'warm-dusk'}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full h-full max-w-4xl rounded-[38px] border-[3px] border-[#5B4558] toy-card-shadow overflow-hidden flex flex-col items-center justify-between py-4 px-6 bg-[#FFF9F2]"
            >
              {/* 조명 레이어 2개 (따뜻한 아침/노을 베이스 + 따뜻한 밤 무드등 레이어, 무서운 그림자 없음) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FFF3D8]/70 via-[#FFEBF0]/55 to-[#FFFDF8]"
              />
              <div
                aria-hidden="true"
                style={{ opacity: isNightSky ? 0.72 : 0.18 }}
                className="pointer-events-none absolute inset-0 transition-opacity duration-1000 bg-[radial-gradient(circle_at_50%_38%,rgba(255,226,130,0.48)_0%,rgba(166,148,214,0.42)_65%,rgba(128,116,178,0.52)_100%)]"
              />

              {/* 상단 따뜻한 밤하늘 달 + R1-2: 5단계에서 지은 집이 밤·엔딩에 함께 보임 */}
              <div className="relative z-10 w-full flex items-start justify-between px-4">
                <motion.div
                  animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-[72px] h-[72px] rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center"
                >
                  <Moon className="w-9 h-9 fill-[#FFFDF8] stroke-[#5B4558] stroke-[2.2]" />
                </motion.div>

                <div
                  data-bedtime-built-house="true"
                  className="w-24 h-22 opacity-95 drop-shadow-[0_0_12px_rgba(255,226,130,0.65)]"
                >
                  <FairyHouseSvg
                    roofStyle={roofStyle}
                    doorStyle={doorStyle}
                    roofColor={selectedRoofOption.color}
                    wallColor={episode.houseBuild.wallColor}
                    doorColor={selectedDoorOption.color}
                  />
                </div>
              </div>

              {/* 포근한 구름 침대 위 몽실 (ep02 아침 방과 동일 중앙 배치) + 덮인 이불 + 이불 위 씨앗 2회 반짝 */}
              <div ref={bedFairyRef} className="relative z-10 w-[300px] h-[250px] flex items-center justify-center">
                <div className="w-full h-full">
                  <ColoringArtworkSvg
                    templateId={artwork.templateId}
                    fills={artwork.fills}
                    strokesByRegion={artwork.strokesByRegion}
                    animated={!blanketCovered}
                    sleeping={blanketCovered}
                  />
                </div>

                {/* 덮인 파스텔 이불 */}
                <AnimatePresence>
                  {blanketCovered && (
                    <motion.div
                      data-blanket-covered="true"
                      initial={{ y: 80, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 180, damping: 18 }}
                      className="pointer-events-none absolute bottom-1 inset-x-4 h-[108px] rounded-t-[44px] rounded-b-[28px] bg-gradient-to-r from-[#FFD6E6] via-[#FFF0C2] to-[#D7ECFF] border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center"
                    >
                      <Star className="w-9 h-9 fill-[#FFB52E] stroke-[#5B4558] stroke-[2.2]" />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 별 3 카드 전에 이불 위로 작은 빛이 톡 떨어지며 반짝 씨앗이 반쯤 보이며 두 번 반짝 */}
                <AnimatePresence>
                  {showNextTeaser && (
                    <motion.div
                      data-next-fairy-teaser="ep02"
                      data-ending-seed-peek="true"
                      initial={{ y: -24, opacity: 0, scale: 0.5 }}
                      animate={{
                        y: 0,
                        opacity: [0, 1, 0.55, 1],
                        scale: [0.6, 1.12, 0.96, 1.05],
                      }}
                      transition={{ duration: 1.1, ease: 'easeOut' }}
                      className="pointer-events-none absolute bottom-[88px] right-8 z-20 w-16 h-16 flex items-center justify-center"
                    >
                      <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible">
                        {/* 반쯤 보이는 반짝 씨앗 실루엣 */}
                        <path
                          d="M40 16 C56 30 62 48 54 60 C46 66 34 66 26 60 C18 48 24 30 40 16 Z"
                          fill="#FFB52E"
                          stroke={INK}
                          strokeWidth="4.5"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M40 4 L43 12 L51 14 L43 16 L40 24 L37 16 L29 14 L37 12 Z"
                          fill="#FFFDF8"
                          stroke={INK}
                          strokeWidth="2"
                        />
                      </svg>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 하단: 이불 덮어 주기 버튼 OR '오늘의 이야기 끝' 마무리 카드 */}
              {!blanketCovered ? (
                <motion.button
                  type="button"
                  data-blanket-piece="true"
                  aria-label="몽실에게 이불 덮어 주기"
                  onPointerDown={handleBlanketPointerDown}
                  onPointerMove={handleBlanketPointerMove}
                  onPointerUp={handleBlanketPointerUp}
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.92 }}
                  className="relative w-40 h-20 rounded-[28px] bg-gradient-to-r from-[#FFD6E6] via-[#FFF0C2] to-[#D7ECFF] border-[4px] border-white toy-card-shadow flex items-center justify-center cursor-grab active:cursor-grabbing"
                >
                  <Sparkles className="w-9 h-9 text-[#5B4558]" />
                  <FingerGuideHint visible={showHint} className="absolute -top-6 -right-4" />
                </motion.button>
              ) : showEndingCard ? (
                <motion.div
                  data-episode-ending-card="true"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex items-center gap-5 bg-white/90 border-[4px] border-white rounded-[36px] px-7 py-3.5 toy-card-shadow"
                >
                  {/* R1-5: 상단 바에 별 3개가 이미 표시되므로 엔딩 카드 중복 별 제거 — 마을/홈 이동 버튼만 깔끔하게 유지 */}

                  {/* 마을 자유 놀이로 이동 */}
                  <motion.button
                    type="button"
                    data-episode-action="finish-to-village"
                    aria-label="오늘의 이야기 끝내고 마을로 가기"
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => {
                      triggerTouchFeedback('celebrate');
                      onFinishToVillage(artwork, episode.starReward);
                    }}
                    style={{
                      background: 'linear-gradient(135deg, #FF9BB8 0%, #FFE282 50%, #96D6F5 100%)',
                    }}
                    className="w-20 h-20 rounded-full border-[4px] border-white text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
                  >
                    <Castle className="w-10 h-10 stroke-[2.4]" />
                  </motion.button>

                  {/* 홈으로 이동 */}
                  <motion.button
                    type="button"
                    data-episode-action="finish-to-home"
                    aria-label="오늘의 이야기 끝내고 홈으로 가기"
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => {
                      triggerTouchFeedback('tap', 4);
                      onFinishToHome(artwork, episode.starReward);
                    }}
                    className="w-20 h-20 rounded-full bg-white border-[3px] border-[#E7D8EC] text-[#6B506E] toy-btn-shadow flex items-center justify-center cursor-pointer"
                  >
                    <Home className="w-9 h-9 stroke-[2.5]" />
                  </motion.button>
                </motion.div>
              ) : (
                <div className="h-20" />
              )}

              {/* 드래그 중인 이불 */}
              {draggingBlanket && (
                <div
                  style={{ left: draggingBlanket.x, top: draggingBlanket.y }}
                  className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 w-36 h-16 rounded-[24px] bg-gradient-to-r from-[#FFD6E6] via-[#FFF0C2] to-[#D7ECFF] border-[4px] border-white shadow-xl"
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 하단 공용 내레이션 바: 부모용 작은 자막(설정 ON/OFF) + 다시 듣기 아이콘 버튼 (>= 64x64px) */}
      <footer className="relative z-20 flex items-center justify-between gap-4 px-5 pb-4 pt-2 shrink-0">
        <div className="w-16 h-16 shrink-0" aria-hidden="true" />

        <div className="flex-1 flex justify-center min-h-[44px] items-center">
          {subtitlesEnabled && activeLine && (
            <div
              data-parent-subtitle="true"
              className="max-w-xl px-4 py-2 rounded-full bg-white/82 border border-[#E7D8EC] text-xs sm:text-sm text-[#6B506E] text-center shadow-xs backdrop-blur-xs"
            >
              {activeLine.text}
            </div>
          )}
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            resetIdle();
            narrationManager.replay();
          }}
          aria-label="대사 다시 듣기"
          className="shrink-0 w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
        >
          <Volume2 className="w-8 h-8 stroke-[2.5]" />
        </motion.button>
      </footer>
    </div>
  );
};
