// 18.5 품질 데모 화면 (부모 관문 디버그 메뉴에서만 진입, 기존 게임 화면 미변경)
// - 몽실(1화 ColoringArtworkSvg) + 소품 3개(구름·꽃·반짝 별)에
//   바닥 그림자 · 대기 동작(호흡/깜빡임) · 반응 키트(350ms 탭 튀김·파티클 별/하트/물방울 24개 상한·표정 3종·소리 동시 4·반짝임 3/s) · 조명 오버레이 3종 적용

import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Cloud, Droplets, Flower2, Heart, Star } from 'lucide-react';
import { ColoringArtworkSvg } from '../ColoringTemplates';
import {
  REACTION_KIT,
  ReactionAudioLimiter,
  ReactionExpressionKind,
  ReactionSparkleLimiter,
  clampParticles,
  makeReactionKey,
} from '../../engine/reactionKit';
import { soundEngine } from '../../utils/soundEngine';
import {
  GroundShadow,
  IdleBreathingWrapper,
  LIGHTING_PRESETS,
  LightingOverlay,
  LightingPreset,
} from './QualityBase';

interface DemoParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  kind: 'star' | 'heart' | 'droplet';
  color: string;
}

const MONGSIL_DEFAULT_FILLS = {
  body: '#FFF5FA',
  head: '#FFFDFD',
  earLeft: '#FFD4E4',
  earRight: '#FFD4E4',
  crestOuter: '#F9A8C9',
  crestInner: '#FFE282',
  tail: '#FFD4E4',
};

export const QualityDemoScreen: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const [lighting, setLighting] = useState<LightingPreset>('morning');
  const [expressionIdx, setExpressionIdx] = useState<number>(0);
  const [bouncingId, setBouncingId] = useState<string | null>(null);
  const [particles, setParticles] = useState<DemoParticle[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const particleSeqRef = useRef(1);
  const audioLimiterRef = useRef(new ReactionAudioLimiter());
  const sparkleLimiterRef = useRef(new ReactionSparkleLimiter());

  const activeExpression: ReactionExpressionKind = REACTION_KIT.EXPRESSIONS[expressionIdx];

  const triggerReaction = (subject: string, e: React.MouseEvent | React.PointerEvent) => {
    soundEngine.unlock();
    const sfxKey = makeReactionKey('sfx', subject, 'tap', activeExpression);
    if (audioLimiterRef.current.canPlay(sfxKey)) {
      soundEngine.playTap((expressionIdx + 3) % 7);
    }

    // 탭 튀김 350ms + 표정 3종 순환
    setBouncingId(subject);
    setExpressionIdx((prev) => (prev + 1) % REACTION_KIT.EXPRESSIONS.length);
    window.setTimeout(() => {
      setBouncingId((cur) => (cur === subject ? null : cur));
    }, REACTION_KIT.TAP_BOUNCE_MS);

    // 반짝임 초당 3회 이하 & 파티클(별·하트·물방울) 화면 24개 상한
    if (!sparkleLimiterRef.current.canFlash() || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const kinds: Array<'star' | 'heart' | 'droplet'> = ['star', 'heart', 'droplet'];
    const colors = ['#FFB52E', '#F9A8C9', '#8CCBF2'];

    const batch: DemoParticle[] = Array.from({ length: 6 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 6;
      return {
        id: particleSeqRef.current++,
        x: cx,
        y: cy,
        dx: Math.cos(angle) * (46 + (i % 2) * 18),
        dy: Math.sin(angle) * (46 + (i % 2) * 18) - 12,
        kind: kinds[i % 3],
        color: colors[i % 3],
      };
    });

    setParticles((prev) => clampParticles([...prev, ...batch], REACTION_KIT.MAX_PARTICLES));
    const ids = new Set(batch.map((p) => p.id));
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 760);
  };

  return (
    <div
      data-quality-demo="true"
      data-active-lighting={lighting}
      data-active-expression={activeExpression}
      data-particle-count={particles.length}
      className="relative w-full h-full bg-[#FDF6F9] flex flex-col justify-between overflow-hidden"
    >
      {/* 상단 컨트롤 바: 나가기 + 조명 3종 전환 */}
      <header className="relative z-40 flex items-center justify-between px-6 pt-4 pb-2">
        <button
          type="button"
          onClick={onExit}
          aria-label="나가기"
          className="w-[72px] h-[72px] rounded-full bg-white border-[3px] border-[#5B4558] text-[#5B4558] toy-btn-shadow flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="w-8 h-8" />
        </button>

        <div className="flex items-center gap-2 bg-white/95 p-1.5 rounded-full border-[3px] border-[#5B4558] toy-btn-shadow">
          {(['morning', 'sunset', 'night'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              data-lighting-btn={preset}
              onClick={() => setLighting(preset)}
              className={`min-h-12 px-4 rounded-full border-2 font-bold text-xs cursor-pointer transition-colors ${
                lighting === preset
                  ? 'bg-[#FFB52E] border-[#5B4558] text-[#5B4558]'
                  : 'bg-[#FAF4FA] border-transparent text-[#5B4558]'
              }`}
            >
              {LIGHTING_PRESETS[preset].label}
            </button>
          ))}
        </div>

        <div className="px-4 py-2 rounded-full bg-white border-2 border-[#5B4558] text-xs font-bold text-[#5B4558]">
          표정: {activeExpression} · 파티클: {particles.length}/24
        </div>
      </header>

      {/* 중앙 품질 데모 무대 */}
      <main
        ref={stageRef}
        className="relative flex-1 mx-6 mb-6 rounded-[38px] bg-[#FFFDF8] border-[3px] border-[#5B4558] toy-card-shadow overflow-hidden flex items-center justify-around px-8"
      >
        {/* 조명 오버레이 3종 + 하이라이트 1개 */}
        <LightingOverlay preset={lighting} />

        {/* 파티클 레이어 (별·하트·물방울, 화면 24개 상한) */}
        <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
          <AnimatePresence>
            {particles.map((p) => (
              <motion.div
                key={p.id}
                initial={{ x: p.x, y: p.y, scale: 0.4, opacity: 1 }}
                animate={{ x: p.x + p.dx, y: p.y + p.dy, scale: 1.15, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.72, ease: 'easeOut' }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
              >
                {p.kind === 'star' && <Star className="w-6 h-6" fill={p.color} stroke="#5B4558" strokeWidth={2} />}
                {p.kind === 'heart' && <Heart className="w-6 h-6" fill={p.color} stroke="#5B4558" strokeWidth={2} />}
                {p.kind === 'droplet' && <Droplets className="w-6 h-6" fill={p.color} stroke="#5B4558" strokeWidth={2} />}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* 중앙 몽실 (1화 ColoringArtworkSvg + 바닥 그림자 + 대기 호흡/깜빡임 + 350ms 탭 튀김) */}
        <div className="relative z-20 flex flex-col items-center">
          <IdleBreathingWrapper>
            {({ isBlinking }) => (
              <motion.button
                type="button"
                data-demo-target="mongsil"
                aria-label="몽실 반응 테스트"
                onClick={(e) => triggerReaction('mongsil', e)}
                animate={
                  bouncingId === 'mongsil'
                    ? { scale: [1, 1.12, 0.96, 1], y: [0, -16, 0] }
                    : { scale: 1, y: 0 }
                }
                transition={{ duration: REACTION_KIT.TAP_BOUNCE_MS / 1000 }}
                className="w-64 h-60 cursor-pointer flex items-center justify-center"
              >
                <ColoringArtworkSvg
                  templateId="cloud-fairy-red"
                  fills={MONGSIL_DEFAULT_FILLS}
                  sleeping={isBlinking}
                  animated={false}
                />
              </motion.button>
            )}
          </IdleBreathingWrapper>
          <GroundShadow className="w-44 h-7 -mt-3" />
        </div>

        {/* 소품 3개 (구름·꽃·별) — 각각 바닥 그림자 + 대기 호흡 + 350ms 탭 튀김 적용 */}
        <div className="relative z-20 flex items-end gap-8">
          {[
            { id: 'prop-cloud', bg: '#8CCBF2', Icon: Cloud },
            { id: 'prop-flower', bg: '#F9A8C9', Icon: Flower2 },
            { id: 'prop-star', bg: '#FFB52E', Icon: Star },
          ].map(({ id, bg, Icon }) => (
            <div key={id} className="flex flex-col items-center">
              <IdleBreathingWrapper>
                {() => (
                  <motion.button
                    type="button"
                    data-demo-target={id}
                    aria-label={id}
                    onClick={(e) => triggerReaction(id, e)}
                    animate={
                      bouncingId === id
                        ? { scale: [1, 1.18, 0.94, 1], y: [0, -14, 0] }
                        : { scale: 1, y: 0 }
                    }
                    transition={{ duration: REACTION_KIT.TAP_BOUNCE_MS / 1000 }}
                    style={{ backgroundColor: bg }}
                    className="w-24 h-24 rounded-[28px] border-[3px] border-[#5B4558] toy-btn-shadow flex items-center justify-center text-[#5B4558] cursor-pointer"
                  >
                    <Icon className="w-11 h-11 stroke-[2.4]" />
                  </motion.button>
                )}
              </IdleBreathingWrapper>
              <GroundShadow className="w-20 h-5 mt-2" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};
