import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Delete,
  Check,
  ShieldCheck,
  Sparkles,
  Lock,
  Mic,
  Square,
  Play,
  Trash2,
  ArrowLeft,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { narrationManager } from '../engine/narrationManager';
import {
  deleteParentVoice,
  getCachedParentVoiceIds,
  pickSupportedAudioMimeType,
  preloadParentVoiceIds,
  saveParentVoice,
} from '../engine/parentVoiceStorage';
import {
  ALL_VOICE_CATALOG,
  RECOMMENDED_VOICE_CATALOG,
  VoiceCatalogEntry,
  VoiceCategory,
} from '../content/parentVoiceCatalog';

import { PLACE_LABELS, playLog } from '../engine/playLog';

const fmtMin = (ms: number) => `${Math.max(0, Math.round(ms / 6000) / 10)}분`;
const fmtDuration = (ms: number) => {
  const sec = Math.max(0, Math.round(ms / 1000));
  if (sec < 60) return `${sec}초`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `${min}분 ${rem}초` : `${min}분`;
};

const BEDTIME_CHOICE_LABEL: Record<'sleep' | 'more', string> = {
  sleep: '재워 주기',
  more: '조금만 더',
};

/** 부모 전용: 가장 최근 세션 요약 + 시연 지표 (#47, #82, 기기 로컬 전용) */
const PlayLogSummaryRow: React.FC = () => {
  const [, force] = useState(0);
  const summary = playLog.summarizeLastSession();
  const firstMeetDate = summary?.firstMeetDate ?? playLog.getFirstMeetDate();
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
        <div className="mt-1.5 space-y-1 text-xs text-[#6B506E] leading-relaxed">
          <div>
            한 판 놀이 시간: <strong>{fmtDuration(summary.totalMs)}</strong> · 루마 탭{' '}
            <strong>{summary.lumaTapCount}번</strong> · 전체 탭 {summary.tapCount}번
          </div>
          <div>
            장소 순서:{' '}
            <strong>
              {summary.placeOrder.map((p) => PLACE_LABELS[p] ?? p).join(' → ')}
            </strong>
          </div>
          <div>
            하품 도달: <strong>{summary.reachedYawn ? '도달' : '미도달'}</strong> · 잠자리 선택:{' '}
            <strong>
              {summary.bedtimeChoices.length > 0
                ? summary.bedtimeChoices.map((c) => BEDTIME_CHOICE_LABEL[c]).join(' → ')
                : '선택 없음'}
            </strong>{' '}
            · 끝 화면: <strong>{summary.reachedStarEnd ? '도달' : '미도달'}</strong>
          </div>
          <div className="text-[11px] text-[#826D85]">
            루마 첫 만남: {firstMeetDate ?? '아직 안 만남'} · 장소 이동 {summary.transitions}번 · 가장 긴 멈춤{' '}
            {Math.round(summary.longestIdleMs / 1000)}초
            {Object.entries(summary.perPlaceMs).some(([, ms]) => ms > 0)
              ? ` · ${Object.entries(summary.perPlaceMs)
                  .filter(([, ms]) => ms > 0)
                  .sort((a, b) => b[1] - a[1])
                  .map(([p, ms]) => `${PLACE_LABELS[p] ?? p} ${fmtMin(ms)}`)
                  .join(', ')}`
              : ''}
          </div>
        </div>
      ) : (
        <div className="mt-1 text-xs text-[#826D85]">
          아직 기록이 없어요. 기록은 이 기기 안에만 저장돼요.
          {firstMeetDate ? ` (루마 첫 만남: ${firstMeetDate})` : ''}
        </div>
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

const MAX_RECORD_SECONDS = 8;

const VOICE_CATEGORY_TABS: Array<{ id: 'all' | VoiceCategory; label: string }> = [
  { id: 'all', label: '전체' },
  { id: 'bakery', label: '구름 빵집' },
  { id: 'bath', label: '무지개 목욕탕' },
  { id: 'picnic', label: '꽃밭 소풍' },
  { id: 'hub', label: '마을 허브' },
  { id: 'ep01', label: '1화 이야기' },
];

/** 부모 전용: 아빠·엄마 목소리 녹음 화면 (#68, 기기 내부 IndexedDB 전용 저장) */
const ParentVoiceRecorderView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [recordedIds, setRecordedIds] = useState<Set<string>>(
    () => new Set(getCachedParentVoiceIds())
  );
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(MAX_RECORD_SECONDS);
  const [notice, setNotice] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | VoiceCategory>('all');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const stopTimerRef = useRef<number | null>(null);
  const tickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    void preloadParentVoiceIds().then((ids) => {
      if (alive) setRecordedIds(new Set(ids));
    });
    return () => {
      alive = false;
      if (stopTimerRef.current !== null) window.clearTimeout(stopTimerRef.current);
      if (tickTimerRef.current !== null) window.clearInterval(tickTimerRef.current);
      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.stop();
        }
      } catch {
        // 무시
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      narrationManager.stop();
    };
  }, []);

  const clearRecordTimers = () => {
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (tickTimerRef.current !== null) {
      window.clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
  };

  const stopRecording = () => {
    clearRecordTimers();
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // 무시
      }
    }
  };

  const startRecording = async (entry: VoiceCatalogEntry) => {
    setNotice(null);
    narrationManager.stop();

    if (recordingId) {
      stopRecording();
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setNotice('이 브라우저에서는 음성 녹음을 지원하지 않습니다. 기본 음성으로 계속 이용할 수 있어요.');
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setNotice(
        '마이크 권한이 허용되지 않았어요. 기기 설정에서 마이크 권한을 켜면 부모 목소리를 녹음할 수 있어요. 앱은 기본 음성으로 계속 동작합니다.'
      );
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];
    const mimeType = pickSupportedAudioMimeType();

    let recorder: MediaRecorder;
    try {
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setNotice('녹음기를 시작할 수 없어요. 기본 음성으로 계속 이용할 수 있어요.');
      return;
    }

    recorderRef.current = recorder;
    setRecordingId(entry.id);
    setSecondsLeft(MAX_RECORD_SECONDS);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunksRef.current.push(ev.data);
      }
    };

    recorder.onstop = () => {
      clearRecordTimers();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      recorderRef.current = null;
      setRecordingId(null);

      const finalType = mimeType || recorder.mimeType || 'audio/webm';
      const blob = new Blob(chunksRef.current, { type: finalType });
      chunksRef.current = [];

      if (blob.size > 0) {
        void saveParentVoice(entry.id, blob).then((ok) => {
          if (ok) {
            setRecordedIds(new Set(getCachedParentVoiceIds()));
            setNotice(`"${entry.line.text}" 부모 목소리가 기기 안에 저장되었어요.`);
          } else {
            setNotice('저장에 실패했어요. 다시 시도해 주세요.');
          }
        });
      }
    };

    recorder.onerror = () => {
      clearRecordTimers();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      recorderRef.current = null;
      setRecordingId(null);
      setNotice('녹음 중 오류가 발생했어요. 다시 시도해 주세요.');
    };

    recorder.start();

    tickTimerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    stopTimerRef.current = window.setTimeout(() => {
      stopRecording();
    }, MAX_RECORD_SECONDS * 1000);
  };

  const handlePreview = (entry: VoiceCatalogEntry) => {
    soundEngine.unlock();
    narrationManager.speak(entry.line);
  };

  const handleDelete = async (entry: VoiceCatalogEntry) => {
    narrationManager.stop();
    const ok = await deleteParentVoice(entry.id);
    if (ok) {
      setRecordedIds(new Set(getCachedParentVoiceIds()));
      setNotice(`"${entry.line.text}" 녹음을 지우고 원래 음성으로 되돌렸어요.`);
    }
  };

  const filteredCatalog =
    categoryFilter === 'all'
      ? ALL_VOICE_CATALOG
      : ALL_VOICE_CATALOG.filter((e) => e.category === categoryFilter);

  const renderRow = (entry: VoiceCatalogEntry, keyPrefix: string) => {
    const isRecording = recordingId === entry.id;
    const isRecorded = recordedIds.has(entry.id);
    return (
      <div
        key={`${keyPrefix}-${entry.id}`}
        data-voice-row={entry.id}
        data-voice-recorded={isRecorded ? 'true' : 'false'}
        className="rounded-xl bg-white border border-[#EADAEF] px-3 py-2.5 flex items-center justify-between gap-2"
      >
        <div className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F5EDF8] text-[#6B506E]">
              {entry.categoryLabel}
            </span>
            <span className="text-[11px] text-[#9A849E] font-mono">{entry.id}</span>
            {isRecorded && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E8F8EE] text-[#2F6E45]">
                부모 목소리
              </span>
            )}
          </div>
          <div className="mt-1 text-sm font-medium text-[#4E3D4F] break-keep">
            {entry.line.text}
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-1.5">
          {isRecording ? (
            <button
              type="button"
              onClick={stopRecording}
              data-voice-stop={entry.id}
              className="h-9 px-3 rounded-full bg-[#E85D75] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>정지 {secondsLeft}s</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={recordingId !== null}
              onClick={() => void startRecording(entry)}
              data-voice-record={entry.id}
              className="h-9 px-3 rounded-full bg-[#FFB52E] border-2 border-[#5B4558] text-[#5B4558] text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>녹음</span>
            </button>
          )}

          <button
            type="button"
            disabled={recordingId !== null}
            onClick={() => handlePreview(entry)}
            data-voice-play={entry.id}
            className="h-9 px-2.5 rounded-full bg-[#FAF4FA] border border-[#D8C5E0] text-[#5B4558] text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>들어보기</span>
          </button>

          {isRecorded && (
            <button
              type="button"
              disabled={recordingId !== null}
              onClick={() => void handleDelete(entry)}
              data-voice-delete={entry.id}
              className="h-9 px-2.5 rounded-full bg-white border border-[#E5C8D3] text-[#A24B68] text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>지우기</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div data-parent-voice-recorder="true" className="text-left">
      <div className="flex items-center justify-between gap-2 mb-3">
        <button
          type="button"
          onClick={() => {
            stopRecording();
            narrationManager.stop();
            onBack();
          }}
          className="h-10 px-3 rounded-full bg-[#FAF2FA] border border-[#E6D6EC] text-[#5B4558] text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>부모 설정으로</span>
        </button>
        <span className="text-xs font-medium text-[#7D6582]">
          녹음됨 {recordedIds.size} / {ALL_VOICE_CATALOG.length}줄
        </span>
      </div>

      <h2 className="font-display text-xl font-semibold text-[#4E3D4F]">
        부모 목소리 녹음
      </h2>
      <p className="mt-1 text-xs text-[#7D6582]">
        한 줄당 최대 8초까지 녹음되며, 모든 녹음은 외부 전송 없이 이 기기 안에만 저장됩니다. 지우면 원래 음성으로 돌아갑니다.
      </p>

      {notice && (
        <div
          data-voice-notice="true"
          className="mt-3 rounded-xl bg-[#FFF6E5] border border-[#F0D59E] px-3 py-2 text-xs font-medium text-[#6B4E23]"
        >
          {notice}
        </div>
      )}

      {/* 추천 10줄 */}
      <div className="mt-4">
        <div className="text-xs font-bold text-[#A35E82] mb-2">
          추천 10줄 (가장 자주 나오는 칭찬·인사)
        </div>
        <div className="space-y-2">
          {RECOMMENDED_VOICE_CATALOG.map((entry) => renderRow(entry, 'rec'))}
        </div>
      </div>

      {/* 전체 대사 */}
      <div className="mt-5">
        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
          <div className="text-xs font-bold text-[#5B4558]">
            전체 대사 ({filteredCatalog.length}줄)
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            {VOICE_CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`h-7 px-2.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                  categoryFilter === tab.id
                    ? 'bg-[#5B4558] border-[#5B4558] text-white'
                    : 'bg-white border-[#DFCEE6] text-[#6B506E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          {filteredCatalog.map((entry) => renderRow(entry, 'all'))}
        </div>
      </div>
    </div>
  );
};

type ModalStage = 'gate' | 'paywall' | 'voice';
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
          className="fixed inset-0 z-[80] bg-[#3B2A3D]/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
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
            ) : stage === 'paywall' ? (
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

                  <div className="h-[1px] bg-[#EADAEF]" />

                  {/* 68번: 부모 목소리 녹음 진입 (부모 잠금 통과 후 전용) */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-left">
                      <div className="text-sm font-semibold text-[#4E3D4F]">
                        목소리 녹음
                      </div>
                      <div className="text-xs text-[#826D85]">
                        아빠·엄마 목소리로 몽실이 대사 바꾸기 (기기 안 저장)
                      </div>
                    </div>
                    <button
                      type="button"
                      data-open-voice-recorder="true"
                      onClick={() => {
                        soundEngine.playTap(5);
                        setStage('voice');
                      }}
                      className="shrink-0 min-w-16 h-10 px-3.5 rounded-full border-2 border-[#5B4558] bg-[#FFD6E8] text-[#5B4558] font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>열기</span>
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
            ) : (
              <ParentVoiceRecorderView onBack={() => setStage('paywall')} />
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
