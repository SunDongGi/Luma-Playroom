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
        text: '어, 마을 색깔이 다 사라졌네?',
      },
      enterFollowUp: {
        id: 'ep01-intro-enter-2',
        speaker: 'narrator',
        text: '저기 누가 울고 있어. 가서 쓰다듬어 줄까?',
      },
      hint: {
        id: 'ep01-intro-hint',
        speaker: 'fairy',
        text: '저기 울고 있는 몽실이를 살살 쓰다듬어 줘!',
      },
      complete: {
        id: 'ep01-intro-complete',
        speaker: 'fairy',
        text: '내 분홍색이 없어졌어... 같이 찾아줄래?',
      },
    },
    color_hunt: {
      enter: {
        id: 'ep01-hunt-enter',
        speaker: 'narrator',
        text: '구름 언덕, 꽃밭, 호수에서 반짝이는 곳을 눌러 분홍색 조각을 찾아 볼까요?',
      },
      hint: {
        id: 'ep01-hunt-hint',
        speaker: 'fairy',
        text: '반짝이는 구름, 꽃, 호수를 톡 눌러 봐!',
      },
      complete: {
        id: 'ep01-hunt-complete',
        speaker: 'narrator',
        text: '우와, 분홍색이 모였다!',
      },
    },
    wake_coloring: {
      enter: {
        id: 'ep01-color-enter',
        speaker: 'narrator',
        text: '몽실이의 몸, 구름 귀, 머리 위 무지개 장식을 차례대로 색칠해 깨워 볼까요?',
      },
      hint: {
        id: 'ep01-color-hint',
        speaker: 'fairy',
        text: '반짝이는 곳을 예쁘게 칠해 줘!',
      },
      complete: {
        id: 'ep01-color-complete',
        speaker: 'fairy',
        text: '고마워, 이제 힘이 나!',
      },
    },
    play_wish: {
      enter: {
        id: 'ep01-wish-enter',
        speaker: 'fairy',
        text: '꽃에 물을 주고 싶어!',
      },
      hint: {
        id: 'ep01-wish-hint',
        speaker: 'fairy',
        text: '나를 꽃 위로 데려가거나 꽃을 톡 눌러 봐!',
      },
      complete: {
        id: 'ep01-wish-complete',
        speaker: 'fairy',
        text: '꽃들이 예쁜 분홍빛으로 피어났어! 더 놀고 갈까, 집을 지으러 갈까?',
      },
    },
    build_house: {
      enter: {
        id: 'ep01-house-enter',
        speaker: 'narrator',
        text: '마을 빈터에 몽실이의 집을 놓아 주고, 예쁜 지붕과 문을 골라 볼까요?',
      },
      hint: {
        id: 'ep01-house-hint',
        speaker: 'fairy',
        text: '반짝이는 빈터에 내 집을 톡 놓아 줘!',
      },
      complete: {
        id: 'ep01-house-complete',
        speaker: 'fairy',
        text: '우와, 집이 완성되니까 꽃밭에 분홍빛이 돌아왔어!',
      },
    },
    bedtime_ending: {
      enter: {
        id: 'ep01-bedtime-enter',
        speaker: 'narrator',
        text: '몽실이가 졸린가 봐. 이불을 덮어 줄까?',
      },
      hint: {
        id: 'ep01-bedtime-hint',
        speaker: 'fairy',
        text: '포근한 이불을 나에게 덮어 줘...',
      },
      complete: {
        id: 'ep01-bedtime-complete',
        speaker: 'fairy',
        text: '잘 자...',
      },
      extraLine: {
        id: 'ep01-bedtime-next',
        speaker: 'narrator',
        text: '내일은 누가 올까?',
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
