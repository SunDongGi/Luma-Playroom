// 에피소드 2 개발용 디버그 진입 화면 (EP2-1 검증용, 부모 관문 내부에서 진입)

import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Unlock } from 'lucide-react';
import { loadEp02Data } from './loader';
import { getEp02DevUnlocked, isEpisodeUnlocked, setEp02DevUnlocked } from './entitlement';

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

  const effectiveUnlocked = isEpisodeUnlocked('ep02', globalSubscriptionUnlocked);

  const handleToggleDevUnlock = () => {
    const next = !devUnlocked;
    setDevUnlocked(next);
    setEp02DevUnlocked(next);
  };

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

        {/* 씬 목록(s1~s6) 및 잠금 상태 미리보기 */}
        {loadResult.data && (
          <section className="rounded-[24px] bg-white border-[3px] border-[#5B4558] p-5 space-y-2.5">
            <div className="font-semibold text-sm">에피소드 2 씬 구성 (s1 ~ s6)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {loadResult.data.scenes.map((scene) => {
                const blocked = scene.requiresUnlock && !effectiveUnlocked;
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
