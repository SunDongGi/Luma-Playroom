// 매직 색칠북 (SVG 파츠 영역 채우기 + <clipPath> 매직 가드 벡터 브러시 + '살아나기' 축하 화면)
// - 평면 2D Canvas를 사용하지 않고, 모든 브러시 획을 시작 영역의 SVG <clipPath> 안에 벡터로 저장한다.
// - 각 영역의 단색 채우기(fills)와 브러시 획(strokesByRegion)을 ColoredArtworkData로 직렬화한다.

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home,
  PaintBucket,
  Sparkles,
  Eraser,
  RotateCcw,
  Pencil,
  Rainbow,
  Wand2,
  Castle,
  ArrowLeft,
  Star,
} from 'lucide-react';
import {
  BrushToolKind,
  ColoredArtworkData,
  VectorBrushStroke,
  VectorPoint,
} from '../assets/themes/cloud-rainbow';
import { WakeColoringPartStep } from '../content/episodes/types';
import { isColoringTemplateUnlocked } from '../config/entitlements';
import {
  COLORING_TEMPLATE_IDS,
  ColoringArtworkSvg,
  ColoringTemplateId,
  TemplateThumbnail,
} from './ColoringTemplates';
import { ConfettiStars } from './ConfettiStars';
import { FingerGuideHint } from './FingerGuideHint';
import { addVillageExhibitionItem } from '../engine/villageStorage';
import { soundEngine } from '../utils/soundEngine';
import { usePalmRejection } from '../engine/usePalmRejection';

export interface EpisodeColoringModeProps {
  /** 3단계 파츠 순서 (반드시 몸 → 구름 귀 → 장식) */
  partSteps: [WakeColoringPartStep, WakeColoringPartStep, WakeColoringPartStep];
  /** 분홍 계열 색칠 시 더 풍성한 반짝이 파티클을 내는 색상 목록 */
  pinkBoostHexes: string[];
  /** 상단 라운드 별 표시 통일용 (2단계마다 1개, 화면 전환 시 리셋 금지) */
  completedRounds: Array<1 | 2 | 3>;
  /** 현재 진행 중인 라운드 번호 */
  currentRoundId: 1 | 2 | 3;
  /** 5초 시각 힌트 대기 시간(ms) */
  hintVisualMs?: number;
  /** 10초 자동 채움 대기 시간(ms) */
  autoFillMs?: number;
  /** 파츠 단계(0→1→2) 진행 시 콜백 */
  onPartStepChange?: (nextStepIndex: number, artwork: ColoredArtworkData) => void;
  /** 3단계 완료 및 한 바퀴 회전 축하 연출 직후 콜백 */
  onEpisodeComplete: (artwork: ColoredArtworkData) => void;
}

interface MagicColoringBookProps {
  onGoHome: () => void;
  onSendToVillage: (artwork: ColoredArtworkData) => void;
  initialTemplateId?: ColoringTemplateId;
  isUnlocked: boolean;
  onRequestParents: () => void;
  /** 에피소드 3단계(wake_coloring)에서 매직 색칠북을 재사용할 때 전달 */
  episodeMode?: EpisodeColoringModeProps;
}

type ToolMode = 'bucket' | 'crayon' | 'rainbow' | 'sparkle' | 'eraser';

interface CrayonColor {
  id: string;
  hex: string;
  ring: string;
  label: string;
}

const CRAYONS: CrayonColor[] = [
  { id: 'rose', hex: '#FF9BB8', ring: '#E37898', label: '로즈 핑크' },
  { id: 'coral', hex: '#FFB399', ring: '#E39075', label: '파스텔 코랄' },
  { id: 'butter', hex: '#FFE282', ring: '#E0BE58', label: '버터 옐로' },
  { id: 'mint', hex: '#A3E0B5', ring: '#7EC492', label: '파스텔 민트' },
  { id: 'sky', hex: '#96D6F5', ring: '#6EB5DB', label: '하늘 블루' },
  { id: 'periwinkle', hex: '#B6BEFA', ring: '#919AE0', label: '페리윙클' },
  { id: 'lavender', hex: '#D5B5F7', ring: '#B58FE0', label: '라벤더' },
  { id: 'peach', hex: '#F7C6A3', ring: '#DBA37D', label: '크림 피치' },
];

const TEMPLATES: ColoringTemplateId[] = COLORING_TEMPLATE_IDS;
const DRAFT_STORAGE_KEY = 'luma_playroom_coloring_drafts_v2';

interface FloatingSparkle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
}

function createEmptyArtwork(templateId: ColoringTemplateId): ColoredArtworkData {
  return {
    version: 2,
    artworkId: `${templateId}-${Date.now()}`,
    templateId,
    fills: {},
    strokesByRegion: {},
    updatedAt: Date.now(),
  };
}

function loadInitialDrafts(): Record<ColoringTemplateId, ColoredArtworkData> {
  const defaults = {} as Record<ColoringTemplateId, ColoredArtworkData>;
  TEMPLATES.forEach((id) => {
    defaults[id] = createEmptyArtwork(id);
  });

  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<ColoringTemplateId, ColoredArtworkData>>;
    TEMPLATES.forEach((id) => {
      const saved = parsed[id];
      if (saved && saved.version === 2 && saved.fills && saved.strokesByRegion) {
        defaults[id] = saved;
      }
    });
  } catch {
    // 로컬 스토리지 파싱 실패 시 기본 빈 도안 사용
  }
  return defaults;
}

export const MagicColoringBook: React.FC<MagicColoringBookProps> = ({
  onGoHome,
  onSendToVillage,
  initialTemplateId = 'cloud-fairy-red',
  isUnlocked,
  onRequestParents,
  episodeMode,
}) => {
  const [templateId, setTemplateId] = useState<ColoringTemplateId>(initialTemplateId);

  useEffect(() => {
    setTemplateId(initialTemplateId);
    setIsAliveOpen(false);
  }, [initialTemplateId]);

  const [selectedColorIndex, setSelectedColorIndex] = useState<number>(0);
  const [tool, setTool] = useState<ToolMode>('bucket');
  const [lastDrawTool, setLastDrawTool] = useState<'bucket' | 'crayon' | 'rainbow' | 'sparkle'>('bucket');

  const [artworksByTemplate, setArtworksByTemplate] =
    useState<Record<ColoringTemplateId, ColoredArtworkData>>(() => {
      if (episodeMode) {
        const fresh = loadInitialDrafts();
        fresh[initialTemplateId] = createEmptyArtwork(initialTemplateId);
        return fresh;
      }
      return loadInitialDrafts();
    });

  // 에피소드 3단계(몸 → 구름 귀 → 장식) 진행 상태 + 5초 힌트 / 10초 자동 채움 / 90초 '다 됐어?' 제안
  const [episodePartStepIdx, setEpisodePartStepIdx] = useState<number>(0);
  const [episodeSpinning, setEpisodeSpinning] = useState<boolean>(false);
  const [episodeWiggleKey, setEpisodeWiggleKey] = useState<number>(0);
  const [episodeIdleTick, setEpisodeIdleTick] = useState<number>(0);
  const [showEpisodeColorHint, setShowEpisodeColorHint] = useState<boolean>(false);
  const [showNinetySecDoneOffer, setShowNinetySecDoneOffer] = useState<boolean>(false);
  const episodeCompletedRef = useRef<boolean>(false);

  // '살아나기' 축하 화면 상태 + W3 0.8초 포물선 마을 이사 연출
  const [isAliveOpen, setIsAliveOpen] = useState<boolean>(false);
  const [isFlyingToVillage, setIsFlyingToVillage] = useState<boolean>(false);
  const [sparkles, setSparkles] = useState<FloatingSparkle[]>([]);
  const [confettiBurst, setConfettiBurst] = useState<number>(0);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const paperBoxRef = useRef<HTMLDivElement | null>(null);

  // 현재 드래그 중인 매직 가드 벡터 획 정보
  const activeStrokeRef = useRef<{
    pointerId: number;
    regionId: string;
    strokeId: string;
    lastPoint: VectorPoint;
    lastSparklePoint: VectorPoint;
    tool: BrushToolKind;
  } | null>(null);
  const isErasingRef = useRef<boolean>(false);
  const rainbowHueRef = useRef<number>(330);
  const sparkleCounterRef = useRef<number>(0);
  const lastSparkleSoundRef = useRef<number>(0);
  const palm = usePalmRejection({
    onPalmDemote: () => {
      activeStrokeRef.current = null;
      isErasingRef.current = false;
    },
  });
  const lastFloatingSparkleRef = useRef<number>(0);

  const activeColor = CRAYONS[selectedColorIndex];
  const currentArtwork = artworksByTemplate[templateId];
  const currentEpisodePartStep =
    episodeMode && episodePartStepIdx < 3 ? episodeMode.partSteps[episodePartStepIdx] : null;
  const highlightedRegionIds = currentEpisodePartStep ? currentEpisodePartStep.regionIds : [];

  /** 에피소드 3단계 전체 영역 중 색칠된 비율 계산 (80% 이상이면 완료 허용) */
  const countColoredRegions = (art: ColoredArtworkData, allRegionIds: string[]): number => {
    return allRegionIds.filter(
      (id) => Boolean(art.fills[id]) || (art.strokesByRegion[id]?.length ?? 0) > 0
    ).length;
  };

  /** 에피소드 3단계 완료 연출 트리거 */
  const completeEpisodeColoring = (finalArtwork: ColoredArtworkData) => {
    if (!episodeMode || episodeCompletedRef.current) return;
    episodeCompletedRef.current = true;
    setShowEpisodeColorHint(false);
    setEpisodePartStepIdx(3);
    setEpisodeSpinning(true);
    setConfettiBurst((k) => k + 1);
    soundEngine.playCelebration();
    episodeMode.onPartStepChange?.(3, finalArtwork);
    window.setTimeout(() => {
      episodeMode.onEpisodeComplete(finalArtwork);
    }, 1500);
  };

  /** 에피소드 3단계에서 현재 하이라이트된 파츠(몸→구름 귀→장식)가 칠해졌을 때 진행 처리 (80% 완화 포함) */
  const handleEpisodePartTouched = (
    regionId: string,
    updatedArtwork: ColoredArtworkData,
    clientX: number,
    clientY: number,
    usedColorHex: string
  ) => {
    if (!episodeMode || episodeCompletedRef.current) return;

    setShowEpisodeColorHint(false);
    setEpisodeIdleTick((t) => t + 1);

    // 분홍 계열 색칠 시 더 풍성한 반짝이 파티클 추가 발사
    const isPinkBoost =
      tool === 'rainbow' || episodeMode.pinkBoostHexes.includes(usedColorHex);
    if (isPinkBoost) {
      for (let i = 0; i < 4; i++) {
        spawnTapSparkle(clientX, clientY, i % 2 === 0 ? '#FF9BB8' : '#FFE282', 64);
      }
    }

    // 전체 영역의 80% 이상을 칠했으면 가는 영역에 막히지 않고 즉시 완료
    const allRegions = episodeMode.partSteps.flatMap((s) => s.regionIds);
    const coloredCount = countColoredRegions(updatedArtwork, allRegions);
    if (allRegions.length > 0 && coloredCount / allRegions.length >= 0.8) {
      completeEpisodeColoring(updatedArtwork);
      return;
    }

    const activeStep = episodeMode.partSteps[episodePartStepIdx];
    if (!activeStep || !activeStep.regionIds.includes(regionId)) return;

    setEpisodeWiggleKey((k) => k + 1);
    const nextIdx = episodePartStepIdx + 1;
    setEpisodePartStepIdx(nextIdx);
    episodeMode.onPartStepChange?.(nextIdx, updatedArtwork);

    if (nextIdx >= 3) {
      completeEpisodeColoring(updatedArtwork);
    } else {
      soundEngine.playHarpGlissando(nextIdx);
    }
  };

  // 에피소드 3단계 무입력 타이머: 5초 후 남은 영역 손가락 힌트, 10초 후 남은 영역 자동 채움
  useEffect(() => {
    if (!episodeMode || episodeCompletedRef.current || episodePartStepIdx >= 3) {
      setShowEpisodeColorHint(false);
      return;
    }

    const hintMs = episodeMode.hintVisualMs ?? 5000;
    const autoMs = episodeMode.autoFillMs ?? 10000;

    setShowEpisodeColorHint(false);
    const hintTimer = window.setTimeout(() => {
      setShowEpisodeColorHint(true);
    }, hintMs);

    const autoTimer = window.setTimeout(() => {
      if (episodeCompletedRef.current) return;
      const activeStep = episodeMode.partSteps[episodePartStepIdx];
      if (!activeStep) return;

      // 현재 단계의 미채색 영역을 기본 추천색으로 부드럽게 자동 채움
      const filledFills: Record<string, string> = { ...currentArtwork.fills };
      activeStep.regionIds.forEach((rId) => {
        if (!filledFills[rId]) {
          filledFills[rId] = activeStep.defaultFillHex;
        }
      });

      const autoArtwork: ColoredArtworkData = {
        ...currentArtwork,
        fills: filledFills,
        updatedAt: Date.now(),
      };

      setArtworksByTemplate((prev) => ({
        ...prev,
        [templateId]: autoArtwork,
      }));
      setShowEpisodeColorHint(false);
      setEpisodeWiggleKey((k) => k + 1);

      const nextIdx = episodePartStepIdx + 1;
      setEpisodePartStepIdx(nextIdx);
      episodeMode.onPartStepChange?.(nextIdx, autoArtwork);

      if (nextIdx >= 3) {
        completeEpisodeColoring(autoArtwork);
      } else {
        soundEngine.playHarpGlissando(nextIdx);
      }
    }, autoMs);

    return () => {
      window.clearTimeout(hintTimer);
      window.clearTimeout(autoTimer);
    };
  }, [episodeMode, episodePartStepIdx, episodeIdleTick, templateId]);

  // 에피소드 3단계 90초 경과 시 '다 됐어?' 완료 제안 버튼 표시 (더 칠할 수도 있고 바로 완료 가능)
  useEffect(() => {
    if (!episodeMode) return;
    setShowNinetySecDoneOffer(false);
    const ninetyTimer = window.setTimeout(() => {
      if (!episodeCompletedRef.current) {
        setShowNinetySecDoneOffer(true);
      }
    }, 90000);
    return () => window.clearTimeout(ninetyTimer);
  }, [episodeMode]);

  // 작품 상태(ColoredArtworkData)가 바뀔 때마다 로컬 스토리지에 직렬화 저장
  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(artworksByTemplate));
    } catch {
      // 스토리지 용량 제한 등 예외 무시
    }
  }, [artworksByTemplate]);

  /** 브라우저 clientX/clientY를 SVG viewBox(0..600, 0..460) 좌표로 정확히 변환 */
  const clientToSvgPoint = (clientX: number, clientY: number): VectorPoint | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    return {
      x: Math.round(transformed.x * 10) / 10,
      y: Math.round(transformed.y * 10) / 10,
    };
  };

  /** 포인터 아래에 위치한 색칠 가능 SVG 영역 ID 조회 (W4: 선/여백 터치 시 가장 가까운 큰 영역 자동 선택, 경고 없음) */
  const findRegionIdAtClientPoint = (
    clientX: number,
    clientY: number,
    eventTarget?: EventTarget | null
  ): string | null => {
    if (eventTarget instanceof Element) {
      const direct = eventTarget.closest('[data-region-id]')?.getAttribute('data-region-id');
      if (direct) return direct;
    }
    const el = document.elementFromPoint(clientX, clientY);
    const hit = el?.closest('[data-region-id]')?.getAttribute('data-region-id');
    if (hit) return hit;

    // W4: 외곽선이나 미세한 여백을 눌러도 처음 닿은 지점에서 가장 가까운 큰 영역을 자동 선택
    const svg = svgRef.current;
    if (!svg) return null;
    const candidates = Array.from(svg.querySelectorAll<SVGElement>('[data-region-id]'));
    let bestId: string | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const node of candidates) {
      const id = node.getAttribute('data-region-id');
      if (!id) continue;
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.hypot(clientX - cx, clientY - cy);
      const areaBonus = Math.min(45, Math.sqrt(rect.width * rect.height) * 0.22);
      const score = dist - areaBonus;
      if (dist <= 160 && score < bestScore) {
        bestScore = score;
        bestId = id;
      }
    }
    return bestId;
  };

  const spawnTapSparkle = (clientX: number, clientY: number, color: string, spread = 24) => {
    const box = paperBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const scaleX = rect.width > 0 ? box.clientWidth / rect.width : 1;
    const scaleY = rect.height > 0 ? box.clientHeight / rect.height : 1;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    const id = ++sparkleCounterRef.current;

    setSparkles((prev) => [
      ...prev.slice(-22),
      {
        id,
        x: x + (Math.random() - 0.5) * spread,
        y: y + (Math.random() - 0.5) * spread,
        color,
        size: 16 + Math.random() * 14,
      },
    ]);

    window.setTimeout(() => {
      setSparkles((prev) => prev.filter((s) => s.id !== id));
    }, 680);
  };

  const handleSelectTemplate = (nextId: ColoringTemplateId, idx: number) => {
    soundEngine.unlock();
    if (!isColoringTemplateUnlocked(idx, isUnlocked)) {
      soundEngine.playTap(1);
      onRequestParents();
      return;
    }
    if (nextId === templateId) return;
    soundEngine.playTap(idx + 3);
    setTemplateId(nextId);
  };

  const handleSelectColor = (idx: number) => {
    soundEngine.unlock();
    setSelectedColorIndex(idx);
    soundEngine.playTap(idx + 1);
    if (tool === 'eraser' || tool === 'rainbow') {
      const next = lastDrawTool === 'rainbow' ? 'bucket' : lastDrawTool;
      setTool(next);
    }
  };

  const handleToggleBucket = () => {
    soundEngine.unlock();
    soundEngine.playTap(4);
    if (tool === 'bucket') {
      setTool('crayon');
      setLastDrawTool('crayon');
    } else {
      setTool('bucket');
      setLastDrawTool('bucket');
    }
  };

  const handleToggleRainbowBrush = () => {
    soundEngine.unlock();
    soundEngine.playHarpGlissando(2);
    if (tool === 'rainbow') {
      setTool('bucket');
      setLastDrawTool('bucket');
    } else {
      setTool('rainbow');
      setLastDrawTool('rainbow');
    }
  };

  const handleToggleSparkle = () => {
    soundEngine.unlock();
    soundEngine.playSparkle();
    if (tool === 'sparkle') {
      setTool('bucket');
      setLastDrawTool('bucket');
    } else {
      setTool('sparkle');
      setLastDrawTool('sparkle');
    }
  };

  const handleSelectEraser = () => {
    soundEngine.unlock();
    soundEngine.playTap(1);
    setTool('eraser');
  };

  /** 특정 영역의 단색 채우기와 벡터 브러시 획을 모두 지움 */
  const eraseRegion = (regionId: string) => {
    setArtworksByTemplate((prev) => {
      const current = prev[templateId];
      const hasFill = Boolean(current.fills[regionId]);
      const hasStrokes = (current.strokesByRegion[regionId]?.length ?? 0) > 0;
      if (!hasFill && !hasStrokes) return prev;

      soundEngine.playSoftReturn();
      const nextFills = { ...current.fills };
      delete nextFills[regionId];
      const nextStrokes = { ...current.strokesByRegion };
      delete nextStrokes[regionId];

      return {
        ...prev,
        [templateId]: {
          ...current,
          fills: nextFills,
          strokesByRegion: nextStrokes,
          updatedAt: Date.now(),
        },
      };
    });
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    if (!palm.handlePointerDown(e)) return;
    soundEngine.unlock();

    const regionId = findRegionIdAtClientPoint(e.clientX, e.clientY, e.target);
    if (!regionId) return;

    // 1. 지우개 모드
    if (tool === 'eraser') {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // 합성 이벤트 예외 무시
      }
      isErasingRef.current = true;
      eraseRegion(regionId);
      return;
    }

    // 2. 영역 채우기 (물감통) 모드: 선 밖 번짐 없이 즉시 단색 채우기
    if (tool === 'bucket') {
      soundEngine.playBucketFill(selectedColorIndex);
      const updatedArtwork: ColoredArtworkData = {
        ...currentArtwork,
        fills: {
          ...currentArtwork.fills,
          [regionId]: activeColor.hex,
        },
        updatedAt: Date.now(),
      };
      setArtworksByTemplate((prev) => ({
        ...prev,
        [templateId]: updatedArtwork,
      }));
      spawnTapSparkle(e.clientX, e.clientY, activeColor.hex);
      handleEpisodePartTouched(regionId, updatedArtwork, e.clientX, e.clientY, activeColor.hex);
      return;
    }

    // 3. 벡터 브러시 모드 (크레용 / 무지개 그라데이션 / 반짝이) — 매직 가드 시작 영역 잠금
    const svgPt = clientToSvgPoint(e.clientX, e.clientY);
    if (!svgPt) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 합성 이벤트 예외 무시
    }

    const strokeId = `st-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const startHue = rainbowHueRef.current;
    rainbowHueRef.current = (rainbowHueRef.current + 45) % 360;

    const initialSparkles =
      tool === 'rainbow' || tool === 'sparkle'
        ? [
            {
              x: svgPt.x + (Math.random() - 0.5) * 14,
              y: svgPt.y + (Math.random() - 0.5) * 14,
              size: 7 + Math.random() * 5,
              color: tool === 'rainbow' ? '#FFF3B0' : '#FFFFFF',
            },
          ]
        : undefined;

    const newStroke: VectorBrushStroke = {
      id: strokeId,
      regionId,
      tool,
      color: activeColor.hex,
      rainbowStartHue: tool === 'rainbow' ? startHue : undefined,
      strokeWidth: tool === 'rainbow' ? 28 : tool === 'sparkle' ? 24 : 26,
      points: [svgPt],
      sparkles: initialSparkles,
    };

    activeStrokeRef.current = {
      pointerId: e.pointerId,
      regionId,
      strokeId,
      lastPoint: svgPt,
      lastSparklePoint: svgPt,
      tool,
    };

    if (tool === 'crayon') {
      soundEngine.playTap(selectedColorIndex + 2);
    } else {
      soundEngine.playSparkle();
      spawnTapSparkle(
        e.clientX,
        e.clientY,
        tool === 'rainbow' ? `hsl(${startHue}, 92%, 78%)` : activeColor.hex
      );
    }

    const updatedWithStroke: ColoredArtworkData = {
      ...currentArtwork,
      strokesByRegion: {
        ...currentArtwork.strokesByRegion,
        [regionId]: [...(currentArtwork.strokesByRegion[regionId] ?? []), newStroke],
      },
      updatedAt: Date.now(),
    };

    setArtworksByTemplate((prev) => ({
      ...prev,
      [templateId]: updatedWithStroke,
    }));

    handleEpisodePartTouched(
      regionId,
      updatedWithStroke,
      e.clientX,
      e.clientY,
      activeColor.hex
    );
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!palm.handlePointerMove(e)) return;
    if (isErasingRef.current) {
      e.preventDefault();
      const regionId = findRegionIdAtClientPoint(e.clientX, e.clientY);
      if (regionId) eraseRegion(regionId);
      return;
    }

    const active = activeStrokeRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    e.preventDefault();

    const svgPt = clientToSvgPoint(e.clientX, e.clientY);
    if (!svgPt) return;

    // 너무 촘촘한 중복 점 방지 (SVG viewBox 단위 4 이상 이동 시 추가)
    const dist = Math.hypot(svgPt.x - active.lastPoint.x, svgPt.y - active.lastPoint.y);
    if (dist < 4) return;

    active.lastPoint = svgPt;

    // 무지개·반짝이 브러시 별가루 스탬프 간격 계산
    const sparkleDist = Math.hypot(
      svgPt.x - active.lastSparklePoint.x,
      svgPt.y - active.lastSparklePoint.y
    );
    let addedSparkle: { x: number; y: number; size: number; color: string } | null = null;
    if ((active.tool === 'rainbow' || active.tool === 'sparkle') && sparkleDist >= 22) {
      active.lastSparklePoint = svgPt;
      const palette =
        active.tool === 'rainbow'
          ? ['#FFFFFF', '#FFF3B0', '#FFE282', '#FFD6E8']
          : ['#FFFFFF', '#FFE48A', activeColor.hex];
      addedSparkle = {
        x: Math.round((svgPt.x + (Math.random() - 0.5) * 18) * 10) / 10,
        y: Math.round((svgPt.y + (Math.random() - 0.5) * 18) * 10) / 10,
        size: Math.round((6 + Math.random() * 5.5) * 10) / 10,
        color: palette[Math.floor(Math.random() * palette.length)],
      };

      const now = performance.now();
      if (now - lastFloatingSparkleRef.current > 70) {
        lastFloatingSparkleRef.current = now;
        spawnTapSparkle(e.clientX, e.clientY, addedSparkle.color, 26);
      }
      if (now - lastSparkleSoundRef.current > 135) {
        lastSparkleSoundRef.current = now;
        soundEngine.playSparkle();
      }
    }

    const { regionId, strokeId } = active;
    setArtworksByTemplate((prev) => {
      const current = prev[templateId];
      const list = current.strokesByRegion[regionId];
      if (!list || list.length === 0) return prev;

      const updatedList = list.map((st) => {
        if (st.id !== strokeId) return st;
        return {
          ...st,
          points: [...st.points, svgPt],
          sparkles: addedSparkle ? [...(st.sparkles ?? []), addedSparkle] : st.sparkles,
        };
      });

      return {
        ...prev,
        [templateId]: {
          ...current,
          strokesByRegion: {
            ...current.strokesByRegion,
            [regionId]: updatedList,
          },
          updatedAt: Date.now(),
        },
      };
    });
  };

  const handleSvgPointerUp = (e: React.PointerEvent<Element>) => {
    if (palm.handlePointerEnd(e)) {
      activeStrokeRef.current = null;
      isErasingRef.current = false;
    }
  };

  const handleClearCanvas = () => {
    soundEngine.unlock();
    soundEngine.playSoftReturn();
    setArtworksByTemplate((prev) => ({
      ...prev,
      [templateId]: createEmptyArtwork(templateId),
    }));
  };

  /** 색칠 완료(마법봉) 버튼 → '살아나기' 축하 화면 전환 + 하프 글리산도 + 별가루 폭죽 */
  const handleCompleteAlive = () => {
    soundEngine.unlock();
    soundEngine.playHarpGlissando(3);
    window.setTimeout(() => {
      soundEngine.playCelebration();
    }, 180);
    setConfettiBurst((k) => k + 1);
    setIsAliveOpen(true);
  };

  /** '마을로 보내기' 버튼 → 0.8초 포물선 비행 연출 + village_items 저장 + 직렬화 작품 마을 전달 */
  const handleSendToVillage = () => {
    if (isFlyingToVillage) return;
    soundEngine.unlock();
    soundEngine.playHarpGlissando(2);
    setIsFlyingToVillage(true);
    const snapshot: ColoredArtworkData = {
      ...currentArtwork,
      artworkId: `${currentArtwork.templateId}-${Date.now()}`,
      updatedAt: Date.now(),
    };
    addVillageExhibitionItem(
      {
        source: 'coloring',
        title: snapshot.templateId,
        templateId: snapshot.templateId,
        accentColor: snapshot.fills['part-body'] || '#F9A8C9',
      },
      JSON.stringify(snapshot)
    );
    window.setTimeout(() => {
      setIsFlyingToVillage(false);
      onSendToVillage(snapshot);
    }, 800);
  };

  return (
    <div
      style={{ touchAction: 'none' }}
      className="relative w-full h-full bg-pastel-cream flex flex-col overflow-hidden touch-none"
    >
      <ConfettiStars burstKey={confettiBurst} originX={52} originY={46} count={48} />

      {/* 상단 바 (글자 없음, 64x64px 이상 터치 영역) */}
      <div className="relative z-20 flex items-center justify-between px-4 sm:px-6 pt-3 pb-2 gap-3 shrink-0">
        {/* 홈 버튼 */}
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

        {/* 에피소드 3단계 모드: 라운드 진행 별 3개 통일 (채움=accent #FFB52E, 빈 별=점선 외곽) / 자유 모드: 7색 도안 선택기 */}
        {episodeMode ? (
          <div
            data-episode-rounds-progress={episodeMode.completedRounds.join(',')}
            data-wake-part-step={currentEpisodePartStep?.partKey ?? 'done'}
            className="flex items-center gap-3.5 bg-white/95 px-6 py-2.5 rounded-full border-[3px] border-[#5B4558] toy-btn-shadow"
            aria-label={`라운드 ${episodeMode.currentRoundId} / 3`}
          >
            {([1, 2, 3] as const).map((roundId) => {
              const done = episodeMode.completedRounds.includes(roundId);
              const current = episodeMode.currentRoundId === roundId;
              return (
                <motion.div
                  key={roundId}
                  data-round-badge={roundId}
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
        ) : (
          <div
            data-scrollable="true"
            style={{ touchAction: 'pan-x' }}
            className="flex items-center gap-2 bg-[#F6ECF9]/90 p-1.5 rounded-[26px] border-2 border-[#E6D6EE] overflow-x-auto overscroll-x-contain no-scrollbar max-w-[680px]"
          >
            {TEMPLATES.map((id, idx) => {
              const active = templateId === id;
              const unlocked = isColoringTemplateUnlocked(idx, isUnlocked);
              return (
                <motion.button
                  key={id}
                  type="button"
                  whileTap={{ scale: 0.93 }}
                  onClick={() => handleSelectTemplate(id, idx)}
                  aria-label={unlocked ? id : `${id} locked`}
                  className={`relative shrink-0 w-[72px] h-[64px] rounded-[20px] p-1 transition-all cursor-pointer flex items-center justify-center ${
                    active
                      ? 'bg-white ring-4 ring-[#FF9BB8] shadow-sm scale-[1.03]'
                      : unlocked
                      ? 'bg-white/75 opacity-85 hover:opacity-100'
                      : 'bg-white/55 opacity-75'
                  }`}
                >
                  <span className={unlocked ? 'contents' : 'contents [&>*]:opacity-45 [&>*]:grayscale'}>
                    <TemplateThumbnail templateId={id} />
                  </span>
                  {!unlocked && (
                    <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#FFE28A] border-2 border-white shadow-sm flex items-center justify-center">
                      <Sparkles className="w-3.5 h-3.5 text-[#5B4558] fill-[#FFF6C8] stroke-[2.4]" />
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}

        {/* 도안 초기화 버튼 */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={handleClearCanvas}
          aria-label="Clear drawing"
          className="w-[72px] h-[72px] rounded-full bg-white border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
        >
          <RotateCcw className="w-7 h-7 stroke-[2.5]" />
        </motion.button>
      </div>

      {/* 메인 색칠 작업 공간 */}
      <div className="relative z-10 flex-1 flex items-center gap-3 sm:gap-5 px-3 sm:px-6 pb-4 min-h-0">
        {/* 좌측 도구함: 파스텔 8색 크레용 + 4종 매직 도구 (모두 64x64px) */}
        <aside className="shrink-0 h-full max-h-[600px] bg-[#FAF1FA]/95 border-[3px] border-[#E8D7EE] rounded-[32px] p-2.5 sm:p-3 flex flex-col justify-between items-center toy-card-shadow">
          {/* 파스텔 8색 크레용 (2x4 그리드) */}
          <div className="grid grid-cols-2 gap-2">
            {CRAYONS.map((crayon, idx) => {
              const selected =
                selectedColorIndex === idx && tool !== 'eraser' && tool !== 'rainbow';
              return (
                <motion.button
                  key={crayon.id}
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleSelectColor(idx)}
                  aria-label={crayon.label}
                  className={`relative w-16 h-16 rounded-[20px] flex items-center justify-center transition-transform cursor-pointer border-[3px] ${
                    selected
                      ? 'scale-105 border-[#5B4558] shadow-md'
                      : 'border-white hover:scale-[1.03]'
                  }`}
                  style={{
                    backgroundColor: crayon.hex,
                    boxShadow: selected
                      ? `0 5px 0 ${crayon.ring}`
                      : `0 3px 0 ${crayon.ring}`,
                  }}
                >
                  <svg viewBox="0 0 40 40" className="w-10 h-10 pointer-events-none">
                    <path d="M20 5 L28 16 L12 16 Z" fill="#FFFFFF" fillOpacity="0.52" />
                    <rect x="12" y="17" width="16" height="16" rx="3" fill="#FFFFFF" fillOpacity="0.3" />
                    <line
                      x1="13"
                      y1="25"
                      x2="27"
                      y2="25"
                      stroke="#5B4558"
                      strokeOpacity="0.38"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  {selected && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white border-2 border-[#5B4558] flex items-center justify-center">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: crayon.hex }}
                      />
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          <div className="w-24 h-[2px] bg-[#E6D5EC] rounded-full my-1" />

          {/* 4종 매직 도구 버튼 (2x2 그리드, 모두 64x64px): 물감통/크레용, 무지개 브러시, 반짝이 브러시, 지우개 */}
          <div className="grid grid-cols-2 gap-2">
            {/* 영역 채우기(물감통) <-> 크레용 브러시 전환 */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={handleToggleBucket}
              aria-label={tool === 'bucket' ? 'Magic Bucket Fill On' : 'Crayon Brush On'}
              className={`w-16 h-16 rounded-[20px] border-[3px] flex items-center justify-center transition-all cursor-pointer toy-btn-shadow ${
                tool === 'bucket'
                  ? 'bg-[#B99CF5] border-[#5B4558] text-[#5B4558] scale-105'
                  : tool === 'crayon'
                  ? 'bg-[#86CAF0] border-[#5B4558] text-[#5B4558] scale-105'
                  : 'bg-white border-[#5B4558] text-[#5B4558]'
              }`}
            >
              {tool === 'crayon' ? (
                <Pencil className="w-8 h-8 stroke-[2.5]" />
              ) : (
                <PaintBucket className="w-8 h-8 stroke-[2.5]" />
              )}
            </motion.button>

            {/* 무지개 그라데이션 브러시 (매직 가드 적용) */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={handleToggleRainbowBrush}
              aria-label="Rainbow Magic Brush"
              style={{
                background:
                  'linear-gradient(135deg, #FFA3B8 0%, #FFE28A 35%, #AEE3BA 68%, #B6C9FA 100%)',
              }}
              className={`relative w-16 h-16 rounded-[20px] border-[3px] flex items-center justify-center transition-all cursor-pointer toy-btn-shadow text-[#5B4558] ${
                tool === 'rainbow'
                  ? 'border-[#5B4558] scale-105 ring-4 ring-[#FFE28A]/70'
                  : 'border-white hover:scale-[1.03]'
              }`}
            >
              <Rainbow className="w-8 h-8 stroke-[2.6]" />
              <Sparkles className="w-4 h-4 absolute top-1.5 right-1.5 text-white fill-white" />
            </motion.button>

            {/* 반짝이 브러시 */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={handleToggleSparkle}
              aria-label="Sparkle Brush"
              className={`w-16 h-16 rounded-[20px] border-[3px] flex items-center justify-center transition-all cursor-pointer toy-btn-shadow ${
                tool === 'sparkle'
                  ? 'bg-[#FFE282] border-[#5B4558] text-[#5B4558] scale-105'
                  : 'bg-white border-[#E6D6EE] text-[#E3B438]'
              }`}
            >
              <Sparkles className="w-8 h-8 stroke-[2.5]" />
            </motion.button>

            {/* 지우개 */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={handleSelectEraser}
              aria-label="Eraser"
              className={`w-16 h-16 rounded-[20px] border-[3px] flex items-center justify-center transition-all cursor-pointer toy-btn-shadow ${
                tool === 'eraser'
                  ? 'bg-[#FFA8C6] border-[#5B4558] text-[#5B4558] scale-105'
                  : 'bg-white border-[#E6D6EE] text-[#D47A9A]'
              }`}
            >
              <Eraser className="w-8 h-8 stroke-[2.5]" />
            </motion.button>
          </div>
        </aside>

        {/* SVG 색칠 도화지 (단일 SVG + <clipPath> 매직 가드) */}
        <div
          ref={paperBoxRef}
          style={{ touchAction: 'none' }}
          className="relative flex-1 h-full max-h-[600px] bg-[#FFFDFD] rounded-[36px] border-[4px] border-[#EADAEF] toy-card-shadow overflow-hidden touch-none"
        >
          <motion.div
            key={episodeSpinning ? 'spin-done' : `wiggle-${episodeWiggleKey}`}
            animate={
              episodeSpinning
                ? { rotate: [0, 360], scale: [1, 1.12, 1] }
                : episodeWiggleKey > 0
                ? { y: [0, -10, 0], rotate: [0, -3, 3, 0] }
                : {}
            }
            transition={
              episodeSpinning
                ? { duration: 1.1, ease: [0.16, 1, 0.3, 1] }
                : { duration: 0.45 }
            }
            onLostPointerCapture={handleSvgPointerUp}
            className="absolute inset-3 sm:inset-5"
            style={{ touchAction: 'none' }}
          >
            <ColoringArtworkSvg
              svgRef={svgRef}
              templateId={templateId}
              fills={currentArtwork.fills}
              strokesByRegion={currentArtwork.strokesByRegion}
              highlightedRegionIds={highlightedRegionIds}
              animated={episodeMode ? episodePartStepIdx > 0 : false}
              isPrimary={!isAliveOpen}
              interactive={!episodeSpinning}
              onPointerDown={handleSvgPointerDown}
              onPointerMove={handleSvgPointerMove}
              onPointerUp={handleSvgPointerUp}
              onPointerCancel={handleSvgPointerUp}
            />
          </motion.div>

          {/* 에피소드 3단계 5초 무입력 시 남은 영역 손가락 가이드 힌트 */}
          {episodeMode && showEpisodeColorHint && currentEpisodePartStep && (
            <div
              data-wake-coloring-hint={currentEpisodePartStep.partKey}
              className="pointer-events-none absolute inset-0 z-20"
            >
              <FingerGuideHint
                visible={true}
                className={
                  currentEpisodePartStep.partKey === 'body'
                    ? 'absolute left-[50%] top-[62%] -translate-x-1/2 -translate-y-1/2'
                    : currentEpisodePartStep.partKey === 'ears'
                    ? 'absolute left-[29%] top-[44%] -translate-x-1/2 -translate-y-1/2'
                    : 'absolute left-[50%] top-[22%] -translate-x-1/2 -translate-y-1/2'
                }
              />
            </div>
          )}

          {/* 터치·드래그 시 피어오르는 별가루 파티클 */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <AnimatePresence>
              {sparkles.map((sp) => (
                <motion.div
                  key={sp.id}
                  initial={{ x: sp.x, y: sp.y, scale: 0.3, opacity: 1, rotate: 0 }}
                  animate={{ y: sp.y - 28, scale: 1.25, opacity: 0, rotate: 90 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <svg width={sp.size} height={sp.size} viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 2C12.9 7.8 16.2 11.1 22 12C16.2 12.9 12.9 16.2 12 22C11.1 16.2 7.8 12.9 2 12C7.8 11.1 11.1 7.8 12 2Z"
                      fill={sp.color}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                  </svg>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* 에피소드 3단계 90초 경과 시 '다 됐어?' 선택 완료 버튼 (더 칠할 수도 있음) */}
          {episodeMode && showNinetySecDoneOffer && !episodeSpinning && (
            <motion.button
              type="button"
              data-wake-90s-done="true"
              aria-label="다 됐어? 다음으로 가기"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: [1, 1.08, 1], opacity: 1 }}
              transition={{ scale: { duration: 1.6, repeat: Infinity } }}
              onClick={() => completeEpisodeColoring(currentArtwork)}
              className="absolute bottom-4 right-4 z-20 w-[84px] h-[84px] rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
            >
              <Wand2 className="w-9 h-9 stroke-[2.5]" />
            </motion.button>
          )}

          {/* 우측 하단 반짝이는 마법봉 완료 버튼 (자유 모드 전용; 에피소드 모드는 3단계 완료 시 자동 전환) */}
          {!episodeMode && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.9 }}
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              onClick={handleCompleteAlive}
              aria-label="색칠 완성하고 살아나기"
              className="absolute bottom-4 right-4 z-20 w-[84px] h-[84px] rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
            >
              <Wand2 className="w-9 h-9 stroke-[2.5]" />
              <Sparkles className="w-4 h-4 absolute top-2.5 right-2.5 text-[#5B4558] fill-[#5B4558]" />
            </motion.button>
          )}
        </div>
      </div>

      {/* '색칠한 그림이 그대로 살아나기' 축하 무대 오버레이 (글자 없음) */}
      <AnimatePresence>
        {isAliveOpen && (
          <motion.div
            key="alive-stage"
            data-alive-stage="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-40 bg-rainbow-sky flex flex-col items-center justify-between p-6 overflow-hidden"
          >
            {/* 무대 배경 은은한 별가루 반짝임 */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                className="absolute top-14 left-[18%] animate-soft-twinkle"
              >
                <path
                  d="M12 1C13 7.5 16.5 11 23 12C16.5 13 13 16.5 12 23C11 16.5 7.5 13 1 12C7.5 11 11 7.5 12 1Z"
                  fill="#FFE282"
                />
              </svg>
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                className="absolute top-20 right-[20%] animate-soft-twinkle"
                style={{ animationDelay: '0.8s' }}
              >
                <path
                  d="M12 1C13 7.5 16.5 11 23 12C16.5 13 13 16.5 12 23C11 16.5 7.5 13 1 12C7.5 11 11 7.5 12 1Z"
                  fill="#FF9BB8"
                />
              </svg>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                className="absolute bottom-32 left-[24%] animate-soft-twinkle"
                style={{ animationDelay: '1.5s' }}
              >
                <path
                  d="M12 1C13 7.5 16.5 11 23 12C16.5 13 13 16.5 12 23C11 16.5 7.5 13 1 12C7.5 11 11 7.5 12 1Z"
                  fill="#96D6F5"
                />
              </svg>
            </div>

            {/* 상단 여백 균형용: 다시 색칠하기 버튼 (64x64px 이상) */}
            <div className="relative z-10 w-full flex items-center justify-between">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playTap(2);
                  setIsAliveOpen(false);
                }}
                aria-label="다시 색칠하기"
                className="w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-8 h-8 stroke-[2.6]" />
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playHarpGlissando(3);
                  setConfettiBurst((k) => k + 1);
                }}
                aria-label="별가루 축하 재생"
                className="w-[72px] h-[72px] rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
              >
                <Sparkles className="w-8 h-8 stroke-[2.5]" />
              </motion.button>
            </div>

            {/* 중앙: 아이가 칠한 면 색과 브러시 획이 그대로 붙어 살아 움직이는 구름 요정 (W3 포물선 + W4 완성 통째 튕김·흔들림) */}
            <motion.div
              data-coloring-flying-village={isFlyingToVillage ? 'true' : 'false'}
              data-whole-alive-bounce="true"
              initial={{ scale: 0.65, y: 24 }}
              animate={
                isFlyingToVillage
                  ? { x: [0, 140, 280], y: [0, -150, 40], scale: [1, 0.65, 0.25], opacity: [1, 1, 0] }
                  : { scale: [1, 1.05, 0.98, 1], y: [0, -16, 0, -8, 0], rotate: [0, -3.5, 3.5, -2, 0], x: 0, opacity: 1 }
              }
              transition={
                isFlyingToVillage
                  ? { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
                  : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
              }
              className="relative z-10 w-full max-w-[540px] flex-1 max-h-[440px] flex items-center justify-center drop-shadow-xl"
            >
              <ColoringArtworkSvg
                templateId={templateId}
                fills={currentArtwork.fills}
                strokesByRegion={currentArtwork.strokesByRegion}
                animated={true}
                isPrimary={true}
              />
            </motion.div>

            {/* 하단 큰 '마을로 보내기' 아이콘 버튼 (>= 84x84px, 글자 없음) */}
            <div className="relative z-10 pb-2 flex items-center justify-center gap-6">
              <motion.button
                type="button"
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.92 }}
                onClick={handleSendToVillage}
                aria-label="마을로 보내기"
                style={{
                  background: 'linear-gradient(135deg, #FF9BB8 0%, #FFE282 50%, #96D6F5 100%)',
                }}
                className="relative w-[92px] h-[92px] rounded-full border-[5px] border-white text-[#5B4558] toy-card-shadow flex items-center justify-center cursor-pointer"
              >
                <Castle className="w-11 h-11 stroke-[2.4]" />
                <Sparkles className="w-5 h-5 absolute top-2 right-2 text-white fill-white" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
