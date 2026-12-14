// 48·49번 구름 빵집 v1: 도착 → 시범(Teach-First, 첫 방문만) → 자유 빵 만들기 → 무지 부탁 1개 → 고마워 → 마을로
// 원칙: 점수·숫자·타이머·실패·글자 없음. 부탁은 그림 생각풍선, 모자라면 빈자리 반짝 → 몽실이 같이, 넘치면 둥실이가 기뻐하며 받음.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Castle, Home } from 'lucide-react';
import bgBakeryMid from '../../assets/backgrounds/bg_bakery_mid.webp';
import { MongsilArt, MujiArt, DungsilArt } from '../../ep02/art/Ep02Characters';
import { FingerGuideHint } from '../FingerGuideHint';
import { ReplayVoiceButton } from './ReplayVoiceButton';
import { LumaCharacter } from './LumaCharacter';
import { useLumaEcho } from '../../engine/useLumaEcho';
import { soundEngine } from '../../utils/soundEngine';
import { narrationManager } from '../../engine/narrationManager';
import { playLog } from '../../engine/playLog';
import {
  BAKERY_LINES,
  TOPPINGS,
  ToppingId,
  pickRequestCount,
  readBakeryProgress,
  writeBakeryProgress,
} from '../../content/village/bakery';

const INK = '#5B4558';
const IDLE_HINT_MS = 6000;
const IDLE_HELP_MS = 12000;
const MAX_TRAY = 5;

type Phase = 'arrive' | 'demo' | 'play' | 'thanks';
interface Bread {
  key: number;
  toppings: ToppingId[];
}

const toppingColor = (id: ToppingId) => TOPPINGS.find((t) => t.id === id)?.color ?? '#FF6F91';

/** 토핑 하나 그림 (viewBox 0 0 40 40) */
const ToppingShape: React.FC<{ id: ToppingId }> = ({ id }) => {
  const c = toppingColor(id);
  switch (id) {
    case 'strawberry':
      return (
        <g>
          <path d="M20 34 C8 26 6 14 14 11 C17 10 19 12 20 13 C21 12 23 10 26 11 C34 14 32 26 20 34 Z" fill={c} stroke={INK} strokeWidth="2.5" />
          <path d="M14 11 L20 6 L26 11" fill="#7FD8A8" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="16" cy="19" r="1.4" fill="#FFF6C8" /><circle cx="23" cy="22" r="1.4" fill="#FFF6C8" />
        </g>
      );
    case 'sprinkle':
      return <path d="M20 5 L24 15 L35 16 L26 23 L29 34 L20 28 L11 34 L14 23 L5 16 L16 15 Z" fill={c} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />;
    case 'cream':
      return <path d="M8 30 Q8 20 16 20 Q14 12 22 11 Q30 11 28 20 Q34 21 32 30 Z" fill={c} stroke={INK} strokeWidth="2.5" />;
    case 'banana':
      return <path d="M7 14 Q12 33 33 28 Q20 26 14 12 Z" fill={c} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />;
    default:
      return (
        <g>
          <circle cx="20" cy="21" r="12" fill={c} stroke={INK} strokeWidth="2.5" />
          <circle cx="16" cy="17" r="3" fill="#FFFFFF" opacity="0.55" />
        </g>
      );
  }
};

const TOPPING_SPOTS = [
  { x: 40, y: 34 },
  { x: 70, y: 28 },
  { x: 100, y: 34 },
  { x: 55, y: 50 },
  { x: 85, y: 50 },
];

/** 구운 빵 / 반죽 그림 (viewBox 0 0 140 100) */
const BreadArt: React.FC<{ toppings: ToppingId[]; raw?: boolean; className?: string }> = ({ toppings, raw, className }) => (
  <svg viewBox="0 0 140 100" className={className}>
    <ellipse cx="70" cy="90" rx="56" ry="7" fill={INK} opacity="0.12" />
    <path
      d="M14 78 Q8 46 34 38 Q40 18 64 22 Q80 8 98 24 Q126 26 126 54 Q134 74 122 82 Q70 92 18 84 Z"
      fill={raw ? '#FFF6F0' : '#F6C98B'}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    {!raw && <path d="M34 50 Q50 44 62 52 M78 44 Q92 38 104 48" stroke="#E0A462" strokeWidth="4" fill="none" strokeLinecap="round" />}
    {raw && <path d="M40 56 Q48 52 56 58" stroke="#F3C9D6" strokeWidth="4" fill="none" strokeLinecap="round" />}
    {toppings.slice(-TOPPING_SPOTS.length).map((t, i) => (
      <g key={`${t}-${i}`} transform={`translate(${TOPPING_SPOTS[i].x - 13} ${TOPPING_SPOTS[i].y - 13}) scale(0.65)`}>
        <ToppingShape id={t} />
      </g>
    ))}
  </svg>
);

const PlateArt: React.FC = () => (
  <svg viewBox="0 0 300 60" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
    <ellipse cx="150" cy="34" rx="146" ry="22" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
    <ellipse cx="150" cy="30" rx="112" ry="13" fill="#FFF0F5" />
  </svg>
);

interface BakeryPlaceProps {
  onGoHome: () => void;
}

export const BakeryPlace: React.FC<BakeryPlaceProps> = ({ onGoHome }) => {
  const progressRef = useRef(readBakeryProgress());
  const [phase, setPhase] = useState<Phase>('arrive');
  const [doughToppings, setDoughToppings] = useState<ToppingId[]>([]);
  // 83번 흔적 저장: 이전 방문에서 아이가 만든 최근 빵이 진열대에 그대로 남아 있음
  const [tray, setTray] = useState<Bread[]>(() =>
    progressRef.current.showcaseBreads.slice(-MAX_TRAY).map((b, idx) => ({
      key: idx + 1,
      toppings: b.toppings,
    }))
  );
  const [plate, setPlate] = useState<Bread[]>([]);
  const [baking, setBaking] = useState(false);
  const [doughSquish, setDoughSquish] = useState(0);
  const [requestCount] = useState<1 | 2 | 3>(() => pickRequestCount(progressRef.current.completedCount));
  const [requestShown, setRequestShown] = useState(false);
  const [replayShake, setReplayShake] = useState(0);
  const {
    mood: lumaMood,
    celebrateKey: lumaCelebrateKey,
    triggerEcho: triggerLumaEcho,
    triggerThankYou: triggerLumaThankYou,
  } = useLumaEcho();
  const [hintTarget, setHintTarget] = useState<'topping' | 'oven' | 'tray' | null>(null);
  const [slotGlow, setSlotGlow] = useState(false);
  const [dungsilHappy, setDungsilHappy] = useState(0);
  const [demoHand, setDemoHand] = useState<{ left: string; top: string } | null>(null);
  const [mujiHappy, setMujiHappy] = useState(0);

  const breadKeyRef = useRef(progressRef.current.showcaseBreads.length + 1);
  const timersRef = useRef<number[]>([]);
  const idleTimersRef = useRef<number[]>([]);
  const phaseRef = useRef<Phase>('arrive');
  const stateRef = useRef({ doughToppings, tray, plate, baking });
  stateRef.current = { doughToppings, tray, plate, baking };
  phaseRef.current = phase;

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    playLog.enter('bakery');
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      idleTimersRef.current.forEach((t) => window.clearTimeout(t));
      narrationManager.stop();
    };
  }, []);

  // ---------- 핵심 동작 ----------
  const addTopping = useCallback((id: ToppingId, fromDemo = false) => {
    if (stateRef.current.baking) return;
    const t = TOPPINGS.find((x) => x.id === id)!;
    soundEngine.playMarimba(t.note, 0.2, 0.4);
    setDoughToppings((prev) => [...prev, id].slice(-TOPPING_SPOTS.length));
    setDoughSquish((s) => s + 1);
    if (!fromDemo) playLog.tap(`topping_${id}`, 'bakery');
  }, []);

  const bake = useCallback((fromDemo = false) => {
    if (stateRef.current.baking) return;
    setBaking(true);
    soundEngine.playWoodPick();
    if (!fromDemo) playLog.tap('oven', 'bakery');
    const toppings = stateRef.current.doughToppings;
    later(() => {
      soundEngine.playMusicBoxNote(1046.5, 0.18, 0.6);
      soundEngine.playSparkle();
      const bread: Bread = { key: breadKeyRef.current++, toppings };
      // 진열대가 넘치면 제일 오래된 빵은 둥실이가 냠냠 (버리지 않음)
      if (stateRef.current.tray.length + 1 > MAX_TRAY) setDungsilHappy((h) => h + 1);
      setTray((prev) => [...prev, bread].slice(-MAX_TRAY));
      // 83번 흔적 저장: 아이가 직접 구운 빵을 최근 진열대(localStorage)에 보존
      if (!fromDemo) {
        const nextShowcase = [...progressRef.current.showcaseBreads, { toppings }].slice(-MAX_TRAY);
        progressRef.current = { ...progressRef.current, showcaseBreads: nextShowcase };
        writeBakeryProgress(progressRef.current);
      }
      setDoughToppings([]);
      setBaking(false);
      if (!fromDemo && phaseRef.current === 'play') {
        // 메아리 타이밍(§77 ③): 루마가 먼저 즉시 말하고 몽실 대사가 뒤에 이어짐 (1.5초 이내)
        const echoed = triggerLumaEcho('bread', { interrupt: true });
        if (echoed) {
          narrationManager.enqueue(BAKERY_LINES.baked, 300);
        } else {
          narrationManager.speak(BAKERY_LINES.baked);
        }
      }
    }, 1300);
  }, [later, triggerLumaEcho]);

  const giveBread = useCallback((key: number, fromHelp = false) => {
    const bread = stateRef.current.tray.find((b) => b.key === key);
    if (!bread) return;
    setTray((prev) => prev.filter((b) => b.key !== key));
    if (!fromHelp) playLog.tap('give_bread', 'bakery');
    if (!requestShown || stateRef.current.plate.length >= requestCount) {
      // 부탁 전이거나 접시가 다 찼으면 둥실이가 기뻐하며 받음 (거절 없음)
      setDungsilHappy((h) => h + 1);
      soundEngine.playBubblePop(3);
      if (requestShown) narrationManager.speak(BAKERY_LINES.dungsilEat);
      return;
    }
    setPlate((prev) => [...prev, bread]);
    setSlotGlow(false);
    soundEngine.playHarpGlissando(stateRef.current.plate.length + 1);
    setMujiHappy((h) => h + 1);
    if (!fromHelp && phaseRef.current === 'play') {
      triggerLumaEcho('yummy', { interrupt: true });
    }
  }, [requestCount, requestShown, triggerLumaEcho]);

  // ---------- 도착 → 시범 → 놀이 (진행 대사는 enqueue로 앞 대사 잘림 방지 #78) ----------
  useEffect(() => {
    narrationManager.speak(BAKERY_LINES.arrive);
    later(() => narrationManager.enqueue(BAKERY_LINES.letsBake, 200), 2600);
    later(() => {
      if (progressRef.current.demoSeen) {
        setPhase('play');
        narrationManager.enqueue(BAKERY_LINES.yourTurn, 200);
      } else {
        setPhase('demo');
      }
    }, 4800);
  }, [later]);

  useEffect(() => {
    if (phase !== 'demo') return;
    narrationManager.enqueue(BAKERY_LINES.demo, 200);
    setDemoHand({ left: '50%', top: '14%' });
    later(() => addTopping('strawberry', true), 1100);
    later(() => setDemoHand({ left: '58%', top: '14%' }), 1500);
    later(() => addTopping('sprinkle', true), 2400);
    later(() => setDemoHand({ left: '12%', top: '50%' }), 2900);
    later(() => bake(true), 3800);
    later(() => {
      setDemoHand(null);
      progressRef.current = { ...progressRef.current, demoSeen: true };
      writeBakeryProgress(progressRef.current);
      setPhase('play');
      narrationManager.enqueue(BAKERY_LINES.yourTurn, 200);
    }, 5600);
  }, [phase, later, addTopping, bake]);

  // 첫 빵이 나오면 부탁 등장 (시범으로 만든 빵 포함)
  useEffect(() => {
    if (phase !== 'play' || requestShown) return;
    if (tray.length === 0) return;
    const id = later(() => {
      setRequestShown(true);
      soundEngine.playSparkle();
      narrationManager.enqueue(BAKERY_LINES[`request${requestCount}`], 250);
    }, 1400);
    return () => window.clearTimeout(id);
  }, [phase, tray.length, requestShown, requestCount, later]);

  // 부탁 완료 (#81: 완료 대사 → toVillage → luma-thank-you 큐가 모두 끝난 뒤 + 1초 후 귀환, 최대 15초 안전장치)
  const returnCancelRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    return () => {
      returnCancelRef.current?.();
      returnCancelRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase !== 'play' || plate.length < requestCount) return;
    setPhase('thanks');
    setHintTarget(null);
    later(() => {
      soundEngine.playCelebration();
      narrationManager.enqueue(BAKERY_LINES.thanks, 250);
      narrationManager.enqueue(BAKERY_LINES.toVillage, 350);
      triggerLumaThankYou();
      progressRef.current = { ...progressRef.current, completedCount: progressRef.current.completedCount + 1 };
      writeBakeryProgress(progressRef.current);
      returnCancelRef.current?.();
      returnCancelRef.current = narrationManager.waitForIdle(onGoHome, 1000, 15000, BAKERY_LINES.thanks.id);
    }, 600);
  }, [phase, plate.length, requestCount, later, onGoHome, triggerLumaThankYou]);

  // ---------- 무입력 안내 (6초: 다음 할 곳 반짝 / 12초: 몽실이 같이) ----------
  const armIdle = useCallback(() => {
    idleTimersRef.current.forEach((t) => window.clearTimeout(t));
    idleTimersRef.current = [];
    setHintTarget(null);
    setSlotGlow(false);
    if (phaseRef.current !== 'play') return;
    idleTimersRef.current.push(
      window.setTimeout(() => {
        const s = stateRef.current;
        if (requestShown && s.tray.length > 0) {
          setHintTarget('tray');
          setSlotGlow(true);
          narrationManager.enqueue(BAKERY_LINES.oneMore, 200);
        } else {
          setHintTarget(s.doughToppings.length === 0 ? 'topping' : 'oven');
        }
      }, IDLE_HINT_MS),
      window.setTimeout(() => {
        const s = stateRef.current;
        // 79번: 부탁 나오기 전에도 12초 무입력 시 몽실이 반죽/오븐을 같이 눌러 다음 단계로
        narrationManager.enqueue(BAKERY_LINES.together, 200);
        if (!requestShown) {
          if (s.doughToppings.length === 0) {
            addTopping('strawberry', true);
            setHintTarget('oven');
          } else {
            bake(true);
          }
        } else if (s.tray.length > 0) {
          giveBread(s.tray[0].key, true);
        } else {
          bake(true);
        }
        armIdleRef.current();
      }, IDLE_HELP_MS),
    );
  }, [requestShown, addTopping, giveBread, bake]);
  const armIdleRef = useRef(armIdle);
  armIdleRef.current = armIdle;

  useEffect(() => {
    armIdle();
  }, [phase, requestShown, armIdle]);

  const onAnyPointer = () => {
    soundEngine.unlock();
    if (phaseRef.current === 'play') armIdleRef.current();
  };

  const interactive = phase === 'play';

  return (
    <div
      data-bakery-place
      className="relative w-full h-full overflow-hidden bg-[#FFF6EC] touch-none select-none"
      onPointerDownCapture={onAnyPointer}
    >
      {/* 빵집 안 수채화 배경(56번, Antigravity): 왼쪽 화덕·가운데 창·오른쪽 진열장·앞쪽 작업대 */}
      <img src={bgBakeryMid} alt="" className="pointer-events-none absolute inset-0 w-full h-full object-cover" />

      {/* 마을로(홈) */}
      <motion.button
        type="button"
        aria-label="Home"
        data-bakery-home
        whileTap={{ scale: 0.9 }}
        onClick={() => { soundEngine.playSoftReturn(); onGoHome(); }}
        className="absolute left-5 top-5 z-30 w-[72px] h-[72px] rounded-full bg-white/90 border-[4px] border-[#5B4558] flex items-center justify-center toy-card-shadow"
      >
        <Home className="w-9 h-9 text-[#5B4558]" />
      </motion.button>
      <ReplayVoiceButton onReplay={() => setReplayShake((k) => k + 1)} />

      {/* 토핑 6개 (상단, 하단 가장자리 피함) */}
      <div className="absolute z-20 left-[24%] right-[26%] top-[11%] flex justify-between">
        {TOPPINGS.map((t, i) => (
          <motion.button
            key={t.id}
            type="button"
            data-bakery-topping={t.id}
            aria-label={`토핑 ${t.id}`}
            disabled={!interactive}
            whileTap={{ scale: 0.85 }}
            animate={hintTarget === 'topping' && i === 0 ? { y: [0, -10, 0] } : { y: 0 }}
            transition={hintTarget === 'topping' ? { duration: 0.8, repeat: Infinity } : { duration: 0.2 }}
            onClick={() => addTopping(t.id)}
            className="relative w-[96px] h-[96px] rounded-full bg-white/95 border-[4px] border-[#5B4558] flex items-center justify-center toy-card-shadow disabled:cursor-default"
          >
            <svg viewBox="0 0 40 40" className="w-14 h-14"><ToppingShape id={t.id} /></svg>
            {hintTarget === 'topping' && i === 0 && <FingerGuideHint visible className="absolute -bottom-6 -right-4" />}
          </motion.button>
        ))}
      </div>

      {/* 화덕(배경 그림 위 투명 버튼 + 굽는 동안 불빛) */}
      <motion.button
        type="button"
        data-bakery-oven
        aria-label="오븐"
        disabled={!interactive}
        whileTap={{ scale: 0.96 }}
        animate={hintTarget === 'oven' ? { scale: [1, 1.04, 1] } : { scale: 1 }}
        transition={{ duration: 0.9, repeat: hintTarget === 'oven' ? Infinity : 0 }}
        onClick={() => bake()}
        className="absolute z-10 left-[2%] top-[30%] w-[26%] h-[46%] rounded-[48px] bg-transparent"
      >
        <AnimatePresence>
          {baking && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.5, 0.95, 0.5] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, repeat: Infinity }}
              className="absolute left-[30%] top-[38%] w-[45%] h-[34%] rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(255,214,110,0.95) 0%, rgba(255,150,60,0.5) 55%, rgba(255,150,60,0) 75%)' }}
            />
          )}
        </AnimatePresence>
        {hintTarget === 'oven' && <FingerGuideHint visible className="absolute top-[40%] right-[6%]" />}
      </motion.button>

      {/* 반죽 (작업대 위) */}
      <motion.button
        type="button"
        data-bakery-dough
        aria-label="반죽"
        disabled={!interactive}
        onClick={() => { setDoughSquish((s) => s + 1); soundEngine.playTap(doughSquish % 5); playLog.tap('dough', 'bakery'); }}
        className="absolute z-10 left-[36%] top-[55%] w-[24%] aspect-[140/100] bg-transparent"
      >
        <AnimatePresence mode="popLayout">
          {!baking && (
            <motion.div
              key={`dough-${breadKeyRef.current}`}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: [1, 1.12, 0.94, 1], scaleY: [1, 0.82, 1.08, 1], opacity: 1 }}
              exit={{ x: '-120%', y: '-10%', scale: 0.5, opacity: 0, transition: { duration: 0.5 } }}
              transition={{ duration: 0.45 }}
              className="w-full h-full"
              data-squish={doughSquish}
            >
              <BreadArt toppings={doughToppings} raw className="w-full h-full" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      {/* 진열대 위 구운 빵 (탭하면 무지에게) */}
      <div
        data-bakery-tray-count={tray.length}
        className="absolute z-20 left-[4%] right-[30%] bottom-[3%] flex justify-center gap-3"
      >
        <AnimatePresence>
          {tray.map((b, i) => (
            <motion.button
              key={b.key}
              type="button"
              data-bakery-bread={b.key}
              aria-label="구운 빵"
              disabled={phase === 'demo' || phase === 'arrive'}
              initial={{ x: -260, y: -200, scale: 0.3, opacity: 0 }}
              animate={hintTarget === 'tray' && i === 0 ? { x: 0, y: [0, -12, 0], scale: 1, opacity: 1 } : { x: 0, y: 0, scale: 1, opacity: 1 }}
              exit={{ x: 320, y: -120, scale: 0.6, opacity: 0, transition: { duration: 0.45 } }}
              transition={hintTarget === 'tray' && i === 0 ? { y: { duration: 0.8, repeat: Infinity } } : { type: 'spring', stiffness: 220, damping: 18 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => giveBread(b.key)}
              className="relative w-[112px] h-[96px] bg-transparent"
            >
              <BreadArt toppings={b.toppings} className="w-full h-full" />
              {hintTarget === 'tray' && i === 0 && <FingerGuideHint visible className="absolute -top-4 right-0" />}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      {/* 무지 + 접시 + 생각풍선 */}
      <div className="absolute z-10 right-[3%] top-[34%] w-[24%]" data-bakery-muji>
        <motion.div
          key={`muji-${mujiHappy}`}
          animate={mujiHappy > 0 ? { y: [0, -18, 0], rotate: [0, -4, 4, 0] } : { y: [0, -4, 0] }}
          transition={mujiHappy > 0 ? { duration: 0.6 } : { duration: 2.4, repeat: Infinity }}
          className="w-full aspect-[220/200]"
        >
          <MujiArt className="w-full h-full" />
        </motion.div>
        {/* 접시: 부탁 개수만큼 빈자리 (숫자 없이 그림) */}
        <div className="relative mx-auto -mt-2 w-[110%] -ml-[5%] h-[64px]" data-bakery-plate>
          <PlateArt />
          {requestShown && (
            <div className="absolute inset-0 flex items-center justify-center gap-1">
              {Array.from({ length: requestCount }).map((_, i) => {
                const filled = plate[i];
                return (
                  <motion.div
                    key={i}
                    data-plate-slot={filled ? 'filled' : 'empty'}
                    animate={!filled && slotGlow && i === plate.length ? { scale: [1, 1.18, 1], opacity: [0.6, 1, 0.6] } : { scale: 1, opacity: 1 }}
                    transition={!filled && slotGlow ? { duration: 0.8, repeat: Infinity } : { duration: 0.2 }}
                    className={`w-[58px] h-[44px] rounded-[18px] flex items-center justify-center ${filled ? '' : 'border-[3px] border-dashed border-[#C9A7C7] bg-white/60'}`}
                  >
                    {filled && (
                      <motion.div initial={{ y: -40, scale: 0.5 }} animate={{ y: 0, scale: 1 }} className="w-full h-full">
                        <BreadArt toppings={filled.toppings} className="w-full h-full" />
                      </motion.div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
        {/* 생각풍선: 빵 그림 N개 */}
        <AnimatePresence>
          {requestShown && phase !== 'thanks' && (
            <motion.div
              key={`bakery-thought-${replayShake}`}
              initial={{ scale: replayShake > 0 ? 1 : 0, opacity: replayShake > 0 ? 1 : 0 }}
              animate={
                replayShake > 0
                  ? { scale: [1, 1.14, 0.96, 1.06, 1], rotate: [0, -7, 7, -4, 0], opacity: 1 }
                  : { scale: 1, opacity: 1 }
              }
              transition={{ duration: replayShake > 0 ? 0.55 : 0.3 }}
              exit={{ scale: 0, opacity: 0 }}
              data-bakery-thought={requestCount}
              className="absolute top-[2%] left-[-92%] w-[90%] origin-right"
            >
              <div className="relative rounded-[40px] bg-white border-[4px] border-[#5B4558] px-2 py-2 flex justify-center gap-1 toy-card-shadow">
                {Array.from({ length: requestCount }).map((_, i) => (
                  <div key={i} className="w-[64px] h-[46px]"><BreadArt toppings={['strawberry']} className="w-full h-full" /></div>
                ))}
              </div>
              <div className="absolute top-[60%] -right-6 w-5 h-5 rounded-full bg-white border-[3px] border-[#5B4558]" />
              <div className="absolute top-[85%] -right-10 w-3 h-3 rounded-full bg-white border-[3px] border-[#5B4558]" />
            </motion.div>
          )}
        </AnimatePresence>
        {phase === 'thanks' && (
          <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} className="absolute -top-[18%] left-[30%]">
            <svg viewBox="0 0 40 36" className="w-16 h-16"><path d="M20 34 C4 22 2 10 10 5 C15 2 19 6 20 9 C21 6 25 2 30 5 C38 10 36 22 20 34 Z" fill="#FF7FA8" stroke={INK} strokeWidth="2.5" /></svg>
          </motion.div>
        )}
      </div>

      {/* 둥실 (넘친 빵을 기쁘게 받는 친구) */}
      <motion.div
        key={`dungsil-${dungsilHappy}`}
        data-bakery-dungsil
        animate={dungsilHappy > 0 ? { y: [0, -24, 0], scale: [1, 1.1, 1] } : { y: [0, -8, 0] }}
        transition={dungsilHappy > 0 ? { duration: 0.6 } : { duration: 3, repeat: Infinity }}
        className="pointer-events-none absolute z-10 left-[38%] top-[27%] w-[10%] aspect-[220/200]"
      >
        <DungsilArt className="w-full h-full" />
      </motion.div>

      {/* 몽실 + 머리 위 루마 (작업대 옆) */}
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 2.2, repeat: Infinity }}
        className="pointer-events-none absolute z-10 left-[26%] top-[40%] w-[12%] aspect-square"
      >
        <div className="pointer-events-auto">
          <LumaCharacter
            wordKey="bread"
            placeId="bakery"
            mood={lumaMood}
            celebrateKey={lumaCelebrateKey}
          />
        </div>
        <MongsilArt className="w-full h-full pointer-events-none" />
      </motion.div>

      {/* 시범 손 */}
      <AnimatePresence>
        {demoHand && (
          <motion.div
            data-bakery-demo-hand
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, left: demoHand.left, top: demoHand.top }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="pointer-events-none absolute z-40 w-[90px] h-[90px]"
          >
            <FingerGuideHint visible className="w-full h-full" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 끝: 큰 마을 버튼 */}
      <AnimatePresence>
        {phase === 'thanks' && (
          <motion.button
            type="button"
            data-bakery-to-village
            aria-label="마을로 가기"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [1, 1.08, 1], opacity: 1 }}
            transition={{ scale: { duration: 1.4, repeat: Infinity, delay: 3 }, opacity: { delay: 3 } }}
            onClick={onGoHome}
            className="absolute z-40 left-1/2 top-[44%] -translate-x-1/2 w-[120px] h-[120px] rounded-full bg-gradient-to-br from-[#FFD6E6] to-[#D7ECFF] border-[5px] border-white toy-card-shadow flex items-center justify-center"
          >
            <Castle className="w-14 h-14 text-[#5B4558]" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
