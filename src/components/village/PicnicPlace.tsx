// 꽃밭 소풍 v1: 도착 → 시범(첫 방문: 나무 톡 → 과일 쏙) → 자유(나무 흔들어 과일 따기, 과일 탭 → 바구니) → 색 부탁(같은 색 2개) → 다 같이 냠냠 → 마을로
// 원칙: 다른 색 과일도 바구니에 그대로 들어감(거절 없음). 숫자·글자·실패 없음, 부탁은 그림(색 과일 빈자리)으로만.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Castle, Home } from 'lucide-react';
import bgPicnic from '../../assets/backgrounds/bg_picnic_mid.webp';
import { MongsilArt, MujiArt, DungsilArt } from '../../ep02/art/Ep02Characters';
import { FingerGuideHint } from '../FingerGuideHint';
import { ReplayVoiceButton } from './ReplayVoiceButton';
import { LumaCharacter } from './LumaCharacter';
import { useLumaEcho } from '../../engine/useLumaEcho';
import { soundEngine } from '../../utils/soundEngine';
import { narrationManager } from '../../engine/narrationManager';
import { playLog } from '../../engine/playLog';
import {
  FRUITS,
  FRUIT_COLORS,
  FruitColor,
  PICNIC_LINES,
  REQUEST_LINE,
  pickTargetColor,
  readPicnicProgress,
  writePicnicProgress,
} from '../../content/village/picnic';

const INK = '#5B4558';
const NEED = 2;
const MAX_GROUND = 5;
const IDLE_HINT_MS = 6000;
const IDLE_HELP_MS = 12000;
const GROUND_SPOTS = [
  { x: 12, y: 76 }, { x: 22, y: 80 }, { x: 32, y: 75 }, { x: 17, y: 86 }, { x: 28, y: 87 },
];

type Phase = 'arrive' | 'demo' | 'play' | 'done';
interface Fruit { key: number; color: FruitColor; spot: number }

const FruitArt: React.FC<{ color: FruitColor; className?: string }> = ({ color, className }) => (
  <svg viewBox="0 0 40 40" className={className}>
    <ellipse cx="20" cy="37" rx="11" ry="2.5" fill={INK} opacity="0.12" />
    <circle cx="20" cy="22" r="13" fill={FRUITS[color].fill} stroke={INK} strokeWidth="3" />
    <path d="M20 9 Q21 4 25 3" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    <path d="M21 8 Q28 4 31 9 Q25 12 21 8 Z" fill="#7FD8A8" stroke={INK} strokeWidth="2" />
    <circle cx="15" cy="17" r="3.5" fill="#FFFFFF" opacity="0.6" />
  </svg>
);

interface PicnicPlaceProps {
  onGoHome: () => void;
}

export const PicnicPlace: React.FC<PicnicPlaceProps> = ({ onGoHome }) => {
  const progressRef = useRef(readPicnicProgress());
  const [target] = useState<FruitColor>(() => pickTargetColor(progressRef.current.completedCount));
  const [phase, setPhase] = useState<Phase>('arrive');
  const [ground, setGround] = useState<Fruit[]>([]);
  const [basket, setBasket] = useState<Fruit[]>([]);
  const [matched, setMatched] = useState(0);
  const [treeShake, setTreeShake] = useState(0);
  const [requestShown, setRequestShown] = useState(false);
  const [replayShake, setReplayShake] = useState(0);
  const {
    mood: lumaMood,
    celebrateKey: lumaCelebrateKey,
    triggerEcho: triggerLumaEcho,
    triggerThankYou: triggerLumaThankYou,
  } = useLumaEcho();
  const [hint, setHint] = useState<'tree' | 'fruit' | null>(null);
  const [demoHand, setDemoHand] = useState<{ left: string; top: string } | null>(null);
  const [cheer, setCheer] = useState(0);

  const keyRef = useRef(1);
  const skippedDemoRef = useRef(false);
  const dropCountRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const idleRef = useRef<number[]>([]);
  const phaseRef = useRef<Phase>('arrive');
  const groundRef = useRef<Fruit[]>([]);
  const matchedRef = useRef(0);
  phaseRef.current = phase;
  groundRef.current = ground;
  matchedRef.current = matched;

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    playLog.enter('picnic');
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      idleRef.current.forEach((t) => window.clearTimeout(t));
      narrationManager.stop();
    };
  }, []);

  // ---------- 동작 ----------
  /** 나무를 톡: 과일 하나가 떨어짐. 두 번에 한 번은 부탁 색이 나오게 해서 막히지 않게 */
  const dropFruit = useCallback((force?: FruitColor) => {
    setTreeShake((t) => t + 1);
    soundEngine.playWoodPick();
    const g = groundRef.current;
    if (g.length >= MAX_GROUND) return;
    dropCountRef.current += 1;
    const others = FRUIT_COLORS.filter((c) => c !== target);
    const color: FruitColor =
      force ?? (dropCountRef.current % 2 === 1 ? target : others[Math.floor(Math.random() * others.length)]);
    const used = new Set(g.map((f) => f.spot));
    const spot = GROUND_SPOTS.findIndex((_, i) => !used.has(i));
    const fruit: Fruit = { key: keyRef.current++, color, spot: spot < 0 ? 0 : spot };
    groundRef.current = [...g, fruit];
    setGround(groundRef.current);
    soundEngine.playMarimba(FRUITS[color].note, 0.18, 0.4, 0.25);
  }, [target]);

  const putInBasket = useCallback((key: number, fromHelp = false) => {
    const f = groundRef.current.find((x) => x.key === key);
    if (!f) return;
    groundRef.current = groundRef.current.filter((x) => x.key !== key);
    setGround(groundRef.current);
    setBasket((b) => [...b, f]);
    if (!fromHelp) playLog.tap(`fruit_${f.color}`, 'picnic');
    let echoed = false;
    if (!fromHelp && phaseRef.current === 'play') {
      // 메아리 타이밍(§77 ③): 루마가 먼저 즉시 말하고 몽실 대사가 뒤에 이어짐
      if (f.color === 'red') {
        echoed = triggerLumaEcho('red', { interrupt: true }) || triggerLumaEcho('apple', { interrupt: true });
      } else {
        echoed = triggerLumaEcho('apple', { interrupt: true });
      }
    }
    if (f.color === target && matchedRef.current < NEED) {
      matchedRef.current += 1;
      setMatched(matchedRef.current);
      setCheer((c) => c + 1);
      soundEngine.playHarpGlissando(matchedRef.current + 1);
      if (phaseRef.current === 'play' && matchedRef.current < NEED) {
        if (echoed) {
          narrationManager.enqueue(PICNIC_LINES.match, 300);
        } else {
          narrationManager.speak(PICNIC_LINES.match);
        }
      }
    } else {
      soundEngine.playBubblePop(2);
      if (phaseRef.current === 'play' && Math.random() < 0.4) {
        if (echoed) {
          narrationManager.enqueue(PICNIC_LINES.yum, 300);
        } else {
          narrationManager.speak(PICNIC_LINES.yum);
        }
      }
    }
  }, [target, triggerLumaEcho]);

  // ---------- 도착 → 시범 → 놀이 (진행 대사는 enqueue로 앞 대사 잘림 방지 #78) ----------
  useEffect(() => {
    narrationManager.speak(PICNIC_LINES.arrive);
    later(() => narrationManager.enqueue(PICNIC_LINES.basket, 200), 2800);
    later(() => {
      skippedDemoRef.current = progressRef.current.demoSeen;
      setPhase(progressRef.current.demoSeen ? 'play' : 'demo');
    }, 5200);
  }, [later]);

  useEffect(() => {
    if (phase === 'play') {
      if (skippedDemoRef.current) narrationManager.enqueue(PICNIC_LINES.yourTurn, 200);
      later(() => {
        setRequestShown(true);
        soundEngine.playSparkle();
        narrationManager.enqueue(REQUEST_LINE[target as 'red' | 'yellow' | 'purple'], 250);
      }, 2400);
      return;
    }
    if (phase !== 'demo') return;
    narrationManager.enqueue(PICNIC_LINES.demo, 200);
    setDemoHand({ left: '12%', top: '36%' });
    later(() => dropFruit(target), 900);
    later(() => {
      const f = groundRef.current[0];
      if (f) setDemoHand({ left: `${GROUND_SPOTS[f.spot].x}%`, top: `${GROUND_SPOTS[f.spot].y - 6}%` });
    }, 1600);
    later(() => {
      const f = groundRef.current[0];
      if (f) putInBasket(f.key, true);
      setDemoHand({ left: '56%', top: '62%' });
    }, 2700);
    later(() => {
      setDemoHand(null);
      progressRef.current = { ...progressRef.current, demoSeen: true };
      writePicnicProgress(progressRef.current);
      narrationManager.enqueue(PICNIC_LINES.yourTurn, 200);
      setPhase('play');
    }, 3900);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // 완료 (#81: 완료 대사 → toVillage → luma-thank-you 큐가 모두 끝난 뒤 + 1초 후 귀환, 최대 15초 안전장치)
  const returnCancelRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    return () => {
      returnCancelRef.current?.();
      returnCancelRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (matched < NEED || phase !== 'play') return;
    setPhase('done');
    setHint(null);
    later(() => {
      soundEngine.playCelebration();
      narrationManager.enqueue(PICNIC_LINES.done, 250);
      narrationManager.enqueue(PICNIC_LINES.toVillage, 350);
      triggerLumaThankYou();
      progressRef.current = { ...progressRef.current, completedCount: progressRef.current.completedCount + 1 };
      writePicnicProgress(progressRef.current);
      returnCancelRef.current?.();
      returnCancelRef.current = narrationManager.waitForIdle(onGoHome, 1000, 15000, PICNIC_LINES.done.id);
    }, 500);
  }, [matched, phase, later, onGoHome, triggerLumaThankYou]);

  // 무입력 안내
  const armIdle = useCallback(() => {
    idleRef.current.forEach((t) => window.clearTimeout(t));
    idleRef.current = [];
    setHint(null);
    if (phaseRef.current !== 'play') return;
    idleRef.current.push(
      window.setTimeout(() => {
        setHint(groundRef.current.some((f) => f.color === target) ? 'fruit' : 'tree');
      }, IDLE_HINT_MS),
      window.setTimeout(() => {
        // 79번: 부탁 나오기 전에도 12초 무입력 시 몽실이 나무/바구니를 같이 눌러 다음 단계로
        narrationManager.enqueue(PICNIC_LINES.together, 200);
        if (!requestShown) {
          const anyFruit = groundRef.current[0];
          if (anyFruit) putInBasket(anyFruit.key, true);
          else dropFruit(target);
        } else {
          const m = groundRef.current.find((f) => f.color === target);
          if (m) putInBasket(m.key, true);
          else dropFruit(target);
        }
        armIdleRef.current();
      }, IDLE_HELP_MS),
    );
  }, [target, requestShown, putInBasket, dropFruit]);
  const armIdleRef = useRef(armIdle);
  armIdleRef.current = armIdle;
  useEffect(() => {
    armIdle();
  }, [phase, requestShown, armIdle]);

  const interactive = phase === 'play';
  const firstTargetOnGround = ground.find((f) => f.color === target)?.key;

  return (
    <div
      data-picnic-place
      className="relative w-full h-full overflow-hidden bg-[#F3FBEA] touch-none select-none"
      onPointerDownCapture={() => {
        soundEngine.unlock();
        if (phaseRef.current === 'play') armIdleRef.current();
      }}
    >
      <img src={bgPicnic} alt="" className="pointer-events-none absolute inset-0 w-full h-full object-cover" />

      {/* 돗자리 */}
      <svg viewBox="0 0 1000 750" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full">
        <defs>
          <pattern id="picnic-check" width="60" height="60" patternUnits="userSpaceOnUse">
            <rect width="60" height="60" fill="#FFFFFF" />
            <rect width="30" height="30" fill="#FFB8C8" />
            <rect x="30" y="30" width="30" height="30" fill="#FFB8C8" />
          </pattern>
        </defs>
        <path d="M420 560 L940 540 L980 700 L380 720 Z" fill="url(#picnic-check)" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      </svg>

      {/* 과일나무: 배경 그림(bg_picnic_mid) 왼쪽 나무 위 투명 버튼. 톡 하면 잎·반짝이가 흩날림 */}
      <button
        type="button"
        data-picnic-tree
        aria-label="과일나무"
        disabled={!interactive}
        onClick={() => { dropFruit(); playLog.tap('tree', 'picnic'); }}
        className="absolute z-10 left-0 top-[20%] w-[26%] h-[54%] bg-transparent"
      >
        {hint === 'tree' && (
          <motion.div
            className="pointer-events-none absolute inset-[8%] rounded-[45%] bg-[#FFF6C8]/40 blur-md"
            animate={{ opacity: [0.3, 0.9, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          />
        )}
        <AnimatePresence>
          {treeShake > 0 && (
            <motion.div key={`burst-${treeShake}`} className="pointer-events-none absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.9, delay: 0.3 }}>
              {[[30, 30], [55, 20], [70, 40], [40, 50], [62, 58]].map(([x, y], i) => (
                <motion.span
                  key={i}
                  className="absolute block w-4 h-3 rounded-full"
                  style={{ left: `${x}%`, top: `${y}%`, background: i % 2 ? '#B8E6B0' : '#FFF3A8' }}
                  initial={{ y: 0, x: 0, rotate: 0, scale: 0.6 }}
                  animate={{ y: 50 + i * 8, x: (i - 2) * 14, rotate: 120 + i * 40, scale: 1 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        {hint === 'tree' && <FingerGuideHint visible className="absolute top-[30%] right-[18%]" />}
      </button>

      {/* 떨어진 과일 (탭하면 바구니로) */}
      <AnimatePresence>
        {ground.map((f) => (
          <motion.button
            key={f.key}
            type="button"
            data-picnic-fruit={f.color}
            aria-label="과일"
            disabled={phase === 'arrive' || phase === 'done'}
            initial={{ y: -220, opacity: 0, rotate: -40 }}
            animate={hint === 'fruit' && f.key === firstTargetOnGround ? { y: [0, -14, 0], opacity: 1, rotate: 0 } : { y: [ -30, 0, -8, 0], opacity: 1, rotate: 0 }}
            exit={{ x: 380, y: -60, scale: 0.5, opacity: 0, transition: { duration: 0.45 } }}
            transition={hint === 'fruit' && f.key === firstTargetOnGround ? { duration: 0.8, repeat: Infinity } : { duration: 0.6 }}
            whileTap={{ scale: 0.88 }}
            onClick={() => putInBasket(f.key)}
            className="absolute z-20 w-[96px] h-[96px] -ml-[48px] -mt-[48px] bg-transparent"
            style={{ left: `${GROUND_SPOTS[f.spot].x}%`, top: `${GROUND_SPOTS[f.spot].y}%` }}
          >
            <FruitArt color={f.color} className="w-full h-full" />
            {hint === 'fruit' && f.key === firstTargetOnGround && <FingerGuideHint visible className="absolute -top-4 -right-4" />}
          </motion.button>
        ))}
      </AnimatePresence>

      {/* 바구니 */}
      <div data-picnic-basket={basket.length} className="pointer-events-none absolute z-10 left-[48%] top-[64%] w-[15%] aspect-[160/120]">
        <motion.div key={`basket-${basket.length}`} animate={basket.length > 0 ? { scaleY: [1, 0.9, 1.04, 1] } : undefined} transition={{ duration: 0.35 }} className="w-full h-full" style={{ transformOrigin: '50% 100%' }}>
          <svg viewBox="0 0 160 120" className="w-full h-full overflow-visible">
            <path d="M30 50 Q80 -10 130 50" fill="none" stroke="#C99B73" strokeWidth="9" strokeLinecap="round" />
            {basket.slice(-7).map((f, i) => (
              <g key={f.key} transform={`translate(${22 + (i % 4) * 28} ${i < 4 ? 30 : 14}) scale(0.9)`}>
                <circle cx="20" cy="22" r="13" fill={FRUITS[f.color].fill} stroke={INK} strokeWidth="3" />
                <circle cx="15" cy="17" r="3.5" fill="#FFFFFF" opacity="0.6" />
              </g>
            ))}
            <path d="M14 54 H146 L132 112 Q80 122 28 112 Z" fill="#E8B98A" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M24 74 H136 M30 94 H130" stroke="#C99B73" strokeWidth="5" />
          </svg>
        </motion.div>
      </div>

      {/* 친구들 (돗자리 위) */}
      <motion.div
        key={`muji-${cheer}`}
        data-picnic-muji
        animate={cheer > 0 || phase === 'done' ? { y: [0, -22, 0] } : { y: [0, -5, 0] }}
        transition={phase === 'done' ? { duration: 0.6, repeat: Infinity } : cheer > 0 ? { duration: 0.5 } : { duration: 2.4, repeat: Infinity }}
        className="pointer-events-none absolute z-10 left-[70%] top-[55%] w-[17%] aspect-[220/200]"
      >
        <MujiArt className="w-full h-full" />
      </motion.div>
      <motion.div
        animate={phase === 'done' ? { y: [0, -18, 0] } : { y: [0, -8, 0] }}
        transition={{ duration: phase === 'done' ? 0.7 : 3, repeat: Infinity }}
        className="pointer-events-none absolute z-10 left-[84%] top-[66%] w-[13%] aspect-[220/200]"
      >
        <DungsilArt className="w-full h-full" />
      </motion.div>
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 2.2, repeat: Infinity }}
        className="pointer-events-none absolute z-10 left-[38%] top-[52%] w-[11%] aspect-square"
      >
        <div className="pointer-events-auto">
          <LumaCharacter
            wordKey="apple"
            placeId="picnic"
            mood={lumaMood}
            celebrateKey={lumaCelebrateKey}
          />
        </div>
        <MongsilArt className="w-full h-full pointer-events-none" />
      </motion.div>

      {/* 무지의 색 부탁: 같은 색 과일 빈자리 2개 */}
      <AnimatePresence>
        {requestShown && phase !== 'done' && (
          <motion.div
            key={`picnic-thought-${replayShake}`}
            initial={{ scale: replayShake > 0 ? 1 : 0, opacity: replayShake > 0 ? 1 : 0 }}
            animate={
              replayShake > 0
                ? { scale: [1, 1.14, 0.96, 1.06, 1], rotate: [0, -7, 7, -4, 0], opacity: 1 }
                : { scale: 1, opacity: 1 }
            }
            transition={{ duration: replayShake > 0 ? 0.55 : 0.3 }}
            exit={{ scale: 0, opacity: 0 }}
            data-picnic-thought={target}
            className="absolute z-20 left-[60%] top-[26%] origin-bottom-right"
          >
            <div className="relative flex gap-2 rounded-[40px] bg-white border-[4px] border-[#5B4558] px-4 py-2 toy-card-shadow">
              {Array.from({ length: NEED }).map((_, i) => (
                <motion.div
                  key={i}
                  data-picnic-slot={i < matched ? 'filled' : 'empty'}
                  animate={i < matched ? { scale: [1.3, 1] } : { scale: [1, 1.06, 1] }}
                  transition={i < matched ? { duration: 0.3 } : { duration: 1.4, repeat: Infinity }}
                  className="w-[64px] h-[64px]"
                  style={{ opacity: i < matched ? 1 : 0.4 }}
                >
                  <FruitArt color={target} className="w-full h-full" />
                </motion.div>
              ))}
            </div>
            <div className="absolute -bottom-5 right-[30%] w-5 h-5 rounded-full bg-white border-[3px] border-[#5B4558]" />
            <div className="absolute -bottom-9 right-[24%] w-3 h-3 rounded-full bg-white border-[3px] border-[#5B4558]" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 끝: 하트 */}
      {phase === 'done' && (
        <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} className="pointer-events-none absolute z-30 left-[66%] top-[34%] w-20 h-20">
          <svg viewBox="0 0 40 36" className="w-full h-full"><path d="M20 34 C4 22 2 10 10 5 C15 2 19 6 20 9 C21 6 25 2 30 5 C38 10 36 22 20 34 Z" fill="#FF7FA8" stroke={INK} strokeWidth="2.5" /></svg>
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
        {phase === 'done' && (
          <motion.button
            type="button"
            data-picnic-to-village
            aria-label="마을로 가기"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [1, 1.08, 1], opacity: 1 }}
            transition={{ scale: { duration: 1.4, repeat: Infinity, delay: 3.5 }, opacity: { delay: 3.5 } }}
            onClick={onGoHome}
            className="absolute z-40 left-1/2 top-[14%] -translate-x-1/2 w-[120px] h-[120px] rounded-full bg-gradient-to-br from-[#FFD6E6] to-[#D7ECFF] border-[5px] border-white toy-card-shadow flex items-center justify-center"
          >
            <Castle className="w-14 h-14 text-[#5B4558]" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
