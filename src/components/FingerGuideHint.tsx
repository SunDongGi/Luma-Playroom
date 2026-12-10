// 10초 무입력 시 목표 오브젝트 위에서 깜빡이며 톡톡 가리키는 공용 손가락 가이드

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Pointer } from 'lucide-react';

interface FingerGuideHintProps {
  visible: boolean;
  className?: string;
}

export const FingerGuideHint: React.FC<FingerGuideHintProps> = ({
  visible,
  className = '',
}) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          data-idle-finger-guide="true"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{
            opacity: [0.65, 1, 0.65],
            scale: [0.95, 1.12, 0.95],
            y: [0, -10, 0],
          }}
          exit={{ opacity: 0, scale: 0.7 }}
          transition={{ duration: 1.15, repeat: Infinity, ease: 'easeInOut' }}
          className={`pointer-events-none z-40 flex items-center justify-center ${className}`}
          aria-hidden="true"
        >
          {/* 은은한 파스텔 파동 링 */}
          <span className="absolute w-14 h-14 rounded-full bg-[#FFE282]/55 animate-ping" />
          <div className="relative w-12 h-12 rounded-full bg-white/95 border-[3px] border-[#FF9BB8] shadow-md flex items-center justify-center text-[#5B4558]">
            <Pointer className="w-6 h-6 stroke-[2.5] -rotate-12" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
