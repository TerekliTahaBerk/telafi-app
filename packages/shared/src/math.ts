export type Segment = { type: 'text'; value: string } | { type: 'math'; value: string; display: boolean };

/**
 * Soru metnini düz yazı ve LaTeX parçalarına ayırır. `$...$` satır içi, `$$...$$` ayrı satır.
 * Kapanmamış ya da boş `$` düz yazı sayılır; `\$` gerçek dolar işaretidir.
 */
export function splitMath(input: string): Segment[] {
  const out: Segment[] = [];
  const text = (v: string) => {
    if (!v) return;
    const last = out.at(-1);
    if (last?.type === 'text') last.value += v;
    else out.push({ type: 'text', value: v });
  };
  let i = 0;
  while (i < input.length) {
    if (input.startsWith('\\$', i)) { text('$'); i += 2; continue; }
    if (input[i] !== '$') {
      let j = i;
      while (j < input.length && input[j] !== '$' && !input.startsWith('\\$', j)) j++;
      text(input.slice(i, j)); i = j; continue;
    }
    const fence = input.startsWith('$$', i) ? '$$' : '$';
    let end = i + fence.length;
    while (end < input.length && !(input.startsWith(fence, end) && input[end - 1] !== '\\')) end++;
    const body = input.slice(i + fence.length, end).trim();
    if (end >= input.length || !body) { text(fence); i += fence.length; continue; }
    out.push({ type: 'math', value: body, display: fence === '$$' });
    i = end + fence.length;
  }
  return out;
}

export const hasMath = (s: string) => splitMath(s).some((x) => x.type === 'math');

const WORDS: [RegExp, string][] = [
  // Üs ve alt simge önce açılır; içlerindeki süslü parantez kesri ve kökü bozmasın.
  [/\^\{(-?[\p{L}\p{N}]+)\}/gu, '^$1'], [/\^\{([^{}\\°]+)\}/g, '^($1)'], [/_\{([^{}\\]*)\}/g, '$1'],
  [/\\d?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)'],
  [/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, '$1√($2)'],
  [/\\sqrt\s*\{([^{}]*)\}/g, '√($1)'],
  [/\\(?:text|mathrm|operatorname)\s*\{([^{}]*)\}/g, '$1'],
  [/\\cdot|\\times/g, '×'], [/\\div/g, '÷'], [/\\pm/g, '±'],
  [/\\leq?\b/g, '≤'], [/\\geq?\b/g, '≥'], [/\\neq?\b/g, '≠'], [/\\approx/g, '≈'],
  [/\\perp/g, '⊥'], [/\\parallel/g, '∥'], [/\\angle/g, '∠'], [/\\triangle/g, '△'],
  [/\\circ/g, '°'], [/\\pi\b/g, 'π'], [/\\alpha/g, 'α'], [/\\beta/g, 'β'], [/\\theta/g, 'θ'],
  [/\\infty/g, '∞'], [/\\in\b/g, '∈'], [/\\cup/g, '∪'], [/\\cap/g, '∩'], [/\\(?:left|right|,|;|!|quad)/g, ''],
];

/** Liste satırı ve VoiceOver için LaTeX'siz tek satır metin. */
export function plainText(input: string): string {
  return splitMath(input)
    .map((s) => {
      if (s.type === 'text') return s.value;
      let v = s.value;
      for (let k = 0; k < 3; k++) for (const [re, to] of WORDS) v = v.replace(re, to);
      return v.replace(/\^\{?°\}?/g, '°').replace(/\^\{([^{}]*)\}/g, '^$1').replace(/_\{([^{}]*)\}/g, '$1').replace(/[{}\\]/g, '');
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}
