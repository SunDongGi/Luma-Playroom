// 에피소드 2 전용 교체 가능 아트 컴포넌트 모음
// - 무지(#7FD8C3 뿔·삼각 갈기), 둥실(#8CCBF2 납작한 구름형)은 임시 실루엣으로 분리해
//   추후 확정 아트 SVG로 이 파일만 교체하면 게임 로직 수정 없이 반영된다.

import React from 'react';

const PLUM = '#5B4558';

/** 몽실 (#F9A8C9 구름 요정) */
export const MongsilArt: React.FC<{ sleeping?: boolean; className?: string }> = ({
  sleeping = false,
  className = 'w-full h-full',
}) => (
  <svg viewBox="0 0 220 200" className={className}>
    <path
      d="M52 90 C30 82 18 96 24 114 C20 128 32 140 50 134 Z"
      fill="#F9A8C9"
      stroke={PLUM}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path
      d="M168 90 C190 82 202 96 196 114 C200 128 188 140 170 134 Z"
      fill="#F9A8C9"
      stroke={PLUM}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path
      d="M64 134 C54 148 58 176 80 180 C94 186 126 186 140 180 C162 176 166 148 156 134 Z"
      fill="#FFF5FA"
      stroke={PLUM}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <circle cx="110" cy="96" r="52" fill="#FFFDFD" stroke={PLUM} strokeWidth="6" />
    <path d="M84 48 A26 26 0 0 1 136 48 Z" fill="#F9A8C9" stroke={PLUM} strokeWidth="5" />
    {sleeping ? (
      <>
        <path d="M84 98 Q92 106 100 98" fill="none" stroke={PLUM} strokeWidth="5" strokeLinecap="round" />
        <path d="M120 98 Q128 106 136 98" fill="none" stroke={PLUM} strokeWidth="5" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx="92" cy="96" r="7" fill={PLUM} />
        <circle cx="128" cy="96" r="7" fill={PLUM} />
        <circle cx="94" cy="93" r="2.5" fill="#FFFFFF" />
        <circle cx="130" cy="93" r="2.5" fill="#FFFFFF" />
      </>
    )}
    <ellipse cx="78" cy="108" rx="7" ry="4.5" fill="#F9A8C9" opacity="0.8" />
    <ellipse cx="142" cy="108" rx="7" ry="4.5" fill="#F9A8C9" opacity="0.8" />
    <path d="M103 110 Q110 118 117 110" fill="none" stroke={PLUM} strokeWidth="4.5" strokeLinecap="round" />
  </svg>
);

/** 무지 임시 실루엣 (#7FD8C3 뿔 + 삼각 갈기 아기 유니콘) */
export const MujiArt: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 220 200" className={className} data-art="muji-silhouette">
    {/* 뿔 */}
    <path d="M110 18 L124 62 L96 62 Z" fill="#FFB52E" stroke={PLUM} strokeWidth="6" strokeLinejoin="round" />
    {/* 삼각 갈기 3조각 */}
    <path d="M62 66 L88 54 L80 86 Z" fill="#7FD8C3" stroke={PLUM} strokeWidth="5.5" strokeLinejoin="round" />
    <path d="M46 96 L76 88 L68 118 Z" fill="#7FD8C3" stroke={PLUM} strokeWidth="5.5" strokeLinejoin="round" />
    <path d="M52 126 L80 120 L74 146 Z" fill="#7FD8C3" stroke={PLUM} strokeWidth="5.5" strokeLinejoin="round" />
    {/* 둥근 몸과 머리 */}
    <rect x="64" y="114" width="96" height="62" rx="28" fill="#E8FAF5" stroke={PLUM} strokeWidth="6" />
    <circle cx="114" cy="92" r="42" fill="#7FD8C3" stroke={PLUM} strokeWidth="6" />
    <circle cx="102" cy="90" r="6" fill={PLUM} />
    <circle cx="130" cy="90" r="6" fill={PLUM} />
    <path d="M110 104 Q116 111 122 104" fill="none" stroke={PLUM} strokeWidth="4.5" strokeLinecap="round" />
  </svg>
);

/** 둥실 임시 실루엣 (#8CCBF2 납작한 구름형) */
export const DungsilArt: React.FC<{ raining?: boolean; className?: string }> = ({
  raining = false,
  className = 'w-full h-full',
}) => (
  <svg viewBox="0 0 240 160" className={className} data-art="dungsil-silhouette">
    <path
      d="M46 106 C24 106 14 90 22 74 C28 60 44 54 60 60 C72 38 106 34 128 50 C148 38 182 44 192 64 C212 64 224 78 220 94 C216 104 204 106 190 106 Z"
      fill="#8CCBF2"
      stroke={PLUM}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <circle cx="98" cy="80" r="6" fill={PLUM} />
    <circle cx="142" cy="80" r="6" fill={PLUM} />
    <path d="M112 90 Q120 97 128 90" fill="none" stroke={PLUM} strokeWidth="4.5" strokeLinecap="round" />
    {raining && (
      <g fill="#8CCBF2" stroke={PLUM} strokeWidth="3.5">
        <path d="M78 122 Q82 134 78 142 Q74 134 78 122 Z" />
        <path d="M120 126 Q124 138 120 146 Q116 138 120 126 Z" />
        <path d="M162 122 Q166 134 162 142 Q158 134 162 122 Z" />
      </g>
    )}
  </svg>
);

/** 반짝 씨앗 */
export const SparkleSeedArt: React.FC<{ sleeping?: boolean; className?: string }> = ({
  sleeping = false,
  className = 'w-full h-full',
}) => (
  <svg viewBox="0 0 120 120" className={className} data-art="sparkle-seed">
    <path
      d="M60 16 C86 38 96 66 86 88 C78 104 42 104 34 88 C24 66 34 38 60 16 Z"
      fill="#FFB52E"
      stroke={PLUM}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    {sleeping ? (
      <>
        <path d="M46 66 Q51 71 56 66" fill="none" stroke={PLUM} strokeWidth="4" strokeLinecap="round" />
        <path d="M64 66 Q69 71 74 66" fill="none" stroke={PLUM} strokeWidth="4" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx="50" cy="64" r="4.5" fill={PLUM} />
        <circle cx="70" cy="64" r="4.5" fill={PLUM} />
        <path d="M55 74 Q60 79 65 74" fill="none" stroke={PLUM} strokeWidth="3.8" strokeLinecap="round" />
      </>
    )}
  </svg>
);

/** 흙 화분 */
export const FlowerPotArt: React.FC<{ hasSeed?: boolean; className?: string }> = ({
  hasSeed = false,
  className = 'w-full h-full',
}) => (
  <svg viewBox="0 0 180 150" className={className} data-art="flower-pot">
    <ellipse cx="90" cy="48" rx="60" ry="16" fill="#A98574" stroke={PLUM} strokeWidth="5" />
    {hasSeed && (
      <path
        d="M90 18 C102 30 106 42 100 50 C96 56 84 56 80 50 C74 42 78 30 90 18 Z"
        fill="#FFB52E"
        stroke={PLUM}
        strokeWidth="4.5"
      />
    )}
    <path d="M36 52 L144 52 L130 132 L50 132 Z" fill="#F7C6A3" stroke={PLUM} strokeWidth="6" strokeLinejoin="round" />
    <rect x="28" y="42" width="124" height="22" rx="10" fill="#FFB399" stroke={PLUM} strokeWidth="6" />
  </svg>
);

/** 미리보기 미니 결말: 씨앗이 몽실 손에서 잠듦 */
export const MongsilHoldingSleepingSeedArt: React.FC<{ className?: string }> = ({
  className = 'w-full h-full',
}) => (
  <div className={`relative flex items-center justify-center ${className}`} data-art="mini-ending-sleep">
    <MongsilArt sleeping={false} className="w-56 h-52" />
    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-20 h-20">
      <SparkleSeedArt sleeping={true} />
    </div>
  </div>
);
