// 54번 음성: Supertonic 3(Supertone, OpenRAIL-M, 출처 표기 필요)로 빌드 전에 미리 생성한 대사 파일 목록.
// 몽실(fairy)=F4(가장 높은 음높이), 내레이터=F3. 파일: public/audio/voice/<id>.m4a
// 목록에 있는 대사는 TTS 대신 파일을 재생하고, 파일 재생 실패 시 기존 TTS 폴백.
const VOICE_IDS = new Set<string>([
  'bakery-arrive',
  'bakery-baked',
  'bakery-demo',
  'bakery-dungsil-eat',
  'bakery-lets-bake',
  'bakery-one-more',
  'bakery-request-1',
  'bakery-request-2',
  'bakery-request-3',
  'bakery-thanks',
  'bakery-to-village',
  'bakery-together',
  'bakery-your-turn',
  'ep01-bedtime-complete',
  'ep01-bedtime-enter',
  'ep01-bedtime-next',
  'ep01-color-complete',
  'ep01-color-enter',
  'ep01-house-complete',
  'ep01-house-enter',
  'ep01-hunt-complete',
  'ep01-hunt-enter',
  'ep01-intro-complete',
  'ep01-intro-enter-1',
  'ep01-wish-complete',
  'ep01-wish-enter',
  'hub-greet-back',
  'hub-greet-first',
  'hub-guide-bakery',
  'hub-guide-bubbles',
  'hub-guide-coloring',
  'hub-guide-episode',
  'hub-guide-puzzle',
  'hub-guide-stickers',
  'hub-mongsil-giggle',
]);

export function getVoiceUrl(lineId: string): string | undefined {
  return VOICE_IDS.has(lineId) ? `${import.meta.env.BASE_URL}audio/voice/${lineId}.m4a` : undefined;
}
