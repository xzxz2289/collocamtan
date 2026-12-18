import katex from 'katex';
import { Fragment, useMemo } from 'react';
import { tokenizeMathText, type MathToken } from '../utils/mathText';

interface MathTextProps {
  text: string;
  className?: string;
}

function renderBoldText(segment: string, keyPrefix: string) {
  const parts = segment.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={`${keyPrefix}-b-${idx}`}
          className="font-semibold text-[#141923] dark:text-[#E6EDF3]"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={`${keyPrefix}-t-${idx}`}>{part}</Fragment>;
  });
}

function renderKaTeX(latex: string, displayMode: boolean): string {
  return katex.renderToString(latex, {
    displayMode,
    throwOnError: false,
    trust: false,
    strict: 'ignore',
  });
}

function InlineTokens({ text, keyPrefix }: { text: string; keyPrefix: string }) {
  const tokens = useMemo<MathToken[]>(() => tokenizeMathText(text), [text]);

  return (
    <>
      {tokens.map((token, idx) => {
        if (token.kind === 'text') {
          return <Fragment key={`${keyPrefix}-${idx}`}>{renderBoldText(token.value, `${keyPrefix}-${idx}`)}</Fragment>;
        }
        const html = renderKaTeX(token.value, token.kind === 'display');
        if (token.kind === 'display') {
          return (
            <span
              key={`${keyPrefix}-${idx}`}
              className="block my-2 overflow-x-auto max-w-full"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return (
          <span
            key={`${keyPrefix}-${idx}`}
            className="inline-block align-baseline max-w-full"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </>
  );
}

interface ParsedBlock {
  kind: 'paragraph' | 'ul' | 'ol' | 'display';
  lines: string[];
}

function parseBlocks(input: string): ParsedBlock[] {
  const normalized = input.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const blocks: ParsedBlock[] = [];
  const rawParagraphs = normalized.split(/\n{2,}/);

  for (const para of rawParagraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    // Standalone display formula block
    if (
      trimmed.startsWith('$$') &&
      trimmed.endsWith('$$') &&
      trimmed.indexOf('$$', 2) === trimmed.length - 2
    ) {
      blocks.push({ kind: 'display', lines: [trimmed.slice(2, -2).trim()] });
      continue;
    }

    const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);
    const allBullet = lines.length > 0 && lines.every((l) => /^[-•]\s+/.test(l));
    const allOrdered = lines.length > 0 && lines.every((l) => /^\d+[.)]\s+/.test(l));

    if (allBullet) {
      blocks.push({
        kind: 'ul',
        lines: lines.map((l) => l.replace(/^[-•]\s+/, '')),
      });
      continue;
    }

    if (allOrdered) {
      blocks.push({
        kind: 'ol',
        lines: lines.map((l) => l.replace(/^\d+[.)]\s+/, '')),
      });
      continue;
    }

    // Mixed paragraph + list items: flush line-by-line into cohesive groups
    let currentKind: ParsedBlock['kind'] | null = null;
    let currentLines: string[] = [];

    const flush = () => {
      if (currentKind && currentLines.length > 0) {
        blocks.push({ kind: currentKind, lines: currentLines });
      }
      currentKind = null;
      currentLines = [];
    };

    for (const line of lines) {
      if (/^[-•]\s+/.test(line)) {
        if (currentKind !== 'ul') {
          flush();
          currentKind = 'ul';
        }
        currentLines.push(line.replace(/^[-•]\s+/, ''));
      } else if (/^\d+[.)]\s+/.test(line)) {
        if (currentKind !== 'ol') {
          flush();
          currentKind = 'ol';
        }
        currentLines.push(line.replace(/^\d+[.)]\s+/, ''));
      } else {
        if (currentKind !== 'paragraph') {
          flush();
          currentKind = 'paragraph';
        }
        currentLines.push(line);
      }
    }
    flush();
  }

  return blocks;
}

export function MathText({ text, className = '' }: MathTextProps) {
  const blocks = useMemo(() => parseBlocks(text), [text]);

  return (
    <div className={`space-y-3 leading-relaxed break-words ${className}`}>
      {blocks.map((block, bIdx) => {
        if (block.kind === 'display') {
          const html = renderKaTeX(block.lines[0], true);
          return (
            <div
              key={`b-${bIdx}`}
              className="overflow-x-auto max-w-full py-1"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        if (block.kind === 'ul') {
          return (
            <ul key={`b-${bIdx}`} className="list-disc pl-5 space-y-1.5">
              {block.lines.map((line, lIdx) => (
                <li key={`b-${bIdx}-l-${lIdx}`}>
                  <InlineTokens text={line} keyPrefix={`b-${bIdx}-l-${lIdx}`} />
                </li>
              ))}
            </ul>
          );
        }

        if (block.kind === 'ol') {
          return (
            <ol key={`b-${bIdx}`} className="list-decimal pl-5 space-y-1.5">
              {block.lines.map((line, lIdx) => (
                <li key={`b-${bIdx}-l-${lIdx}`}>
                  <InlineTokens text={line} keyPrefix={`b-${bIdx}-l-${lIdx}`} />
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={`b-${bIdx}`} className="space-y-1">
            {block.lines.map((line, lIdx) => (
              <Fragment key={`b-${bIdx}-p-${lIdx}`}>
                {lIdx > 0 && <br />}
                <InlineTokens text={line} keyPrefix={`b-${bIdx}-p-${lIdx}`} />
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
