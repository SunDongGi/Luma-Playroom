import React, { useRef } from 'react';
import { motion } from 'motion/react';
import {
  Settings,
  Volume2,
  VolumeX,
  Lock,
  Play,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

export type GameScreen = 'home' | 'episode' | 'coloring' | 'puzzle' | 'stickers' | 'bubbles';

interface HomePlayroomProps {
  isUnlocked: boolean;
  isMuted: boolean;
  hasCompletedEpisode: boolean;
  hasInProgressEpisode: boolean;
  dailyLimitReached: boolean;
  onToggleMute: () => void;
  onSelectGame: (game: Exclude<GameScreen, 'home'>) => void;
  onOpenParents: (fromLockedCard?: boolean) => void;
}

const INK = '#5B4558';

// 메인 카드: 오늘의 이야기 시작 (구름 요정 동화책 일러스트)
const EpisodeStoryCardIllustration: React.FC = () => (
  <svg viewBox="0 0 280 230" className="w-full h-full">
    {/* 둥근 파스텔 동화책 프레임 */}
    <rect x="26" y="24" width="228" height="176" rx="30" fill="#FFFDFD" stroke={INK} strokeWidth="5.5" />
    {/* 무지개 아치 */}
    <path d="M56 154 A84 84 0 0 1 224 154" fill="none" stroke="#FF9BB8" strokeWidth="11" strokeLinecap="round" opacity="0.85" />
    <path d="M68 154 A72 72 0 0 1 212 154" fill="none" stroke="#FFE282" strokeWidth="11" strokeLinecap="round" opacity="0.85" />
    <path d="M80 154 A60 60 0 0 1 200 154" fill="none" stroke="#96D6F5" strokeWidth="11" strokeLinecap="round" opacity="0.85" />

    {/* 중앙 구름 요정 (구름 귀 + 무지개 조각 + 별가루 꼬리) */}
    <g transform="translate(82, 58) scale(0.48)">
      <path d="M158 158 C182 148 206 156 212 174 C216 190 198 202 178 196 C166 192 158 184 154 174 Z" fill="#EAE0FC" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d="M72 88 C44 76 24 90 28 112 C22 128 36 146 58 140 C68 136 74 128 78 118 Z" fill="#FFE8F0" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d="M168 88 C196 76 216 90 212 112 C218 128 204 146 182 140 C172 136 166 128 162 118 Z" fill="#FFE8F0" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d="M78 148 C68 156 68 174 80 182 C78 198 94 210 112 204 C120 210 130 210 138 204 C156 210 172 198 170 182 C182 174 182 156 172 148 C162 134 146 128 120 128 C94 128 86 134 78 148 Z" fill="#FFF7FB" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d="M68 100 C66 66 90 48 120 48 C150 48 174 66 172 100 C170 132 150 148 120 148 C90 148 70 132 68 100 Z" fill="#FFFDFD" stroke={INK} strokeWidth="7" />
      <path d="M90 50 A30 30 0 0 1 150 50 L140 50 A20 20 0 0 0 100 50 Z" fill="#FF9BB8" stroke={INK} strokeWidth="5.5" />
      <path d="M100 50 A20 20 0 0 1 140 50 Z" fill="#FFE282" stroke={INK} strokeWidth="5.5" />
      <ellipse cx="100" cy="104" rx="9" ry="10.5" fill={INK} />
      <circle cx="103" cy="100" r="3.4" fill="#FFFFFF" />
      <ellipse cx="140" cy="104" rx="9" ry="10.5" fill={INK} />
      <circle cx="137" cy="100" r="3.4" fill="#FFFFFF" />
      <ellipse cx="86" cy="115" rx="8" ry="5" fill="#FFA4BF" opacity="0.78" />
      <ellipse cx="154" cy="115" rx="8" ry="5" fill="#FFA4BF" opacity="0.78" />
      <path d="M113 117 C117 123 123 123 127 117" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
    </g>

    {/* 반짝이는 별 */}
    <path d="M62 48 L67 59 L79 60 L70 68 L72 80 L62 74 L52 80 L54 68 L45 60 L57 59 Z" fill="#FFE282" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    <path d="M222 52 L226 61 L236 62 L228 69 L230 79 L222 74 L214 79 L216 69 L208 62 L218 61 Z" fill="#D5B5F7" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
  </svg>
);

// Card 1: Magic Coloring Book (Baby Unicorn + Pastel Crayons + Rainbow Star)
const ColoringCardIllustration: React.FC = () => (
  <svg viewBox="0 0 280 230" className="w-full h-full">
    {/* Soft Paper Pad */}
    <rect x="44" y="24" width="188" height="172" rx="24" fill="#FFFDFD" stroke={INK} strokeWidth="5.5" />
    {/* Cute Baby Unicorn Drawing Inside Pad */}
    <g transform="translate(66, 36) scale(0.58)">
      <path d="M150 48 L186 16 L170 60 Z" fill="#FFE28A" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d="M58 134 C24 128 16 158 28 182 C38 200 58 190 62 170 Z" fill="#D5B8FA" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d="M124 64 C98 56 86 78 102 96 C82 102 84 128 106 132 Z" fill="#FFA8C6" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <rect x="66" y="158" width="22" height="40" rx="11" fill="#FFF7FB" stroke={INK} strokeWidth="7" />
      <rect x="144" y="158" width="22" height="40" rx="11" fill="#FFF7FB" stroke={INK} strokeWidth="7" />
      <path
        d="M56 142 C54 114 80 104 114 108 C124 86 130 62 146 50 C166 40 194 48 204 72 C214 94 206 112 186 116 C172 118 164 114 162 118 C178 130 190 146 186 168 C182 188 154 190 118 190 C80 190 58 176 56 142 Z"
        fill="#FFFDFD"
        stroke={INK}
        strokeWidth="7.5"
        strokeLinejoin="round"
      />
      <ellipse cx="166" cy="78" rx="8.5" ry="10" fill={INK} />
      <circle cx="169" cy="74" r="3" fill="#FFFFFF" />
      <ellipse cx="155" cy="92" rx="8" ry="5" fill="#FFA4C0" opacity="0.78" />
    </g>

    {/* Pastel Pink Crayon (left angled) */}
    <g transform="translate(22, 124) rotate(-25)">
      <path d="M12 0 L24 22 L0 22 Z" fill="#FF9BB8" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
      <rect x="0" y="22" width="24" height="72" rx="6" fill="#FF9BB8" stroke={INK} strokeWidth="4.5" />
      <rect x="2" y="38" width="20" height="14" fill="#FFFDFD" opacity="0.72" />
      <line x1="2" y1="45" x2="22" y2="45" stroke={INK} strokeWidth="3.5" />
    </g>

    {/* Pastel Lavender Crayon (right angled) */}
    <g transform="translate(224, 108) rotate(22)">
      <path d="M12 0 L24 22 L0 22 Z" fill="#C9A8F7" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
      <rect x="0" y="22" width="24" height="72" rx="6" fill="#C9A8F7" stroke={INK} strokeWidth="4.5" />
      <rect x="2" y="38" width="20" height="14" fill="#FFFDFD" opacity="0.72" />
      <line x1="2" y1="45" x2="22" y2="45" stroke={INK} strokeWidth="3.5" />
    </g>

    {/* Sparkly Yellow Star & Rainbow Swirl Drops */}
    <path
      d="M230 34 L235 46 L248 48 L238 56 L241 69 L230 62 L219 69 L222 56 L212 48 L225 46 Z"
      fill="#FFE282"
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <circle cx="48" cy="48" r="10" fill="#96D6F5" stroke={INK} strokeWidth="3.8" />
    <circle cx="32" cy="76" r="8" fill="#FFE282" stroke={INK} strokeWidth="3.5" />
  </svg>
);

// 카드 2: 구름 요정 & 아기 유니콘 그림자 퍼즐 (구름 요정 실루엣 + 구름 요정 조각)
const PuzzleCardIllustration: React.FC = () => (
  <svg viewBox="0 0 280 230" className="w-full h-full">
    {/* 파스텔 구름 퍼즐 판 */}
    <rect x="22" y="32" width="236" height="164" rx="28" fill="#F8EFFC" stroke={INK} strokeWidth="5.5" />
    <rect x="36" y="46" width="208" height="136" rx="18" fill="#EFE2F6" />

    {/* 왼쪽 오목한 구름 요정 실루엣 (구름 귀 + 구름 몸체 + 무지개 조각) */}
    <g transform="translate(42, 62) scale(0.47)" fill="#DAC6E8" stroke="#BEA4D1" strokeWidth="7" strokeDasharray="10 8">
      <path d="M72 88 C44 76 24 90 28 112 C22 128 36 146 58 140 C68 136 74 128 78 118 Z" />
      <path d="M168 88 C196 76 216 90 212 112 C218 128 204 146 182 140 C172 136 166 128 162 118 Z" />
      <path d="M78 148 C68 156 68 174 80 182 C78 198 94 210 112 204 C120 210 130 210 138 204 C156 210 172 198 170 182 C182 174 182 156 172 148 C162 134 146 128 120 128 C94 128 86 134 78 148 Z" />
      <path d="M68 100 C66 66 90 48 120 48 C150 48 174 66 172 100 C170 132 150 148 120 148 C90 148 70 132 68 100 Z" />
      <path d="M90 50 A30 30 0 0 1 150 50 Z" />
    </g>

    {/* 오른쪽 떠 있는 오리지널 구름 요정 조각 (구름 귀 + 무지개 조각 + 별가루 구름 꼬리) */}
    <g transform="translate(132, 46) rotate(4) scale(0.52)">
      <path d="M158 158 C182 148 206 156 212 174 C216 190 198 202 178 196 C166 192 158 184 154 174 Z" fill="#EAE0FC" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d="M72 88 C44 76 24 90 28 112 C22 128 36 146 58 140 C68 136 74 128 78 118 Z" fill="#EAF5FF" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d="M168 88 C196 76 216 90 212 112 C218 128 204 146 182 140 C172 136 166 128 162 118 Z" fill="#EAF5FF" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d="M78 148 C68 156 68 174 80 182 C78 198 94 210 112 204 C120 210 130 210 138 204 C156 210 172 198 170 182 C182 174 182 156 172 148 C162 134 146 128 120 128 C94 128 86 134 78 148 Z" fill="#FFF7FB" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
      <path d="M120 156 L124 165 L134 166 L127 173 L129 183 L120 178 L111 183 L113 173 L106 166 L116 165 Z" fill="#FFE282" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M68 100 C66 66 90 48 120 48 C150 48 174 66 172 100 C170 132 150 148 120 148 C90 148 70 132 68 100 Z" fill="#FFFDFD" stroke={INK} strokeWidth="7" />
      <path d="M90 50 A30 30 0 0 1 150 50 L140 50 A20 20 0 0 0 100 50 Z" fill="#FF9BB8" stroke={INK} strokeWidth="5.5" />
      <path d="M100 50 A20 20 0 0 1 140 50 L131 50 A11 11 0 0 0 109 50 Z" fill="#FFE282" stroke={INK} strokeWidth="5.5" />
      <path d="M109 50 A11 11 0 0 1 131 50 Z" fill="#96D6F5" stroke={INK} strokeWidth="5.5" />
      <ellipse cx="100" cy="104" rx="9" ry="10.5" fill={INK} />
      <circle cx="103" cy="100" r="3.4" fill="#FFFFFF" />
      <ellipse cx="140" cy="104" rx="9" ry="10.5" fill={INK} />
      <circle cx="137" cy="100" r="3.4" fill="#FFFFFF" />
      <ellipse cx="86" cy="115" rx="8" ry="5" fill="#FFA4BF" opacity="0.78" />
      <ellipse cx="154" cy="115" rx="8" ry="5" fill="#FFA4BF" opacity="0.78" />
      <path d="M113 117 C117 123 123 123 127 117" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
    </g>

    {/* 부드러운 가이드 점선 화살표 */}
    <path
      d="M142 152 C128 164 114 162 104 154"
      fill="none"
      stroke="#E688B0"
      strokeWidth="5"
      strokeLinecap="round"
      strokeDasharray="6 6"
    />
    <path d="M102 144 L100 158 L114 156" fill="none" stroke="#E688B0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />

    {/* 별가루 반짝임 */}
    <path
      d="M238 40 L242 50 L253 52 L245 59 L247 70 L238 64 L229 70 L231 59 L223 52 L234 50 Z"
      fill="#FFE282"
      stroke={INK}
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
  </svg>
);

// 카드 3: 무지개 구름 마을 스티커 (파스텔 구름 성 + 무지개 + 별 소품)
const CastleStickersCardIllustration: React.FC<{ isUnlocked: boolean }> = ({ isUnlocked }) => (
  <svg viewBox="0 0 280 230" className={`w-full h-full transition-opacity duration-300 ${isUnlocked ? 'opacity-100' : 'opacity-90'}`}>
    {/* 둥근 하늘 프레임 */}
    <rect x="24" y="28" width="232" height="170" rx="28" fill="#FFFDFD" stroke={INK} strokeWidth="5.5" />

    {/* 성 뒤의 파스텔 무지개 아치 */}
    <path d="M56 154 A84 84 0 0 1 224 154" fill="none" stroke="#FFA3B8" strokeWidth="12" strokeLinecap="round" />
    <path d="M68 154 A72 72 0 0 1 212 154" fill="none" stroke="#FFE28A" strokeWidth="12" strokeLinecap="round" />
    <path d="M80 154 A60 60 0 0 1 200 154" fill="none" stroke="#AEE3BA" strokeWidth="12" strokeLinecap="round" />
    <path d="M92 154 A48 48 0 0 1 188 154" fill="none" stroke="#B6C9FA" strokeWidth="12" strokeLinecap="round" />

    {/* 파스텔 구름 마을 성 */}
    <rect x="66" y="106" width="32" height="72" rx="6" fill="#FBE4F0" stroke={INK} strokeWidth="4.5" />
    <path d="M60 108 L82 72 L104 108 Z" fill="#D5B8FA" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <rect x="182" y="106" width="32" height="72" rx="6" fill="#FBE4F0" stroke={INK} strokeWidth="4.5" />
    <path d="M176 108 L198 72 L220 108 Z" fill="#D5B8FA" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />

    <rect x="94" y="96" width="92" height="82" rx="8" fill="#FFF7FA" stroke={INK} strokeWidth="4.5" />
    <path d="M114 96 L140 52 L166 96 Z" fill="#FFA8C6" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <path d="M140 52 V38 L156 44 L140 50" fill="#FFE282" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />

    {/* 아치 문 및 별 창문 */}
    <path d="M124 178 V146 A16 16 0 0 1 156 146 V178 Z" fill="#C9E7FA" stroke={INK} strokeWidth="4.5" />
    <path
      d="M140 106 L143 114 L152 115 L145 121 L147 130 L140 125 L133 130 L135 121 L128 115 L137 114 Z"
      fill="#FFE282"
      stroke={INK}
      strokeWidth="3"
      strokeLinejoin="round"
    />

    {/* 몽실한 구름 바닥 */}
    <path
      d="M52 190 C38 190 30 180 34 170 C38 160 52 156 62 162 C72 150 96 150 108 162 C122 152 158 152 172 162 C184 150 208 150 218 162 C230 156 244 162 246 174 C248 184 238 190 226 190 Z"
      fill="#FFFDFD"
      stroke={INK}
      strokeWidth="4.5"
    />

    {/* 떠 있는 별 스티커 */}
    <path
      d="M54 54 L58 63 L68 64 L60 70 L62 80 L54 75 L46 80 L48 70 L40 64 L50 63 Z"
      fill="#FFE282"
      stroke={INK}
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
  </svg>
);

// Card 4: Rainbow Bubble Pop (Pastel 7-color Rainbow Bubbles with Heart, Star, Crown, Butterfly)
const RainbowBubblesCardIllustration: React.FC = () => (
  <svg viewBox="0 0 280 230" className="w-full h-full">
    {/* Big Center Pink-Lavender Rainbow Bubble with Golden Crown */}
    <g className="animate-gentle-float">
      <circle cx="144" cy="108" r="56" fill="#FCE2F0" fillOpacity="0.78" stroke="#F49EC0" strokeWidth="5" />
      <path d="M114 78 C122 66 138 62 150 64" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
      <circle cx="106" cy="92" r="4.5" fill="#FFFFFF" />
      {/* Cute Crown Inside */}
      <path
        d="M122 122 L118 96 L133 108 L144 90 L155 108 L170 96 L166 122 Z"
        fill="#FFE282"
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <circle cx="144" cy="112" r="4" fill="#FF8FB5" />
    </g>

    {/* Left Sky-Blue Bubble with Heart */}
    <g>
      <circle cx="64" cy="154" r="38" fill="#DCF0FC" fillOpacity="0.8" stroke="#92CEF2" strokeWidth="4.5" />
      <path d="M44 136 C48 128 58 124 66 126" fill="none" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" />
      <path
        d="M64 170 C64 170 46 158 46 147 C46 140 52 136 58 140 C61 142 63 144 64 146 C65 144 67 142 70 140 C76 136 82 140 82 147 C82 158 64 170 64 170 Z"
        fill="#FF9AB8"
        stroke={INK}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
    </g>

    {/* Top-Right Lavender Bubble with Butterfly */}
    <g>
      <circle cx="222" cy="76" r="35" fill="#EAE0FC" fillOpacity="0.84" stroke="#C5A9F4" strokeWidth="4.5" />
      <path d="M206 58 C210 52 218 50 225 51" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
      {/* Mini Pastel Butterfly */}
      <ellipse cx="212" cy="72" rx="10" ry="8" transform="rotate(-18 212 72)" fill="#FFA8C6" stroke={INK} strokeWidth="3" />
      <ellipse cx="232" cy="72" rx="10" ry="8" transform="rotate(18 232 72)" fill="#FFA8C6" stroke={INK} strokeWidth="3" />
      <ellipse cx="214" cy="84" rx="7.5" ry="6" transform="rotate(15 214 84)" fill="#FFE282" stroke={INK} strokeWidth="3" />
      <ellipse cx="230" cy="84" rx="7.5" ry="6" transform="rotate(-15 230 84)" fill="#FFE282" stroke={INK} strokeWidth="3" />
      <rect x="220" y="66" width="4" height="22" rx="2" fill={INK} />
    </g>

    {/* Bottom-Right Mint Bubble with Star */}
    <g>
      <circle cx="214" cy="168" r="30" fill="#DDF5E5" fillOpacity="0.84" stroke="#9CDAB0" strokeWidth="4.5" />
      <path d="M200 155 C203 150 210 148 216 149" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
      <path
        d="M214 154 L218 163 L228 164 L220 170 L222 180 L214 175 L206 180 L208 170 L200 164 L210 163 Z"
        fill="#FFE282"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </g>

    {/* Tiny Twinkle Sparkles */}
    <path d="M72 56 L76 64 L84 66 L76 70 L72 78 L68 70 L60 66 L68 64 Z" fill="#FFE282" />
    <circle cx="96" cy="44" r="5" fill="#FFA8C6" />
  </svg>
);

export const HomePlayroom: React.FC<HomePlayroomProps> = ({
  isUnlocked,
  isMuted,
  hasCompletedEpisode,
  hasInProgressEpisode,
  dailyLimitReached,
  onToggleMute,
  onSelectGame,
  onOpenParents,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollShelf = (direction: 'left' | 'right') => {
    soundEngine.playTap(direction === 'left' ? 3 : 5);
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -340 : 340,
      behavior: 'smooth',
    });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!scrollRef.current) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      scrollRef.current.scrollLeft += e.deltaY;
    }
  };

  const cards: Array<{
    id: Exclude<GameScreen, 'home'>;
    ariaLabel: string;
    bgClass: string;
    topBandColor: string;
    locked: boolean;
    isReplay?: boolean;
    renderArt: () => React.ReactNode;
  }> = [
    {
      id: 'episode',
      ariaLabel: hasInProgressEpisode
        ? 'Resume Today Story'
        : hasCompletedEpisode
        ? 'Replay Today Story'
        : 'Start Today Story',
      bgClass: 'bg-[#FFFDFD]',
      topBandColor: '#F9A8C9', // 몽실
      locked: false,
      isReplay: hasCompletedEpisode && !hasInProgressEpisode,
      renderArt: () => <EpisodeStoryCardIllustration />,
    },
    {
      id: 'stickers',
      ariaLabel: 'Rainbow Castle Village',
      bgClass: 'bg-[#FFFDFD]',
      topBandColor: '#7FD8C3', // 무지
      locked: false,
      renderArt: () => <CastleStickersCardIllustration isUnlocked={true} />,
    },
    {
      id: 'coloring',
      ariaLabel: 'Magic Coloring Book',
      bgClass: 'bg-[#FFFDFD]',
      topBandColor: '#F9A8C9', // 몽실
      locked: false,
      renderArt: () => <ColoringCardIllustration />,
    },
    {
      id: 'puzzle',
      ariaLabel: 'Cloud Fairy and Unicorn Puzzle',
      bgClass: 'bg-[#FFFDFD]',
      topBandColor: '#8CCBF2', // 둥실
      locked: false,
      renderArt: () => <PuzzleCardIllustration />,
    },
    {
      id: 'bubbles',
      ariaLabel: 'Rainbow Bubble Pop',
      bgClass: 'bg-[#FFFDFD]',
      topBandColor: '#7FD8C3', // 무지
      locked: false,
      renderArt: () => <RainbowBubblesCardIllustration />,
    },
  ];

  return (
    <div className="relative w-full h-full bg-rainbow-sky flex flex-col justify-between overflow-hidden">
      {/* Pastel Rainbow Arch, Fluffy Clouds & Gentle Floating Sparkles (Zero Text) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Sweeping Soft Pastel Rainbow Arch across the Playroom Sky */}
        <svg
          viewBox="0 0 1200 520"
          preserveAspectRatio="xMidYMin slice"
          className="absolute inset-x-0 top-0 w-full h-[78%] opacity-65"
        >
          <path d="M80 480 A520 430 0 0 1 1120 480" fill="none" stroke="#FFB8CD" strokeWidth="26" />
          <path d="M106 480 A494 404 0 0 1 1094 480" fill="none" stroke="#FFD1B3" strokeWidth="26" />
          <path d="M132 480 A468 378 0 0 1 1068 480" fill="none" stroke="#FFF0A8" strokeWidth="26" />
          <path d="M158 480 A442 352 0 0 1 1042 480" fill="none" stroke="#C4EED0" strokeWidth="26" />
          <path d="M184 480 A416 326 0 0 1 1016 480" fill="none" stroke="#BBE3FA" strokeWidth="26" />
          <path d="M210 480 A390 300 0 0 1 990 480" fill="none" stroke="#DEC6FA" strokeWidth="26" />
        </svg>

        {/* Fluffy Pastel Clouds */}
        <div className="absolute top-6 left-[8%] w-36 opacity-85 animate-gentle-float">
          <svg viewBox="0 0 160 76" className="w-full h-auto">
            <path
              d="M32 64 C16 64 6 52 10 38 C14 24 28 18 42 22 C52 6 82 4 98 20 C114 14 136 24 138 40 C140 54 128 64 112 64 Z"
              fill="#FFFFFF"
            />
          </svg>
        </div>

        <div
          className="absolute top-12 right-[18%] w-32 opacity-80 animate-gentle-float"
          style={{ animationDelay: '1.6s' }}
        >
          <svg viewBox="0 0 160 76" className="w-full h-auto">
            <path
              d="M32 64 C16 64 6 52 10 38 C14 24 28 18 42 22 C52 6 82 4 98 20 C114 14 136 24 138 40 C140 54 128 64 112 64 Z"
              fill="#FFFFFF"
            />
          </svg>
        </div>

        {/* Gentle Twinkling Sparkles in the Sky */}
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          className="absolute top-14 left-[28%] animate-soft-twinkle"
        >
          <path d="M12 1C13 7.5 16.5 11 23 12C16.5 13 13 16.5 12 23C11 16.5 7.5 13 1 12C7.5 11 11 7.5 12 1Z" fill="#FFE282" />
        </svg>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          className="absolute top-20 right-[34%] animate-soft-twinkle"
          style={{ animationDelay: '1.1s' }}
        >
          <path d="M12 1C13 7.5 16.5 11 23 12C16.5 13 13 16.5 12 23C11 16.5 7.5 13 1 12C7.5 11 11 7.5 12 1Z" fill="#FFA8C6" />
        </svg>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          className="absolute bottom-24 left-[12%] animate-soft-twinkle"
          style={{ animationDelay: '2.2s' }}
        >
          <path d="M12 1C13 7.5 16.5 11 23 12C16.5 13 13 16.5 12 23C11 16.5 7.5 13 1 12C7.5 11 11 7.5 12 1Z" fill="#C9A8F7" />
        </svg>

        {/* Soft Fluffy Cloud Meadow Floor */}
        <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-[#FFF4F8]/90 via-[#FFF9F2]/55 to-transparent" />
      </div>

      {/* Top Corner Controls: Sound Toggle + Subtle Parents Gear (>=72x72px, Zero Text, plum #5B4558) */}
      <header className="relative z-20 flex items-center justify-end gap-3 px-5 pt-4 sm:px-7 sm:pt-5">
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            onToggleMute();
          }}
          aria-label={isMuted ? 'Unmute sounds' : 'Mute sounds'}
          className="w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] hover:bg-white toy-btn-shadow flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-8 h-8" /> : <Volume2 className="w-8 h-8" />}
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.playTap(2);
            onOpenParents(false);
          }}
          aria-label="Parents settings"
          className="w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] hover:bg-white toy-btn-shadow flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
        >
          <Settings className="w-8 h-8" />
        </button>
      </header>

      {/* Main Horizontal Scrollable Playroom Cards */}
      <main className="relative z-10 flex-1 flex items-center w-full min-h-0">
        {/* Scroll Left Arrow (>=72x72px) */}
        <button
          type="button"
          onClick={() => scrollShelf('left')}
          aria-label="Scroll left"
          className="hidden md:flex absolute left-4 z-20 w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] items-center justify-center toy-btn-shadow hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          <ChevronLeft className="w-9 h-9 stroke-[2.75]" />
        </button>

        <div
          ref={scrollRef}
          data-scrollable="true"
          onWheel={handleWheel}
          style={{ touchAction: 'pan-x' }}
          className="w-full h-full flex items-center gap-6 sm:gap-8 overflow-x-auto overscroll-x-contain snap-x snap-mandatory no-scrollbar px-8 sm:px-14 md:px-24 py-4"
        >
          {cards.map((card, index) => (
            <motion.button
              key={card.id}
              type="button"
              aria-label={card.ariaLabel}
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: 0.42,
                delay: index * 0.06,
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -6, scale: 1.015 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                soundEngine.unlock();
                if (card.locked) {
                  soundEngine.playTap(1);
                  onOpenParents(true);
                } else {
                  soundEngine.playTap(index + 3);
                  onSelectGame(card.id);
                }
              }}
              className={`relative snap-center shrink-0 w-[280px] sm:w-[320px] lg:w-[348px] h-[330px] sm:h-[378px] lg:h-[404px] rounded-[38px] border-[3px] border-[#5B4558] ${card.bgClass} toy-card-shadow flex flex-col items-center justify-between overflow-hidden pb-5 cursor-pointer focus-visible:outline-4 focus-visible:outline-[#FFB52E]`}
            >
              {/* 상단 캐릭터 고유색 띠 28px (몽실 #F9A8C9 / 무지 #7FD8C3 / 둥실 #8CCBF2) */}
              <div
                data-card-top-band={card.topBandColor}
                style={{ backgroundColor: card.topBandColor }}
                className="w-full h-[28px] shrink-0 border-b-[3px] border-[#5B4558]"
              />

              {/* Cute Padlock Badge if Locked */}
              {card.locked && (
                <div className="absolute top-10 right-4 z-10 w-[72px] h-[72px] rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center">
                  <Lock className="w-8 h-8 text-[#5B4558] stroke-[2.5]" />
                </div>
              )}

              {/* Storybook Zero-Text Illustration */}
              <div className="w-full flex-1 flex items-center justify-center px-5 pt-2 pb-1 min-h-0">
                {card.renderArt()}
              </div>

              {/* 통일 재생 버튼 96px (accent #FFB52E + 아이콘 #5B4558, 색 위 흰 아이콘 금지) */}
              <div className="mt-1 flex items-center justify-center">
                <div
                  data-play-button="accent"
                  className="w-[96px] h-[96px] rounded-full bg-[#FFB52E] border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center text-[#5B4558]"
                >
                  {card.locked ? (
                    <Lock className="w-10 h-10 stroke-[2.6]" />
                  ) : card.isReplay ? (
                    <RotateCcw className="w-10 h-10 stroke-[2.6]" />
                  ) : (
                    <Play className="w-11 h-11 fill-current ml-1" />
                  )}
                </div>
              </div>
            </motion.button>
          ))}
        </div>

        {/* Scroll Right Arrow (>=72x72px) */}
        <button
          type="button"
          onClick={() => scrollShelf('right')}
          aria-label="Scroll right"
          className="hidden md:flex absolute right-4 z-20 w-[72px] h-[72px] rounded-full bg-white/95 border-[3px] border-[#5B4558] text-[#5B4558] items-center justify-center toy-btn-shadow hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        >
          <ChevronRight className="w-9 h-9 stroke-[2.75]" />
        </button>
      </main>

      {/* Quiet Pastel Rainbow Bead Dots Indicator */}
      <footer className="relative z-10 pb-5 pt-1 flex items-center justify-center gap-3" aria-hidden="true">
        {['#FF9BB8', '#D5B8FA', '#FFE282', '#96D6F5'].map((color, i) => (
          <div
            key={i}
            className="w-3.5 h-3.5 rounded-full border-2 border-white/80"
            style={{ backgroundColor: color }}
          />
        ))}
      </footer>
    </div>
  );
};
