// 46번 반응 동사 라이브러리 v1 (회의 #11-2)
// 원칙: 같은 물체도 1·2·3번째 탭마다 다르게 반응한다(반복해도 "알아낼 게 남은" 반응).
// - 동사(verb): 물체가 어떻게 움직이는가 — bounce(튀기) · wobble(흔들기) · openClose(열고 닫기) · colorCycle(색 순환)
// - 재질(material): 어떤 파티클·소리가 나는가 — cloud · flower · water · wood · star · candy
// - 상한은 W1 반응 키트(reactionKit.ts)를 따른다: 파티클 화면 24개, 소리 동시 4개·같은 음 80ms, 반짝임 초당 3회

import { REACTION_KIT, ReactionAudioLimiter } from './reactionKit';
import { soundEngine } from '../utils/soundEngine';

export type ReactionVerb = 'bounce' | 'wobble' | 'openClose' | 'colorCycle';
export type ReactionMaterial = 'cloud' | 'flower' | 'water' | 'wood' | 'star' | 'candy';
/** 1·2·3번째 탭 단계. 3단계 뒤에는 다시 1단계로 돌아온다. */
export type ReactionTier = 1 | 2 | 3;

export const MATERIAL_PARTICLE_COLORS: Record<ReactionMaterial, string[]> = {
  cloud: ['#FFFFFF', '#F3ECFF', '#E6F4FF'],
  flower: ['#FF9BB8', '#FFC2D6', '#FFE282'],
  water: ['#96D6F5', '#C9ECFF', '#7FD8C3'],
  wood: ['#9ED47A', '#C4E7A0', '#FFE282'],
  star: ['#FFE282', '#FFB52E', '#FFF6C9'],
  candy: ['#FF9BB8', '#D5B5F7', '#96D6F5', '#FFE282', '#7FD8C3'],
};

/** 단계별 파티클 개수(3단계가 가장 크게 터짐) */
export const TIER_PARTICLE_COUNT: Record<ReactionTier, number> = { 1: 3, 2: 6, 3: 10 };

/** 스쿼시&스트레치 + 예비동작 + 오버슈트 키프레임(디자인팀 Top1 기법) */
export function verbKeyframes(verb: ReactionVerb, tier: ReactionTier) {
  const k = tier === 1 ? 1 : tier === 2 ? 1.5 : 2;
  switch (verb) {
    case 'bounce':
      return {
        scaleX: [1, 1 + 0.12 * k, 1 - 0.06 * k, 1 + 0.02 * k, 1],
        scaleY: [1, 1 - 0.14 * k, 1 + 0.1 * k, 1 - 0.02 * k, 1],
        y: [0, 2 * k, -14 * k, 0, 0],
        rotate: tier === 3 ? [0, 0, -8, 6, 0] : [0, 0, 0, 0, 0],
      };
    case 'wobble':
      return {
        rotate: [0, -7 * k, 6 * k, -3 * k, 1.5 * k, 0],
        scaleX: [1, 1.03, 1, 1.02, 1, 1],
        scaleY: [1, 0.97, 1, 0.98, 1, 1],
        y: [0, 0, 0, 0, 0, 0],
      };
    case 'openClose':
    case 'colorCycle':
    default:
      return {
        scaleX: [1, 1.08 + 0.04 * k, 0.97, 1],
        scaleY: [1, 0.9, 1.06 + 0.03 * k, 1],
        y: [0, 1, -6 * k, 0],
        rotate: [0, 0, 0, 0],
      };
  }
}

export function verbDurationSec(verb: ReactionVerb, tier: ReactionTier): number {
  const base = verb === 'wobble' ? 0.62 : 0.46;
  return base + (tier - 1) * 0.08;
}

const audioLimiter = new ReactionAudioLimiter();
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

/** 재질 × 단계별 소리. 같은 탭도 단계·재질에 따라 음높이가 달라진다(피치 ±10% 흔들기 포함). */
export function playMaterialSound(material: ReactionMaterial, tier: ReactionTier) {
  const key = `${material}_${tier}`;
  if (!audioLimiter.canPlay(key, 260)) return;
  const jitter = 0.9 + Math.random() * 0.2;
  const note = PENTATONIC[(tier - 1) * 2 + (material.length % 2)] * jitter;
  try {
    switch (material) {
      case 'water':
        soundEngine.playBubblePop(tier + 1);
        break;
      case 'wood':
        soundEngine.playWoodPick();
        if (tier === 3) soundEngine.playMarimba(note, 0.16, 0.4, 0.08);
        break;
      case 'star':
        soundEngine.playSparkle(tier + 2);
        break;
      case 'cloud':
        soundEngine.playMusicBoxNote(note, 0.15, 0.7);
        break;
      case 'flower':
        soundEngine.playMarimba(note, 0.18, 0.45);
        break;
      case 'candy':
      default:
        soundEngine.playTap(tier + 3);
        break;
    }
    if (tier === 3) soundEngine.playSparkle(5);
  } catch {
    // 오디오 미지원·잠금 상태에서도 진행은 막지 않음
  }
}

// --- 화면 전체 파티클 상한(24개) 공유 카운터 ---------------------------------
let activeParticles = 0;
/** 요청한 개수 중 실제로 띄울 수 있는 개수를 예약하고 돌려준다. */
export function reserveParticles(requested: number, lifetimeMs = 900): number {
  const free = Math.max(0, REACTION_KIT.MAX_PARTICLES - activeParticles);
  const granted = Math.min(free, requested);
  if (granted <= 0) return 0;
  activeParticles += granted;
  window.setTimeout(() => {
    activeParticles = Math.max(0, activeParticles - granted);
  }, lifetimeMs);
  return granted;
}

export function nextTier(prev: ReactionTier): ReactionTier {
  return prev === 3 ? 1 : ((prev + 1) as ReactionTier);
}
