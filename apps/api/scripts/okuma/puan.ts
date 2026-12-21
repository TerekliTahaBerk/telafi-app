/** Aynı ifadenin farklı yazılışlarını birleştirir; harf, rakam ve işaret farkını saklar. */
export function canon(s: string) {
  return s.normalize('NFC').replace(/\\(?:left|right|,|;|!|quad|displaystyle)(?![a-zA-Z])/g, '').replace(/\\(?:mathrm|text|mathit|operatorname)\s*/g, '').replace(/\\[dt]frac/g, '\\frac')
    .replace(/\\(?:to|rightarrow|longrightarrow)(?![a-zA-Z])/g, '→').replace(/\\cdot(?![a-zA-Z])|\\times(?![a-zA-Z])/g, '·').replace(/\\%/g, '%').replace(/\^\\circ|\^\{\\circ\}/g, '°').replace(/\\(?:l|r)?vert(?![a-zA-Z])/g, '|')
    .replace(/[“”„"«»]/g, '"').replace(/[’‘`]/g, "'").replace(/[-–—_.…]{3,}|…/g, '----').replace(/−/g, '-').replace(/[${}\s]/g, '');
}
export function similarity(a: string, b: string) {
  const [x, y] = [canon(a), canon(b)];
  let row = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const next = [i];
    for (let j = 1; j <= y.length; j++) next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (x[i - 1] === y[j - 1] ? 0 : 1));
    row = next;
  }
  return 1 - row[y.length]! / Math.max(1, x.length, y.length);
}
