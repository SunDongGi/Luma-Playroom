// 85번 이야기 극장: 새 편 1개(반짝임) + 본 편 언제든 다시 보기
// - 하루 한 편 잠금 없음, 이미 본 것만 있어도 극장이 비어 보이지 않음
// - 아이 화면 금지 원칙 엄수: 글자·숫자·자물쇠·타이머 없음 (그림·반짝임·아이콘만)

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Home, Play, RotateCcw, Sparkles, Star } from 'lucide-react';
import { EpisodeDefinition } from '../../content/episodes/types';
import { ColoredArtworkData } from '../../assets/themes/cloud-rainbow';
import { ColoringArtworkSvg } from '../ColoringTemplates';
import { MongsilArt } from '../../ep02/art/Ep02Characters';
import { FingerGuideHint } from '../FingerGuideHint';
import { soundEngine } from '../../utils/soundEngine';
import { playLog } from '../../engine/playLog';

const INK = '#5B4558';
const IDLE_HINT_MS = 6000;

interface StoryTheaterProps {
  episodes: readonly EpisodeDefinition[];
  completedEpisodeIds: string[];
  fairyColorings: Record<string, ColoredArtworkData>;
  onSelectEpisode: (episodeId: string, replay: boolean) => void;
  onGoHome: () => void;
}

export const StoryTheater: React.FC<StoryTheaterProps> = ({
  episodes,
  completedEpisodeIds,
  fairyColorings,
  onSelectEpisode,
  onGoHome,
}) => {
  const [showHint, setShowHint] = useState(false);

  // 새 편 1개(아직 완료하지 않은 첫 번째 편) + 이미 본 편(언제든 다시 보기)
  const newEpisode = episodes.find((ep) => !completedEpisodeIds.includes(ep.id)) ?? null;
  const watchedEpisodes = episodes.filter((ep) => completedEpisodeIds.includes(ep.id));

  // 이미 본 것만 있어도 빈 극장 금지: 표시할 카드 목록 구성 (새 편 1개 우선 + 본 편 전부)
  const cards: Array<{ ep: EpisodeDefinition; isNew: boolean }> = [
    ...(newEpisode ? [{ ep: newEpisode, isNew: true }] : []),
    ...watchedEpisodes.map((ep) => ({ ep, isNew: false })),
  ];

  useEffect(() => {
    playLog.enter('theater');
    const t = window.setTimeout(() => setShowHint(true), IDLE_HINT_MS);
    return () => window.clearTimeout(t);
  }, []);

  const handlePick = (ep: EpisodeDefinition, isNew: boolean) => {
    soundEngine.unlock();
    soundEngine.playHarpGlissando(isNew ? 2 : 1);
    playLog.tap(`theater_${ep.id}_${isNew ? 'new' : 'replay'}`, 'theater');
    onSelectEpisode(ep.id, !isNew);
  };

  return (
    <div
      data-story-theater="true"
      onPointerDownCapture={() => setShowHint(false)}
      className="relative w-full h-full overflow-hidden select-none bg-gradient-to-b from-[#3E3563] via-[#5A4A85] to-[#7D66A8] flex flex-col items-center justify-center p-6"
    >
      {/* 극장 커튼 장식 (상단 파스텔 아치, 글자 없음) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-0 inset-x-0 w-full h-[18%] z-[1]"
      >
        <path
          d="M0 0 H1000 V58 Q916 112 833 58 Q750 112 666 58 Q583 112 500 58 Q416 112 333 58 Q250 112 166 58 Q83 112 0 58 Z"
          fill="#FF9BB8"
          stroke={INK}
          strokeWidth="5"
        />
      </svg>

      {/* 은은한 무대 별빛 */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        {[
          { left: '14%', top: '22%', size: 22 },
          { left: '84%', top: '24%', size: 24 },
          { left: '24%', top: '82%', size: 18 },
          { left: '78%', top: '80%', size: 20 },
        ].map((s, idx) => (
          <motion.div
            key={idx}
            style={{ left: s.left, top: s.top, width: s.size, height: s.size }}
            className="absolute text-[#FFE89E]"
            animate={{ opacity: [0.45, 1, 0.45], scale: [0.9, 1.15, 0.9] }}
            transition={{ duration: 2.6 + idx * 0.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Sparkles className="w-full h-full" />
          </motion.div>
        ))}
      </div>

      {/* 좌상단: 마을로 돌아가기 버튼 (72x72px, 글자 없음) */}
      <button
        type="button"
        aria-label="마을로 돌아가기"
        onClick={() => {
          soundEngine.unlock();
          soundEngine.playSoftReturn();
          onGoHome();
        }}
        className="absolute z-20 top-5 left-5 w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center active:scale-95 cursor-pointer"
      >
        <Home className="w-8 h-8 stroke-[2.5]" />
      </button>

      {/* 중앙 무대: 새 편 1개(반짝임) + 본 편 언제든 다시 보기 */}
      <div
        data-theater-card-count={cards.length}
        className="relative z-10 flex items-center justify-center gap-8 max-w-4xl w-full pt-8"
      >
        {cards.map(({ ep, isNew }, idx) => {
          const artwork = fairyColorings[ep.id];
          return (
            <motion.button
              key={ep.id}
              type="button"
              data-theater-episode={ep.id}
              data-theater-kind={isNew ? 'new' : 'replay'}
              aria-label={isNew ? '새 이야기 보기' : '이야기 다시 보기'}
              onClick={() => handlePick(ep, isNew)}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={
                isNew
                  ? { scale: [1, 1.03, 1], opacity: 1 }
                  : { scale: 1, opacity: 1 }
              }
              transition={
                isNew
                  ? { scale: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }, opacity: { duration: 0.35 } }
                  : { duration: 0.35 }
              }
              whileTap={{ scale: 0.95 }}
              className="relative w-[290px] h-[340px] rounded-[36px] bg-[#FFFDF8] border-[4px] border-[#5B4558] toy-card-shadow flex flex-col items-center justify-between p-5 cursor-pointer"
              style={
                isNew
                  ? { boxShadow: '0 0 0 6px rgba(255, 226, 130, 0.55), 0 10px 0 #5B4558' }
                  : undefined
              }
            >
              {/* 상단 상태 배지: 새 편 = 반짝임, 본 편 = 채워진 별 (숫자·글자 없음) */}
              <div className="w-full flex items-center justify-end">
                {isNew ? (
                  <motion.div
                    data-theater-new-sparkle="true"
                    animate={{ rotate: [-8, 8, -8], scale: [1, 1.15, 1] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-12 h-12 rounded-full bg-[#FFE282] border-[3px] border-[#5B4558] flex items-center justify-center text-[#5B4558]"
                  >
                    <Sparkles className="w-6 h-6 stroke-[2.5]" />
                  </motion.div>
                ) : (
                  <div
                    data-theater-watched-star="true"
                    className="w-12 h-12 rounded-full bg-[#FFF0B8] border-[3px] border-[#5B4558] flex items-center justify-center text-[#FFB52E]"
                  >
                    <Star className="w-6 h-6 fill-[#FFB52E] stroke-[#5B4558] stroke-[2]" />
                  </div>
                )}
              </div>

              {/* 포스터 무대 그림: 에피소드 대표 요정(색칠 작품 우선) */}
              <div
                className="w-44 h-44 rounded-[28px] border-[3px] border-[#5B4558] flex items-center justify-center p-3"
                style={{
                  background: `radial-gradient(circle at 50% 40%, #FFFFFF 0%, ${ep.themeColor}44 100%)`,
                }}
              >
                {artwork ? (
                  <ColoringArtworkSvg
                    templateId={artwork.templateId}
                    fills={artwork.fills}
                    strokesByRegion={artwork.strokesByRegion}
                    animated
                  />
                ) : (
                  <MongsilArt className="w-full h-full" />
                )}
              </div>

              {/* 하단 액션 아이콘 버튼(64px 이상): 새 편 = 재생, 본 편 = 다시 보기 */}
              <div
                className={`w-[72px] h-[72px] rounded-full border-[3px] border-[#5B4558] flex items-center justify-center text-[#5B4558] ${
                  isNew ? 'bg-[#FFB52E]' : 'bg-[#FFD6E6]'
                }`}
              >
                {isNew ? (
                  <Play className="w-8 h-8 fill-[#5B4558] stroke-[#5B4558] ml-1" />
                ) : (
                  <RotateCcw className="w-8 h-8 stroke-[2.5]" />
                )}
              </div>

              {showHint && idx === 0 && (
                <div className="pointer-events-none absolute -bottom-2 right-6">
                  <FingerGuideHint visible={true} />
                </div>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
