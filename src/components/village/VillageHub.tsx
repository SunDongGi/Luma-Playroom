// 47번 마을 허브 lite (회의 #11·#11-2)
// - 홈 카드 선반 대신 "걸어 들어가는 마을" 한 화면(가로 스크롤 없음 — 4세가 길을 잃지 않게)
// - 건물 = 입구: 이야기 극장(1화) · 화가의 집(색칠) · 무지개 성(스티커) · 장난감 가게(퍼즐) · 방울 분수(버블)
// - 창문 안 미리보기 루프로 무엇을 하는 곳인지 글자 없이 보여줌. 안 가 본 곳은 리본+반짝임
// - 탭 반응 소품 12개(46번 반응 동사), 숨은 놀람: 해 3탭 무지개 / 연못 3탭 오리 / 둥실 3탭 비 / 나무 3탭 사과
// - 무입력 7초면 몽실이 안 가 본 곳 앞으로 날아가 안내(손가락 힌트). 글자·숫자·물음표·자물쇠 없음

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Settings, Volume2, VolumeX } from 'lucide-react';
import bgHomeFar from '../../assets/backgrounds/bg_home_far.webp';
import bgHomeMid from '../../assets/backgrounds/bg_home_mid.webp';
import { LightingOverlay } from '../quality/QualityBase';
import { FingerGuideHint } from '../FingerGuideHint';
import { ReplayVoiceButton } from './ReplayVoiceButton';
import { LumaCharacter } from './LumaCharacter';
import { BedtimeFlowOverlay, BedtimeStage } from './BedtimeFlowOverlay';
import { LUMA_INTRO, LUMA_WORDS } from '../../content/village/luma';
import { ColoringArtworkSvg } from '../ColoringTemplates';
import { MongsilArt, MujiArt, DungsilArt } from '../../ep02/art/Ep02Characters';
import { ColoredArtworkData } from '../../assets/themes/cloud-rainbow';
import { ReactiveProp, ReactivePropState } from './ReactiveProp';
import { soundEngine } from '../../utils/soundEngine';
import { narrationManager } from '../../engine/narrationManager';
import { playLog } from '../../engine/playLog';
import { HUB_GUIDE_ORDER, HUB_LINES, HubPlaceId } from '../../content/village/hub';
import { readBakeryProgress } from '../../content/village/bakery';
import { readBathProgress } from '../../content/village/bath';
import { readPicnicProgress } from '../../content/village/picnic';
import { readNightStarCount, recordNightStarDay } from '../../engine/nightStars';

const INK = '#5B4558';
const VISITED_KEY = 'luma_playroom_hub_visited_v1';
const IDLE_GUIDE_MS = 6000;
const GUIDE_VOICE_GAP_MS = 18000;

let greetedThisAppSession = false;

interface VillageHubProps {
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenParents: () => void;
  onEnterPlace: (place: HubPlaceId) => void;
  /** 1화에서 아이가 칠한 몽실(있으면 그 색 그대로 마을에 나옴) */
  mongsilArtwork?: ColoredArtworkData;
}

function readVisited(): HubPlaceId[] {
  try {
    const raw = window.localStorage.getItem(VISITED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeVisited(v: HubPlaceId[]) {
  try {
    window.localStorage.setItem(VISITED_KEY, JSON.stringify(v));
  } catch {
    // 저장 실패 무시
  }
}

// ---------------------------------------------------------------------------
// 건물 그림 (코드 SVG, plum 외곽선)
// ---------------------------------------------------------------------------
type BuildingArtProps = { open: boolean; reduced: boolean };

const TheaterArt: React.FC<BuildingArtProps> = ({ open, reduced }) => (
  <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
    {/* 천막 지붕 */}
    <path d="M20 80 Q100 10 180 80 Z" fill="#F9A8C9" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M60 80 Q100 30 100 80 M140 80 Q100 30 100 80" fill="none" stroke="#FFF0F6" strokeWidth="6" opacity="0.8" />
    {/* 지붕 꼭대기 별 (이전 원+삼각형이 열쇠구멍처럼 보여 교체) */}
    <path d="M100 -4 L104 6 L115 7 L107 14 L110 25 L100 19 L90 25 L93 14 L85 7 L96 6 Z" fill="#FFE282" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    {/* 몸체 */}
    <rect x="28" y="78" width="144" height="110" rx="14" fill="#FFF7E6" stroke={INK} strokeWidth="5" />
    {/* 무대 창(미리보기: 커튼이 살랑, 별 조명) */}
    <rect x="50" y="94" width="100" height="58" rx="10" fill="#3E3A6B" stroke={INK} strokeWidth="4" />
    <motion.path
      d="M52 96 Q70 120 64 150 L52 150 Z"
      fill="#FF7FA8"
      stroke={INK}
      strokeWidth="3"
      animate={reduced ? undefined : { scaleX: [1, 1.4, 1] }}
      style={{ transformOrigin: '52px 123px' }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.path
      d="M148 96 Q130 120 136 150 L148 150 Z"
      fill="#FF7FA8"
      stroke={INK}
      strokeWidth="3"
      animate={reduced ? undefined : { scaleX: [1, 1.4, 1] }}
      style={{ transformOrigin: '148px 123px' }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.path
      d="M100 108 L104 118 L114 119 L106 125 L109 135 L100 129 L91 135 L94 125 L86 119 L96 118 Z"
      fill="#FFE282"
      stroke={INK}
      strokeWidth="2.5"
      animate={reduced ? undefined : { scale: [1, 1.15, 1], opacity: [0.8, 1, 0.8] }}
      transition={{ duration: 1.8, repeat: Infinity }}
      style={{ transformOrigin: '100px 122px' }}
    />
    {/* 문 */}
    <rect x="84" y="156" width="32" height="32" rx="8" fill="#C98BB0" stroke={INK} strokeWidth="4" />
    <motion.rect
      x="84" y="156" width="32" height="32" rx="8" fill="#FFE8F2" stroke={INK} strokeWidth="4"
      animate={{ scaleX: open ? 0.15 : 1 }}
      style={{ transformOrigin: '84px 172px' }}
      transition={{ duration: 0.3 }}
    />
  </svg>
);

const PainterHouseArt: React.FC<BuildingArtProps> = ({ open, reduced }) => {
  const swatches = ['#FF9BB8', '#FFE282', '#96D6F5', '#7FD8C3', '#D5B5F7'];
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
      {/* 팔레트 지붕 */}
      <path d="M18 86 C20 40 70 18 112 24 C160 30 186 60 182 86 Z" fill="#FFF2D6" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {swatches.map((c, i) => (
        <circle key={c} cx={52 + i * 24} cy={i % 2 ? 50 : 62} r="9" fill={c} stroke={INK} strokeWidth="3" />
      ))}
      {/* 붓 굴뚝 */}
      <rect x="150" y="8" width="12" height="40" rx="5" fill="#C4A27A" stroke={INK} strokeWidth="3.5" />
      <path d="M148 8 Q156 -8 164 8 Z" fill="#FF9BB8" stroke={INK} strokeWidth="3.5" />
      <rect x="30" y="84" width="140" height="104" rx="14" fill="#FFFDFD" stroke={INK} strokeWidth="5" />
      {/* 창(미리보기: 색이 차례로 칠해짐) */}
      <rect x="44" y="100" width="56" height="46" rx="10" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
      <motion.rect
        x="50" y="106" width="44" height="34" rx="6"
        animate={reduced ? { fill: swatches[0] } : { fill: swatches }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        opacity={0.75}
      />
      <path d="M58 132 C64 116 78 116 86 126" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <rect x="112" y="128" width="40" height="60" rx="10" fill="#96D6F5" stroke={INK} strokeWidth="4" />
      <motion.rect
        x="112" y="128" width="40" height="60" rx="10" fill="#D7EEFF" stroke={INK} strokeWidth="4"
        animate={{ scaleX: open ? 0.15 : 1 }}
        style={{ transformOrigin: '112px 158px' }}
        transition={{ duration: 0.3 }}
      />
      <circle cx="144" cy="160" r="3" fill={INK} />
    </svg>
  );
};

const ToyShopArt: React.FC<BuildingArtProps> = ({ open, reduced }) => (
  <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
    {/* 줄무늬 차양 */}
    <path d="M22 70 L100 22 L178 70 Z" fill="#8CCBF2" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <rect x="30" y="70" width="140" height="118" rx="12" fill="#FFF8EE" stroke={INK} strokeWidth="5" />
    <path d="M30 70 h140 v18 q-17.5 14 -35 0 q-17.5 14 -35 0 q-17.5 14 -35 0 q-17.5 14 -35 0 Z" fill="#FFE282" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    {/* 창(미리보기: 퍼즐 조각이 쏙 끼워짐) */}
    <rect x="44" y="104" width="64" height="50" rx="10" fill="#EAF5FF" stroke={INK} strokeWidth="4" />
    <path d="M58 116 h16 a6 6 0 1 1 10 0 h8 v12 a6 6 0 1 0 0 10 v10 h-34 Z" fill="#D5B5F7" stroke={INK} strokeWidth="3" opacity="0.45" />
    <motion.path
      d="M58 116 h16 a6 6 0 1 1 10 0 h8 v12 a6 6 0 1 0 0 10 v10 h-34 Z"
      fill="#D5B5F7"
      stroke={INK}
      strokeWidth="3"
      animate={reduced ? undefined : { x: [18, 0, 0, 18], y: [-10, 0, 0, -10], opacity: [0.9, 1, 1, 0.9] }}
      transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', times: [0, 0.35, 0.8, 1] }}
    />
    <rect x="120" y="126" width="38" height="62" rx="10" fill="#FFB52E" stroke={INK} strokeWidth="4" />
    <motion.rect
      x="120" y="126" width="38" height="62" rx="10" fill="#FFE7B8" stroke={INK} strokeWidth="4"
      animate={{ scaleX: open ? 0.15 : 1 }}
      style={{ transformOrigin: '120px 157px' }}
      transition={{ duration: 0.3 }}
    />
  </svg>
);

const MINI_TOPPING_COLOR: Record<string, string> = {
  strawberry: '#FF6F91',
  choco: '#8B5E3C',
  sprinkle: '#FFD84A',
  blueberry: '#6C8EF5',
  cream: '#FFFFFF',
  banana: '#FFE07A',
};

const BakeryArt: React.FC<BuildingArtProps> = ({ open, reduced }) => {
  const progress = readBakeryProgress();
  const lit = progress.completedCount > 0 || progress.showcaseBreads.length > 0;
  const windowBreads = progress.showcaseBreads.slice(-3);
  return (
    <svg
      viewBox="0 0 200 200"
      className="w-full h-full overflow-visible"
      data-hub-bakery-breads={windowBreads.length}
      data-place-lit={lit ? 'true' : 'false'}
    >
      {/* 84번 도운 장소 불빛: 완료 후 따뜻한 창문 후광 유지 */}
      {lit && (
        <ellipse cx="77" cy="124" rx="44" ry="34" fill="#FFE699" opacity="0.38" />
      )}
      {/* 구름 지붕 */}
      <path d="M24 78 Q18 50 46 46 Q54 22 82 30 Q100 12 122 28 Q152 22 158 48 Q186 52 176 78 Z" fill="#FFFFFF" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <rect x="34" y="76" width="132" height="112" rx="14" fill="#FFE3D3" stroke={INK} strokeWidth="5" />
      {/* 빵 간판 */}
      <motion.g animate={reduced ? undefined : { rotate: [-4, 4, -4] }} transition={{ duration: 2.4, repeat: Infinity }} style={{ transformOrigin: '100px 60px' }}>
        <path d="M74 64 Q70 46 86 44 Q90 34 100 38 Q112 32 118 44 Q132 46 126 64 Z" fill="#F6C98B" stroke={INK} strokeWidth="4" />
      </motion.g>
      {/* 창(미리보기: 오븐 불빛 + 83번 만든 빵 최대 3개 진열 표시) */}
      <rect x="46" y="100" width="62" height="48" rx="10" fill={lit ? '#FFE9A8' : '#FFF4E0'} stroke={INK} strokeWidth="4" />
      {windowBreads.length === 0 ? (
        <motion.circle
          cx="77" cy="124" r="12" fill="#FFB52E"
          animate={reduced ? undefined : { opacity: lit ? [0.7, 1, 0.7] : [0.25, 0.6, 0.25], scale: [0.9, 1.1, 0.9] }}
          transition={{ duration: 1.6, repeat: Infinity }}
          style={{ transformOrigin: '77px 124px' }}
        />
      ) : (
        <g>
          {/* 창문 진열 선반 */}
          <line x1="50" y1="138" x2="104" y2="138" stroke="#D9A87E" strokeWidth="3" strokeLinecap="round" />
          {windowBreads.map((b, idx) => {
            const spacing = windowBreads.length === 1 ? 0 : windowBreads.length === 2 ? 20 : 17;
            const startX = 77 - ((windowBreads.length - 1) * spacing) / 2;
            const cx = startX + idx * spacing;
            const dotColor = b.toppings[0] ? MINI_TOPPING_COLOR[b.toppings[0]] ?? '#FF6F91' : '#FFE0B2';
            return (
              <g key={idx} transform={`translate(${cx}, 130)`}>
                <path
                  d="M-8 6 Q-9 -3 -3 -4 Q0 -8 4 -4 Q9 -3 8 6 Z"
                  fill="#F6C98B"
                  stroke={INK}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <circle cx="0" cy="-1" r="2.6" fill={dotColor} />
              </g>
            );
          })}
        </g>
      )}
      <rect x="122" y="124" width="34" height="64" rx="10" fill="#FF9BB8" stroke={INK} strokeWidth="4" />
      <motion.rect
        x="122" y="124" width="34" height="64" rx="10" fill="#FFD6E6" stroke={INK} strokeWidth="4"
        animate={{ scaleX: open ? 0.15 : 1 }}
        style={{ transformOrigin: '122px 156px' }}
        transition={{ duration: 0.3 }}
      />
      {/* 굴뚝 김 */}
      {!reduced && (
        <motion.circle cx="150" cy="30" r="8" fill="#FFFFFF" stroke={INK} strokeWidth="3"
          animate={{ y: [0, -24], opacity: [0.9, 0] }} transition={{ duration: 2, repeat: Infinity }} />
      )}
    </svg>
  );
};

const BathArt: React.FC<BuildingArtProps> = ({ open, reduced }) => {
  const lit = readBathProgress().completedCount > 0;
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible" data-place-lit={lit ? 'true' : 'false'}>
      {/* 84번 도운 장소 불빛: 완료 후 목욕탕 창문에 따뜻한 불빛 유지 */}
      {lit && <ellipse cx="78" cy="127" rx="42" ry="32" fill="#FFE8A3" opacity="0.38" />}
      {/* 둥근 지붕 + 무지개 */}
      <path d="M30 86 A70 66 0 0 1 170 86 Z" fill="#D7ECFF" stroke={INK} strokeWidth="5" />
      <path d="M56 86 A44 40 0 0 1 144 86" fill="none" stroke="#FF9BB8" strokeWidth="7" />
      <path d="M68 86 A32 28 0 0 1 132 86" fill="none" stroke="#FFE282" strokeWidth="7" />
      <rect x="36" y="84" width="128" height="104" rx="14" fill="#F6FBFF" stroke={INK} strokeWidth="5" />
      {/* 창(미리보기: 거품 뽀글 + 도운 뒤 따뜻한 불빛) */}
      <rect x="48" y="104" width="60" height="46" rx="10" fill={lit ? '#FFF0B8' : '#EAF6FF'} stroke={INK} strokeWidth="4" />
      {[0, 1, 2].map((i) => (
        <motion.circle
          key={i}
          cx={64 + i * 14} cy="138" r={5 + (i % 2) * 2} fill="#FFFFFF" stroke="#96D6F5" strokeWidth="2.5"
          animate={reduced ? undefined : { y: [0, -26], opacity: [1, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.5 }}
        />
      ))}
      <rect x="122" y="124" width="32" height="64" rx="10" fill="#7FD8C3" stroke={INK} strokeWidth="4" />
      <motion.rect
        x="122" y="124" width="32" height="64" rx="10" fill="#D9F6EE" stroke={INK} strokeWidth="4"
        animate={{ scaleX: open ? 0.15 : 1 }}
        style={{ transformOrigin: '122px 156px' }}
        transition={{ duration: 0.3 }}
      />
    </svg>
  );
};

const PicnicArt: React.FC<BuildingArtProps> = ({ open, reduced }) => {
  const lit = readPicnicProgress().completedCount > 0;
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible" data-place-lit={lit ? 'true' : 'false'}>
      {/* 꽃 아치 문 + 과일 바구니 (미리보기: 과일이 톡 떨어짐) */}
      <path d="M40 188 V96 A60 60 0 0 1 160 96 V188" fill="none" stroke="#9ED9A0" strokeWidth="16" strokeLinecap="round" />
      <path d="M40 188 V96 A60 60 0 0 1 160 96 V188" fill="none" stroke={INK} strokeWidth="4" opacity="0.6" />
      {[[48, 92, '#FF9BB8'], [70, 54, '#FFE282'], [100, 40, '#D5B5F7'], [130, 54, '#FF9BB8'], [152, 92, '#FFE282'], [40, 140, '#D5B5F7'], [160, 140, '#FF9BB8']].map(([x, y, c], i) => (
        <circle key={i} cx={x as number} cy={y as number} r="9" fill={c as string} stroke={INK} strokeWidth="3" />
      ))}
      {/* 84번 도운 장소 불빛: 완료 후 꽃 아치에 작은 따뜻한 등불 3개 유지 */}
      {lit && (
        <g>
          {[[60, 72], [100, 54], [140, 72]].map(([lx, ly], i) => (
            <g key={i}>
              <circle cx={lx} cy={ly} r="12" fill="#FFE680" opacity="0.35" />
              <motion.circle
                cx={lx}
                cy={ly}
                r="5.5"
                fill="#FFF4B8"
                stroke="#F5B841"
                strokeWidth="2"
                animate={reduced ? undefined : { opacity: [0.75, 1, 0.75] }}
                transition={{ duration: 2, repeat: Infinity, delay: i * 0.4 }}
              />
            </g>
          ))}
        </g>
      )}
      <motion.circle
        cx="100" cy="108" r="11" fill="#FF6B7A" stroke={INK} strokeWidth="3"
        animate={reduced ? undefined : { y: [-30, 30, 30, -30], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, times: [0, 0.4, 0.85, 1] }}
      />
      <path d="M66 150 H134 L126 186 Q100 192 74 186 Z" fill="#E8B98A" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <motion.path
        d="M72 150 Q100 118 128 150" fill="none" stroke="#C99B73" strokeWidth="6" strokeLinecap="round"
        animate={{ rotate: open ? -30 : 0 }}
        style={{ transformOrigin: '100px 150px' }}
        transition={{ duration: 0.3 }}
      />
    </svg>
  );
};

const CastleArt: React.FC<BuildingArtProps> = ({ open, reduced }) => (
  <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
    {[34, 166].map((x) => (
      <g key={x}>
        <rect x={x - 18} y="70" width="36" height="118" rx="8" fill="#F3ECFF" stroke={INK} strokeWidth="5" />
        <path d={`M${x - 22} 72 L${x} 34 L${x + 22} 72 Z`} fill="#D5B5F7" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <motion.path
          d={`M${x} 34 L${x} 18 L${x + 16} 24 L${x} 30`}
          fill="#FF9BB8"
          stroke={INK}
          strokeWidth="3"
          animate={reduced ? undefined : { skewY: [0, 8, 0] }}
          transition={{ duration: 1.6, repeat: Infinity }}
          style={{ transformOrigin: `${x}px 24px` }}
        />
      </g>
    ))}
    <rect x="52" y="92" width="96" height="96" rx="10" fill="#FFFDFD" stroke={INK} strokeWidth="5" />
    <path d="M52 92 v-12 h16 v12 h16 v-12 h16 v12 h16 v-12 h16 v12" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    {/* 무지개 창 */}
    <path d="M70 128 A30 30 0 0 1 130 128" fill="none" stroke="#FF9BB8" strokeWidth="7" />
    <path d="M78 128 A22 22 0 0 1 122 128" fill="none" stroke="#FFE282" strokeWidth="7" />
    <path d="M86 128 A14 14 0 0 1 114 128" fill="none" stroke="#96D6F5" strokeWidth="7" />
    <path d="M84 188 v-28 a16 16 0 0 1 32 0 v28 Z" fill="#7FD8C3" stroke={INK} strokeWidth="4" />
    <motion.path
      d="M84 188 v-28 a16 16 0 0 1 32 0 v28 Z" fill="#D9F6EE" stroke={INK} strokeWidth="4"
      animate={{ scaleX: open ? 0.15 : 1 }}
      style={{ transformOrigin: '84px 174px' }}
      transition={{ duration: 0.3 }}
    />
  </svg>
);

const FountainArt: React.FC<BuildingArtProps> = ({ open, reduced }) => (
  <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible">
    <ellipse cx="100" cy="170" rx="86" ry="24" fill="#C9ECFF" stroke={INK} strokeWidth="5" />
    <ellipse cx="100" cy="166" rx="70" ry="14" fill="#96D6F5" />
    <rect x="88" y="96" width="24" height="70" rx="8" fill="#FFF7FB" stroke={INK} strokeWidth="5" />
    <ellipse cx="100" cy="98" rx="40" ry="12" fill="#FFF7FB" stroke={INK} strokeWidth="5" />
    {/* 물줄기 + 떠오르는 방울(미리보기) */}
    <path d="M100 90 C92 60 70 60 64 92 M100 90 C108 60 130 60 136 92" fill="none" stroke="#96D6F5" strokeWidth="5" strokeLinecap="round" />
    {[0, 1, 2].map((i) => (
      <motion.circle
        key={i}
        cx={80 + i * 20}
        cy={70}
        r={9 + (i % 2) * 4}
        fill="#FFFFFF"
        fillOpacity={0.55}
        stroke={['#FF9BB8', '#96D6F5', '#D5B5F7'][i]}
        strokeWidth="3.5"
        animate={reduced ? undefined : { y: [10, -60, -90], opacity: [0, 1, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: 'easeOut' }}
      />
    ))}
    <motion.circle
      cx="100" cy="50" r="18" fill="#FFFFFF" fillOpacity={0.5} stroke="#FFB52E" strokeWidth="4"
      animate={{ scale: open ? 1.6 : 1, opacity: open ? 0 : 1 }}
      transition={{ duration: 0.35 }}
      style={{ transformOrigin: '100px 50px' }}
    />
  </svg>
);

// ---------------------------------------------------------------------------
// 소품 그림
// ---------------------------------------------------------------------------
const SUN_COLORS = ['#FFE282', '#FFC46B', '#FFD0E0'];
const FLOWER_COLORS = ['#FF9BB8', '#D5B5F7', '#FFE282', '#96D6F5'];
const MUSHROOM_COLORS = ['#FF9BB8', '#96D6F5', '#D5B5F7'];

const SunArt: React.FC<{ s: ReactivePropState }> = ({ s }) => (
  <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
    {Array.from({ length: 8 }).map((_, i) => (
      <rect key={i} x="47" y="2" width="6" height="16" rx="3" fill={SUN_COLORS[s.colorIndex]} stroke={INK} strokeWidth="2.5" transform={`rotate(${i * 45} 50 50)`} />
    ))}
    <circle cx="50" cy="50" r="28" fill={SUN_COLORS[s.colorIndex]} stroke={INK} strokeWidth="4" />
    <circle cx="41" cy="47" r="3.5" fill={INK} />
    <circle cx="59" cy="47" r="3.5" fill={INK} />
    <ellipse cx="36" cy="56" rx="5" ry="3" fill="#FFA4BF" opacity="0.8" />
    <ellipse cx="64" cy="56" rx="5" ry="3" fill="#FFA4BF" opacity="0.8" />
    <path d={(s.tier === 3 && s.tapCount > 0) ? 'M42 57 Q50 68 58 57 Z' : 'M43 58 Q50 64 57 58'} fill={(s.tier === 3 && s.tapCount > 0) ? INK : 'none'} stroke={INK} strokeWidth="3" strokeLinecap="round" />
  </svg>
);

const CloudArt: React.FC<{ s: ReactivePropState }> = ({ s }) => (
  <svg viewBox="0 0 120 70" className="w-full h-full overflow-visible">
    <path d="M22 60 C6 60 4 40 20 38 C18 20 42 14 50 28 C56 10 86 10 90 30 C108 28 116 46 104 58 C100 62 96 62 92 62 Z" fill="#FFFFFF" stroke="#CDBFE0" strokeWidth="4" strokeLinejoin="round" />
    {s.tapCount > 0 && (
      <>
        <path d={s.tier === 2 ? 'M44 40 q4 -4 8 0' : 'M44 42 a3 3 0 1 0 0.1 0'} stroke={INK} strokeWidth="3" fill={s.tier === 2 ? 'none' : INK} strokeLinecap="round" />
        <path d={s.tier === 2 ? 'M66 40 q4 -4 8 0' : 'M70 42 a3 3 0 1 0 0.1 0'} stroke={INK} strokeWidth="3" fill={s.tier === 2 ? 'none' : INK} strokeLinecap="round" />
        <path d="M52 50 Q58 55 64 50" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </>
    )}
  </svg>
);

const TreeArt: React.FC<{ s: ReactivePropState }> = ({ s }) => (
  <svg viewBox="0 0 100 140" className="w-full h-full overflow-visible">
    <rect x="42" y="84" width="16" height="54" rx="6" fill="#C4A27A" stroke={INK} strokeWidth="4" />
    <circle cx="50" cy="58" r="40" fill="#9ED47A" stroke={INK} strokeWidth="4" />
    <circle cx="30" cy="50" r="6" fill="#FF7F9E" stroke={INK} strokeWidth="2.5" />
    <circle cx="66" cy="40" r="6" fill="#FF7F9E" stroke={INK} strokeWidth="2.5" />
    <AnimatePresence>
      {(s.tier === 3 && s.tapCount > 0) && (
        <motion.circle
          key={`apple-${s.tapCount}`}
          cx="58"
          cy="70"
          r="7"
          fill="#FF7F9E"
          stroke={INK}
          strokeWidth="2.5"
          initial={{ y: 0 }}
          animate={{ y: [0, 64, 54, 64] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: 'easeIn' }}
        />
      )}
    </AnimatePresence>
  </svg>
);

const FlowerArt: React.FC<{ s: ReactivePropState; base: number }> = ({ s, base }) => {
  const c = FLOWER_COLORS[(base + s.colorIndex) % FLOWER_COLORS.length];
  return (
    <svg viewBox="0 0 60 90" className="w-full h-full overflow-visible">
      <path d="M30 88 V46" stroke="#6FBF73" strokeWidth="5" strokeLinecap="round" />
      <path d="M30 70 C18 64 14 56 16 52 C24 52 30 60 30 70 Z" fill="#9ED47A" stroke={INK} strokeWidth="2.5" />
      {Array.from({ length: 5 }).map((_, i) => (
        <ellipse key={i} cx="30" cy="22" rx="9" ry="15" fill={c} stroke={INK} strokeWidth="2.5" transform={`rotate(${i * 72} 30 34)`} />
      ))}
      <circle cx="30" cy="34" r="8" fill="#FFE282" stroke={INK} strokeWidth="2.5" />
    </svg>
  );
};

const PondArt: React.FC<{ s: ReactivePropState }> = ({ s }) => (
  <svg viewBox="0 0 160 70" className="w-full h-full overflow-visible">
    <ellipse cx="80" cy="44" rx="76" ry="24" fill="#96D6F5" stroke={INK} strokeWidth="4" />
    <motion.ellipse
      key={`ripple-${s.tapCount}`}
      cx="80" cy="44" rx="20" ry="7" fill="none" stroke="#FFFFFF" strokeWidth="3"
      initial={{ scale: 0.4, opacity: 0.9 }}
      animate={{ scale: 2.6, opacity: 0 }}
      transition={{ duration: 0.9 }}
      style={{ transformOrigin: '80px 44px' }}
    />
    <ellipse cx="46" cy="40" rx="12" ry="5" fill="#7FD8C3" stroke={INK} strokeWidth="2.5" />
    <AnimatePresence>
      {(s.tier === 3 && s.tapCount > 0) && (
        <motion.g
          key={`duck-${s.tapCount}`}
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 14 }}
        >
          <ellipse cx="104" cy="38" rx="16" ry="10" fill="#FFE282" stroke={INK} strokeWidth="3" />
          <circle cx="114" cy="24" r="9" fill="#FFE282" stroke={INK} strokeWidth="3" />
          <path d="M122 24 l8 2 l-8 3 Z" fill="#FFB52E" stroke={INK} strokeWidth="2" />
          <circle cx="116" cy="22" r="2" fill={INK} />
        </motion.g>
      )}
    </AnimatePresence>
  </svg>
);

const MailboxArt: React.FC<{ s: ReactivePropState }> = ({ s }) => (
  <svg viewBox="0 0 60 100" className="w-full h-full overflow-visible">
    <rect x="26" y="50" width="8" height="48" rx="3" fill="#C4A27A" stroke={INK} strokeWidth="3" />
    <path d="M8 56 V32 a22 22 0 0 1 44 0 V56 Z" fill="#FF9BB8" stroke={INK} strokeWidth="4" />
    <AnimatePresence>
      {s.open && (
        <motion.g
          key="letter"
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: -18, opacity: 1 }}
          exit={{ y: 10, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 12 }}
        >
          <rect x="14" y="20" width="32" height="22" rx="3" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <path d="M30 38 C22 32 22 26 26 25 C28 24 30 26 30 28 C30 26 32 24 34 25 C38 26 38 32 30 38 Z" fill="#FF7F9E" />
        </motion.g>
      )}
    </AnimatePresence>
    <motion.path
      d="M8 40 h44"
      stroke={INK}
      strokeWidth="4"
      strokeLinecap="round"
      animate={{ rotate: s.open ? -50 : 0 }}
      style={{ transformOrigin: '8px 40px' }}
    />
  </svg>
);

const MushroomArt: React.FC<{ s: ReactivePropState }> = ({ s }) => (
  <svg viewBox="0 0 70 80" className="w-full h-full overflow-visible">
    <rect x="24" y="40" width="22" height="36" rx="10" fill="#FFF7EC" stroke={INK} strokeWidth="3.5" />
    <path d="M4 44 C4 14 66 14 66 44 Z" fill={MUSHROOM_COLORS[s.colorIndex]} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    <circle cx="22" cy="32" r="5" fill="#FFFFFF" />
    <circle cx="42" cy="26" r="6" fill="#FFFFFF" />
    <circle cx="52" cy="38" r="4" fill="#FFFFFF" />
  </svg>
);

// ---------------------------------------------------------------------------
// 배치(1024x768 아이패드 가로 기준 %, 겹침 최소화)
// ---------------------------------------------------------------------------
type Spot = { left: number; bottom: number; width: number };

const BUILDINGS: Array<{ id: HubPlaceId; label: string; spot: Spot; Art: React.FC<BuildingArtProps>; mongsilSpot: { left: number; bottom: number } }> = [
  { id: 'episode', label: '이야기 극장', spot: { left: 2, bottom: 20, width: 20 }, Art: TheaterArt, mongsilSpot: { left: 16, bottom: 14 } },
  { id: 'coloring', label: '화가의 집', spot: { left: 23, bottom: 27, width: 16 }, Art: PainterHouseArt, mongsilSpot: { left: 33, bottom: 20 } },
  { id: 'stickers', label: '무지개 성', spot: { left: 41, bottom: 33, width: 17 }, Art: CastleArt, mongsilSpot: { left: 52, bottom: 26 } },
  { id: 'puzzle', label: '장난감 가게', spot: { left: 60, bottom: 27, width: 16 }, Art: ToyShopArt, mongsilSpot: { left: 70, bottom: 20 } },
  { id: 'bath', label: '무지개 목욕탕', spot: { left: 14, bottom: 41, width: 11 }, Art: BathArt, mongsilSpot: { left: 20, bottom: 34 } },
  { id: 'picnic', label: '꽃밭 소풍', spot: { left: 61, bottom: 11, width: 10 }, Art: PicnicArt, mongsilSpot: { left: 56, bottom: 6 } },
  { id: 'bakery', label: '구름 빵집', spot: { left: 80, bottom: 36, width: 13 }, Art: BakeryArt, mongsilSpot: { left: 82, bottom: 28 } },
  { id: 'bubbles', label: '방울 분수', spot: { left: 76, bottom: 14, width: 16 }, Art: FountainArt, mongsilSpot: { left: 74, bottom: 8 } },
];

const MONGSIL_HOME = { left: 40, bottom: 4 };
const LUMA_FIRST_MET_KEY = 'luma_first_met_v1';
const DEFAULT_YAWN_SECONDS = 12 * 60; // 기본 12분
const DEFAULT_SNOOZE_SECONDS = 3 * 60; // '조금만 더' 1회 연장 3분

let appSessionStartMs = Date.now();
let bedtimeSnoozeUsed = false;

function getYawnDelayMs(isSnooze: boolean): number {
  if (typeof window !== 'undefined') {
    const raw = new URLSearchParams(window.location.search).get('yawn');
    if (raw) {
      const sec = Number(raw);
      if (Number.isFinite(sec) && sec > 0) {
        return Math.max(1, sec) * 1000;
      }
    }
  }
  return (isSnooze ? DEFAULT_SNOOZE_SECONDS : DEFAULT_YAWN_SECONDS) * 1000;
}

function hasMetLuma(): boolean {
  try {
    return window.localStorage.getItem(LUMA_FIRST_MET_KEY) === '1';
  } catch {
    return false;
  }
}

function markLumaMet(): void {
  try {
    window.localStorage.setItem(LUMA_FIRST_MET_KEY, '1');
  } catch {
    // 저장 불가 환경 무시
  }
}

/** 허브 캐릭터 4명 금지 규칙(§15): 무지·둥실 중 그날 부탁하는 쪽 1명만 노출 */
function pickTodayFriend(): 'muji' | 'dungsil' {
  const day = new Date().getDate();
  return day % 2 === 0 ? 'muji' : 'dungsil';
}

export const VillageHub: React.FC<VillageHubProps> = ({
  isMuted,
  onToggleMute,
  onOpenParents,
  onEnterPlace,
  mongsilArtwork,
}) => {
  const [visited, setVisited] = useState<HubPlaceId[]>(() => readVisited());
  const [openingId, setOpeningId] = useState<HubPlaceId | null>(null);
  const [guideTarget, setGuideTarget] = useState<HubPlaceId | null>(null);
  const [guideHelpActive, setGuideHelpActive] = useState(false);
  const [showRainbow, setShowRainbow] = useState(false);
  const [raining, setRaining] = useState(false);
  const [mongsilHopKey, setMongsilHopKey] = useState(0);
  const [lumaDropping, setLumaDropping] = useState(() => !hasMetLuma());
  const [lumaCelebrateKey, setLumaCelebrateKey] = useState(0);
  const [todayFriend] = useState<'muji' | 'dungsil'>(() => pickTodayFriend());
  const [bedtimeStage, setBedtimeStage] = useState<BedtimeStage>('idle');
  const [snoozeUsed, setSnoozeUsed] = useState<boolean>(() => bedtimeSnoozeUsed);
  const [replayShakeKey, setReplayShakeKey] = useState(0);
  const [shakeBuildingId, setShakeBuildingId] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);
  // 84번 흔적 저장 2단계: 논 날만큼 하늘에 쌓이는 별 개수(그림으로만 표시, 숫자 없음)
  const [hubStarCount, setHubStarCount] = useState<number>(() => {
    recordNightStarDay();
    return readNightStarCount();
  });
  const idleTimerRef = useRef<number>(0);
  const helpTimerRef = useRef<number>(0);
  const guideEndTimerRef = useRef<number>(0);
  const guideActiveRef = useRef<boolean>(false);
  const lastGuideVoiceAtRef = useRef<number>(0);
  const idleVoiceCountRef = useRef<number>(0);
  const guideCursorRef = useRef<number>(0);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
  }, []);

  // 75번: 12분 뒤(또는 QA ?yawn=초) 허브에서 몽실 하품 트리거
  useEffect(() => {
    if (bedtimeStage !== 'idle') return;
    const targetMs = getYawnDelayMs(snoozeUsed);
    const elapsed = Date.now() - appSessionStartMs;
    const remaining = Math.max(0, targetMs - elapsed);

    const t = window.setTimeout(() => {
      soundEngine.playMusicBoxNote(440, 0.12, 0.5);
      playLog.recordYawn();
      setBedtimeStage('yawn');
    }, remaining);
    return () => window.clearTimeout(t);
  }, [bedtimeStage, snoozeUsed]);

  // 첫 만남(localStorage 1회만): 루마가 하늘에서 반짝 떨어져 몽실 머리 위에 쿵 → luma-intro → luma-hello → (1초 뒤) luma-ko-hello
  // 이후 진입: 앱 실행당 1회 인사(greetBack → luma-hello)
  useEffect(() => {
    if (greetedThisAppSession) return;
    greetedThisAppSession = true;
    const isFirstLumaMeet = !hasMetLuma();

    const t = window.setTimeout(() => {
      if (isFirstLumaMeet) {
        markLumaMet();
        playLog.recordFirstMeet();
        soundEngine.playHarpGlissando(2);
        setLumaDropping(true);
        setLumaCelebrateKey((k) => k + 1);
        window.setTimeout(() => setLumaDropping(false), 1300);
        narrationManager.speakSequence([
          LUMA_INTRO,
          {
            line: { id: LUMA_WORDS.hello.id, speaker: 'luma', text: LUMA_WORDS.hello.en },
            delayMs: 300,
          },
          {
            line: { id: LUMA_WORDS.hello.koId, speaker: 'fairy', text: LUMA_WORDS.hello.ko },
            delayMs: 1000,
          },
        ]);
      } else {
        narrationManager.speakSequence([
          readVisited().length === 0 ? HUB_LINES.greetFirst : HUB_LINES.greetBack,
          {
            line: { id: LUMA_WORDS.hello.id, speaker: 'luma', text: LUMA_WORDS.hello.en },
            delayMs: 250,
          },
        ]);
      }
    }, 550);
    return () => window.clearTimeout(t);
  }, []);

  const pickGuideTarget = useCallback((): HubPlaceId => {
    const unvisited = HUB_GUIDE_ORDER.filter((p) => !visited.includes(p));
    if (unvisited.length > 0) return unvisited[0];
    guideCursorRef.current = (guideCursorRef.current + 1) % HUB_GUIDE_ORDER.length;
    return HUB_GUIDE_ORDER[guideCursorRef.current];
  }, [visited]);

  const scheduleIdleGuide = useCallback(() => {
    window.clearTimeout(idleTimerRef.current);
    window.clearTimeout(helpTimerRef.current);
    guideActiveRef.current = false;
    // 대사 큐(첫 만남 통역 등)가 재생 중이면 끝난 뒤부터 6초/12초 타이머를 시작해 통역 잘림 방지 (#77 ②)
    if (narrationManager.getState().isSpeaking) return;
    idleTimerRef.current = window.setTimeout(() => {
      if (narrationManager.getState().isSpeaking) return;
      const target = pickGuideTarget();
      // 6초 무입력: 안내 건물 반짝 + 손가락 가이드 + 안내 대사(92번: 한 번 쉬는 동안 최대 2회까지만)
      guideActiveRef.current = true;
      setGuideTarget(target);
      setGuideHelpActive(false);
      const now = Date.now();
      if (idleVoiceCountRef.current < 2 && now - lastGuideVoiceAtRef.current > GUIDE_VOICE_GAP_MS) {
        idleVoiceCountRef.current += 1;
        lastGuideVoiceAtRef.current = now;
        narrationManager.enqueue(HUB_LINES[`guide_${target}`]);
      }

      // 12초 무입력(마지막 입력/초기 대사 종료 기준 정확히 12초): 몽실이 안내 장소 쪽으로 몇 걸음 걸어가며 반짝(자동 입장 금지 #79, #81)
      window.clearTimeout(helpTimerRef.current);
      helpTimerRef.current = window.setTimeout(() => {
        setGuideHelpActive(true);
        setMongsilHopKey((k) => k + 1);
        soundEngine.playSparkle(3);
      }, IDLE_GUIDE_MS);

      window.clearTimeout(guideEndTimerRef.current);
      guideEndTimerRef.current = window.setTimeout(() => {
        guideActiveRef.current = false;
        setGuideTarget(null);
        setGuideHelpActive(false);
        scheduleIdleGuide();
      }, IDLE_GUIDE_MS * 2);
    }, IDLE_GUIDE_MS);
  }, [pickGuideTarget]);

  useEffect(() => {
    let wasSpeaking = narrationManager.getState().isSpeaking;
    if (!wasSpeaking) {
      scheduleIdleGuide();
    }
    const unsub = narrationManager.subscribe((state) => {
      // 6초 안내 대사가 재생·종료되는 동안에는 12초 도움 타이머를 리셋하지 않는다 (#81 ②)
      if (guideActiveRef.current) {
        wasSpeaking = state.isSpeaking;
        return;
      }
      if (state.isSpeaking) {
        window.clearTimeout(idleTimerRef.current);
      } else if (wasSpeaking && !state.isSpeaking) {
        scheduleIdleGuide();
      }
      wasSpeaking = state.isSpeaking;
    });
    return () => {
      unsub();
      guideActiveRef.current = false;
      window.clearTimeout(idleTimerRef.current);
      window.clearTimeout(helpTimerRef.current);
      window.clearTimeout(guideEndTimerRef.current);
    };
  }, [scheduleIdleGuide]);

  const handleAnyPointer = () => {
    soundEngine.unlock();
    guideActiveRef.current = false;
    idleVoiceCountRef.current = 0;
    if (guideTarget) setGuideTarget(null);
    if (guideHelpActive) setGuideHelpActive(false);
    window.clearTimeout(helpTimerRef.current);
    window.clearTimeout(guideEndTimerRef.current);
    scheduleIdleGuide();
  };

  const handleEnter = (id: HubPlaceId) => {
    if (openingId) return;
    setOpeningId(id);
    playLog.tap(`building_${id}`, 'hub');
    soundEngine.playHarpGlissando(2);
    if (!visited.includes(id)) {
      const next = [...visited, id];
      setVisited(next);
      writeVisited(next);
    }
    window.setTimeout(() => onEnterPlace(id), 520);
  };

  const handlePropReact = (id: string, s: ReactivePropState) => {
    playLog.tap(id, 'hub');
    if (s.tier !== 3) return;
    if (id === 'sun') {
      setShowRainbow(true);
      window.setTimeout(() => setShowRainbow(false), 3200);
    } else if (id === 'dungsil') {
      setRaining(true);
      window.setTimeout(() => setRaining(false), 2400);
    }
  };

  // 12초 도움(guideHelpActive) 시 몽실이 안내하는 장소 쪽으로 몇 걸음 걸어가며 반짝(자동 입장 금지)
  const mongsilPos =
    guideTarget && guideHelpActive
      ? BUILDINGS.find((b) => b.id === guideTarget)!.mongsilSpot
      : MONGSIL_HOME;

  return (
    <div
      data-village-hub="true"
      onPointerDownCapture={handleAnyPointer}
      className="relative w-full h-full overflow-hidden bg-rainbow-sky select-none"
    >
      {/* 배경 3층: 원경(하늘) · 중경(나무·꽃 언덕) · 근경(코드 SVG 길) + 아침 조명 */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <img src={bgHomeFar} alt="" decoding="async" className="absolute inset-0 w-full h-full object-cover object-center" />
        {/* 84번 흔적 저장 2단계: 논 날만큼 하늘에 쌓이는 파스텔 별 그림 (숫자·글자 없음) */}
        <div data-hub-night-stars={hubStarCount} className="pointer-events-none absolute inset-x-0 top-0 h-[28%]">
          {Array.from({ length: Math.min(hubStarCount, 24) }).map((_, idx) => {
            const leftPct = 10 + ((idx * 17) % 72);
            const topPct = 16 + ((idx * 29) % 58);
            const sizePx = 14 + (idx % 3) * 4;
            return (
              <svg
                key={idx}
                viewBox="0 0 24 24"
                style={{ left: `${leftPct}%`, top: `${topPct}%`, width: `${sizePx}px`, height: `${sizePx}px` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 opacity-80"
              >
                <path
                  d="M12 2 L14.8 8.6 L22 9.2 L16.4 13.8 L18.2 21 L12 17 L5.8 21 L7.6 13.8 L2 9.2 L9.2 8.6 Z"
                  fill="#FFF2A6"
                  stroke="#F5C96B"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
              </svg>
            );
          })}
        </div>
        <img
          src={bgHomeMid}
          alt=""
          decoding="async"
          style={{
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.65) 32%, black 58%)',
            maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.65) 32%, black 58%)',
          }}
          className="absolute inset-0 w-full h-full object-cover object-bottom"
        />
        <svg viewBox="0 0 1000 300" preserveAspectRatio="none" className="absolute bottom-0 left-0 w-full h-[42%]">
          <path d="M0 120 C200 80 380 110 520 96 C700 78 860 104 1000 90 V300 H0 Z" fill="#CDEBB4" opacity="0.92" />
          <path d="M0 210 C220 170 420 200 520 160 C640 120 820 170 1000 150 V300 H0 Z" fill="#B7E09A" />
          <path d="M380 300 C420 230 470 190 520 160 C560 190 600 240 640 300 Z" fill="#F7E6C4" opacity="0.9" />
        </svg>
      </div>

      {/* 숨은 놀람: 해 3탭 → 하늘 무지개 */}
      <AnimatePresence>
        {showRainbow && (
          <motion.svg
            key="rainbow"
            viewBox="0 0 1000 400"
            className="pointer-events-none absolute left-0 top-[4%] w-full h-[55%] z-[1]"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 0.85, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          >
            {['#FF9BB8', '#FFC46B', '#FFE282', '#7FD8C3', '#96D6F5', '#D5B5F7'].map((c, i) => (
              <path key={c} d={`M${120 + i * 26} 400 A${380 - i * 26} ${330 - i * 26} 0 0 1 ${880 - i * 26} 400`} fill="none" stroke={c} strokeWidth="24" strokeLinecap="round" />
            ))}
          </motion.svg>
        )}
      </AnimatePresence>

      {/* 하늘 소품 */}
      <ReactiveProp id="sun" ariaLabel="해님" verb="bounce" secondaryVerb="colorCycle" colorCount={SUN_COLORS.length} material="star" noShadow
        className="z-[2]" style={{ left: '5%', top: '7%', width: '9%', aspectRatio: '1' }}
        render={(s) => <SunArt s={s} />} onReact={handlePropReact} />
      <ReactiveProp id="cloud_a" ariaLabel="구름" verb="bounce" secondaryVerb="wobble" material="cloud" noShadow
        className="z-[2]" style={{ left: '28%', top: '6%', width: '12%', aspectRatio: '12 / 7' }}
        render={(s) => <CloudArt s={s} />} onReact={handlePropReact} />
      <ReactiveProp id="cloud_b" ariaLabel="작은 구름" verb="wobble" secondaryVerb="bounce" material="cloud" noShadow
        className="z-[2]" style={{ left: '68%', top: '9%', width: '9%', aspectRatio: '12 / 7' }}
        render={(s) => <CloudArt s={s} />} onReact={handlePropReact} />
      {todayFriend === 'dungsil' && (
        <ReactiveProp id="dungsil" ariaLabel="둥실" verb="bounce" secondaryVerb="wobble" material="water" noShadow
          className="z-[2]" style={{ left: '45%', top: '13%', width: '10%', aspectRatio: '220 / 200' }}
          render={() => (
            <motion.div
              className="w-full h-full"
              animate={reduced ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <DungsilArt raining={raining} />
            </motion.div>
          )}
          onReact={handlePropReact} />
      )}

      {/* 건물(입구) */}
      {BUILDINGS.map(({ id, label, spot, Art }) => {
        const isNew = !visited.includes(id);
        const isGuided = guideTarget === id;
        const isReplayShaking = shakeBuildingId === id && replayShakeKey > 0;
        return (
          <motion.button
            key={isReplayShaking ? `${id}-shake-${replayShakeKey}` : id}
            type="button"
            aria-label={label}
            data-hub-building={id}
            data-hub-new={isNew ? 'true' : 'false'}
            onClick={() => handleEnter(id)}
            whileTap={{ scaleX: 1.06, scaleY: 0.92 }}
            animate={
              openingId === id
                ? { scale: [1, 1.12, 1.6], opacity: [1, 1, 0] }
                : isReplayShaking && !reduced
                ? { rotate: [0, -8, 8, -5, 5, 0], scale: [1, 1.1, 1] }
                : isGuided && !reduced
                ? { y: [0, -10, 0], scale: [1, 1.04, 1] }
                : { y: 0, scale: 1, opacity: 1 }
            }
            transition={
              openingId === id
                ? { duration: 0.52, ease: 'easeIn' }
                : isReplayShaking
                ? { duration: 0.55 }
                : isGuided
                ? { duration: 0.9, repeat: Infinity }
                : { duration: 0.3 }
            }
            className="absolute z-[3] bg-transparent border-0 p-0 cursor-pointer touch-manipulation"
            style={{
              left: `${spot.left}%`,
              bottom: `${spot.bottom}%`,
              width: `${spot.width}%`,
              aspectRatio: '1',
              transformOrigin: '50% 100%',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <span aria-hidden="true" className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[-3%] w-[80%] h-[9%] rounded-full" style={{ backgroundColor: 'rgba(91,69,88,0.15)' }} />
            <Art open={openingId === id} reduced={reduced} />
            {isNew && (
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute -top-[4%] right-[4%] w-[26%] aspect-square"
                animate={reduced ? undefined : { rotate: [0, 8, -8, 0], scale: [1, 1.1, 1] }}
                transition={{ duration: 2.4, repeat: Infinity }}
              >
                <svg viewBox="0 0 60 60" className="w-full h-full overflow-visible">
                  <path d="M30 30 C18 14 4 20 8 32 C12 42 24 38 30 30 Z" fill="#FF9BB8" stroke={INK} strokeWidth="3" />
                  <path d="M30 30 C42 14 56 20 52 32 C48 42 36 38 30 30 Z" fill="#FF9BB8" stroke={INK} strokeWidth="3" />
                  <circle cx="30" cy="30" r="6" fill="#FFE282" stroke={INK} strokeWidth="3" />
                  <path d="M50 4 L52 10 L58 11 L53 14 L55 20 L50 16 L45 20 L47 14 L42 11 L48 10 Z" fill="#FFE282" stroke={INK} strokeWidth="2" />
                </svg>
              </motion.span>
            )}
            <FingerGuideHint visible={isGuided} className="absolute top-[30%] left-[40%]" />
          </motion.button>
        );
      })}

      {/* 근경 소품 */}
      <ReactiveProp id="tree" ariaLabel="사과나무" verb="wobble" material="wood"
        className="z-[4]" style={{ left: '91%', bottom: '24%', width: '8%', aspectRatio: '100 / 140' }}
        render={(s) => <TreeArt s={s} />} onReact={handlePropReact} />
      <ReactiveProp id="mushroom" ariaLabel="버섯" verb="bounce" secondaryVerb="colorCycle" colorCount={MUSHROOM_COLORS.length} material="candy"
        className="z-[5]" style={{ left: '13%', bottom: '4%', width: '6%', aspectRatio: '70 / 80' }}
        render={(s) => <MushroomArt s={s} />} onReact={handlePropReact} />
      <ReactiveProp id="mailbox" ariaLabel="우체통" verb="openClose" secondaryVerb="wobble" material="wood"
        className="z-[5]" style={{ left: '23%', bottom: '5%', width: '5%', aspectRatio: '60 / 100' }}
        render={(s) => <MailboxArt s={s} />} onReact={handlePropReact} />
      {[{ id: 'flower_a', left: 2, base: 0 }, { id: 'flower_b', left: 31, base: 1 }, { id: 'flower_c', left: 57, base: 2 }].map((f) => (
        <ReactiveProp key={f.id} id={f.id} ariaLabel="꽃" verb="wobble" secondaryVerb="colorCycle" colorCount={FLOWER_COLORS.length} material="flower"
          className="z-[5]" style={{ left: `${f.left}%`, bottom: '3%', width: '5%', aspectRatio: '60 / 90' }}
          render={(s) => <FlowerArt s={s} base={f.base} />} onReact={handlePropReact} />
      ))}
      <ReactiveProp id="pond" ariaLabel="연못" verb="bounce" material="water" noShadow
        className="z-[4]" style={{ left: '62%', bottom: '3%', width: '14%', aspectRatio: '160 / 70' }}
        render={(s) => <PondArt s={s} />} onReact={handlePropReact} />
      {todayFriend === 'muji' && (
        <ReactiveProp id="muji" ariaLabel="무지" verb="bounce" secondaryVerb="wobble" material="candy"
          className="z-[5]" style={{ left: '86%', bottom: '3%', width: '11%', aspectRatio: '220 / 200' }}
          render={() => <MujiArt />} onReact={handlePropReact} />
      )}

      {/* 몽실(+머리 위 루마 1덩어리) — 무입력 시 안 가 본 곳 앞으로 날아가 안내 */}
      <motion.div
        data-hub-mongsil-group="true"
        data-hub-help-active={guideHelpActive ? 'true' : 'false'}
        className="absolute z-[6]"
        style={{ width: '13%', aspectRatio: '1' }}
        animate={{ left: `${mongsilPos.left}%`, bottom: `${mongsilPos.bottom}%` }}
        transition={{ type: 'spring', stiffness: 60, damping: 14 }}
      >
        <LumaCharacter
          wordKey="hello"
          placeId="hub"
          dropping={lumaDropping}
          celebrateKey={lumaCelebrateKey}
          mood={lumaDropping ? 'surprised' : 'happy'}
        />
        <button
          type="button"
          aria-label="몽실"
          data-hub-mongsil="true"
          className="relative w-full h-full bg-transparent border-0 p-0 cursor-pointer touch-manipulation"
          style={{ WebkitTapHighlightColor: 'transparent' }}
          onClick={() => {
            setMongsilHopKey((k) => k + 1);
            soundEngine.playSparkle(4);
            playLog.tap('mongsil', 'hub');
            narrationManager.speak(HUB_LINES.mongsilGiggle);
          }}
        >
          <span aria-hidden="true" className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[2%] w-[60%] h-[8%] rounded-full" style={{ backgroundColor: 'rgba(91,69,88,0.15)' }} />
          <motion.div
            key={mongsilHopKey}
            className="w-full h-full"
            initial={mongsilHopKey ? { y: 0, scaleX: 1.1, scaleY: 0.88 } : false}
            animate={reduced ? undefined : { y: [0, -18, 0], scaleX: [1, 0.96, 1], scaleY: [1, 1.05, 1] }}
            transition={reduced ? undefined : mongsilHopKey ? { duration: 0.5 } : { duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '50% 90%' }}
          >
            {mongsilArtwork ? (
              <ColoringArtworkSvg
                templateId={mongsilArtwork.templateId}
                fills={mongsilArtwork.fills}
                strokesByRegion={mongsilArtwork.strokesByRegion}
                animated
              />
            ) : (
              <MongsilArt />
            )}
          </motion.div>
        </button>
      </motion.div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[7]">
        <LightingOverlay preset="morning" />
      </div>

      {/* 상단 좌측: 다시 듣기 버튼 (72px, 글자 없음) */}
      <ReplayVoiceButton
        positionClassName="right-[188px] top-5"
        onReplay={() => {
          const target =
            guideTarget ??
            BUILDINGS.find((b) => !visited.includes(b.id))?.id ??
            BUILDINGS[0]?.id ??
            null;
          setShakeBuildingId(target);
          setReplayShakeKey((k) => k + 1);
        }}
      />

      {/* 상단 버튼: 소리 · 부모 설정(글자 없음, 72px) */}
      <header className={`absolute ${bedtimeStage === 'star_end' ? 'z-[60]' : 'z-[20]'} top-4 right-5 flex items-center gap-3`}>
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            onToggleMute();
          }}
          aria-label={isMuted ? 'Unmute sounds' : 'Mute sounds'}
          className="w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center active:scale-95 cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-8 h-8" /> : <Volume2 className="w-8 h-8" />}
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.playTap(2);
            onOpenParents();
          }}
          aria-label="Parents settings"
          className="w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center active:scale-95 cursor-pointer"
        >
          <Settings className="w-8 h-8" />
        </button>
      </header>
      {/* 75번: 12분 뒤 하품 → 잠자리 → 밤하늘 별 1개 끝 화면 */}
      <BedtimeFlowOverlay
        stage={bedtimeStage}
        snoozeUsed={snoozeUsed}
        onChooseSleep={() => {
          playLog.recordBedtimeChoice('sleep');
          setBedtimeStage('sleeping');
        }}
        onChooseMore={() => {
          playLog.recordBedtimeChoice('more');
          bedtimeSnoozeUsed = true;
          appSessionStartMs = Date.now();
          setSnoozeUsed(true);
          setBedtimeStage('idle');
        }}
        onFinishToStarEnd={() => {
          playLog.recordStarEnd();
          setHubStarCount(readNightStarCount());
          setBedtimeStage('star_end');
        }}
      />
    </div>
  );
};
