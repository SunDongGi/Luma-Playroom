// 하위 호환성 유지용 오디오 매니저 브리지
// 실제 Web Audio API 로직은 src/audio/audioManager.ts에서 관리한다.

export { audioManager, audioManager as soundEngine } from '../audio/audioManager';
