// 에피소드 2 개발용 디버그 진입 화면 (EP2-1 검증용, 부모 관문 내부에서 진입)

import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Play, Sparkles, Unlock, Volume2 } from 'lucide-react';
import { FingerGuideHint } from '../components/FingerGuideHint';
import { loadEp02Data } from './loader';
import { getEp02DevUnlocked, isEpisodeUnlocked, setEp02DevUnlocked } from './entitlement';
import { Ep02Player } from './Ep02Player';
import {
  evaluateMagneticSnap,
  getSpringReturnStyle,
  speakEp02Safely,
  useEp02IdleAssist,
} from './inputLayer';

interface Ep02DebugEntryProps {
  globalSubscriptionUnlocked: boolean;
  onExit: () => void;
}

export const Ep02DebugEntry: React.FC<Ep02DebugEntryProps> = ({
  globalSubscriptionUnlocked,
  onExit,
}) => {
  const loadResult = useMemo(() => loadEp02Data(), []);
  const [devUnlocked, setDevUnlocked] = useState<boolean>(() => getEp02DevUnlocked());
  const [playingEp02, setPlayingEp02] = useState<boolean>(false);

  // EP2-2 공통 입력 계층 인터랙티브 검증 상태
  const common = loadResult.data?.common;
  const targetRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [snapped, setSnapped] = useState(false);
  const [lastStatus, setLastStatus] = useState<string>('대기 중');
  const [speechStatus, setSpeechStatus] = useState<string>('미실행');

  const idleAssist = useEp02IdleAssist({
    active: Boolean(common) && !snapped,
    common: common ?? {
      snapRadiusPx: 110,
      returnDurationMs: 280,
      hintVisualSec: 5,
      autoAssistSec: 10,
      maxFlashPerSec: 3,
      silentFallbackOnAudioError: true,
    },
    resetKey: snapped ? 'done' : 'active',
    onAutoAssist: () => {
      setSnapped(true);
      setDragOffset({ x: 0, y: 0 });
      setLastStatus('10초 자동 보조 발동 → 자동 스냅 완료');
    },
  });

  const handleSeedPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (snapped) return;
    e.preventDefault();
    idleAssist.resetIdle();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 합성 이벤트 무시
    }
    dragOriginRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  };

  const handleSeedPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current) return;
    setDragOffset({
      x: e.clientX - dragOriginRef.current.x,
      y: e.clientY - dragOriginRef.current.y,
    });
  };

  const handleSeedPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !common) return;
    setIsDragging(false);
    const result = evaluateMagneticSnap(
      { x: e.clientX, y: e.clientY },
      targetRef.current?.getBoundingClientRect(),
      common
    );
    if (result.snapped) {
      setSnapped(true);
      setDragOffset({ x: 0, y: 0 });
      setLastStatus(`자석 스냅 성공 (거리 ${result.distancePx}px <= ${common.snapRadiusPx}px)`);
    } else {
      setDragOffset({ x: 0, y: 0 });
      setLastStatus(
        `원위치 복귀 (${result.returnDurationMs}ms, 거리 ${result.distancePx}px > ${common.snapRadiusPx}px)`
      );
    }
  };

  const handleTestSilentSpeech = async () => {
    if (!loadResult.data) return;
    idleAssist.resetIdle();
    setSpeechStatus('재생 시도 중...');
    const res = await speakEp02Safely(loadResult.data.scenes[0].narration, loadResult.data.common);
    setSpeechStatus(
      res.played
        ? '음성 재생 완료'
        : res.fallbackSilent
        ? '음성 실패 → 무음 안전 진행 확인'
        : '중단됨'
    );
  };

  const effectiveUnlocked = isEpisodeUnlocked('ep02', globalSubscriptionUnlocked);

  const handleToggleDevUnlock = () => {
    const next = !devUnlocked;
    setDevUnlocked(next);
    setEp02DevUnlocked(next);
  };

  if (playingEp02) {
    return (
      <Ep02Player
        globalSubscriptionUnlocked={globalSubscriptionUnlocked}
        onExit={() => setPlayingEp02(false)}
      />
    );
  }

  return (
    <div
      data-ep02-debug="true"
      data-scrollable="true"
      style={{ touchAction: 'pan-y' }}
      className="w-full h-full bg-[#FDF6F9] text-[#5B4558] overflow-y-auto p-6"
    >
      <div className="max-w-3xl mx-auto space-y-5">
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            aria-label="홈으로 돌아가기"
            className="w-16 h-16 rounded-full bg-white border-[3px] border-[#5B4558] flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-7 h-7" />
          </button>
          <div className="text-right">
            <div className="text-xs font-semibold opacity-70">EP2-1 개발용 디버그 메뉴</div>
            <h1 className="font-display text-xl font-bold">
              {loadResult.data?.title ?? 'ep02 로드 오류'}
            </h1>
          </div>
        </header>

        {/* 로더 상태 & isUnlocked('ep02') 개발 토글 */}
        <section className="rounded-[24px] bg-white border-[3px] border-[#5B4558] p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-6 h-6 text-[#355A40]" />
              <div>
                <div className="font-semibold text-sm">
                  ep02.json 로더 상태: {loadResult.ok ? '정상 (schemaVersion 1)' : loadResult.error}
                </div>
                <div className="text-xs opacity-75">
                  저장 접두사: {loadResult.data?.storagePrefix ?? '-'} · 씬{' '}
                  {loadResult.data?.scenes.length ?? 0}개
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-ep02-launch-player="true"
                onClick={() => setPlayingEp02(true)}
                className="min-h-14 px-4 rounded-full border-2 border-[#5B4558] bg-[#FFB52E] text-[#5B4558] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>EP2 플레이어 실행</span>
              </button>

              <button
                type="button"
                data-ep02-dev-unlock-toggle="true"
                onClick={handleToggleDevUnlock}
                className={`min-h-14 px-4 rounded-full border-2 border-[#5B4558] font-semibold text-xs flex items-center gap-2 cursor-pointer ${
                  effectiveUnlocked ? 'bg-[#A3E0B5] text-[#5B4558]' : 'bg-[#FFE282] text-[#5B4558]'
                }`}
              >
                {effectiveUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                <span>
                  isUnlocked(&apos;ep02&apos;): {effectiveUnlocked ? 'TRUE (해제)' : 'FALSE (잠금)'}
                </span>
              </button>
            </div>
          </div>

          {loadResult.data && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs bg-[#FAF4FA] rounded-2xl p-3.5 border border-[#E7D8EC]">
              <div>자석 스냅: {loadResult.data.common.snapRadiusPx}px</div>
              <div>원위치 복귀: {loadResult.data.common.returnDurationMs}ms</div>
              <div>시각 힌트: {loadResult.data.common.hintVisualSec}초</div>
              <div>자동 보조: {loadResult.data.common.autoAssistSec}초</div>
              <div>최대 섬광: 초당 {loadResult.data.common.maxFlashPerSec}회</div>
              <div>
                무음 폴백: {loadResult.data.common.silentFallbackOnAudioError ? '허용' : '비허용'}
              </div>
            </div>
          )}
        </section>

        {/* EP2-2 공통 입력 계층 테스트 패드 (자석 스냅·원위치 복귀·5초 힌트·10초 자동 보조·무음 폴백) */}
        {common && (
          <section
            data-ep02-input-sandbox="true"
            className="rounded-[24px] bg-white border-[3px] border-[#5B4558] p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-sm">
                EP2-2 공통 입력 계층 테스트 ({lastStatus})
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestSilentSpeech}
                  className="min-h-11 px-3 rounded-full border-2 border-[#5B4558] bg-[#FAF4FA] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>음성/무음 테스트 ({speechStatus})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSnapped(false);
                    setDragOffset({ x: 0, y: 0 });
                    setLastStatus('초기화됨');
                    idleAssist.resetIdle();
                  }}
                  className="min-h-11 px-3 rounded-full border-2 border-[#5B4558] bg-white text-xs font-semibold cursor-pointer"
                >
                  리셋
                </button>
              </div>
            </div>

            <div className="relative h-40 rounded-2xl bg-[#FAF4FA] border-2 border-[#E7D8EC] flex items-center justify-between px-10 overflow-hidden">
              {/* 드래그 씨앗 */}
              <div
                data-ep02-drag-seed="true"
                onPointerDown={handleSeedPointerDown}
                onPointerMove={handleSeedPointerMove}
                onPointerUp={handleSeedPointerUp}
                style={{
                  touchAction: 'none',
                  transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)`,
                  ...(isDragging ? {} : getSpringReturnStyle(common)),
                }}
                className={`relative w-20 h-20 rounded-full border-[3px] border-[#5B4558] flex items-center justify-center cursor-grab active:cursor-grabbing ${
                  snapped ? 'opacity-35 bg-[#E7D8EC]' : 'bg-[#FFB52E]'
                }`}
              >
                <Sparkles className="w-8 h-8 text-[#5B4558]" />
                <FingerGuideHint
                  visible={idleAssist.showVisualHint && !snapped}
                  className="absolute -bottom-5 -right-5"
                />
              </div>

              {/* 자석 스냅 타깃 */}
              <div
                ref={targetRef}
                data-ep02-snap-target="true"
                data-snapped={snapped ? 'true' : 'false'}
                className={`w-24 h-24 rounded-full border-[3px] border-dashed flex items-center justify-center text-xs font-bold ${
                  snapped
                    ? 'bg-[#A3E0B5] border-[#5B4558]'
                    : 'bg-white border-[#5B4558]/60'
                }`}
              >
                {snapped ? '스냅 완료!' : `타깃 (${common.snapRadiusPx}px)`}
              </div>
            </div>
          </section>
        )}

        {/* 씬 목록(s1~s6) 및 잠금 상태 미리보기 */}
        {loadResult.data && (
          <section className="rounded-[24px] bg-white border-[3px] border-[#5B4558] p-5 space-y-2.5">
            <div className="font-semibold text-sm">에피소드 2 씬 구성 (s1 ~ s6)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {loadResult.data.scenes.map((scene) => {
                const blocked = scene.requiresUnlock && !effectiveUnlocked;
                if (playingEp02) {
    return (
      <Ep02Player
        globalSubscriptionUnlocked={globalSubscriptionUnlocked}
        onExit={() => setPlayingEp02(false)}
      />
    );
  }

  return (
                  <div
                    key={scene.id}
                    data-ep02-scene-card={scene.id}
                    className={`rounded-2xl border-2 p-3 text-xs ${
                      blocked
                        ? 'bg-[#F5EEF6] border-[#D8C6DC] opacity-75'
                        : 'bg-[#FFFDF8] border-[#5B4558]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold mb-1">
                      <span>
                        {scene.id.toUpperCase()} · {scene.kind}
                      </span>
                      <span>{blocked ? '잠금' : '진입 가능'}</span>
                    </div>
                    <div className="opacity-85">{scene.narration.text}</div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
