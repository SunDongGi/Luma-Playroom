// 유아용 손바닥 오터치 방지(팜 리젝션) 공용 훅 (#66)
// - 동시에 하나의 포인터만 그리기·문지르기·드래그에 사용한다.
// - 화면 가장자리(가로 바깥 7%, 아래 10%)에서 시작해 300ms 이상 거의 안 움직이는(<12px)
//   포인터는 손바닥으로 판정해 무시한다.
// - 손바닥 포인터가 놓인 상태에서 화면 가운데에 새 포인터가 들어오면 새 포인터를 활성으로 승격한다.
// - 혼자 한 손가락으로 가장자리 근처를 움직여 그리는 정상 입력은 막지 않는다.
// - pointerup / pointercancel / lostpointercapture 및 언마운트 시 상태를 반드시 정리한다.

import { useCallback, useEffect, useRef } from 'react';

interface PointerRecord {
  pointerId: number;
  startX: number;
  startY: number;
  isEdge: boolean;
  moved: boolean;
  isPalm: boolean;
  timerId: number | null;
}

export interface UsePalmRejectionOptions {
  /** 기존 활성 포인터가 손바닥으로 판정되어 강등될 때 진행 중이던 획/드래그를 정리하기 위한 콜백 */
  onPalmDemote?: (pointerId: number) => void;
}

const EDGE_HORIZONTAL_RATIO = 0.07; // 좌우 바깥 7%
const EDGE_BOTTOM_RATIO = 0.1; // 하단 10%
const PALM_HOLD_MS = 300;
const MOVE_THRESHOLD_PX = 12;

function isInEdgeZone(clientX: number, clientY: number): boolean {
  if (typeof window === 'undefined') return false;
  const vw = window.innerWidth || 1024;
  const vh = window.innerHeight || 768;
  return (
    clientX < vw * EDGE_HORIZONTAL_RATIO ||
    clientX > vw * (1 - EDGE_HORIZONTAL_RATIO) ||
    clientY > vh * (1 - EDGE_BOTTOM_RATIO)
  );
}

export function usePalmRejection(options?: UsePalmRejectionOptions) {
  const pointersRef = useRef<Map<number, PointerRecord>>(new Map());
  const activePointerIdRef = useRef<number | null>(null);
  const onPalmDemoteRef = useRef(options?.onPalmDemote);
  onPalmDemoteRef.current = options?.onPalmDemote;

  const clearRecordTimer = (rec: PointerRecord | undefined) => {
    if (rec && rec.timerId !== null) {
      window.clearTimeout(rec.timerId);
      rec.timerId = null;
    }
  };

  const reset = useCallback(() => {
    for (const rec of pointersRef.current.values()) {
      clearRecordTimer(rec);
    }
    pointersRef.current.clear();
    activePointerIdRef.current = null;
  }, []);

  useEffect(() => reset, [reset]);

  /**
   * pointerdown 처리:
   * - true 반환 시 해당 포인터를 활성 그리기/문지르기/드래그 포인터로 사용한다.
   * - false 반환 시 무시한다.
   */
  const handlePointerDown = useCallback(
    (e: { pointerId: number; clientX: number; clientY: number }): boolean => {
      const { pointerId, clientX, clientY } = e;
      const inEdge = isInEdgeZone(clientX, clientY);

      // 동일 pointerId가 남아있으면 기존 타이머 정리 후 교체
      const existing = pointersRef.current.get(pointerId);
      if (existing) {
        clearRecordTimer(existing);
        pointersRef.current.delete(pointerId);
      }

      const record: PointerRecord = {
        pointerId,
        startX: clientX,
        startY: clientY,
        isEdge: inEdge,
        moved: false,
        isPalm: false,
        timerId: null,
      };
      pointersRef.current.set(pointerId, record);

      // 가장자리에서 시작한 포인터는 300ms 동안 <12px 정지 상태면 손바닥으로 판정
      if (inEdge && typeof window !== 'undefined') {
        record.timerId = window.setTimeout(() => {
          record.timerId = null;
          if (!record.moved) {
            record.isPalm = true;
            if (activePointerIdRef.current === pointerId) {
              activePointerIdRef.current = null;
              onPalmDemoteRef.current?.(pointerId);
            }
          }
        }, PALM_HOLD_MS);
      }

      const currentActiveId = activePointerIdRef.current;
      if (currentActiveId !== null && currentActiveId !== pointerId) {
        const activeRec = pointersRef.current.get(currentActiveId);
        // 기존 활성 포인터가 사라졌거나, 손바닥이거나, 가장자리 정지 상태에서 가운데 새 포인터가 들어온 경우 승격
        const canPreempt =
          !activeRec ||
          activeRec.isPalm ||
          (activeRec.isEdge && !activeRec.moved && !inEdge);

        if (canPreempt) {
          if (activeRec) {
            clearRecordTimer(activeRec);
            activeRec.isPalm = true;
          }
          onPalmDemoteRef.current?.(currentActiveId);
          activePointerIdRef.current = pointerId;
          return true;
        }
        // 이미 정상 동작 중인 활성 포인터가 있으므로 새 포인터 무시
        return false;
      }

      activePointerIdRef.current = pointerId;
      return true;
    },
    []
  );

  /**
   * pointermove 처리:
   * - true 반환 시 활성 포인터의 정상 이동으로 처리한다.
   */
  const handlePointerMove = useCallback(
    (e: { pointerId: number; clientX: number; clientY: number }): boolean => {
      const rec = pointersRef.current.get(e.pointerId);
      if (!rec) return false;

      if (!rec.moved) {
        const dist = Math.hypot(e.clientX - rec.startX, e.clientY - rec.startY);
        if (dist >= MOVE_THRESHOLD_PX) {
          rec.moved = true;
          clearRecordTimer(rec);
          // 혼자 한 손가락으로 가장자리 근처를 움직여 그리는 정상 사용 복구
          if (rec.isPalm && activePointerIdRef.current === null) {
            rec.isPalm = false;
            activePointerIdRef.current = e.pointerId;
          }
        }
      }

      if (rec.isPalm) return false;
      return activePointerIdRef.current === e.pointerId;
    },
    []
  );

  /**
   * pointerup / pointercancel / lostpointercapture 처리:
   * - 방금 끝난 포인터가 현재 활성 포인터였다면 true를 반환한다.
   */
  const handlePointerEnd = useCallback((e: { pointerId: number }): boolean => {
    const rec = pointersRef.current.get(e.pointerId);
    clearRecordTimer(rec);
    pointersRef.current.delete(e.pointerId);

    if (activePointerIdRef.current === e.pointerId) {
      activePointerIdRef.current = null;
      return true;
    }
    return false;
  }, []);

  const isActivePointer = useCallback(
    (pointerId: number): boolean => activePointerIdRef.current === pointerId,
    []
  );

  return {
    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
    isActivePointer,
    reset,
  };
}
