import {
  AI_CONSENT_VERSION, CODE_MINUTES, GUARDIAN_VERSION, isRtl, LIMITS, LOCALES, type Locale, PAGES, PDF_LINK_DAYS, TERMS_VERSION,
} from '@telafi/shared';
import { env } from './env.ts';
import { esc, page } from './html.ts';
import ar from './legal/ar.ts';
import de from './legal/de.ts';
import en from './legal/en.ts';
import ru from './legal/ru.ts';
import tr from './legal/tr.ts';

export type LegalKind = keyof typeof PAGES;
/** Metin: paragraf. Dizi: liste. mail: yalnızca destek adresi tanımlıysa görünen paragraf. */
export type Block = string | string[] | { mail: string };
export type Doc = { title: string; intro: string; sections: { h: string; b: Block[] }[] };
export type Pack = { updated: string; languages: string; more: string; docs: Record<LegalKind, Doc> };

export const LEGAL: Record<Locale, Pack> = { tr, en, de, ar, ru };
export const LEGAL_KINDS = Object.keys(PAGES) as LegalKind[];
/** Yedek betiği 14 günü dolmuş dosyayı siler; gün yuvarlaması ve günlük tur ile en uzun ömür 16 gündür. */
export const BACKUP_DAYS = 16;

const NAMES: Record<Locale, string> = { tr: 'Türkçe', en: 'English', de: 'Deutsch', ar: 'العربية', ru: 'Русский' };
const VERSIONS: Record<LegalKind, string | null> = { privacy: AI_CONSENT_VERSION, notice: GUARDIAN_VERSION, terms: TERMS_VERSION, support: null };
/** Sayılar tek yerden gelir: sınır değişirse sayfa da değişir. */
const VALUES: Record<string, string | number> = {
  freeQuestions: LIMITS.free.questionsPerMonth, freePdf: LIMITS.free.pdfPerMonth, plusQuestions: LIMITS.plus.questionsPerMonth,
  pdfDay: LIMITS.plus.pdfPerDay, pdfMonth: LIMITS.plus.pdfPerMonth, linkDays: PDF_LINK_DAYS, codeMinutes: CODE_MINUTES, backupDays: BACKUP_DAYS,
};

const CSS = `main{max-width:680px;overflow-wrap:break-word}h1,h2{hyphens:auto}h1{font-size:clamp(26px,8.5vw,34px)}h2{font-size:21px;line-height:1.25;margin:36px 0 12px}main ul{margin:0 0 16px;padding:0 20px;list-style:disc;border:0}main li{padding:4px 0;border:0}
nav{display:flex;flex-wrap:wrap;gap:0 20px;margin:0 0 24px;font-size:15px}nav a{display:inline-flex;align-items:center;min-height:44px}nav a[aria-current]{color:#16204A;font-weight:700;text-decoration:none}
footer{margin-top:40px;padding-top:16px;border-top:1px solid #D5DBEA}footer nav{margin:0}`;

const href = (path: string, l: Locale) => `${path}?dil=${l}`;
/** Önce değerler yerleşir, sonra kaçış, en son [metin](adres) bağlantıları. Adres yalnızca https ya da kendi sayfamız olabilir. */
function text(s: string, l: Locale) {
  const email = env.SUPPORT_EMAIL;
  const filled = s.replace(/\{(\w+)\}/g, (all, k: string) => (k === 'email' ? '\u0001' : k === 'seller' ? env.SELLER_NAME : k in VALUES ? String(VALUES[k]) : all));
  return esc(filled)
    .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+|\/[a-z]+)\)/g, (_, label: string, to: string) => `<a href="${to.startsWith('/') ? href(to, l) : to}">${label}</a>`)
    .replaceAll('\u0001', email ? `<a href="mailto:${esc(encodeURI(email))}"><bdi dir="ltr">${esc(email)}</bdi></a>` : '');
}
const block = (b: Block, l: Locale) => {
  if (Array.isArray(b)) return `<ul>${b.map((i) => `<li>${text(i, l)}</li>`).join('')}</ul>`;
  if (typeof b === 'string') return `<p>${text(b, l)}</p>`;
  return env.SUPPORT_EMAIL ? `<p>${text(b.mail, l)}</p>` : '';
};
const day = (iso: string, l: Locale) =>
  new Intl.DateTimeFormat(l === 'ar' ? 'ar-u-nu-latn' : l, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

export function legalPage(kind: LegalKind, locale: Locale): string {
  const pack = LEGAL[locale];
  const doc = pack.docs[kind];
  const version = VERSIONS[kind];
  const languages = LOCALES.map((l) =>
    `<a href="${href(PAGES[kind], l)}" lang="${l}" hreflang="${l}" dir="${isRtl(l) ? 'rtl' : 'ltr'}"${l === locale ? ' aria-current="page"' : ''}>${NAMES[l]}</a>`).join('');
  const others = LEGAL_KINDS.filter((k) => k !== kind).map((k) => `<a href="${href(PAGES[k], locale)}">${esc(pack.docs[k].title)}</a>`).join('');
  const body = `<nav aria-label="${esc(pack.languages)}">${languages}</nav><h1>${esc(doc.title)}</h1>${version ? `<p class="m">${esc(pack.updated)}: <time datetime="${version}">${esc(day(version, locale))}</time></p>` : ''}<p>${text(doc.intro, locale)}</p>${
    doc.sections.map((s) => `<h2>${text(s.h, locale)}</h2>${s.b.map((b) => block(b, locale)).join('')}`).join('')
  }<footer><nav aria-label="${esc(pack.more)}">${others}</nav></footer>`;
  return page(locale, doc.title, body).replace('</style>', `${CSS}\n</style>`);
}
