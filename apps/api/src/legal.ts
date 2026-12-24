import {
  AI_CONSENT_VERSION, CODE_MINUTES, GUARDIAN_VERSION, LIMITS, PAGES, PDF_LINK_DAYS, TERMS_VERSION,
} from '@telafi/shared';
import { env } from './env.ts';
import { esc, page } from './html.ts';
import LEGAL from './legal/tr.ts';
import { plusQuestions } from './users.ts';

export type LegalKind = keyof typeof PAGES;
/** Metin: paragraf. Dizi: liste. mail: yalnızca destek adresi tanımlıysa görünen paragraf. */
export type Block = string | string[] | { mail: string };
export type Doc = { title: string; intro: string; sections: { h: string; b: Block[] }[] };
export type Pack = { updated: string; more: string; docs: Record<LegalKind, Doc> };

export { LEGAL };
export const LEGAL_KINDS = Object.keys(PAGES) as LegalKind[];
/** Yedek betiği 14 günü dolmuş dosyayı siler; gün yuvarlaması ve günlük tur ile en uzun ömür 16 gündür. */
export const BACKUP_DAYS = 16;

const VERSIONS: Record<LegalKind, string | null> = { privacy: AI_CONSENT_VERSION, notice: GUARDIAN_VERSION, terms: TERMS_VERSION, support: null };
/** Sayılar tek yerden gelir: sınır değişirse sayfa da değişir. */
const VALUES: Record<string, string | number> = {
  freeQuestions: LIMITS.free.questionsPerMonth, freePdf: LIMITS.free.pdfPerMonth,
  pdfDay: LIMITS.plus.pdfPerDay, pdfMonth: LIMITS.plus.pdfPerMonth, linkDays: PDF_LINK_DAYS, codeMinutes: CODE_MINUTES, backupDays: BACKUP_DAYS,
};

const CSS = `main{max-width:680px;overflow-wrap:break-word}h1,h2{hyphens:auto}h1{font-size:clamp(26px,8.5vw,34px)}h2{font-size:21px;line-height:1.25;margin:36px 0 12px}main ul{margin:0 0 16px;padding:0 20px;list-style:disc;background:none;border-radius:0}main li{padding:4px 0;border:0}
nav{display:flex;flex-wrap:wrap;gap:0 20px;margin:0 0 24px;font-size:15px}nav a{display:inline-flex;align-items:center;min-height:44px}
footer{margin-top:40px;padding-top:16px;border-top:1px solid var(--line)}footer nav{margin:0}`;

/** Önce değerler yerleşir, sonra kaçış, en son [metin](adres) bağlantıları. Adres yalnızca https ya da kendi sayfamız olabilir. */
function text(s: string) {
  const email = env.SUPPORT_EMAIL;
  const values: Record<string, string | number> = { ...VALUES, email: '\u0001', seller: env.SELLER_NAME, plusQuestions: plusQuestions(new Date()) };
  const filled = s.replace(/\{(\w+)\}/g, (all, k: string) => (k in values ? String(values[k]) : all));
  return esc(filled)
    .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+|\/[a-z]+)\)/g, (_, label: string, to: string) => `<a href="${to}">${label}</a>`)
    .replaceAll('\u0001', email ? `<a href="mailto:${esc(encodeURI(email))}">${esc(email)}</a>` : '');
}
const block = (b: Block) => {
  if (Array.isArray(b)) return `<ul>${b.map((i) => `<li>${text(i)}</li>`).join('')}</ul>`;
  if (typeof b === 'string') return `<p>${text(b)}</p>`;
  return env.SUPPORT_EMAIL ? `<p>${text(b.mail)}</p>` : '';
};
const day = (iso: string) =>
  new Intl.DateTimeFormat('tr', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

export function legalPage(kind: LegalKind): string {
  const doc = LEGAL.docs[kind];
  const version = VERSIONS[kind];
  const others = LEGAL_KINDS.filter((k) => k !== kind).map((k) => `<a href="${PAGES[k]}">${esc(LEGAL.docs[k].title)}</a>`).join('');
  const body = `<h1>${esc(doc.title)}</h1>${version ? `<p class="m">${esc(LEGAL.updated)}: <time datetime="${version}">${esc(day(version))}</time></p>` : ''}<p>${text(doc.intro)}</p>${
    doc.sections.map((s) => `<h2>${text(s.h)}</h2>${s.b.map((b) => block(b)).join('')}`).join('')
  }<footer><nav aria-label="${esc(LEGAL.more)}">${others}</nav></footer>`;
  return page(doc.title, body).replace('</style>', `${CSS}\n</style>`);
}
