// 무지개 목욕탕 v1: 도착(얼룩덜룩 둥실) → 시범(첫 방문, 문질문질) → 자유(문지르면 거품·오리·샤워) → 순서 부탁(거품 → 물) → 반짝 둥실 → 마을로
// 원칙: 점수·숫자·타이머·실패·글자 없음. 순서를 바꿔도 실패 없음(물을 먼저 뿌리면 둥실이가 웃고 거품만 씻겨 나감).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Castle, Home } from 'lucide-react';
import { MongsilArt, DungsilArt } from '../../ep02/art/Ep02Characters';
import { FingerGuideHint } from '../FingerGuideHint';
import { ReplayVoiceButton } from './ReplayVoiceButton';
import { LumaCharacter } from './LumaCharacter';
import { useLumaEcho } from '../../engine/useLumaEcho';
import { soundEngine } from '../../utils/soundEngine';
import { usePalmRejection } from '../../engine/usePalmRejection';
import { narrationManager } from '../../engine/narrationManager';
import { playLog } from '../../engine/playLog';
import { BATH_LINES, readBathProgress, writeBathProgress } from '../../content/village/bath';

const INK = '#5B4558';
const FOAM_TARGET = 6;
const FOAM_MAX = 14;
const MUD_SPOTS = [
  { x: 34, y: 37, rx: 5, ry: 3 },
  { x: 62, y: 34, rx: 4.5, ry: 3 },
  { x: 50, y: 47, rx: 5.5, ry: 3 },
  { x: 74, y: 44, rx: 4, ry: 2.5 },
  { x: 24, y: 46, rx: 4, ry: 2.5 },
];
const IDLE_HINT_MS = 6000;
const IDLE_HELP_MS = 12000;

type Phase = 'arrive' | 'demo' | 'play' | 'clean';
interface Foam { id: number; x: number; y: number; r: number }

const FoamIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 60 44" className={className}>
    <circle cx="18" cy="26" r="12" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
    <circle cx="36" cy="20" r="14" fill="#F3ECFF" stroke={INK} strokeWidth="3" />
    <circle cx="46" cy="32" r="8" fill="#E9F6FF" stroke={INK} strokeWidth="3" />
    <circle cx="32" cy="15" r="3" fill="#FFFFFF" />
  </svg>
);

const WaterIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 60 44" className={className}>
    {[14, 30, 46].map((x, i) => (
      <path key={x} d={`M${x} ${6 + i * 3} C${x - 9} ${22 + i * 3} ${x - 7} ${34 + i * 2} ${x} ${34 + i * 2} C${x + 7} ${34 + i * 2} ${x + 9} ${22 + i * 3} ${x} ${6 + i * 3} Z`} fill="#96D6F5" stroke={INK} strokeWidth="3" />
    ))}
  </svg>
);

interface BathPlaceProps {
  onGoHome: () => void;
}

export const BathPlace: React.FC<BathPlaceProps> = ({ onGoHome }) => {
  const progressRef = useRef(readBathProgress());
  const [phase, setPhase] = useState<Phase>('arrive');
  const [foam, setFoam] = useState<Foam[]>([]);
  const [mudLeft, setMudLeft] = useState(MUD_SPOTS.length);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [showering, setShowering] = useState(false);
  const [giggle, setGiggle] = useState(0);
  const [duckHop, setDuckHop] = useState(0);
  const [hintTarget, setHintTarget] = useState<'dungsil' | 'shower' | null>(null);
  const [replayShake, setReplayShake] = useState(0);
  const {
    mood: lumaMood,
    celebrateKey: lumaCelebrateKey,
    triggerEcho: triggerLumaEcho,
    triggerThankYou: triggerLumaThankYou,
  } = useLumaEcho();
  const [demoHand, setDemoHand] = useState<{ left: string; top: string } | null>(null);

  const foamIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);
  const idleRef = useRef<number[]>([]);
  const phaseRef = useRef<Phase>('arrive');
  const stepRef = useRef<0 | 1 | 2>(0);
  const foamCountRef = useRef(0);
  const showerEarlySaidRef = useRef(false);
  const rubRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const dungsilBoxRef = useRef<HTMLDivElement>(null);
  phaseRef.current = phase;
  stepRef.current = step;
  foamCountRef.current = foam.length;

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    playLog.enter('bath');
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      idleRef.current.forEach((t) => window.clearTimeout(t));
      narrationManager.stop();
    };
  }, []);

  // ---------- 동작 ----------
  const addFoam = useCallback((x: number, y: number) => {
    if (foamCountRef.current >= FOAM_MAX) {
      soundEngine.playBubblePop(Math.floor(Math.random() * 5));
      return;
    }
    const f: Foam = { id: foamIdRef.current++, x, y, r: 7 + Math.random() * 6 };
    foamCountRef.current += 1;
    setFoam((prev) => [...prev, f]);
    soundEngine.playBubblePop(foamCountRef.current % 6);
    if (foamCountRef.current % 2 === 0) setMudLeft((m) => Math.max(0, m - 1));
    if (stepRef.current === 0 && foamCountRef.current >= FOAM_TARGET) {
      stepRef.current = 1;
      setStep(1);
      soundEngine.playSparkle();
      if (phaseRef.current === 'play') narrationManager.enqueue(BATH_LINES.foamDone, 250);
    }
  }, []);

  const shower = useCallback((fromHelp = false) => {
    if (showering) return;
    setShowering(true);
    soundEngine.playHarpGlissando(4);
    if (!fromHelp) {
      playLog.tap('shower', 'bath');
      if (phaseRef.current === 'play') triggerLumaEcho('splash', { interrupt: true });
    }
    later(() => {
      setShowering(false);
      setFoam([]);
      foamCountRef.current = 0;
      setGiggle((g) => g + 1);
      if (stepRef.current === 1) {
        stepRef.current = 2;
        setStep(2);
        setMudLeft(0);
      } else if (stepRef.current === 0 && !showerEarlySaidRef.current && phaseRef.current === 'play') {
        showerEarlySaidRef.current = true;
        narrationManager.speak(BATH_LINES.showerEarly);
      }
    }, 1500);
  }, [showering, later]);

  const pointToBox = (clientX: number, clientY: number) => {
    const r = dungsilBoxRef.current?.getBoundingClientRect();
    if (!r) return { x: 50, y: 50 };
    return { x: ((clientX - r.left) / r.width) * 100, y: ((clientY - r.top) / r.height) * 100 };
  };

  const palm = usePalmRejection({
    onPalmDemote: () => {
      rubRef.current.active = false;
    },
  });

  const onRubDown = (e: React.PointerEvent) => {
    if (phaseRef.current !== 'play') return;
    if (!palm.handlePointerDown(e)) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // 합성 이벤트 예외 무시
    }
    rubRef.current = { active: true, x: e.clientX, y: e.clientY };
    const p = pointToBox(e.clientX, e.clientY);
    addFoam(p.x, p.y);
    playLog.tap('dungsil_rub', 'bath');
    triggerLumaEcho('bubble');
  };
  const onRubMove = (e: React.PointerEvent) => {
    if (!palm.handlePointerMove(e)) return;
    const r = rubRef.current;
    if (!r.active || phaseRef.current !== 'play') return;
    if (Math.hypot(e.clientX - r.x, e.clientY - r.y) < 28) return;
    rubRef.current = { active: true, x: e.clientX, y: e.clientY };
    const p = pointToBox(e.clientX, e.clientY);
    addFoam(p.x, p.y);
    triggerLumaEcho('bubble');
  };
  const onRubUp = (e: React.PointerEvent) => {
    if (palm.handlePointerEnd(e)) {
      rubRef.current.active = false;
    }
  };

  // ---------- 도착 → 시범 → 놀이 (진행 대사는 enqueue로 앞 대사 잘림 방지 #78) ----------
  useEffect(() => {
    narrationManager.speak(BATH_LINES.arrive);
    later(() => narrationManager.enqueue(BATH_LINES.askWash, 200), 2600);
    later(() => {
      if (progressRef.current.demoSeen) {
        setPhase('play');
        narrationManager.enqueue(BATH_LINES.request, 200);
      } else {
        setPhase('demo');
      }
    }, 4600);
  }, [later]);

  useEffect(() => {
    if (phase !== 'demo') return;
    narrationManager.enqueue(BATH_LINES.demo, 200);
    const pts = [
      { x: 35, y: 38 }, { x: 58, y: 34 }, { x: 45, y: 46 }, { x: 68, y: 42 },
    ];
    pts.forEach((p, i) => {
      later(() => {
        setDemoHand({ left: `${37 + (p.x / 100) * 26}%`, top: `${32 + (p.y / 100) * 31}%` });
      }, 400 + i * 800);
      later(() => addFoam(p.x, p.y), 800 + i * 800);
    });
    later(() => {
      setDemoHand(null);
      progressRef.current = { ...progressRef.current, demoSeen: true };
      writeBathProgress(progressRef.current);
      setPhase('play');
      narrationManager.enqueue(BATH_LINES.yourTurn, 200);
    }, 4200);
  }, [phase, later, addFoam]);

  // 완료 (#81: 완료 대사 → toVillage → luma-thank-you 큐가 모두 끝난 뒤 + 1초 후 귀환, 최대 15초 안전장치)
  const returnCancelRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    return () => {
      returnCancelRef.current?.();
      returnCancelRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (step !== 2 || phase !== 'play') return;
    setPhase('clean');
    setHintTarget(null);
    later(() => {
      soundEngine.playCelebration();
      narrationManager.enqueue(BATH_LINES.clean, 250);
      narrationManager.enqueue(BATH_LINES.toVillage, 350);
      triggerLumaThankYou();
      progressRef.current = { ...progressRef.current, completedCount: progressRef.current.completedCount + 1 };
      writeBathProgress(progressRef.current);
      returnCancelRef.current?.();
      returnCancelRef.current = narrationManager.waitForIdle(onGoHome, 1000, 15000, BATH_LINES.clean.id);
    }, 400);
  }, [step, phase, later, onGoHome, triggerLumaThankYou]);

  // 무입력 안내
  const armIdle = useCallback(() => {
    idleRef.current.forEach((t) => window.clearTimeout(t));
    idleRef.current = [];
    setHintTarget(null);
    if (phaseRef.current !== 'play') return;
    idleRef.current.push(
      window.setTimeout(() => setHintTarget(stepRef.current === 0 ? 'dungsil' : 'shower'), IDLE_HINT_MS),
      window.setTimeout(() => {
        narrationManager.enqueue(BATH_LINES.together, 200);
        if (stepRef.current === 0) {
          [[30, 38], [62, 36], [46, 46]].forEach(([x, y], i) => later(() => addFoam(x, y), i * 350));
        } else {
          shower(true);
        }
        armIdleRef.current();
      }, IDLE_HELP_MS),
    );
  }, [later, addFoam, shower]);
  const armIdleRef = useRef(armIdle);
  armIdleRef.current = armIdle;
  useEffect(() => {
    armIdle();
  }, [phase, step, armIdle]);

  const interactive = phase === 'play';

  return (
    <div
      data-bath-place
      className="relative w-full h-full overflow-hidden bg-[#EAF6FF] touch-none select-none"
      onPointerDownCapture={() => {
        soundEngine.unlock();
        if (phaseRef.current === 'play') armIdleRef.current();
      }}
      onPointerUp={onRubUp}
      onPointerCancel={onRubUp}
      onPointerLeave={onRubUp}
    >
      {/* 목욕탕 배경(코드 그림, 60번 수채화 배경이 오면 교체) */}
      <svg viewBox="0 0 1000 750" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full">
        <defs>
          <pattern id="bath-tile" width="62" height="62" patternUnits="userSpaceOnUse">
            <rect width="62" height="62" fill="#EAF6FF" />
            <rect x="3" y="3" width="56" height="56" rx="10" fill="#F6FBFF" stroke="#CFE7F7" strokeWidth="3" />
          </pattern>
          <pattern id="bath-floor" width="80" height="80" patternUnits="userSpaceOnUse">
            <rect width="80" height="80" fill="#FFE9F1" />
            <rect x="0" y="0" width="40" height="40" fill="#FFF5F8" />
            <rect x="40" y="40" width="40" height="40" fill="#FFF5F8" />
          </pattern>
        </defs>
        <rect width="1000" height="500" fill="url(#bath-tile)" />
        <rect y="500" width="1000" height="250" fill="url(#bath-floor)" />
        <path d="M0 500 H1000" stroke={INK} strokeWidth="4" opacity="0.4" />
        {/* 둥근 창 + 무지개 */}
        <circle cx="770" cy="170" r="100" fill="#D7ECFF" stroke={INK} strokeWidth="6" />
        <path d="M690 210 A80 80 0 0 1 850 210" fill="none" stroke="#FF9BB8" strokeWidth="12" />
        <path d="M706 210 A64 64 0 0 1 834 210" fill="none" stroke="#FFE282" strokeWidth="12" />
        <path d="M722 210 A48 48 0 0 1 818 210" fill="none" stroke="#96D6F5" strokeWidth="12" />
        {/* 수건 선반 */}
        <rect x="860" y="360" width="110" height="14" rx="7" fill="#E8B98A" stroke={INK} strokeWidth="4" />
        <rect x="872" y="318" width="40" height="42" rx="10" fill="#FF9BB8" stroke={INK} strokeWidth="3" />
        <rect x="918" y="312" width="40" height="48" rx="10" fill="#7FD8C3" stroke={INK} strokeWidth="3" />
        {/* 욕조 뒷면 */}
        <path d="M230 440 Q230 410 260 410 H740 Q770 410 770 440 Z" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
      </svg>

      {/* 둥실 (욕조 안, 문지르면 거품) */}
      <motion.div
        ref={dungsilBoxRef}
        data-bath-dungsil
        role="button"
        aria-label="둥실이 문지르기"
        onPointerDown={onRubDown}
        onPointerMove={onRubMove}
        onPointerUp={onRubUp}
        onPointerCancel={onRubUp}
        onLostPointerCapture={onRubUp}
        animate={giggle > 0 ? { rotate: [0, -6, 6, -4, 0], y: [0, -14, 0] } : phase === 'clean' ? { y: [0, -20, 0] } : { y: [0, -6, 0] }}
        transition={giggle > 0 || phase === 'clean' ? { duration: 0.7, repeat: phase === 'clean' ? Infinity : 0 } : { duration: 2.6, repeat: Infinity }}
        key={`dungsil-${giggle}`}
        className={`absolute z-10 left-[37%] top-[32%] w-[26%] aspect-[220/200] ${interactive ? 'cursor-pointer' : ''}`}
      >
        <DungsilArt className="w-full h-full pointer-events-none" />
        {/* 진흙 얼룩 */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full">
          {MUD_SPOTS.map((m, i) => (
            <motion.ellipse
              key={i}
              cx={m.x} cy={m.y} rx={m.rx} ry={m.ry}
              fill="#A98466"
              animate={{ opacity: i < mudLeft ? 0.75 : 0, scale: i < mudLeft ? 1 : 0.4 }}
              transition={{ duration: 0.4 }}
              style={{ transformOrigin: `${m.x}px ${m.y}px` }}
            />
          ))}
        </svg>
        {/* 거품 */}
        <AnimatePresence>
          {foam.map((f) => (
            <motion.span
              key={f.id}
              data-bath-foam
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.6, opacity: 0, transition: { duration: 0.35 } }}
              className="pointer-events-none absolute rounded-full bg-white border-[3px] border-[#C9B8E8]"
              style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.r * 2}%`, aspectRatio: '1', transform: 'translate(-50%,-50%)', boxShadow: 'inset -4px -4px 0 rgba(150,214,245,0.45)' }}
            />
          ))}
        </AnimatePresence>
        {hintTarget === 'dungsil' && <FingerGuideHint visible className="absolute top-1/2 left-1/2" />}
        {phase === 'clean' && (
          <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} className="pointer-events-none absolute -top-[40%] left-[-20%] w-[140%]">
            <svg viewBox="0 0 200 100" className="w-full">
              <path d="M10 100 A90 90 0 0 1 190 100" fill="none" stroke="#FF9BB8" strokeWidth="12" />
              <path d="M24 100 A76 76 0 0 1 176 100" fill="none" stroke="#FFE282" strokeWidth="12" />
              <path d="M38 100 A62 62 0 0 1 162 100" fill="none" stroke="#7FD8C3" strokeWidth="12" />
              <path d="M52 100 A48 48 0 0 1 148 100" fill="none" stroke="#96D6F5" strokeWidth="12" />
            </svg>
          </motion.div>
        )}
      </motion.div>

      {/* 욕조 앞면 + 물 */}
      <svg viewBox="0 0 1000 750" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full z-[11]">
        <path d="M240 450 Q300 430 360 450 T480 450 T600 450 T760 450 V470 H240 Z" fill="#BFE6FA" opacity="0.9" />
        <path d="M220 460 H780 Q790 620 660 650 H340 Q210 620 220 460 Z" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
        <path d="M300 520 Q500 560 700 520" fill="none" stroke="#D7ECFF" strokeWidth="10" strokeLinecap="round" />
        <rect x="320" y="648" width="30" height="40" rx="10" fill="#FFB52E" stroke={INK} strokeWidth="4" />
        <rect x="650" y="648" width="30" height="40" rx="10" fill="#FFB52E" stroke={INK} strokeWidth="4" />
      </svg>

      {/* 샤워기 */}
      <motion.button
        type="button"
        data-bath-shower
        aria-label="샤워기"
        disabled={!interactive}
        whileTap={{ scale: 0.9 }}
        animate={hintTarget === 'shower' ? { rotate: [0, -10, 10, 0] } : { rotate: 0 }}
        transition={{ duration: 0.8, repeat: hintTarget === 'shower' ? Infinity : 0 }}
        onClick={() => shower()}
        className="absolute z-20 left-[21%] top-[6%] w-[120px] h-[120px] rounded-full bg-white/90 border-[4px] border-[#5B4558] flex items-center justify-center toy-card-shadow"
      >
        <svg viewBox="0 0 80 80" className="w-16 h-16">
          <path d="M12 30 Q12 14 30 14 H44" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M40 8 H72 Q74 28 56 34 Q40 28 40 8 Z" fill="#96D6F5" stroke={INK} strokeWidth="4" />
          {[46, 56, 66].map((x) => <circle key={x} cx={x} cy="46" r="4" fill="#96D6F5" />)}
        </svg>
        {hintTarget === 'shower' && <FingerGuideHint visible className="absolute -bottom-4 -right-4" />}
      </motion.button>
      <AnimatePresence>
        {showering && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute z-[12] left-[36%] top-[22%] w-[28%] h-[40%]"
          >
            {Array.from({ length: 14 }).map((_, i) => (
              <motion.span
                key={i}
                className="absolute w-3 h-5 rounded-full bg-[#96D6F5] border-2 border-white"
                style={{ left: `${(i * 7) % 100}%` }}
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: ['0%', '900%'], opacity: [0, 1, 0] }}
                transition={{ duration: 0.7, repeat: 2, delay: (i % 5) * 0.08 }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 오리 */}
      <motion.button
        type="button"
        data-bath-duck
        aria-label="오리"
        disabled={phase === 'arrive' || phase === 'demo'}
        key={`duck-${duckHop}`}
        animate={duckHop > 0 ? { y: [0, -40, 0], rotate: [0, -15, 0] } : { y: [0, -5, 0], rotate: [0, 4, 0] }}
        transition={duckHop > 0 ? { duration: 0.5 } : { duration: 2, repeat: Infinity }}
        onClick={() => {
          setDuckHop((d) => d + 1);
          soundEngine.playBubblePop(5);
          if (duckHop % 3 === 0) narrationManager.speak(BATH_LINES.duck);
          playLog.tap('duck', 'bath');
        }}
        className="absolute z-[13] left-[62%] top-[54%] w-[96px] h-[96px] bg-transparent"
      >
        <svg viewBox="0 0 80 80" className="w-full h-full">
          <ellipse cx="40" cy="74" rx="26" ry="4" fill={INK} opacity="0.12" />
          <path d="M14 50 Q12 70 40 70 Q66 70 68 52 Q60 44 50 48 Q54 26 38 24 Q22 24 26 42 Q18 40 14 50 Z" fill="#FFE07A" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <path d="M24 36 L12 38 L22 44 Z" fill="#FFB52E" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="32" cy="34" r="3.5" fill={INK} />
        </svg>
      </motion.button>

      {/* 몽실 + 머리 위 루마 */}
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 2.2, repeat: Infinity }}
        className="pointer-events-none absolute z-10 left-[81%] top-[56%] w-[13%] aspect-square"
      >
        <div className="pointer-events-auto">
          <LumaCharacter
            wordKey="bubble"
            placeId="bath"
            mood={lumaMood}
            celebrateKey={lumaCelebrateKey}
          />
        </div>
        <MongsilArt className="w-full h-full pointer-events-none" />
      </motion.div>

      {/* 순서 생각풍선: 거품 → 물 (그림만) */}
      {(phase === 'play' || phase === 'demo') && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          data-bath-thought={step}
          className="absolute z-20 left-[52%] top-[6%] flex items-center gap-2 rounded-[40px] bg-white border-[4px] border-[#5B4558] px-4 py-2 toy-card-shadow"
        >
          <motion.div
            key={`bath-foam-step-${step === 0 ? replayShake : 0}`}
            animate={
              step === 0 && replayShake > 0
                ? { scale: [1, 1.24, 0.94, 1.12, 1], rotate: [0, -10, 10, -5, 0] }
                : step === 0
                ? { scale: [1, 1.12, 1] }
                : { scale: 0.85, opacity: 0.55 }
            }
            transition={
              step === 0 && replayShake > 0
                ? { duration: 0.55 }
                : { duration: 1, repeat: step === 0 ? Infinity : 0 }
            }
            className="w-[76px] h-[56px]"
          >
            <FoamIcon className="w-full h-full" />
          </motion.div>
          <svg viewBox="0 0 30 20" className="w-7 h-5"><path d="M4 10 H22 M16 4 L23 10 L16 16" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <motion.div
            key={`bath-water-step-${step === 1 ? replayShake : 0}`}
            animate={
              step === 1 && replayShake > 0
                ? { scale: [1, 1.24, 0.94, 1.12, 1], rotate: [0, -10, 10, -5, 0] }
                : step === 1
                ? { scale: [1, 1.12, 1] }
                : { scale: 1 }
            }
            transition={
              step === 1 && replayShake > 0
                ? { duration: 0.55 }
                : { duration: 1, repeat: step === 1 ? Infinity : 0 }
            }
            className="w-[76px] h-[56px]"
          >
            <WaterIcon className="w-full h-full" />
          </motion.div>
        </motion.div>
      )}

      {/* 시범 손 */}
      <AnimatePresence>
        {demoHand && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, left: demoHand.left, top: demoHand.top }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="pointer-events-none absolute z-40 w-[90px] h-[90px]"
          >
            <FingerGuideHint visible className="w-full h-full" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 마을로(홈) */}
      <motion.button
        type="button"
        aria-label="Home"
        whileTap={{ scale: 0.9 }}
        onClick={() => { soundEngine.playSoftReturn(); onGoHome(); }}
        className="absolute left-5 top-5 z-30 w-[72px] h-[72px] rounded-full bg-white/90 border-[4px] border-[#5B4558] flex items-center justify-center toy-card-shadow"
      >
        <Home className="w-9 h-9 text-[#5B4558]" />
      </motion.button>
      <ReplayVoiceButton onReplay={() => setReplayShake((k) => k + 1)} />

      <AnimatePresence>
        {phase === 'clean' && (
          <motion.button
            type="button"
            data-bath-to-village
            aria-label="마을로 가기"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [1, 1.08, 1], opacity: 1 }}
            transition={{ scale: { duration: 1.4, repeat: Infinity, delay: 3.5 }, opacity: { delay: 3.5 } }}
            onClick={onGoHome}
            className="absolute z-40 right-[6%] top-[12%] w-[120px] h-[120px] rounded-full bg-gradient-to-br from-[#FFD6E6] to-[#D7ECFF] border-[5px] border-white toy-card-shadow flex items-center justify-center"
          >
            <Castle className="w-14 h-14 text-[#5B4558]" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
