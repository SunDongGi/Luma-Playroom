// 1화 에피소드 데이터: '분홍 요정 몽실의 잃어버린 색'
// 규칙: 3단계 색칠 파츠 순서는 반드시 '몸 → 구름 귀 → 장식'으로 유지한다(날개 파츠 사용 금지).

import { EpisodeDefinition } from './types';

export const EPISODE_01: EpisodeDefinition = {
  id: 'ep01',
  episodeNumber: 1,
  title: '1화 · 분홍 요정 몽실의 잃어버린 색',
  fairyColorIndex: 0,
  coloringTemplateId: 'cloud-fairy-red',
  themeColor: '#FF9BB8',
  themeBoostColors: ['#FF9BB8', '#FFB399', '#D5B5F7'],
  isFree: true,
  scripts: {
    intro: {
      enter: {
        id: 'ep01-intro-enter-1',
        speaker: 'narrator',
        text: '어? 무지개 미끄럼에서 쿵! 몽실이 색이 마을로 흩어졌어!',
      },
      enterFollowUp: {
        id: 'ep01-intro-enter-2',
        speaker: 'narrator',
        text: '친구야, 몽실이가 울고 있어. 살살 쓰다듬어 줄래?',
      },
      hint: {
        id: 'ep01-intro-hint',
        speaker: 'fairy',
        text: '친구야, 여기 몽실이를 살살 쓰다듬어 줘!',
      },
      complete: {
        id: 'ep01-intro-complete',
        speaker: 'fairy',
        text: '히끅… 고마워, 친구야! 흩어진 내 분홍빛을 같이 찾아 줘!',
      },
    },
    color_hunt: {
      enter: {
        id: 'ep01-hunt-enter',
        speaker: 'narrator',
        text: '구름 언덕, 꽃밭, 호수에 분홍빛이 숨었어! 친구야, 톡 눌러 찾아 봐!',
      },
      hint: {
        id: 'ep01-hunt-hint',
        speaker: 'fairy',
        text: '반짝이는 구름 언덕, 꽃밭, 호수를 톡 눌러 봐!',
      },
      complete: {
        id: 'ep01-hunt-complete',
        speaker: 'fairy',
        text: '찾았다! 분홍빛이 다 모였어!',
      },
    },
    wake_coloring: {
      enter: {
        id: 'ep01-color-enter',
        speaker: 'narrator',
        text: '이제 친구가 몽실이를 예쁘게 칠해 주면 다시 힘이 날 거야!',
      },
      hint: {
        id: 'ep01-color-hint',
        speaker: 'fairy',
        text: '반짝이는 곳을 예쁘게 칠해 줘, 친구야!',
      },
      complete: {
        id: 'ep01-color-complete',
        speaker: 'fairy',
        text: '우와, 고마워 친구야! 이제 꽃밭으로 날아가자!',
      },
    },
    play_wish: {
      enter: {
        id: 'ep01-wish-enter',
        speaker: 'fairy',
        text: '시든 꽃들한테 물을 주자! 콩, 콩, 콩!',
      },
      hint: {
        id: 'ep01-wish-hint',
        speaker: 'fairy',
        text: '나를 꽃 위로 데려가거나 꽃을 톡 눌러 봐, 친구야!',
      },
      complete: {
        id: 'ep01-wish-complete',
        speaker: 'fairy',
        text: '꽃이 활짝 피었어! 저기 노을 언덕에 집이 보여!',
      },
    },
    build_house: {
      enter: {
        id: 'ep01-house-enter',
        speaker: 'narrator',
        text: '노을 언덕의 집을 꾸며 줘! 친구야, 어떤 지붕이랑 문이 좋을까?',
      },
      hint: {
        id: 'ep01-house-hint',
        speaker: 'fairy',
        text: '노을 언덕 빈터에 내 집을 톡 놓아 줘!',
      },
      complete: {
        id: 'ep01-house-complete',
        speaker: 'fairy',
        text: '우와, 창문에 따뜻한 불이 켜졌어! 조금 졸리다… 하암!',
      },
    },
    bedtime_ending: {
      enter: {
        id: 'ep01-bedtime-enter',
        speaker: 'narrator',
        text: '몽실이가 졸린가 봐. 친구야, 포근한 이불을 덮어 줄래?',
      },
      hint: {
        id: 'ep01-bedtime-hint',
        speaker: 'fairy',
        text: '포근한 이불을 나한테 덮어 줘, 친구야…',
      },
      complete: {
        id: 'ep01-bedtime-complete',
        speaker: 'fairy',
        text: '쿨쿨… 잠깐만 낮잠 잘게…',
      },
      extraLine: {
        id: 'ep01-bedtime-next',
        speaker: 'fairy',
        text: '음냐… 잘 잤다! 친구야, 우리 마을 구경 가자!',
      },
    },
  },
  colorHunt: {
    targetColorHex: '#FF9BB8',
    spots: [
      { id: 'cloud', x: 22, y: 28, shape: 'cloud' },
      { id: 'flower', x: 52, y: 54, shape: 'flower' },
      { id: 'lake', x: 78, y: 42, shape: 'lake' },
    ],
  },
  // 3단계 색칠 파츠 순서: 몸 → 구름 귀 → 장식 (날개 파츠 사용 금지)
  wakeColoringParts: [
    {
      order: 1,
      partKey: 'body',
      regionIds: ['body', 'head'],
      defaultFillHex: '#FFF1F6',
      promptLine: {
        id: 'ep01-color-part-body',
        speaker: 'fairy',
        text: '먼저 내 몽글한 몸을 칠해 줘!',
      },
      hintLine: {
        id: 'ep01-color-hint-body',
        speaker: 'fairy',
        text: '반짝이는 몸을 톡 칠해 봐!',
      },
    },
    {
      order: 2,
      partKey: 'ears',
      regionIds: ['earLeft', 'earRight', 'cloudBangs'],
      defaultFillHex: '#FFD4E4',
      promptLine: {
        id: 'ep01-color-part-ears',
        speaker: 'fairy',
        text: '이제 양옆의 몽실한 구름 귀를 칠해 줘!',
      },
      hintLine: {
        id: 'ep01-color-hint-ears',
        speaker: 'fairy',
        text: '양옆 구름 귀를 칠해 봐!',
      },
    },
    {
      order: 3,
      partKey: 'decor',
      regionIds: ['crestOuter', 'crestInner', 'bellyCharm', 'tail', 'tailStar'],
      defaultFillHex: '#FF9BB8',
      promptLine: {
        id: 'ep01-color-part-decor',
        speaker: 'fairy',
        text: '마지막으로 머리 위 무지개 조각과 꼬리 장식을 칠해 줘!',
      },
      hintLine: {
        id: 'ep01-color-hint-decor',
        speaker: 'fairy',
        text: '머리 위 무지개 조각과 꼬리를 칠해 봐!',
      },
    },
  ],
  wishPlay: {
    wishKind: 'water_flowers',
    targetTaps: 3,
  },
  houseBuild: {
    wallColor: '#FFF8FB',
    roofOptions: [
      { id: 'dome', color: '#FF9BB8', accentColor: '#FFE282' },
      { id: 'pointed', color: '#D5B5F7', accentColor: '#96D6F5' },
      { id: 'scallop', color: '#FFB399', accentColor: '#FFE282' },
    ],
    doorOptions: [
      { id: 'arch', color: '#C9E7FA' },
      { id: 'round', color: '#FFE282' },
      { id: 'star', color: '#E8D2FC' },
    ],
    restoredZoneColor: '#FF9BB8',
  },
  nextEpisodeTeaserColor: '#FFE282',
  starReward: 15,
};
