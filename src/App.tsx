/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { HomePlayroom, GameScreen } from './components/HomePlayroom';
import { EpisodePlayer } from './components/EpisodePlayer';
import { MagicColoringBook } from './components/MagicColoringBook';
import { ColoringTemplateId } from './components/ColoringTemplates';
import { AnimalShadowPuzzle } from './components/AnimalShadowPuzzle';
import { SoundBubblePop } from './components/SoundBubblePop';
import { PlacedVillageSticker, StickerPlayground } from './components/StickerPlayground';
import { ParentalGateModal } from './components/ParentalGateModal';
import { ConfettiStars } from './components/ConfettiStars';
import { Ep02DebugEntry } from './ep02/Ep02DebugEntry';
import { QualityDemoScreen } from './components/quality/QualityDemoScreen';
import { VillageHub } from './components/village/VillageHub';
import { playLog } from './engine/playLog';
import {
  ColoredArtworkData,
  getColoringAssetByFairyIndex,
  getFairyIndexByTemplateId,
} from './assets/themes/cloud-rainbow';
import { useEpisodeEngine } from './engine/episodeEngine';
import { soundEngine } from './utils/soundEngine';
import { BakeryPlace } from './components/village/BakeryPlace';
import { BathPlace } from './components/village/BathPlace';
import { PicnicPlace } from './components/village/PicnicPlace';
import { StoryTheater } from './components/village/StoryTheater';
import { EPISODES } from './content/episodes';

const UNLOCK_STORAGE_KEY = 'luma_playroom_demo_unlocked';
const VILLAGE_FAIRIES_KEY = 'luma_playroom_village_fairies_v2';
const VILLAGE_STICKERS_KEY = 'luma_playroom_village_stickers_v2';
const STARDUST_STORAGE_KEY = 'luma_playroom_stardust_v2';

export default function App() {
  // 47번: 앱 첫 화면은 마을 허브. 기존 카드 홈('home')은 부모 화면에서만 들어감
  const [screen, setScreen] = useState<GameScreen | 'hub' | 'theater' | 'bakery' | 'bath' | 'picnic' | 'ep02-debug' | 'quality-demo'>('hub');
  const [activeColoringTemplateId, setActiveColoringTemplateId] =
    useState<ColoringTemplateId>('cloud-fairy-red');

  // v3 6단계 에피소드 진행 엔진 (localStorage 자동 저장·복원)
  const episodeEngine = useEpisodeEngine();

  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(UNLOCK_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // 7색 구름 요정 슬롯(0..6)별 입주 작품 상태 (localStorage 자동 저장)
  const [villageFairies, setVillageFairies] = useState<Record<number, ColoredArtworkData>>(() => {
    try {
      const raw = window.localStorage.getItem(VILLAGE_FAIRIES_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<string, ColoredArtworkData>;
      const result: Record<number, ColoredArtworkData> = {};
      Object.entries(parsed).forEach(([k, v]) => {
        const idx = Number(k);
        if (!Number.isNaN(idx) && v && v.version === 2) {
          result[idx] = v;
        }
      });
      return result;
    } catch {
      return {};
    }
  });

  // 마을에 배치한 꾸미기 스티커 상태 (localStorage 자동 저장)
  const [villageStickers, setVillageStickers] = useState<PlacedVillageSticker[]>(() => {
    try {
      const raw = window.localStorage.getItem(VILLAGE_STICKERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as PlacedVillageSticker[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // 누적 별가루 (플레이 보상으로만 누적, 차감/실패 없음)
  const [stardust, setStardust] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem(STARDUST_STORAGE_KEY);
      const num = Number(raw);
      return Number.isFinite(num) && num >= 0 ? num : 0;
    } catch {
      return 0;
    }
  });

  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [parentsModalOpen, setParentsModalOpen] = useState<boolean>(false);
  const [unlockBurstKey, setUnlockBurstKey] = useState<number>(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(VILLAGE_FAIRIES_KEY, JSON.stringify(villageFairies));
    } catch {
      // 스토리지 예외 무시
    }
  }, [villageFairies]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VILLAGE_STICKERS_KEY, JSON.stringify(villageStickers));
    } catch {
      // 스토리지 예외 무시
    }
    episodeEngine.syncStickers(villageStickers.map((s) => s.assetId));
  }, [villageStickers, episodeEngine.syncStickers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STARDUST_STORAGE_KEY, String(stardust));
    } catch {
      // 스토리지 예외 무시
    }
  }, [stardust]);

  // 47번 로컬 플레이 로그: 화면(장소) 진입 기록 — 기기 안에만 저장
  useEffect(() => {
    playLog.enter(screen);
  }, [screen]);

  // 아이패드 Safari 가로 모드에서 핀치 줌, 더블탭 확대, 텍스트 선택, 바운스 스크롤, 컨텍스트 메뉴 차단
  useEffect(() => {
    soundEngine.bindGlobalUnlockListeners();

    const preventDefault = (e: Event) => {
      e.preventDefault();
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
        return;
      }
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-scrollable="true"]')) {
        e.preventDefault();
      }
    };

    document.addEventListener('gesturestart', preventDefault, { passive: false });
    document.addEventListener('gesturechange', preventDefault, { passive: false });
    document.addEventListener('gestureend', preventDefault, { passive: false });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('dblclick', preventDefault, { passive: false });
    document.addEventListener('selectstart', preventDefault);
    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('dragstart', preventDefault);

    return () => {
      document.removeEventListener('gesturestart', preventDefault);
      document.removeEventListener('gesturechange', preventDefault);
      document.removeEventListener('gestureend', preventDefault);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('dblclick', preventDefault);
      document.removeEventListener('selectstart', preventDefault);
      document.removeEventListener('contextmenu', preventDefault);
      document.removeEventListener('dragstart', preventDefault);
    };
  }, []);

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    soundEngine.setMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.unlock();
      soundEngine.playTap(5);
    }
  };

  const handleEarnStardust = useCallback((amount: number) => {
    if (amount <= 0) return;
    setStardust((prev) => prev + amount);
  }, []);

  const handleUnlockAll = () => {
    setIsUnlocked(true);
    setUnlockBurstKey((k) => k + 1);
    try {
      window.localStorage.setItem(UNLOCK_STORAGE_KEY, 'true');
    } catch {
      // 스토리지 예외 무시
    }
  };

  const handleResetLock = () => {
    setIsUnlocked(false);
    try {
      window.localStorage.removeItem(UNLOCK_STORAGE_KEY);
    } catch {
      // 스토리지 예외 무시
    }
  };

  /** 살아나기 화면에서 '마을로 보내기' 클릭 → 해당 색상 슬롯에 구름 요정 입주 + 마을 이동 */
  const handleSendArtworkToVillage = (artwork: ColoredArtworkData) => {
    const slotIndex = getFairyIndexByTemplateId(artwork.templateId);
    setVillageFairies((prev) => ({
      ...prev,
      [slotIndex]: artwork,
    }));
    setUnlockBurstKey((k) => k + 1);
    setScreen('stickers');
  };

  /** 6단계 에피소드 완료 → 요정 마을 입주 + 별 보상 적립 + 마을 이동 */
  const handleFinishEpisodeToVillage = (artwork: ColoredArtworkData, starReward: number) => {
    const slotIndex = getFairyIndexByTemplateId(artwork.templateId);
    setVillageFairies((prev) => ({
      ...prev,
      [slotIndex]: artwork,
    }));
    handleEarnStardust(starReward);
    episodeEngine.completeCurrentEpisode(starReward);
    setUnlockBurstKey((k) => k + 1);
    // 45번: 1화 끝 = "마을이 생겼다" → 마을 허브로
    setScreen('hub');
  };

  /** 6단계 에피소드 완료 → 요정 마을 입주 + 별 보상 적립 + 홈 이동 */
  const handleFinishEpisodeToHome = (artwork: ColoredArtworkData, starReward: number) => {
    const slotIndex = getFairyIndexByTemplateId(artwork.templateId);
    setVillageFairies((prev) => ({
      ...prev,
      [slotIndex]: artwork,
    }));
    handleEarnStardust(starReward);
    episodeEngine.completeCurrentEpisode(starReward);
    setUnlockBurstKey((k) => k + 1);
    setScreen('hub');
  };

  /** 마을의 반짝이는 빈 액자 클릭 → 해당 색상 구름 요정의 매직 색칠북으로 직행 */
  const handleOpenColoringForFairy = (fairyIndex: number) => {
    const asset = getColoringAssetByFairyIndex(fairyIndex);
    setActiveColoringTemplateId(asset.id as ColoringTemplateId);
    setScreen('coloring');
  };

  /** 홈 화면 카드 선택 처리 (진행 중 라운드가 있으면 이어서 하기, 완료 상태면 처음부터 다시 시작) */
  const handleSelectGame = (nextGame: Exclude<GameScreen, 'home'>) => {
    if (nextGame === 'episode') {
      const targetEp = episodeEngine.nextEpisode;
      const isAlreadyDone =
        episodeEngine.state.completedEpisodeIds.includes(targetEp.id) &&
        !episodeEngine.hasInProgressRounds;
      episodeEngine.startEpisode(targetEp.id, isAlreadyDone);
    }
    setScreen(nextGame);
  };

  const hasCompletedEpisode = episodeEngine.state.completedEpisodeIds.length > 0;
  const hasInProgressEpisode = episodeEngine.hasInProgressRounds;

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none">
      <ConfettiStars burstKey={unlockBurstKey} originX={50} originY={50} count={44} />

      <AnimatePresence mode="wait">
        {screen === 'hub' && (
          <motion.div
            key="hub"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="w-full h-full"
          >
            <VillageHub
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              onOpenParents={() => setParentsModalOpen(true)}
              onEnterPlace={(place) => {
                if (place === 'bakery' || place === 'bath' || place === 'picnic') {
                  setScreen(place);
                } else if (place === 'episode') {
                  // 85번: 이야기 극장(새 편 1개 + 본 편 언제든 다시 보기, 하루 한 편 잠금 금지)
                  setScreen('theater');
                } else {
                  handleSelectGame(place);
                }
              }}
              mongsilArtwork={episodeEngine.state.fairyColorings['ep01']}
            />
          </motion.div>
        )}

        {screen === 'picnic' && (
          <motion.div
            key="picnic"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            className="w-full h-full"
          >
            <PicnicPlace onGoHome={() => setScreen('hub')} />
          </motion.div>
        )}

        {screen === 'bath' && (
          <motion.div
            key="bath"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            className="w-full h-full"
          >
            <BathPlace onGoHome={() => setScreen('hub')} />
          </motion.div>
        )}

        {screen === 'bakery' && (
          <motion.div
            key="bakery"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            className="w-full h-full"
          >
            <BakeryPlace onGoHome={() => setScreen('hub')} />
          </motion.div>
        )}

        {screen === 'home' && (
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="w-full h-full"
          >
            <HomePlayroom
              isUnlocked={isUnlocked}
              isMuted={isMuted}
              hasCompletedEpisode={hasCompletedEpisode}
              hasInProgressEpisode={hasInProgressEpisode}
              dailyLimitReached={episodeEngine.dailyLimitReached}
              onToggleMute={handleToggleMute}
              onSelectGame={handleSelectGame}
              onOpenParents={() => setParentsModalOpen(true)}
            />
          </motion.div>
        )}

        {screen === 'theater' && (
          <motion.div
            key="theater"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            className="w-full h-full"
          >
            <StoryTheater
              episodes={EPISODES}
              completedEpisodeIds={episodeEngine.state.completedEpisodeIds}
              fairyColorings={episodeEngine.state.fairyColorings}
              onSelectEpisode={(episodeId, replay) => {
                episodeEngine.startEpisode(episodeId, replay);
                setScreen('episode');
              }}
              onGoHome={() => setScreen('hub')}
            />
          </motion.div>
        )}

        {screen === 'episode' && (
          <motion.div
            key="episode"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            className="w-full h-full"
          >
            <EpisodePlayer
              episode={episodeEngine.currentEpisode}
              currentStep={episodeEngine.state.currentStep}
              currentRoundConfig={episodeEngine.currentRoundConfig}
              completedRounds={episodeEngine.state.completedRounds}
              subtitlesEnabled={episodeEngine.state.settings.subtitlesEnabled}
              isUnlocked={isUnlocked}
              stardust={stardust}
              villageFairies={villageFairies}
              savedArtwork={episodeEngine.state.fairyColorings[episodeEngine.currentEpisode.id]}
              savedHouse={episodeEngine.state.decorations[episodeEngine.currentEpisode.id]}
              onAdvanceStep={episodeEngine.advanceStep}
              onSaveFairyColoring={(art) =>
                episodeEngine.saveFairyColoring(episodeEngine.currentEpisode.id, art)
              }
              onSaveHouseDecoration={(house) =>
                episodeEngine.saveHouseDecoration(episodeEngine.currentEpisode.id, house)
              }
              onEarnStardust={handleEarnStardust}
              onFinishToVillage={handleFinishEpisodeToVillage}
              onFinishToHome={handleFinishEpisodeToHome}
              onRequestParents={() => setParentsModalOpen(true)}
              onGoHome={() => setScreen('hub')}
            />
          </motion.div>
        )}

        {screen === 'coloring' && (
          <motion.div
            key="coloring"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            className="w-full h-full"
          >
            <MagicColoringBook
              initialTemplateId={activeColoringTemplateId}
              isUnlocked={isUnlocked}
              onGoHome={() => setScreen('hub')}
              onSendToVillage={handleSendArtworkToVillage}
              onRequestParents={() => setParentsModalOpen(true)}
            />
          </motion.div>
        )}

        {screen === 'puzzle' && (
          <motion.div
            key="puzzle"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            className="w-full h-full"
          >
            <AnimalShadowPuzzle
              onGoHome={() => setScreen('hub')}
              stardust={stardust}
              onEarnStardust={handleEarnStardust}
            />
          </motion.div>
        )}

        {screen === 'bubbles' && (
          <motion.div
            key="bubbles"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            className="w-full h-full"
          >
            <SoundBubblePop
              onGoHome={() => setScreen('hub')}
              villageFairies={villageFairies}
              onEarnStardust={handleEarnStardust}
            />
          </motion.div>
        )}

        {screen === 'stickers' && (
          <motion.div
            key="stickers"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24 }}
            className="w-full h-full"
          >
            <StickerPlayground
              onGoHome={() => setScreen('hub')}
              isUnlocked={isUnlocked}
              stardust={stardust}
              villageFairies={villageFairies}
              placedStickers={villageStickers}
              onChangePlacedStickers={setVillageStickers}
              onOpenColoringForFairy={handleOpenColoringForFairy}
              onRequestParents={() => setParentsModalOpen(true)}
            />
          </motion.div>
        )}
        {screen === 'ep02-debug' && (
          <motion.div
            key="ep02-debug"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full h-full"
          >
            <Ep02DebugEntry
              globalSubscriptionUnlocked={isUnlocked}
              onExit={() => setScreen('hub')}
            />
          </motion.div>
        )}

        {screen === 'quality-demo' && (
          <motion.div
            key="quality-demo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full h-full"
          >
            <QualityDemoScreen onExit={() => setScreen('hub')} />
          </motion.div>
        )}
      </AnimatePresence>

      <ParentalGateModal
        isOpen={parentsModalOpen}
        isUnlocked={isUnlocked}
        dailyLimitEnabled={episodeEngine.state.settings.dailyLimitEnabled}
        subtitlesEnabled={episodeEngine.state.settings.subtitlesEnabled}
        onToggleDailyLimit={() =>
          episodeEngine.updateSettings({
            dailyLimitEnabled: !episodeEngine.state.settings.dailyLimitEnabled,
          })
        }
        onToggleSubtitles={() =>
          episodeEngine.updateSettings({
            subtitlesEnabled: !episodeEngine.state.settings.subtitlesEnabled,
          })
        }
        onOpenEp02Debug={() => setScreen('ep02-debug')}
        onOpenQualityDemo={() => setScreen('quality-demo')}
        onOpenOldHome={() => setScreen('home')}
        onClose={() => setParentsModalOpen(false)}
        onUnlockAll={handleUnlockAll}
        onResetLock={handleResetLock}
      />
    </div>
  );
}
