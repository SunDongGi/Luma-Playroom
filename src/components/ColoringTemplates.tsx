// 파츠 분리형 색칠 도안 및 '<clipPath> 매직 가드' 통합 SVG 렌더러
// - 각 파츠 그룹(<g id="part-body">, <g id="part-head">, <g id="part-ear-l">, <g id="part-ear-r">,
//   <g id="part-rainbow-crest">, <g id="part-tail">, <g id="part-eyes">) 단위로 렌더링한다.
// - 각 채우기 영역의 <clipPath> 안에 벡터 브러시 획(크레용·무지개·반짝이)을 묶어 렌더링하므로
//   선 밖으로 절대 번지지 않으며, '살아나기' 애니메이션 시 면 색과 브러시 획이 그대로 함께 움직인다.

import React, { useId } from 'react';
import {
  COLORING_ASSETS,
  SvgDetailElement,
  SvgPartDef,
  VectorBrushStroke,
  VectorPoint,
  getAssetById,
} from '../assets/themes/cloud-rainbow';

export type ColoringTemplateId =
  | 'cloud-fairy-red'
  | 'cloud-fairy-orange'
  | 'cloud-fairy-yellow'
  | 'cloud-fairy-green'
  | 'cloud-fairy-blue'
  | 'cloud-fairy-indigo'
  | 'cloud-fairy-violet';

export const COLORING_TEMPLATE_IDS: ColoringTemplateId[] = COLORING_ASSETS.map(
  (item) => item.id as ColoringTemplateId
);

const INK = '#5B4558';
const DEFAULT_FILL = '#FFFDFD';

interface PartShapeProps {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeLinecap?: 'round' | 'butt' | 'square';
  strokeLinejoin?: 'round' | 'bevel' | 'miter';
  pointerEvents?: React.SVGAttributes<SVGElement>['pointerEvents'];
  className?: string;
  'data-region-id'?: string;
}

/** SvgPartDef 정의를 실제 SVG 도형 요소로 변환 */
export function renderPartShape(part: SvgPartDef, props: PartShapeProps): React.ReactNode {
  if (part.shapeType === 'circle') {
    return (
      <circle
        cx={part.cx}
        cy={part.cy}
        r={part.r}
        transform={part.transform}
        {...props}
      />
    );
  }
  if (part.shapeType === 'ellipse') {
    return (
      <ellipse
        cx={part.cx}
        cy={part.cy}
        rx={part.rx}
        ry={part.ry}
        transform={part.transform}
        {...props}
      />
    );
  }
  if (part.shapeType === 'rect') {
    return (
      <rect
        x={part.x}
        y={part.y}
        width={part.width}
        height={part.height}
        rx={part.rx}
        ry={part.ry}
        transform={part.transform}
        {...props}
      />
    );
  }
  return <path d={part.d} transform={part.transform} {...props} />;
}

/** 눈·볼터치·미소 등 상단 디테일 요소 렌더링 */
export function renderDetailElement(detail: SvgDetailElement, idx: number): React.ReactNode {
  const common = {
    fill: detail.fill ?? 'none',
    stroke: detail.stroke,
    strokeWidth: detail.strokeWidth,
    strokeLinecap: detail.strokeLinecap,
    strokeLinejoin: detail.strokeLinejoin,
    opacity: detail.opacity,
    transform: detail.transform,
  };

  if (detail.shapeType === 'circle') {
    return <circle key={idx} cx={detail.cx} cy={detail.cy} r={detail.r} {...common} />;
  }
  if (detail.shapeType === 'ellipse') {
    return (
      <ellipse
        key={idx}
        cx={detail.cx}
        cy={detail.cy}
        rx={detail.rx}
        ry={detail.ry}
        {...common}
      />
    );
  }
  if (detail.shapeType === 'rect') {
    return (
      <rect
        key={idx}
        x={detail.x}
        y={detail.y}
        width={detail.width}
        height={detail.height}
        rx={detail.rx}
        ry={detail.ry}
        {...common}
      />
    );
  }
  return <path key={idx} d={detail.d} {...common} />;
}

/** 벡터 점 배열을 부드러운 2차 베지어 SVG path d 문자열로 변환 */
function buildSmoothPathD(points: VectorPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.1).toFixed(1)} ${(p.y + 0.1).toFixed(1)}`;
  }
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) * 0.5;
    const midY = (points[i].y + points[i + 1].y) * 0.5;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

/** 4각 별가루 SVG path 생성 */
function buildSparkleStarD(cx: number, cy: number, r: number): string {
  const ir = r * 0.36;
  return `M ${cx} ${cy - r} L ${cx + ir} ${cy - ir} L ${cx + r} ${cy} L ${cx + ir} ${cy + ir} L ${cx} ${cy + r} L ${cx - ir} ${cy + ir} L ${cx - r} ${cy} L ${cx - ir} ${cy - ir} Z`;
}

export interface ColoringArtworkSvgProps {
  templateId: string;
  fills: Record<string, string>;
  strokesByRegion?: Record<string, VectorBrushStroke[]>;
  /** true이면 공용 캐릭터형 '살아나기' 애니메이션 활성화 */
  animated?: boolean;
  /** 현재 색칠할 차례인 파츠 영역 ID 목록 (반짝이는 하이라이트 표시) */
  highlightedRegionIds?: string[];
  /** 잠자리 엔딩에서 눈을 감고 잠든 표정 */
  sleeping?: boolean;
  /** 도입 단계에서 울고 있는 표정 */
  crying?: boolean;
  /** 메인 캔버스/무대 여부 (true일 때 표준 id="part-body" 등 직접 부여) */
  isPrimary?: boolean;
  /** 색칠 인터랙션 허용 여부 */
  interactive?: boolean;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  onPointerDown?: React.PointerEventHandler<SVGSVGElement>;
  onPointerMove?: React.PointerEventHandler<SVGSVGElement>;
  onPointerUp?: React.PointerEventHandler<SVGSVGElement>;
  onPointerCancel?: React.PointerEventHandler<SVGSVGElement>;
}

export const ColoringArtworkSvg: React.FC<ColoringArtworkSvgProps> = ({
  templateId,
  fills,
  strokesByRegion = {},
  animated = false,
  highlightedRegionIds = [],
  sleeping = false,
  crying = false,
  isPrimary = false,
  interactive = false,
  svgRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const asset = getAssetById('coloring', templateId) ?? COLORING_ASSETS[0];
  const outlineWidth = asset.svgData.outlineWidth ?? 7;
  const details = asset.svgData.details ?? [];

  const getFill = (regionId: string) => fills[regionId] || DEFAULT_FILL;
  const resolveGroupId = (partGroupId: string) =>
    isPrimary ? partGroupId : `${uid}-${partGroupId}`;

  // 모든 무지개 브러시 획을 수집해 <defs>에 파스텔 무지개 그라데이션 정의
  const rainbowStrokes: VectorBrushStroke[] = [];
  Object.values(strokesByRegion).forEach((list) => {
    list.forEach((stroke) => {
      if (stroke.tool === 'rainbow') {
        rainbowStrokes.push(stroke);
      }
    });
  });

  // 단일 채우기 영역 렌더링: (면 채우기 → <clipPath> 매직 가드 브러시 획 → 굵고 부드러운 외곽선)
  const renderRegionWithMagicGuard = (part: SvgPartDef) => {
    const regionStrokes = strokesByRegion[part.id] ?? [];
    const fillHex = getFill(part.id);
    const clipId = `${uid}-clip-${part.id}`;

    return (
      <g key={part.id} data-region-container={part.id}>
        {/* 1. 단색 채우기 면 */}
        {renderPartShape(part, {
          'data-region-id': part.id,
          fill: fillHex,
          stroke: 'none',
          pointerEvents: interactive ? 'fill' : 'none',
          className: interactive ? 'cursor-pointer transition-colors duration-150' : '',
        })}

        {/* 2. 해당 영역의 <clipPath> 안에 묶인 벡터 브러시 획 (매직 가드: 선 밖 번짐 0%) */}
        {regionStrokes.length > 0 && (
          <g clipPath={`url(#${clipId})`} pointerEvents="none" data-region-strokes={part.id}>
            {regionStrokes.map((stroke) => {
              const pathD = buildSmoothPathD(stroke.points);
              const strokePaint =
                stroke.tool === 'rainbow' ? `url(#${uid}-rb-${stroke.id})` : stroke.color;

              return (
                <g key={stroke.id} data-stroke-tool={stroke.tool}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={strokePaint}
                    strokeWidth={stroke.strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={stroke.tool === 'sparkle' ? 0.88 : 0.96}
                  />
                  {stroke.sparkles?.map((sp, sIdx) => (
                    <path
                      key={sIdx}
                      d={buildSparkleStarD(sp.x, sp.y, sp.size)}
                      fill={sp.color}
                      stroke="#FFFFFF"
                      strokeWidth="1.2"
                    />
                  ))}
                </g>
              );
            })}
          </g>
        )}

        {/* 2.5. V2 캐릭터 입체감 층 (몸·귀·꼬리·머리 아래쪽 18% 자두색 그라데이션 음영 — pointerEvents none으로 터치 판정 불변) */}
        {(part.groupId === 'part-body' ||
          part.groupId === 'part-head' ||
          part.groupId === 'part-ear-l' ||
          part.groupId === 'part-ear-r' ||
          part.groupId === 'part-tail') && (
          <g clipPath={`url(#${uid}-clip-${part.id})`} pointerEvents="none" data-v2-depth-shade={part.id}>
            {renderPartShape(part, {
              fill: `url(#${uid}-plum-shade)`,
              pointerEvents: 'none',
            })}
          </g>
        )}

        {/* 3. 굵고 부드러운 외곽선 (V2: 외곽선만 살짝 두껍게 + 에피소드 3단계 현재 색칠 파츠 하이라이트) */}
        {renderPartShape(part, {
          fill: 'none',
          stroke: INK,
          strokeWidth:
            part.groupId === 'part-body' ||
            part.groupId === 'part-head' ||
            part.groupId === 'part-ear-l' ||
            part.groupId === 'part-ear-r' ||
            part.groupId === 'part-tail'
              ? outlineWidth + 1
              : outlineWidth,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          pointerEvents: 'none',
        })}
        {highlightedRegionIds.includes(part.id) && (
          <g className="animate-pulse" pointerEvents="none" data-highlighted-region={part.id}>
            {renderPartShape(part, {
              fill: '#FF9BB8',
              stroke: '#FF6B9A',
              strokeWidth: outlineWidth + 4,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
              pointerEvents: 'none',
              className: 'opacity-35',
            })}
          </g>
        )}
      </g>
    );
  };

  // 파츠 그룹별로 영역과 디테일 묶기
  const partsByGroup = (groupId: string) => asset.parts.filter((p) => p.groupId === groupId);
  const detailsByGroup = (groupId: string) => details.filter((d) => d.groupId === groupId);

  const tailParts = partsByGroup('part-tail');
  const earLeftParts = partsByGroup('part-ear-l');
  const earRightParts = partsByGroup('part-ear-r');
  const bodyParts = partsByGroup('part-body');
  const headParts = partsByGroup('part-head');
  const crestParts = partsByGroup('part-rainbow-crest');

  const tailDetails = detailsByGroup('part-tail');
  const bodyDetails = detailsByGroup('part-body');
  const headDetails = detailsByGroup('part-head');
  const eyeDetails = detailsByGroup('part-eyes');

  return (
    <svg
      ref={svgRef}
      viewBox={asset.svgData.viewBox}
      className={`w-full h-full block select-none ${animated ? 'luma-alive-svg' : ''}`}
      style={{ touchAction: 'none' }}
      preserveAspectRatio="xMidYMid meet"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      <defs>
        {/* V2 캐릭터 입체감 그라데이션 (아래쪽 18% 자두색 음영 + 부드러운 볼 터치 그라데이션) */}
        <linearGradient id={`${uid}-plum-shade`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5B4558" stopOpacity="0" />
          <stop offset="68%" stopColor="#5B4558" stopOpacity="0" />
          <stop offset="100%" stopColor="#5B4558" stopOpacity="0.18" />
        </linearGradient>
        <radialGradient id={`${uid}-cheek-grad`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF8FB5" stopOpacity="0.62" />
          <stop offset="65%" stopColor="#FF9BB8" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FF9BB8" stopOpacity="0" />
        </radialGradient>

        {/* 각 채우기 가능 영역마다 고유한 <clipPath> 부여 (매직 가드) */}
        {asset.parts.map((part) => (
          <clipPath key={part.id} id={`${uid}-clip-${part.id}`}>
            {renderPartShape(part, {})}
          </clipPath>
        ))}

        {/* 무지개 브러시 벡터 획별 파스텔 무지개 그라데이션 */}
        {rainbowStrokes.map((stroke) => {
          const first = stroke.points[0] ?? { x: 0, y: 0 };
          const last = stroke.points[stroke.points.length - 1] ?? { x: 100, y: 100 };
          const dx = Math.abs(last.x - first.x);
          const dy = Math.abs(last.y - first.y);
          const x2 = dx < 4 && dy < 4 ? first.x + 60 : last.x;
          const y2 = dx < 4 && dy < 4 ? first.y + 60 : last.y;
          const baseHue = stroke.rainbowStartHue ?? 330;

          return (
            <linearGradient
              key={stroke.id}
              id={`${uid}-rb-${stroke.id}`}
              gradientUnits="userSpaceOnUse"
              x1={first.x}
              y1={first.y}
              x2={x2}
              y2={y2}
            >
              <stop offset="0%" stopColor={`hsl(${baseHue % 360}, 92%, 78%)`} />
              <stop offset="25%" stopColor={`hsl(${(baseHue + 55) % 360}, 92%, 78%)`} />
              <stop offset="50%" stopColor={`hsl(${(baseHue + 125) % 360}, 90%, 78%)`} />
              <stop offset="75%" stopColor={`hsl(${(baseHue + 195) % 360}, 92%, 79%)`} />
              <stop offset="100%" stopColor={`hsl(${(baseHue + 265) % 360}, 92%, 80%)`} />
            </linearGradient>
          );
        })}
      </defs>

      {/* 1. 별가루 구름 꼬리 파츠 그룹 */}
      {tailParts.length > 0 && (
        <g id={resolveGroupId('part-tail')} data-part-id="part-tail">
          {tailParts.map(renderRegionWithMagicGuard)}
          {tailDetails.map((d, idx) => renderDetailElement(d, idx))}
        </g>
      )}

      {/* 2. 왼쪽 구름 귀 파츠 그룹 */}
      {earLeftParts.length > 0 && (
        <g id={resolveGroupId('part-ear-l')} data-part-id="part-ear-l">
          {earLeftParts.map(renderRegionWithMagicGuard)}
        </g>
      )}

      {/* 3. 오른쪽 구름 귀 파츠 그룹 */}
      {earRightParts.length > 0 && (
        <g id={resolveGroupId('part-ear-r')} data-part-id="part-ear-r">
          {earRightParts.map(renderRegionWithMagicGuard)}
        </g>
      )}

      {/* 4. 몽글한 구름 몸체 파츠 그룹 */}
      {bodyParts.length > 0 && (
        <g id={resolveGroupId('part-body')} data-part-id="part-body">
          {bodyParts.map(renderRegionWithMagicGuard)}
          {bodyDetails.map((d, idx) => renderDetailElement(d, idx))}
        </g>
      )}

      {/* 5. 머리 파츠 그룹 (머리 위 무지개 조각 + 눈 파츠 + V2 하이라이트·볼 그라데이션) */}
      <g id={resolveGroupId('part-head')} data-part-id="part-head">
        {headParts.map(renderRegionWithMagicGuard)}
        {headDetails.map((d, idx) => renderDetailElement(d, idx))}

        {/* V2 왼쪽 위 흰색 하이라이트 1개 + 볼 터치 그라데이션 */}
        <g pointerEvents="none" data-v2-head-highlights="true">
          <ellipse
            cx="248"
            cy="148"
            rx="24"
            ry="11"
            transform="rotate(-24 248 148)"
            fill="#FFFFFF"
            opacity="0.62"
          />
          <ellipse cx="228" cy="230" rx="26" ry="16" fill={`url(#${uid}-cheek-grad)`} />
          <ellipse cx="372" cy="230" rx="26" ry="16" fill={`url(#${uid}-cheek-grad)`} />
        </g>

        {/* 6. 머리 위 무지개 조각 파츠 그룹 */}
        {crestParts.length > 0 && (
          <g id={resolveGroupId('part-rainbow-crest')} data-part-id="part-rainbow-crest">
            {crestParts.map(renderRegionWithMagicGuard)}
          </g>
        )}

        {/* 7. 눈 파츠 그룹 (주기적 깜빡임 / 잠자리 감은 눈 / 도입 눈물 표정) */}
        {eyeDetails.length > 0 && (
          <g id={resolveGroupId('part-eyes')} data-part-id="part-eyes" pointerEvents="none">
            {sleeping ? (
              <g data-sleeping-eyes="true">
                <path
                  d="M250 206 C258 216 274 216 282 206"
                  fill="none"
                  stroke={INK}
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d="M318 206 C326 216 342 216 350 206"
                  fill="none"
                  stroke={INK}
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <>
                {eyeDetails.map((d, idx) => renderDetailElement(d, idx))}
                {/* V2 눈 보조 작은 반사광 1개씩 추가 (큰 반사광 1 + 작은 반사광 1) */}
                <g pointerEvents="none" data-v2-eye-sparkles="true">
                  <circle cx="256" cy="212" r="2.8" fill="#FFFFFF" opacity="0.92" />
                  <circle cx="326" cy="212" r="2.8" fill="#FFFFFF" opacity="0.92" />
                </g>
                {crying && (
                  <g data-crying-tears="true">
                    <path
                      d="M254 226 C250 236 254 244 259 244 C264 244 268 236 264 226 Z"
                      fill="#96D6F5"
                      stroke={INK}
                      strokeWidth="2.5"
                    />
                    <path
                      d="M336 226 C332 236 336 244 341 244 C346 244 350 236 346 226 Z"
                      fill="#96D6F5"
                      stroke={INK}
                      strokeWidth="2.5"
                    />
                  </g>
                )}
              </>
            )}
          </g>
        )}
      </g>
    </svg>
  );
};

/** 상단 도안 선택기용 썸네일 미리보기 */
export const TemplateThumbnail: React.FC<{ templateId: ColoringTemplateId }> = ({ templateId }) => {
  const asset = getAssetById('coloring', templateId) ?? COLORING_ASSETS[0];
  const previewFills = asset.svgData.previewFills ?? {};

  return (
    <div className="relative w-full h-full pointer-events-none">
      <ColoringArtworkSvg templateId={templateId} fills={previewFills} />
    </div>
  );
};
