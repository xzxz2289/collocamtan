export type MathToken =
  | { kind: 'text'; value: string }
  | { kind: 'inline'; value: string }
  | { kind: 'display'; value: string };

/**
 * Splits prose containing $...$ (inline) and $$...$$ (display) LaTeX math delimiters
 * into typed tokens. Also preserves explicit line breaks for readable proofs.
 */
export function tokenizeMathText(input: string): MathToken[] {
  const tokens: MathToken[] = [];
  let i = 0;
  let textStart = 0;

  while (i < input.length) {
    if (input[i] === '$' && (i === 0 || input[i - 1] !== '\\')) {
      const isDisplay = input[i + 1] === '$';
      const delim = isDisplay ? '$$' : '$';
      const startContent = i + delim.length;
      let endIdx = -1;

      let j = startContent;
      while (j < input.length) {
        if (input[j] === '\\') {
          j += 2;
          continue;
        }
        if (isDisplay && input[j] === '$' && input[j + 1] === '$') {
          endIdx = j;
          break;
        }
        if (!isDisplay && input[j] === '$') {
          endIdx = j;
          break;
        }
        j += 1;
      }

      if (endIdx !== -1) {
        if (i > textStart) {
          tokens.push({ kind: 'text', value: input.slice(textStart, i) });
        }
        const mathContent = input.slice(startContent, endIdx).trim();
        if (mathContent.length > 0) {
          tokens.push({
            kind: isDisplay ? 'display' : 'inline',
            value: mathContent,
          });
        }
        i = endIdx + delim.length;
        textStart = i;
        continue;
      }
    }
    i += 1;
  }

  if (textStart < input.length) {
    tokens.push({ kind: 'text', value: input.slice(textStart) });
  }

  return tokens;
}

/**
 * Checks that every $ and $$ delimiter is properly paired.
 */
export function hasBalancedMathDelimiters(input: string): boolean {
  let i = 0;
  let inDisplay = false;
  let inInline = false;

  while (i < input.length) {
    if (input[i] === '\\') {
      i += 2;
      continue;
    }
    if (input[i] === '$') {
      if (input[i + 1] === '$' && !inInline) {
        inDisplay = !inDisplay;
        i += 2;
        continue;
      }
      if (!inDisplay) {
        inInline = !inInline;
        i += 1;
        continue;
      }
    }
    i += 1;
  }
  return !inDisplay && !inInline;
}

/**
 * Detects bare textbook equation references such as (1.1), (30.6), (40.5).
 * Used in unit tests to guarantee every formula is written out in full.
 */
export const BARE_FORMULA_REF_REGEX = /\(\d{1,2}\.\d{1,2}\)/g;

export function findBareFormulaRefs(text: string): string[] {
  const matches = text.match(BARE_FORMULA_REF_REGEX);
  return matches ? [...matches] : [];
}
