// 다시 듣기 공용 버튼 컴포넌트 (#67)
// - 72px 원형, 기본 위치 홈 버튼 오른쪽(left: 108px, top: 20px), 흰 배경 + #5B4558 4px 테두리, 글자 없음.
// - 누르면 narrationManager.replay() + 짧은 탭 소리 + onReplay(장소별 시각 흔들기 강화)를 실행한다.

import React from 'react';
import { motion } from 'motion/react';
import { Volume2 } from 'lucide-react';
import { narrationManager } from '../../engine/narrationManager';
import { soundEngine } from '../../utils/soundEngine';

export interface ReplayVoiceButtonProps {
  /** 장소별로 지금 할 것을 흔들어 시각적으로 강조하는 콜백 */
  onReplay?: () => void;
  /** 위치 오버라이드 (기본값: left-[108px] top-5) */
  positionClassName?: string;
}

export const ReplayVoiceButton: React.FC<ReplayVoiceButtonProps> = ({
  onReplay,
  positionClassName = 'left-[108px] top-5',
}) => {
  const handleClick = () => {
    soundEngine.unlock();
    soundEngine.playTap(4);
    try {
      narrationManager.replay();
    } catch {
      // 마지막 대사가 없거나 재생 불가 환경에서도 오류 없이 무시
    }
    onReplay?.();
  };

  return (
    <motion.button
      type="button"
      data-replay-voice-btn="true"
      aria-label="다시 듣기"
      whileTap={{ scale: 0.9 }}
      onClick={handleClick}
      className={`absolute ${positionClassName} z-30 w-[72px] h-[72px] rounded-full bg-white border-[4px] border-[#5B4558] text-[#5B4558] toy-card-shadow flex items-center justify-center cursor-pointer`}
    >
      <Volume2 className="w-9 h-9 stroke-[2.5]" />
    </motion.button>
  );
};
