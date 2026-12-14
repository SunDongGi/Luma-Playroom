// 루마(노란 아기 별, 영어 전용) 공용 캐릭터 컴포넌트 (#73·#74·#75)
// - src/assets/characters/luma_happy.webp, luma_surprised.webp가 있으면 수채화 이미지를 사용하고,
//   없으면 노란 아기 별 임시 그림(둥근 다섯 꼭지 + 볼 터치)을 표시한다.
// - 늘 몽실 머리 위에 앉아 있으며, 탭하면 빙글 돌며 해당 장면 단어와 'Wow!'를 번갈아 말한다.
// - 글자·숫자·물음표 없음.

import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { LUMA_EXTRA, LUMA_WORDS } from '../../content/village/luma';
import { narrationManager } from '../../engine/narrationManager';
import { playLog } from '../../engine/playLog';
import { soundEngine } from '../../utils/soundEngine';

const LUMA_IMAGES = import.meta.glob<string>('../../assets/characters/luma_*.webp', {
  eager: true,
  import: 'default',
});

function getLumaImageUrl(mood: 'happy' | 'surprised'): string | undefined {
  const suffix = mood === 'surprised' ? 'luma_surprised.webp' : 'luma_happy.webp';
  const entry = Object.entries(LUMA_IMAGES).find(([path]) => path.endsWith(suffix));
  return entry?.[1];
}

const INK = '#5B4558';

/** 70번 수채화 이미지가 아직 없을 때 쓰는 노란 아기 별 임시 그림 */
const LumaFallbackArt: React.FC<{ mood: 'happy' | 'surprised' }> = ({ mood }) => (
  <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible" aria-hidden="true">
    <path
      d="M60 12 C67 12 72 34 78 39 C85 44 106 43 108 50 C110 57 92 70 89 77 C86 85 95 104 89 108 C83 112 67 98 60 98 C53 98 37 112 31 108 C25 104 34 85 31 77 C28 70 10 57 12 50 C14 43 35 44 42 39 C48 34 53 12 60 12 Z"
      fill="#FFE26A"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <ellipse cx="44" cy="68" rx="7" ry="4.5" fill="#FF9BB8" opacity="0.7" />
    <ellipse cx="76" cy="68" rx="7" ry="4.5" fill="#FF9BB8" opacity="0.7" />
    {mood === 'surprised' ? (
      <>
        <circle cx="48" cy="56" r="5" fill={INK} />
        <circle cx="72" cy="56" r="5" fill={INK} />
        <circle cx="46.5" cy="54.2" r="1.8" fill="#FFFFFF" />
        <circle cx="70.5" cy="54.2" r="1.8" fill="#FFFFFF" />
        <circle cx="60" cy="69" r="4.5" fill="#FF8DA8" stroke={INK} strokeWidth="2.5" />
      </>
    ) : (
      <>
        <path d="M43 57 Q48 51 53 57" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
        <path d="M67 57 Q72 51 77 57" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
        <path d="M53 66 Q60 73 67 66" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      </>
    )}
  </svg>
);

export interface LumaCharacterProps {
  /** 기본 표정 (탭·메아리 순간에는 잠깐 surprised→happy로 전환) */
  mood?: 'happy' | 'surprised';
  /** 이 장면에서 루마를 탭했을 때 번갈아 말할 단어 키 (예: 'hello' | 'bread' | 'bubble' | 'apple') */
  wordKey?: keyof typeof LUMA_WORDS;
  /** 플레이 로그 기록용 장소 ID */
  placeId?: string;
  /** 허브 첫 만남: 하늘에서 반짝 떨어져 몽실 머리 위에 쿵 앉는 연출 */
  dropping?: boolean;
  /** 외부에서 메아리 발화 시 통통 튀며 반짝이는 트리거 키 */
  celebrateKey?: number;
  /** 탭 반응 활성화 여부 (기본 true) */
  interactive?: boolean;
  /** 추가 탭 콜백 */
  onTap?: () => void;
  /** 위치·크기 클래스 (기본: 몽실 머리 위 중앙) */
  className?: string;
}

export const LumaCharacter: React.FC<LumaCharacterProps> = ({
  mood = 'happy',
  wordKey = 'hello',
  placeId = 'hub',
  dropping = false,
  celebrateKey = 0,
  interactive = true,
  onTap,
  className = 'absolute -top-[42%] left-1/2 -translate-x-1/2 w-[56%] aspect-square',
}) => {
  const [spinKey, setSpinKey] = useState(0);
  const [tapMood, setTapMood] = useState<'happy' | 'surprised' | null>(null);
  const toggleRef = useRef(0);
  const moodTimerRef = useRef<number | null>(null);

  const effectiveMood: 'happy' | 'surprised' = tapMood ?? mood;
  const imgUrl = getLumaImageUrl(effectiveMood);

  const handleTap = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    if (!interactive) return;

    soundEngine.unlock();
    soundEngine.playSparkle(5);
    playLog.tap('luma', placeId);
    setSpinKey((k) => k + 1);

    // 탭 직후 잠깐 놀란 표정 → 기쁜 표정 복귀
    if (moodTimerRef.current !== null) window.clearTimeout(moodTimerRef.current);
    setTapMood('surprised');
    moodTimerRef.current = window.setTimeout(() => {
      setTapMood(null);
      moodTimerRef.current = null;
    }, 650);

    // 장면 단어와 'Wow!'를 번갈아 재생 (아이의 새 탭 우선: interrupt)
    const step = toggleRef.current;
    toggleRef.current = (step + 1) % 2;
    const word = LUMA_WORDS[wordKey] ?? LUMA_WORDS.hello;
    if (step === 0) {
      narrationManager.speak({ id: word.id, speaker: 'luma', text: word.en });
    } else {
      narrationManager.speak({
        id: LUMA_EXTRA.wow.id,
        speaker: 'luma',
        text: LUMA_EXTRA.wow.en,
      });
    }

    onTap?.();
  };

  const innerContent = (
    <motion.div
      key={`luma-motion-${spinKey}-${celebrateKey}`}
      initial={
        dropping
          ? { y: -260, scale: 0.5, rotate: -180, opacity: 0 }
          : spinKey > 0
          ? { rotate: 0, scale: 1 }
          : false
      }
      animate={
        dropping
          ? { y: [null, 8, -10, 0], scale: [null, 1.15, 0.95, 1], rotate: 0, opacity: 1 }
          : spinKey > 0
          ? { rotate: [0, 360], scale: [1, 1.22, 1], y: [0, -14, 0] }
          : celebrateKey > 0
          ? { y: [0, -16, 0], scale: [1, 1.18, 1], rotate: [0, -10, 10, 0] }
          : { y: [0, -4, 0] }
      }
      transition={
        dropping
          ? { duration: 1.05, ease: [0.22, 1, 0.36, 1] }
          : spinKey > 0 || celebrateKey > 0
          ? { duration: 0.6, ease: 'easeOut' }
          : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
      }
      className="w-full h-full flex items-center justify-center pointer-events-none"
    >
      {imgUrl ? (
        <img
          src={imgUrl}
          alt=""
          draggable={false}
          className="w-full h-full object-contain drop-shadow-[0_3px_4px_rgba(91,69,88,0.22)] select-none"
        />
      ) : (
        <LumaFallbackArt mood={effectiveMood} />
      )}
    </motion.div>
  );

  if (!interactive) {
    return (
      <div
        data-luma="true"
        data-luma-mood={effectiveMood}
        className={`pointer-events-none ${className}`}
      >
        {innerContent}
      </div>
    );
  }

  return (
    <button
      type="button"
      data-luma="true"
      data-luma-mood={effectiveMood}
      aria-label="루마"
      onClick={handleTap}
      className={`${className} min-w-[64px] min-h-[64px] z-[8] bg-transparent border-0 p-0 cursor-pointer touch-manipulation flex items-center justify-center`}
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      {innerContent}
    </button>
  );
};
