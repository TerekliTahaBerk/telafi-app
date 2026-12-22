export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const FONT = "Figtree, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

/** Mail ve tarayıcı sayfalarının renkleri; telefon karanlık temadaysa ikinci sütun kullanılır. */
const COLORS = {
  ground: ['#FFFFFF', '#0B0D13'], card: ['#FDF1F3', '#151926'], text: ['#16204A', '#F5F6FA'], body: ['#3A4570', '#B8BFD1'], soft: ['#5A648A', '#A0A8BE'],
  line: ['#E3E5ED', '#262A35'], accent: ['#2743D6', '#4966F5'], link: ['#2743D6', '#AEBBFF'], danger: ['#B51F3D', '#FFB3BD'],
} as const;
type Name = keyof typeof COLORS;
const vars = (i: 0 | 1) => (Object.keys(COLORS) as Name[]).map((n) => `--${n}:${COLORS[n][i]}`).join(';');

/** Tarayıcıda açılan sayfalar: veli onayı, süresi dolmuş bağlantı. */
export const page = (title: string, body: string) => `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} · Telafi</title>
<style>
:root{color-scheme:light dark;${vars(0)}}@media (prefers-color-scheme:dark){:root{${vars(1)}}}
*{box-sizing:border-box}body{margin:0;background:var(--ground);color:var(--text);font:17px/1.55 ${FONT}}
main{max-width:560px;margin:0 auto;padding:40px 20px 56px}h1{font-size:34px;line-height:1.1;letter-spacing:-.02em;margin:0 0 16px}
p{margin:0 0 16px}.m{color:var(--soft);font-size:15px}ul{list-style:none;margin:24px 0;padding:4px 20px;border-radius:28px;background:var(--card)}li{padding:14px 0;color:var(--body)}li+li{border-top:1px solid var(--line)}
button{width:100%;min-height:54px;border:0;border-radius:27px;background:var(--accent);color:#fff;font:700 17px ${FONT};cursor:pointer}
button.r{background:none;color:var(--danger);border:1px solid var(--danger)}button.s{background:none;color:var(--link)}
label{display:flex;gap:12px;align-items:flex-start;margin:0 0 16px}input{width:24px;height:24px;flex:none;margin:1px 0 0}
form{margin:0 0 24px}hr{border:0;border-top:1px solid var(--line);margin:32px 0}a{color:var(--link)}:focus-visible{outline:3px solid var(--link);outline-offset:2px}
</style></head><body><main>${body}</main></body></html>`;

// Mail programlarının çoğu değişken ve sınıf kuralı tanımaz: açık renkler etikete yazılır, karanlık olanlar medya sorgusuyla üstüne gelir.
const CLASSES = {
  g: { background: 'ground', color: 'text' }, p: { color: 'body' }, s: { color: 'soft' }, k: { background: 'card' }, l: { 'border-color': 'line' }, d: { background: 'accent' },
} satisfies Record<string, Partial<Record<'background' | 'color' | 'border-color', Name>>>;
const DARK = Object.entries(CLASSES).map(([name, rule]) => `.${name}{${Object.entries(rule).map(([k, v]) => `${k}:${COLORS[v][1]}!important`).join(';')}${name === 'd' ? ';color:#FFFFFF!important' : ''}}`).join('');

export const mailP = (html: string) => `<p class="p" style="margin:0 0 22px;font-size:17px;line-height:1.55;color:${COLORS.body[0]}">${html}</p>`;
export const mailNote = (html: string) => `<p class="s" style="margin:24px 0 0;font-size:14px;line-height:1.5;color:${COLORS.soft[0]}">${html}</p>`;
export const mailButton = (href: string, label: string) =>
  `<p style="margin:0 0 20px"><a class="d" href="${esc(href)}" style="display:inline-block;padding:17px 36px;border-radius:27px;background:${COLORS.accent[0]};color:#FFFFFF;font-size:17px;font-weight:700;text-decoration:none">${esc(label)}</a></p>`;
/** Satırları ince çizgiyle ayrılan kart; `value` sağda yazılır. */
export const mailRows = (rows: { label: string; value?: string }[]) => {
  const cell = (i: number, more = '') => `style="padding:15px 0;font-size:16px;line-height:1.45${i ? `;border-top:1px solid ${COLORS.line[0]}` : ''}${more}"`;
  const row = ({ label, value }: (typeof rows)[number], i: number) => `<tr><td${i ? ' class="l"' : ''} ${cell(i, value ? ';font-weight:600' : '')}>${esc(label)}</td>${value ? `<td align="right"${i ? ' class="l"' : ''} ${cell(i, ';font-weight:600;white-space:nowrap')}><span class="s" style="color:${COLORS.soft[0]}">${esc(value)}</span></td>` : ''}</tr>`;
  return `<table class="k" role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;border-collapse:separate;border-radius:28px;background:${COLORS.card[0]}"><tr><td style="padding:4px 20px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows.map(row).join('')}</table></td></tr></table>`;
};
export const mailHtml = (title: string, body: string) => `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${esc(title)}</title>
<style>:root{color-scheme:light dark}@media (prefers-color-scheme:dark){${DARK}}</style></head>
<body class="g" style="margin:0;background:${COLORS.ground[0]};color:${COLORS.text[0]};font-family:${FONT}"><div lang="tr" style="max-width:600px;margin:0 auto;padding:36px 32px 28px">
<h1 style="margin:0 0 22px;font-size:38px;line-height:1.08;letter-spacing:-0.02em">${esc(title)}</h1>${body}</div></body></html>`;
