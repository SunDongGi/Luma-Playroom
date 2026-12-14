// 에피소드 2 전용 플레이어 (EP2-3: s1~s3 + 미리보기 잠금 및 미니 결말)
// - 에피소드 1(EpisodePlayer.tsx) 코드 및 저장 키를 전혀 건드리지 않는 독립 모듈
// - 디자인 시스템 v1 토큰(plum #5B4558, accent #FFB52E, 72px 터치, 무번짐 그림자) 준수
// - 잠금 시 s3 진입 불가 + 미니 결말(씨앗이 몽실 손에서 잠듦) + 재진입 시 s1부터 + 음성 세션당 1회

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Sparkles, Star, Sun } from 'lucide-react';
import { FingerGuideHint } from '../components/FingerGuideHint';
import { ConfettiStars } from '../components/ConfettiStars';
import { soundEngine } from '../utils/soundEngine';
import { loadEp02Data } from './loader';
import { isEpisodeUnlocked } from './entitlement';
import {
  evaluateMagneticSnap,
  getSpringReturnStyle,
  speakEp02Safely,
  useEp02IdleAssist,
} from './inputLayer';
import {
  FlowerPotArt,
  MongsilArt,
  MongsilHoldingSleepingSeedArt,
  MujiArt,
  SparkleSeedArt,
} from './art/Ep02Characters';
import { Ep02CloudRainScene } from './scenes/Ep02CloudRainScene';
import { Ep02SproutColoringScene } from './scenes/Ep02SproutColoringScene';
import { Ep02FlowerBubblesScene } from './scenes/Ep02FlowerBubblesScene';
import { saveEp02Completion } from './storage';
import { Ep02SceneId } from './schema';

interface Ep02PlayerProps {
  globalSubscriptionUnlocked: boolean;
  onExit: () => void;
  /** 추후 s4~s6 연결 시 확장될 완료 콜백 */
  onReachedScene?: (sceneId: Ep02SceneId) => void;
}

type Ep02View = 's1' | 's2' | 'preview_ending' | 's3' | 's4' | 's5' | 's6' | 'completed';

export const Ep02Player: React.FC<Ep02PlayerProps> = ({
  globalSubscriptionUnlocked,
  onExit,
  onReachedScene,
}) => {
  const loadResult = useMemo(() => loadEp02Data(), []);
  const data = loadResult.data;
  const unlocked = isEpisodeUnlocked('ep02', globalSubscriptionUnlocked);

  // 재진입 시 항상 s1부터 시작
  const [view, setView] = useState<Ep02View>('s1');
  const [confettiKey, setConfettiKey] = useState(0);

  // s1: 무지개 이불 위 반짝 씨앗 터치
  const [s1Done, setS1Done] = useState(false);

  // s2: 씨앗 화분 드래그/탭 심기
  const potRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [seedOffset, setSeedOffset] = useState({ x: 0, y: 0 });
  const [isDraggingSeed, setIsDraggingSeed] = useState(false);
  const [s2Planted, setS2Planted] = useState(false);

  // s3: 아침 햇살 나누어 주기
  const [s3Sunlit, setS3Sunlit] = useState(false);
  // s5: 새싹 색칠 결과 (s6 꽃 피우기에 색상 전달)
  const [sproutFills, setSproutFills] = useState<Record<string, string>>({});

  // 음성 세션당 1회 재생 가드 (동일 세션 내 중복 발화 방지)
  const spokenIdsRef = useRef<Set<string>>(new Set());

  const speakOnceInSession = (lineId: string, speaker: 'narrator' | 'fairy', text: string) => {
    if (!data || spokenIdsRef.current.has(lineId)) return;
    spokenIdsRef.current.add(lineId);
    void speakEp02Safely({ id: lineId, speaker, text }, data.common);
  };

  useEffect(() => {
    if (!data) return;
    if (view === 's1') {
      const s1 = data.scenes.find((s) => s.id === 's1');
      if (s1) speakOnceInSession(s1.narration.id, s1.narration.speaker, s1.narration.text);
      onReachedScene?.('s1');
    } else if (view === 's2') {
      const s2 = data.scenes.find((s) => s.id === 's2');
      if (s2) speakOnceInSession(s2.narration.id, s2.narration.speaker, s2.narration.text);
      onReachedScene?.('s2');
    } else if (view === 'preview_ending') {
      const endLine = data.previewEnding.narration;
      speakOnceInSession(endLine.id, endLine.speaker, endLine.text);
    } else if (view === 's3') {
      // 잠금 상태면 s3 진입 원천 차단
      if (!unlocked) {
        setView('preview_ending');
        return;
      }
      const s3 = data.scenes.find((s) => s.id === 's3');
      if (s3) speakOnceInSession(s3.narration.id, s3.narration.speaker, s3.narration.text);
      onReachedScene?.('s3');
    } else if (view === 's4') {
      if (!unlocked) {
        setView('preview_ending');
        return;
      }
      const s4 = data.scenes.find((s) => s.id === 's4');
      if (s4) speakOnceInSession(s4.narration.id, s4.narration.speaker, s4.narration.text);
      onReachedScene?.('s4');
    } else if (view === 's5') {
      if (!unlocked) {
        setView('preview_ending');
        return;
      }
      const s5 = data.scenes.find((s) => s.id === 's5');
      if (s5) speakOnceInSession(s5.narration.id, s5.narration.speaker, s5.narration.text);
      onReachedScene?.('s5');
    } else if (view === 's6') {
      if (!unlocked) {
        setView('preview_ending');
        return;
      }
      const s6 = data.scenes.find((s) => s.id === 's6');
      if (s6) speakOnceInSession(s6.narration.id, s6.narration.speaker, s6.narration.text);
      onReachedScene?.('s6');
    }
  }, [view, data, unlocked]);

  const completeS1 = () => {
    if (s1Done) return;
    setS1Done(true);
    soundEngine.unlock();
    soundEngine.playHarpGlissando(2);
    setConfettiKey((k) => k + 1);
    window.setTimeout(() => {
      setView('s2');
    }, 900);
  };

  const completeS2 = () => {
    if (s2Planted) return;
    setS2Planted(true);
    setSeedOffset({ x: 0, y: 0 });
    soundEngine.unlock();
    soundEngine.playCelebration();
    setConfettiKey((k) => k + 1);
    window.setTimeout(() => {
      // 잠금 시 s3 진입 불가 → 미니 결말(씨앗이 몽실 손에서 잠듦)
      setView(unlocked ? 's3' : 'preview_ending');
    }, 1000);
  };

  const completeS3 = () => {
    if (s3Sunlit) return;
    setS3Sunlit(true);
    soundEngine.unlock();
    soundEngine.playCelebration();
    setConfettiKey((k) => k + 1);
    window.setTimeout(() => {
      setView('s4');
    }, 1000);
  };

  const idleAssist = useEp02IdleAssist({
    active: Boolean(data) && (view === 's1' || view === 's2' || view === 's3'),
    common: data?.common ?? {
      snapRadiusPx: 110,
      returnDurationMs: 280,
      hintVisualSec: 5,
      autoAssistSec: 10,
      maxFlashPerSec: 3,
      silentFallbackOnAudioError: true,
    },
    resetKey: `${view}-${s1Done}-${s2Planted}-${s3Sunlit}`,
    onAutoAssist: () => {
      if (view === 's1') completeS1();
      else if (view === 's2') completeS2();
      else if (view === 's3') completeS3();
    },
  });

  if (!data) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#FDF6F9]">
        <button
          type="button"
          aria-label="돌아가기"
          onClick={() => {
            soundEngine.playTap(2);
            onExit();
          }}
          className="w-[96px] h-[96px] rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center text-[#5B4558] cursor-pointer"
        >
          <Home className="w-11 h-11 stroke-[2.5]" />
        </button>
      </div>
    );
  }

  const completedStars =
    view === 's1' || view === 's2'
      ? 0
      : view === 'preview_ending' || view === 's3' || view === 's4'
      ? 1
      : view === 's5' || view === 's6'
      ? 2
      : 3;

  const handleSeedDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (s2Planted) return;
    e.preventDefault();
    idleAssist.resetIdle();
    soundEngine.unlock();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 합성 이벤트 무시
    }
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
    setIsDraggingSeed(true);
  };

  const handleSeedMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSeed || !dragOriginRef.current) return;
    setSeedOffset({
      x: e.clientX - dragOriginRef.current.x,
      y: e.clientY - dragOriginRef.current.y,
    });
  };

  const handleSeedUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSeed) return;
    setIsDraggingSeed(false);
    const moved =
      dragOriginRef.current &&
      Math.hypot(e.clientX - dragOriginRef.current.x, e.clientY - dragOriginRef.current.y);
    const snap = evaluateMagneticSnap(
      { x: e.clientX, y: e.clientY },
      potRef.current?.getBoundingClientRect(),
      data.common
    );

    if (snap.snapped || (moved !== null && moved < 16)) {
      completeS2();
    } else {
      soundEngine.playSoftReturn();
      setSeedOffset({ x: 0, y: 0 });
    }
  };

  return (
    <div
      data-ep02-player="true"
      data-ep02-view={view}
      data-ep02-unlocked={unlocked ? 'true' : 'false'}
      style={{ touchAction: 'none' }}
      className="relative w-full h-full bg-[#FDF6F9] flex flex-col justify-between overflow-hidden touch-none"
    >
      <ConfettiStars burstKey={confettiKey} originX={50} originY={46} count={36} />

      {/* 상단 바: 홈/나가기(72px) + 진행 별 (채움=#FFB52E / 빈 별=점선 외곽) */}
      <header className="relative z-20 flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundEngine.playTap(2);
            onExit();
          }}
          aria-label="나가기"
          className="w-[72px] h-[72px] rounded-full bg-white border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
        >
          <Home className="w-8 h-8 stroke-[2.5]" />
        </button>

        <div className="flex items-center gap-3.5 bg-white px-6 py-2.5 rounded-full border-[3px] border-[#5B4558] toy-btn-shadow">
          {[0, 1, 2].map((idx) => {
            const done = idx < completedStars;
            return (
              <Star
                key={idx}
                className="w-8 h-8"
                fill={done ? '#FFB52E' : 'none'}
                stroke="#5B4558"
                strokeWidth={2.4}
                strokeDasharray={done ? undefined : '4 3'}
              />
            );
          })}
        </div>

        <div className="w-[72px] h-[72px]" aria-hidden="true" />
      </header>

      {/* 중앙 씬 무대 (Zero-Text UX) */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 pb-6 min-h-0">
        <AnimatePresence mode="wait">
          {/* s1: 다음 날 아침, 무지개 이불 위 반짝 씨앗 발견 */}
          {view === 's1' && (
            <motion.div
              key="ep02-s1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full h-full max-w-4xl rounded-[38px] bg-[#FFFDF8] border-[3px] border-[#5B4558] toy-card-shadow flex flex-col items-center justify-center gap-4 p-6"
            >
              <div className="w-48 h-44">
                <MongsilArt sleeping={false} />
              </div>

              {/* 무지개 이불 위 반짝 씨앗 */}
              <div className="relative w-80 h-28 rounded-t-[44px] rounded-b-[26px] bg-gradient-to-r from-[#FFD6E6] via-[#FFF0C2] to-[#D7ECFF] border-[3px] border-[#5B4558] flex items-center justify-center">
                <motion.button
                  type="button"
                  data-ep02-action="s1-seed"
                  aria-label="반짝 씨앗 만지기"
                  onClick={() => {
                    idleAssist.resetIdle();
                    completeS1();
                  }}
                  animate={s1Done ? { scale: [1, 1.28, 1.1] } : { scale: [1, 1.08, 1] }}
                  transition={s1Done ? { duration: 0.5 } : { duration: 1.8, repeat: Infinity }}
                  className="relative -mt-12 w-24 h-24 rounded-full bg-white border-[3px] border-[#5B4558] toy-btn-shadow p-2 flex items-center justify-center cursor-pointer"
                >
                  <SparkleSeedArt />
                  <FingerGuideHint
                    visible={idleAssist.showVisualHint && !s1Done}
                    className="absolute -bottom-5 -right-5"
                  />
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* s2: 화분에 반짝 씨앗 심기 (자석 스냅 / 원위치 복귀 / 탭 지원) */}
          {view === 's2' && (
            <motion.div
              key="ep02-s2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full h-full max-w-4xl rounded-[38px] bg-[#FFFDF8] border-[3px] border-[#5B4558] toy-card-shadow flex items-center justify-around px-10"
            >
              <div
                data-ep02-action="s2-seed"
                onPointerDown={handleSeedDown}
                onPointerMove={handleSeedMove}
                onPointerUp={handleSeedUp}
                style={{
                  touchAction: 'none',
                  transform: `translate3d(${seedOffset.x}px, ${seedOffset.y}px, 0)`,
                  ...(isDraggingSeed ? {} : getSpringReturnStyle(data.common)),
                }}
                className={`relative w-28 h-28 rounded-full bg-[#FFF5DA] border-[3px] border-[#5B4558] toy-btn-shadow p-3 flex items-center justify-center cursor-grab active:cursor-grabbing ${
                  s2Planted ? 'opacity-25 pointer-events-none' : ''
                }`}
              >
                <SparkleSeedArt />
                <FingerGuideHint
                  visible={idleAssist.showVisualHint && !s2Planted}
                  className="absolute -bottom-5 -right-5"
                />
              </div>

              <div
                ref={potRef}
                data-ep02-action="s2-pot"
                onClick={() => {
                  idleAssist.resetIdle();
                  completeS2();
                }}
                className="w-48 h-44 flex items-center justify-center cursor-pointer"
              >
                <FlowerPotArt hasSeed={s2Planted} />
              </div>
            </motion.div>
          )}

          {/* 미리보기 잠금 미니 결말: 씨앗이 몽실 손에서 잠듦 (자물쇠 아이콘만, 글자·가격 없음) */}
          {view === 'preview_ending' && (
            <motion.div
              key="ep02-preview-ending"
              data-ep02-preview-ending="true"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full h-full max-w-3xl rounded-[38px] bg-[#FFFDF8] border-[3px] border-[#5B4558] toy-card-shadow flex flex-col items-center justify-center gap-6 p-6"
            >
              <div className="w-64 h-56">
                <MongsilHoldingSleepingSeedArt />
              </div>

              <div className="flex items-center gap-5">
                <button
                  type="button"
                  data-ep02-action="preview-exit"
                  aria-label="돌아가기"
                  onClick={() => {
                    soundEngine.playTap(3);
                    onExit();
                  }}
                  className="w-[96px] h-[96px] rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center text-[#5B4558] cursor-pointer"
                >
                  <Home className="w-11 h-11 stroke-[2.5]" />
                </button>
              </div>
            </motion.div>
          )}

          {/* s3: 아침 햇살 나누어 주기 (잠금 해제 시에만 진입 가능, 무지 실루엣 등장) */}
          {view === 's3' && (
            <motion.div
              key="ep02-s3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full h-full max-w-4xl rounded-[38px] bg-[#FFFDF8] border-[3px] border-[#5B4558] toy-card-shadow flex flex-col items-center justify-between py-6 px-8"
            >
              <motion.button
                type="button"
                data-ep02-action="s3-sun"
                aria-label="햇살 나누어 주기"
                onClick={() => {
                  idleAssist.resetIdle();
                  completeS3();
                }}
                animate={s3Sunlit ? { scale: [1, 1.25, 1.1], rotate: 45 } : { scale: [1, 1.07, 1] }}
                transition={s3Sunlit ? { duration: 0.6 } : { duration: 2, repeat: Infinity }}
                className="relative w-24 h-24 rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center text-[#5B4558] cursor-pointer"
              >
                <Sun className="w-12 h-12 stroke-[2.5]" />
                <FingerGuideHint
                  visible={idleAssist.showVisualHint && !s3Sunlit}
                  className="absolute -bottom-5 -right-5"
                />
              </motion.button>

              <div className="flex items-end justify-center gap-12">
                <div className="w-40 h-36">
                  <MujiArt />
                </div>
                <div className="w-40 h-36">
                  <FlowerPotArt hasSeed={true} />
                </div>
              </div>
            </motion.div>
          )}

          {/* s4: 구름 비 (cloud_rain) — 둥실을 씨앗 위로 끌면 자동 비 */}
          {view === 's4' && (
            <Ep02CloudRainScene
              common={data.common}
              onComplete={() => {
                setConfettiKey((k) => k + 1);
                setView('s5');
              }}
            />
          )}

          {/* s5: 새싹 색칠 (sprout_coloring) — 5색 한 번 탭 채우기 + 80% 완료 + 5초 힌트/10초 자동 채움 */}
          {view === 's5' && (
            <Ep02SproutColoringScene
              common={data.common}
              palette={data.scenes.find((s) => s.id === 's5')?.palette ?? []}
              onComplete={(colored) => {
                setSproutFills(colored);
                setConfettiKey((k) => k + 1);
                setView('s6');
              }}
            />
          )}

          {/* s6: 꽃 피우기와 방울 5개 (bubble_pop 에피소드 모듈, 섬광 초당 3회 이하) */}
          {view === 's6' && (
            <Ep02FlowerBubblesScene
              common={data.common}
              sproutFills={sproutFills}
              targetBubbles={data.scenes.find((s) => s.id === 's6')?.targetBubbles ?? 5}
              onComplete={() => {
                saveEp02Completion(
                  sproutFills,
                  data.reward.stickerId,
                  data.reward.stickerLabel
                );
                setConfettiKey((k) => k + 1);
                setView('completed');
              }}
            />
          )}

          {/* s6 완료 엔딩 (13번에서 꽃 스티커 도감 저장 연결) */}
          {view === 'completed' && (
            <motion.div
              key="ep02-completed"
              data-ep02-completed="true"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative w-full h-full max-w-3xl rounded-[38px] bg-[#FFFDF8] border-[3px] border-[#5B4558] toy-card-shadow flex flex-col items-center justify-center gap-6"
            >
              <div className="flex items-center gap-3">
                {[0, 1, 2].map((i) => (
                  <Star key={i} className="w-12 h-12 fill-[#FFB52E] stroke-[#5B4558] stroke-[2.2]" />
                ))}
              </div>
              <button
                type="button"
                data-ep02-action="finish-exit"
                onClick={onExit}
                aria-label="돌아가기"
                className="w-[96px] h-[96px] rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center text-[#5B4558] cursor-pointer"
              >
                <Home className="w-11 h-11 stroke-[2.5]" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};
