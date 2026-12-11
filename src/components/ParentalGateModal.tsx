import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Delete, Check, ShieldCheck, Sparkles, Lock } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

import { PLACE_LABELS, playLog } from '../engine/playLog';

const fmtMin = (ms: number) => `${Math.max(0, Math.round(ms / 6000) / 10)}분`;

/** 부모 전용: 가장 최근 세션 요약(총 시간·장소별 시간·이동 횟수·가장 긴 멈춤·마지막 장소) */
const PlayLogSummaryRow: React.FC = () => {
  const [, force] = useState(0);
  const summary = playLog.summarizeLastSession();
  return (
    <div className="text-left" data-play-log-summary="true">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-[#4E3D4F]">최근 놀이 기록</div>
        <button
          type="button"
          onClick={() => {
            playLog.clear();
            force((n) => n + 1);
          }}
          className="shrink-0 h-8 px-3 rounded-full border-2 border-[#E7D8EC] bg-white text-[#826D85] text-xs cursor-pointer"
        >
          기록 지우기
        </button>
      </div>
      {summary ? (
        <div className="mt-1 text-xs text-[#6B506E] leading-relaxed">
          <div>
            총 {fmtMin(summary.totalMs)} · 장소 이동 {summary.transitions}번 · 탭 {summary.tapCount}번 · 가장 긴 멈춤{' '}
            {Math.round(summary.longestIdleMs / 1000)}초
          </div>
          <div>
            {Object.entries(summary.perPlaceMs)
              .filter(([, ms]) => ms > 0)
              .sort((a, b) => b[1] - a[1])
              .map(([p, ms]) => `${PLACE_LABELS[p] ?? p} ${fmtMin(ms)}`)
              .join(' · ')}
          </div>
          <div>
            마지막 장소: {PLACE_LABELS[summary.lastPlace] ?? summary.lastPlace}
            {summary.lastTapObject ? ` (마지막 탭: ${summary.lastTapObject})` : ''}
          </div>
        </div>
      ) : (
        <div className="mt-1 text-xs text-[#826D85]">아직 기록이 없어요. 기록은 이 기기 안에만 저장돼요.</div>
      )}
    </div>
  );
};

interface ParentalGateModalProps {
  isOpen: boolean;
  isUnlocked: boolean;
  dailyLimitEnabled: boolean;
  subtitlesEnabled: boolean;
  onToggleDailyLimit: () => void;
  onToggleSubtitles: () => void;
  onOpenEp02Debug?: () => void;
  onOpenQualityDemo?: () => void;
  /** 47번: 마을 허브 이전의 카드 홈(부모 전용 진입) */
  onOpenOldHome?: () => void;
  onClose: () => void;
  onUnlockAll: () => void;
  onResetLock: () => void;
}

type ModalStage = 'gate' | 'paywall';
type PlanType = 'annual' | 'monthly';

function generateMathProblem(): { a: number; b: number; answer: number } {
  // Generates friendly adult math with a two-digit sum (10..21) so toddlers can't easily guess
  const a = 5 + Math.floor(Math.random() * 8); // 5..12
  const b = 5 + Math.floor(Math.random() * 7); // 5..11
  return { a, b, answer: a + b };
}

export const ParentalGateModal: React.FC<ParentalGateModalProps> = ({
  isOpen,
  isUnlocked,
  dailyLimitEnabled,
  subtitlesEnabled,
  onToggleDailyLimit,
  onToggleSubtitles,
  onOpenEp02Debug,
  onOpenQualityDemo,
  onOpenOldHome,
  onClose,
  onUnlockAll,
  onResetLock,
}) => {
  const [stage, setStage] = useState<ModalStage>('gate');
  const [problem, setProblem] = useState(() => generateMathProblem());
  const [input, setInput] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState<PlanType>('annual');
  const [restoreNotice, setRestoreNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStage('gate');
      setProblem(generateMathProblem());
      setInput('');
      setRestoreNotice(null);
    }
  }, [isOpen]);

  const handleDigit = (digit: string) => {
    soundEngine.playTap(Number(digit) % 6 + 1);
    const next = (input + digit).slice(0, 2);
    setInput(next);

    const expectedLen = String(problem.answer).length;
    if (next.length >= expectedLen) {
      if (Number(next) === problem.answer) {
        soundEngine.playHarpGlissando(2);
        window.setTimeout(() => {
          setStage('paywall');
        }, 160);
      } else {
        soundEngine.playSoftReturn();
        setShakeKey((k) => k + 1);
        window.setTimeout(() => {
          setInput('');
          setProblem(generateMathProblem());
        }, 380);
      }
    }
  };

  const handleBackspace = () => {
    soundEngine.playTap(1);
    setInput((prev) => prev.slice(0, -1));
  };

  const handleStartTrial = () => {
    soundEngine.playCelebration();
    onUnlockAll();
    onClose();
  };

  const handleRestore = () => {
    soundEngine.playHarpGlissando(3);
    onUnlockAll();
    setRestoreNotice('Purchases restored. Rainbow Castle Stickers is now unlocked!');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#3B2A3D]/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            data-scrollable="true"
            style={{ touchAction: 'pan-y' }}
            className="relative w-full max-w-[540px] max-h-[92vh] overflow-y-auto overscroll-y-contain no-scrollbar rounded-[32px] bg-[#FFFDFB] border-[3px] border-[#E9DAE9] shadow-2xl p-5 sm:p-7 text-[#4E3D4F]"
          >
            {/* Close Button (>=64x64px) */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playTap(1);
                onClose();
              }}
              aria-label="Close"
              className="absolute top-4 right-4 w-16 h-16 rounded-full bg-[#F6EEF7] hover:bg-[#EEE1F0] text-[#6B546E] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-6 h-6 stroke-[2.5]" />
            </button>

            {stage === 'gate' ? (
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-2xl bg-[#F6ECF9] text-[#9A74B8] flex items-center justify-center mb-2.5">
                  <ShieldCheck className="w-6 h-6" />
                </div>

                <h2 className="font-display text-2xl sm:text-[26px] font-semibold text-[#4E3D4F]">
                  Parents Only
                </h2>
                <p className="text-sm text-[#826D85] mt-1">
                  Solve this quick sum to open the Grown-Up Corner
                </p>

                {/* Randomized Math Question + Answer Box */}
                <motion.div
                  key={shakeKey}
                  animate={shakeKey > 0 ? { x: [0, -8, 8, -5, 5, 0] } : {}}
                  transition={{ duration: 0.35 }}
                  className="mt-4 mb-4 flex items-center justify-center gap-4 bg-[#FAF4FA] border-2 border-[#EADAEF] rounded-2xl px-7 py-3.5"
                >
                  <span className="font-display text-3xl sm:text-4xl font-semibold tracking-wide text-[#4E3D4F] tabular-nums">
                    {problem.a} + {problem.b} =
                  </span>
                  <div className="w-20 h-14 rounded-xl bg-white border-2 border-[#D7C0E3] flex items-center justify-center font-display text-3xl font-semibold text-[#9C6CC2] tabular-nums">
                    {input || '?'}
                  </div>
                </motion.div>

                {/* Touch-Friendly Numeric Keypad (>=64x64px per key) */}
                <div className="grid grid-cols-3 gap-2.5 w-full max-w-[312px]">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleDigit(digit)}
                      className="h-16 min-w-[64px] rounded-2xl bg-[#FAF4FA] hover:bg-[#F2E6F5] active:scale-95 border border-[#E6D5EB] font-display text-2xl font-semibold text-[#4E3D4F] transition-transform cursor-pointer tabular-nums"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap(1);
                      setInput('');
                    }}
                    className="h-16 min-w-[64px] rounded-2xl bg-[#F8F3F8] hover:bg-[#EFE6F0] active:scale-95 border border-[#E6D5EB] text-sm font-semibold text-[#846F87] transition-transform cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDigit('0')}
                    className="h-16 min-w-[64px] rounded-2xl bg-[#FAF4FA] hover:bg-[#F2E6F5] active:scale-95 border border-[#E6D5EB] font-display text-2xl font-semibold text-[#4E3D4F] transition-transform cursor-pointer tabular-nums"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label="Backspace"
                    className="h-16 min-w-[64px] rounded-2xl bg-[#F8F3F8] hover:bg-[#EFE6F0] active:scale-95 border border-[#E6D5EB] text-[#846F87] flex items-center justify-center transition-transform cursor-pointer"
                  >
                    <Delete className="w-6 h-6" />
                  </button>
                </div>
              </div>
            ) : (
              /* Step 2: Calm Subscription Paywall Mockup */
              <div className="flex flex-col">
                <div className="flex items-center gap-2.5 text-xs font-medium text-[#9A74B8] mb-1">
                  <span>Luma Playroom Plus</span>
                  <span aria-hidden="true">·</span>
                  <span>7-Day Free Trial</span>
                </div>

                <h2 className="font-display text-2xl sm:text-[28px] font-semibold text-[#4E3D4F] leading-tight pr-16">
                  Unlock the Full Cloud Fairy &amp; Unicorn Playroom
                </h2>

                <p className="text-sm text-[#7D6880] mt-2 leading-relaxed">
                  Calm, ad-free creative play designed for ages 3–5. Try free for 7 days and cancel anytime with one tap.
                </p>

                {/* Calm Unboxed Benefits Row */}
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[#6C5670]">
                  <span className="flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-[#7BC291]" />
                    Rainbow Castle Stickers
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-[#7BC291]" />
                    100% Ad-Free
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-[#7BC291]" />
                    Works Offline
                  </span>
                </div>

                {/* Annual vs Monthly Plan Cards */}
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap(5);
                      setSelectedPlan('annual');
                    }}
                    className={`text-left rounded-2xl p-4 border-2 transition-all cursor-pointer ${
                      selectedPlan === 'annual'
                        ? 'bg-[#FDF4FA] border-[#E688B0] shadow-sm'
                        : 'bg-[#FAF7FB] border-[#E8DCEC] hover:border-[#D6C1E0]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-semibold text-[#4E3D4F]">
                        Annual Plan
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedPlan === 'annual'
                            ? 'border-[#E688B0] bg-[#E688B0] text-white'
                            : 'border-[#CBB9D1]'
                        }`}
                      >
                        {selectedPlan === 'annual' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                    </div>
                    <div className="mt-2 font-display text-2xl font-semibold text-[#4E3D4F] tabular-nums">
                      $39.99
                      <span className="text-sm font-normal text-[#856F88]"> / year</span>
                    </div>
                    <div className="mt-1 text-xs text-[#A35E82] font-medium">
                      $3.33/mo · Save 45% · 7 days free
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap(3);
                      setSelectedPlan('monthly');
                    }}
                    className={`text-left rounded-2xl p-4 border-2 transition-all cursor-pointer ${
                      selectedPlan === 'monthly'
                        ? 'bg-[#FDF4FA] border-[#E688B0] shadow-sm'
                        : 'bg-[#FAF7FB] border-[#E8DCEC] hover:border-[#D6C1E0]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-semibold text-[#4E3D4F]">
                        Monthly Plan
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedPlan === 'monthly'
                            ? 'border-[#E688B0] bg-[#E688B0] text-white'
                            : 'border-[#CBB9D1]'
                        }`}
                      >
                        {selectedPlan === 'monthly' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                    </div>
                    <div className="mt-2 font-display text-2xl font-semibold text-[#4E3D4F] tabular-nums">
                      $5.99
                      <span className="text-sm font-normal text-[#856F88]"> / month</span>
                    </div>
                    <div className="mt-1 text-xs text-[#856F88]">
                      Flexible billing · 7 days free
                    </div>
                  </button>
                </div>

                {/* Restore Notice */}
                {restoreNotice && (
                  <div className="mt-4 rounded-xl bg-[#EFF9F2] border border-[#CBEAD4] px-4 py-2.5 text-xs font-medium text-[#3C764D]">
                    {restoreNotice}
                  </div>
                )}

                {/* Primary CTA: Start Free Trial (Demo Unlock) */}
                <button
                  type="button"
                  onClick={handleStartTrial}
                  className="mt-5 w-full h-16 rounded-2xl bg-[#E884AE] hover:bg-[#DE73A0] active:scale-[0.98] text-white font-display text-lg font-semibold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>
                    {isUnlocked
                      ? 'All Activities Unlocked (Return to Playroom)'
                      : 'Start Free Trial (Demo Unlock)'}
                  </span>
                </button>

                {/* 부모 설정: 하루 한 편 제한 토글 & 부모용 자막 토글 */}
                <div className="mt-4 rounded-2xl bg-[#FAF4FA] border border-[#EADAEF] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-left">
                      <div className="text-sm font-semibold text-[#4E3D4F]">
                        하루 한 편 제한
                      </div>
                      <div className="text-xs text-[#826D85]">
                        끄면 테스트용으로 다음 화·다시 보기를 즉시 열 수 있어요
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={dailyLimitEnabled}
                      aria-label="하루 한 편 제한 토글"
                      onClick={() => {
                        soundEngine.playTap(4);
                        onToggleDailyLimit();
                      }}
                      className={`shrink-0 min-w-16 h-10 px-3 rounded-full border-2 font-semibold text-xs transition-colors cursor-pointer ${
                        dailyLimitEnabled
                          ? 'bg-[#E884AE] border-[#D66F9B] text-white'
                          : 'bg-white border-[#D7C0E3] text-[#7D6582]'
                      }`}
                    >
                      {dailyLimitEnabled ? '켜짐' : '꺼짐'}
                    </button>
                  </div>

                  <div className="h-[1px] bg-[#EADAEF]" />

                  <div className="flex items-center justify-between gap-3">
                    <div className="text-left">
                      <div className="text-sm font-semibold text-[#4E3D4F]">
                        부모용 하단 자막
                      </div>
                      <div className="text-xs text-[#826D85]">
                        이야기 재생 중 화면 아래에 작은 안내 자막 표시
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={subtitlesEnabled}
                      aria-label="부모용 자막 토글"
                      onClick={() => {
                        soundEngine.playTap(5);
                        onToggleSubtitles();
                      }}
                      className={`shrink-0 min-w-16 h-10 px-3 rounded-full border-2 font-semibold text-xs transition-colors cursor-pointer ${
                        subtitlesEnabled
                          ? 'bg-[#A3E0B5] border-[#7EC492] text-[#355A40]'
                          : 'bg-white border-[#D7C0E3] text-[#7D6582]'
                      }`}
                    >
                      {subtitlesEnabled ? '켜짐' : '꺼짐'}
                    </button>
                  </div>

                  {onOpenEp02Debug && (
                    <>
                      <div className="h-[1px] bg-[#EADAEF]" />
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-left">
                          <div className="text-sm font-semibold text-[#4E3D4F]">
                            EP2 개발 디버그 진입
                          </div>
                          <div className="text-xs text-[#826D85]">
                            ep02.json 로더·권한 토글(isUnlocked) 확인용
                          </div>
                        </div>
                        <button
                          type="button"
                          data-open-ep02-debug="true"
                          onClick={() => {
                            soundEngine.playTap(6);
                            onClose();
                            onOpenEp02Debug();
                          }}
                          className="shrink-0 min-w-16 h-10 px-3.5 rounded-full border-2 border-[#5B4558] bg-[#FFE282] text-[#5B4558] font-semibold text-xs cursor-pointer"
                        >
                          열기
                        </button>
                      </div>
                    </>
                  )}

                  {onOpenQualityDemo && (
                    <>
                      <div className="h-[1px] bg-[#EADAEF]" />
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-left">
                          <div className="text-sm font-semibold text-[#4E3D4F]">
                            품질 데모 (18.5)
                          </div>
                          <div className="text-xs text-[#826D85]">
                            바닥 그림자·대기 호흡·반응 키트·조명 오버레이 3종 검증
                          </div>
                        </div>
                        <button
                          type="button"
                          data-open-quality-demo="true"
                          onClick={() => {
                            soundEngine.playTap(6);
                            onClose();
                            onOpenQualityDemo();
                          }}
                          className="shrink-0 min-w-16 h-10 px-3.5 rounded-full border-2 border-[#5B4558] bg-[#FFB52E] text-[#5B4558] font-semibold text-xs cursor-pointer"
                        >
                          열기
                        </button>
                      </div>
                    </>
                  )}

                  {/* 47번: 최근 놀이 기록(기기 안 로그, 부모 화면에서만 숫자 표시) */}
                  <div className="h-[1px] bg-[#EADAEF]" />
                  <PlayLogSummaryRow />

                  {onOpenOldHome && (
                    <>
                      <div className="h-[1px] bg-[#EADAEF]" />
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-left">
                          <div className="text-sm font-semibold text-[#4E3D4F]">이전 홈(카드 메뉴)</div>
                          <div className="text-xs text-[#826D85]">마을 허브 이전의 카드 5장 화면</div>
                        </div>
                        <button
                          type="button"
                          data-open-old-home="true"
                          onClick={() => {
                            soundEngine.playTap(6);
                            onClose();
                            onOpenOldHome();
                          }}
                          className="shrink-0 min-w-16 h-10 px-3.5 rounded-full border-2 border-[#5B4558] bg-white text-[#5B4558] font-semibold text-xs cursor-pointer"
                        >
                          열기
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Secondary Actions: Restore Purchases (+ Optional Demo Lock Reset if already unlocked) */}
                <div className="mt-2 flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={handleRestore}
                    className="min-h-16 px-4 text-sm font-medium text-[#7D6582] hover:text-[#4E3D4F] underline-offset-4 hover:underline flex items-center cursor-pointer"
                  >
                    Restore Purchases
                  </button>

                  {isUnlocked && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playSoftReturn();
                        onResetLock();
                        setRestoreNotice('Demo lock restored for testing.');
                      }}
                      className="min-h-16 px-4 text-xs font-medium text-[#9A849E] hover:text-[#5B4558] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Re-lock Demo</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
