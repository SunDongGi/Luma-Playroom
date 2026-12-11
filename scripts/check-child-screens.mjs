#!/usr/bin/env node
/**
 * 아이 화면 금지 요소 자동 정적 검사 스크립트 (#55)
 *
 * 검사 대상: src/ 하위 아이 화면 .tsx 컴포넌트
 * 제외 대상:
 *  - ParentalGateModal.tsx (부모 관문·설정 모달)
 *  - src/components/quality/QualityDemoScreen.tsx (quality 데모)
 *  - src/ep02/Ep02DebugEntry.tsx (ep02 디버그)
 *  - JSX 속성값(aria-label 등) 및 주석
 *  - 부모용 자막 블록 (data-parent-subtitle / subtitlesEnabled 블록)
 *
 * 검출 항목:
 *  1. lucide-react 에서 Lock 또는 HelpCircle import
 *  2. JSX 텍스트 노드의 숫자(0-9), 물음표(?), 한글 문장
 *
 * 사용법:
 *  node scripts/check-child-screens.mjs
 *  node scripts/check-child-screens.mjs --no-fail   # 검출 시에도 종료 코드 0
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const SRC_DIR = path.join(ROOT_DIR, 'src');

// 아이 화면 검사에서 제외할 파일(상대 경로 기준)
const EXCLUDED_FILES = new Set([
  'src/components/ParentalGateModal.tsx',
  'src/components/quality/QualityDemoScreen.tsx',
  'src/ep02/Ep02DebugEntry.tsx',
]);

// 금지된 lucide-react 아이콘 목록
const BANNED_LUCIDE_ICONS = new Set(['Lock', 'HelpCircle']);

/**
 * 디렉터리 아래의 모든 .tsx 파일을 재귀적으로 수집한다.
 */
function collectTsxFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsxFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.tsx')) {
      const rel = path.relative(ROOT_DIR, fullPath).split(path.sep).join('/');
      if (!EXCLUDED_FILES.has(rel)) {
        results.push({ fullPath, rel });
      }
    }
  }
  return results.sort((a, b) => a.rel.localeCompare(b.rel));
}

/**
 * 문자 오프셋을 1-based 줄 번호로 변환하기 위한 라인 시작 오프셋 테이블 생성
 */
function buildLineOffsets(source) {
  const offsets = [0];
  for (let i = 0; i < source.length; i += 1) {
    if (source[i] === '\n') {
      offsets.push(i + 1);
    }
  }
  return offsets;
}

function offsetToLine(offsets, index) {
  let lo = 0;
  let hi = offsets.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (offsets[mid] <= index) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return Math.max(1, hi + 1);
}

/**
 * 1) lucide-react import에서 Lock, HelpCircle 검출
 */
function checkLucideImports(source, rel, lineOffsets) {
  const findings = [];
  const importRegex = /import\s*\{([\s\S]*?)\}\s*from\s*['"]lucide-react['"]/g;
  let match;

  while ((match = importRegex.exec(source)) !== null) {
    const block = match[1];
    const blockStart = match.index + match[0].indexOf('{') + 1;
    const specRegex = /\b([A-Za-z_][A-Za-z0-9_]*)\b(?:\s+as\s+[A-Za-z_][A-Za-z0-9_]*)?/g;
    let spec;

    while ((spec = specRegex.exec(block)) !== null) {
      const importedName = spec[1];
      if (BANNED_LUCIDE_ICONS.has(importedName)) {
        const line = offsetToLine(lineOffsets, blockStart + spec.index);
        findings.push({
          file: rel,
          line,
          kind: 'lucide-import',
          detail: `lucide-react 금지 아이콘 import: ${importedName}`,
        });
      }
    }
  }

  return findings;
}

/**
 * 문자열 내 숫자·물음표·한글 검출 유형 반환
 */
function classifyForbiddenText(text) {
  const reasons = [];
  if (/[가-힣]/.test(text)) reasons.push('한글');
  if (/\?/.test(text)) reasons.push('물음표');
  if (/\d/.test(text)) reasons.push('숫자');
  return reasons;
}

/**
 * 부모용 자막 블록인지 판별한다.
 * - 태그 속성에 data-parent-subtitle 이 포함된 엘리먼트
 * - 직전 문맥에 subtitlesEnabled && 가 있는 블록
 */
function isParentSubtitleTag(tagOpenSource) {
  return /data-parent-subtitle\b/i.test(tagOpenSource);
}

/**
 * 2) JSX 텍스트 노드(태그 본문 및 JSX 자식 문자열 리터럴) 정적 스캔
 *    - JSX 태그 속성(aria-label, className 등)과 주석, JS 로직 코드는 제외한다.
 */
function checkJsxTextNodes(source, rel, lineOffsets) {
  const findings = [];
  const seenKeys = new Set();

  const pushFinding = (offset, kind, text) => {
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (!cleaned) return;
    const reasons = classifyForbiddenText(cleaned);
    if (reasons.length === 0) return;

    const line = offsetToLine(lineOffsets, offset);
    const snippet = cleaned.length > 60 ? `${cleaned.slice(0, 57)}...` : cleaned;
    const dedupeKey = `${line}:${reasons.join(',')}:${snippet}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    findings.push({
      file: rel,
      line,
      kind,
      detail: `[${reasons.join('+')}] "${snippet}"`,
    });
  };

  // 태그 열기(<Tag ...>)와 닫기(</Tag>)를 추적하는 경량 TSX 스캐너
  const len = source.length;
  let i = 0;

  // JSX 스택: { tagName, isSubtitle }
  const jsxStack = [];

  const isInsideSubtitle = () => jsxStack.some((frame) => frame.isSubtitle);

  const skipQuotedString = (start) => {
    const quote = source[start];
    let p = start + 1;
    while (p < len) {
      if (source[p] === '\\') {
        p += 2;
        continue;
      }
      if (quote === '`' && source[p] === '$' && source[p + 1] === '{') {
        p = skipBalancedBraces(p + 1);
        continue;
      }
      if (source[p] === quote) {
        return p + 1;
      }
      p += 1;
    }
    return len;
  };

  const skipComment = (start) => {
    if (source[start] === '/' && source[start + 1] === '/') {
      const nl = source.indexOf('\n', start + 2);
      return nl === -1 ? len : nl + 1;
    }
    if (source[start] === '/' && source[start + 1] === '*') {
      const end = source.indexOf('*/', start + 2);
      return end === -1 ? len : end + 2;
    }
    return start;
  };

  const skipBalancedBraces = (openIdx) => {
    let depth = 0;
    let p = openIdx;
    while (p < len) {
      const ch = source[p];
      if (ch === '/' && (source[p + 1] === '/' || source[p + 1] === '*')) {
        p = skipComment(p);
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        p = skipQuotedString(p);
        continue;
      }
      if (ch === '{') depth += 1;
      else if (ch === '}') {
        depth -= 1;
        if (depth === 0) return p + 1;
      }
      p += 1;
    }
    return len;
  };

  /**
   * JSX 자식 표현식 `{ ... }` 내부에서 조건부 렌더 텍스트 리터럴만 선별 검사
   * (예: `{flag ? '완료' : '1'}` 등). 함수 호출 인자·aria·주석은 제외한다.
   */
  const scanJsxChildExpression = (exprStart, exprEnd) => {
    if (isInsideSubtitle()) return;
    const raw = source.slice(exprStart + 1, exprEnd - 1);
    const trimmed = raw.trim();
    // JSX 주석 {/* ... */} 제외
    if (trimmed.startsWith('/*') && trimmed.endsWith('*/')) return;
    // 부모용 자막 조건 블록 제외
    if (/\bsubtitlesEnabled\b/.test(raw) || /\bsubtitle\b/i.test(raw)) return;
    // 중첩 JSX가 들어 있는 표현식이면 상위 스캐너가 태그 단위로 재스캔하므로 여기선 단순 문자열 리터럴만 본다
    if (/<[A-Za-z>]/.test(raw)) return;
    // 함수 호출 표현식(예: renderPartShape(part, { className: ... })) 내부 인자는 JSX 텍스트 노드가 아니므로 제외
    if (/^[A-Za-z_$][A-Za-z0-9_$.]*\s*\(/.test(trimmed)) return;

    // 단순 문자열 리터럴 또는 삼항/논리식 결과 문자열 검사: {'텍스트'}, {cond && '텍스트'}, {cond ? 'A' : 'B'}
    const litRegex = /(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
    let m;
    while ((m = litRegex.exec(raw)) !== null) {
      const text = m[2];
      // 스타일/경로/클래스명/CSS 값 제외
      if (!text.trim()) continue;
      if (/^[#./a-zA-Z0-9_\-:%(),\s]+$/.test(text) && !/\d/.test(text)) continue;

      // 리터럴 바로 앞 토큰이 비교 연산자(===, !==, ==, !=)나 함수 호출(`(`) 인자인지 확인
      const before = raw.slice(0, m.index).trimEnd();
      if (/(?:===|!==|==|!=|\(|\[|,|:|in|typeof)\s*$/.test(before)) {
        // 삼항 연산자의 `:` 뒤는 렌더 텍스트일 수 있으므로 `?`가 앞에 있으면 허용
        const isTernaryColon = before.endsWith(':') && before.includes('?');
        if (!isTernaryColon) continue;
      }

      // 숫자만 있거나 숫자+단위(px, %, ms 등)인 CSS/배열 값은 제외
      if (/^\d+(?:px|%|em|rem|vh|vw|ms|s|deg)?$/.test(text.trim())) continue;

      pushFinding(exprStart + 1 + m.index, 'jsx-expr-text', text);
    }
  };

  // 태그 열기 구문 `<Tag ...>` 또는 `<>` 끝(`>`)까지 스캔
  const parseOpeningTag = (start) => {
    // Fragment `<>`
    if (source[start + 1] === '>') {
      return { tagName: '', end: start + 2, selfClosing: false, rawTag: '<>' };
    }

    const nameMatch = /^<([A-Za-z][A-Za-z0-9_.:-]*)/.exec(source.slice(start));
    if (!nameMatch) return null;
    const tagName = nameMatch[1];

    // TypeScript 제네릭 (`useState<number>`, `Array<string>` 등) 오탐 방지:
    // 태그 직전 문자가 식별자/닫는 괄호/점이면 제네릭으로 간주
    let prev = start - 1;
    while (prev >= 0 && /\s/.test(source[prev])) prev -= 1;
    if (prev >= 0 && /[A-Za-z0-9_$\]]/.test(source[prev])) {
      // 단, `return <Tag`, `case ...: <Tag`, `=> <Tag` 는 JSX이므로 허용
      const prevWordMatch = /([A-Za-z0-9_$]+)$/.exec(source.slice(Math.max(0, prev - 20), prev + 1));
      const prevWord = prevWordMatch ? prevWordMatch[1] : '';
      if (!['return', 'else', 'await', 'yield', 'default'].includes(prevWord)) {
        return null;
      }
    }

    let p = start + nameMatch[0].length;
    // 태그 이름 바로 뒤에 공백, `>`, `/` 가 아니면 JSX 태그가 아님 (예: `<Foo<Bar>>` 제외)
    if (p < len && !/[\s>/]/.test(source[p])) {
      return null;
    }

    while (p < len) {
      const ch = source[p];
      if (ch === "'" || ch === '"' || ch === '`') {
        p = skipQuotedString(p);
        continue;
      }
      if (ch === '{') {
        p = skipBalancedBraces(p);
        continue;
      }
      if (ch === '/' && source[p + 1] === '>') {
        return {
          tagName,
          end: p + 2,
          selfClosing: true,
          rawTag: source.slice(start, p + 2),
        };
      }
      if (ch === '>') {
        return {
          tagName,
          end: p + 1,
          selfClosing: false,
          rawTag: source.slice(start, p + 1),
        };
      }
      // JSX 태그 헤더 안에 세미콜론이 나오면 JSX가 아니라 비교식(`<`)임
      if (ch === ';') return null;
      p += 1;
    }
    return null;
  };

  while (i < len) {
    const ch = source[i];

    // JSX 바깥 영역에서 주석·문자열 스킵
    if (jsxStack.length === 0) {
      if (ch === '/' && (source[i + 1] === '/' || source[i + 1] === '*')) {
        i = skipComment(i);
        continue;
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        i = skipQuotedString(i);
        continue;
      }
      if (ch === '<') {
        const opened = parseOpeningTag(i);
        if (opened) {
          if (!opened.selfClosing) {
            jsxStack.push({
              tagName: opened.tagName,
              isSubtitle: isParentSubtitleTag(opened.rawTag),
            });
          }
          i = opened.end;
          continue;
        }
      }
      i += 1;
      continue;
    }

    // JSX 내부 영역
    if (ch === '<') {
      // 닫는 태그 `</Tag>` 또는 `</>`
      if (source[i + 1] === '/') {
        const closeEnd = source.indexOf('>', i + 2);
        if (closeEnd !== -1) {
          const closeName = source.slice(i + 2, closeEnd).trim();
          // 스택 최상단과 일치하거나 Fragment면 pop
          if (jsxStack.length > 0) {
            const top = jsxStack[jsxStack.length - 1];
            if (top.tagName === closeName || closeName === '') {
              jsxStack.pop();
            } else {
              // 불일치 시 가장 가까운 동일 태그까지 pop
              const idx = jsxStack.map((f) => f.tagName).lastIndexOf(closeName);
              if (idx !== -1) jsxStack.length = idx;
            }
          }
          i = closeEnd + 1;
          continue;
        }
      }

      // 중첩 여는 태그
      const opened = parseOpeningTag(i);
      if (opened) {
        if (!opened.selfClosing) {
          jsxStack.push({
            tagName: opened.tagName,
            isSubtitle: isParentSubtitleTag(opened.rawTag),
          });
        }
        i = opened.end;
        continue;
      }
    }

    // JSX 내부 `{ ... }` 표현식
    if (ch === '{') {
      const exprEnd = skipBalancedBraces(i);
      const exprBody = source.slice(i + 1, exprEnd - 1);
      // 표현식 안에 중첩 JSX 태그가 있으면 재귀적으로 스캔하지 않고, 표현식 내부로 진입
      if (/<[A-Za-z>]/.test(exprBody) && !/^\s*\/\*/.test(exprBody)) {
        // 부모용 자막 조건 블록(`subtitlesEnabled && (...)`) 전체 제외
        if (/\bsubtitlesEnabled\b/.test(exprBody)) {
          i = exprEnd;
          continue;
        }
        // 중첩 JSX를 포함하므로 `{` 다음부터 계속 스캔하되, JS 표현식 부분은 태그 시작 전까지 스킵
        const subFindings = checkJsxTextNodes(exprBody, rel, buildLineOffsets(exprBody));
        const baseLine = offsetToLine(lineOffsets, i + 1) - 1;
        for (const sf of subFindings) {
          const adjustedLine = baseLine + sf.line;
          const key = `${adjustedLine}:${sf.kind}:${sf.detail}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            findings.push({
              ...sf,
              line: adjustedLine,
            });
          }
        }
        i = exprEnd;
        continue;
      }

      scanJsxChildExpression(i, exprEnd);
      i = exprEnd;
      continue;
    }

    // 순수 JSX 텍스트 노드 수집 (`<` 또는 `{` 전까지)
    const textStart = i;
    while (i < len && source[i] !== '<' && source[i] !== '{') {
      i += 1;
    }
    if (!isInsideSubtitle()) {
      const rawText = source.slice(textStart, i);
      // 줄 단위로 분리해 정확한 줄 번호 보고
      let localOffset = textStart;
      for (const seg of rawText.split('\n')) {
        if (seg.trim()) {
          pushFinding(localOffset, 'jsx-text', seg);
        }
        localOffset += seg.length + 1;
      }
    }
  }

  return findings;
}

function main() {
  const noFail = process.argv.includes('--no-fail');
  const files = collectTsxFiles(SRC_DIR);
  const allFindings = [];

  for (const { fullPath, rel } of files) {
    const source = fs.readFileSync(fullPath, 'utf8');
    const lineOffsets = buildLineOffsets(source);
    allFindings.push(...checkLucideImports(source, rel, lineOffsets));
    allFindings.push(...checkJsxTextNodes(source, rel, lineOffsets));
  }

  allFindings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);

  if (allFindings.length === 0) {
    console.log(`[check-child-screens] OK — 검사 파일 ${files.length}개, 금지 요소 0건`);
    process.exit(0);
  }

  for (const item of allFindings) {
    console.log(`${item.file}:${item.line} [${item.kind}] ${item.detail}`);
  }
  console.log(
    `\n[check-child-screens] 요약: 검사 파일 ${files.length}개, 금지 요소 ${allFindings.length}건 검출`,
  );

  process.exit(noFail ? 0 : 1);
}

main();
