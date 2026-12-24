import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { CODE_MINUTES, PDF_LINK_DAYS } from '@telafi/shared';
import { Resend } from 'resend';
import { env, isProd } from './env.ts';
import { ApiFail } from './errors.ts';
import { esc, mailButton, mailHtml, mailNote, mailP, mailRows } from './html.ts';
import { log } from './log.ts';
import type { SaleEvent, Summary } from './summary.ts';
import { t } from './texts.ts';

export type Mail = { to: string; subject: string; html: string; text: string; idempotencyKey?: string };
const allow = env.MAIL_ALLOW_ONLY?.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : undefined;
export const mailReady = Boolean(resend);

/** Testler gönderilen mailleri görmek için bunu değiştirir. */
let transport = async (m: Mail): Promise<void> => {
  if (!resend) {
    if (isProd) throw new Error('RESEND_API_KEY yok');
    await mkdir('tmp/mail', { recursive: true });
    await writeFile(`tmp/mail/${Date.now()}-${randomUUID().slice(0, 8)}.html`, m.html);
    return;
  }
  const { error } = await resend.emails.send(
    { from: env.MAIL_FROM, to: m.to, subject: m.subject, html: m.html, text: m.text, ...(env.SUPPORT_EMAIL ? { replyTo: env.SUPPORT_EMAIL } : {}) },
    m.idempotencyKey ? { idempotencyKey: m.idempotencyKey } : undefined,
  );
  if (error) throw new Error(`Resend: ${error.name}`);
};
export const setTransport = (fn: typeof transport) => { transport = fn; };

export async function sendMail(m: Mail) {
  if (allow && !allow.includes(m.to.toLowerCase())) {
    log('warn', 'mail_blocked_by_allow_list');
    throw new ApiFail('mail_failed');
  }
  try {
    await transport(m);
  } catch (e) {
    log('error', 'mail_failed', { message: (e as Error).message });
    throw new ApiFail('mail_failed');
  }
}

export const codeMail = (to: string, code: string): Mail => {
  const body = t('code.body', { minutes: CODE_MINUTES });
  return {
    to,
    subject: t('code.subject'),
    html: mailHtml(t('code.title'),
      `<p style="margin:0 0 20px;font-size:40px;font-weight:700;letter-spacing:0.2em">${code}</p>${mailP(esc(body))}${mailNote(esc(t('code.ignore')))}`),
    text: `${t('code.title')}: ${code}\n\n${body}\n\n${t('code.ignore')}`,
  };
};

export const guardianMail = (to: string, studentEmail: string, url: string): Mail => {
  const items = [t('guardian.item1'), t('guardian.item2'), t('guardian.item3')];
  const body = t('guardian.body', { email: studentEmail });
  return {
    to,
    subject: t('guardian.subject'),
    html: mailHtml(t('guardian.title'),
      `${mailP(esc(body))}${mailRows(items.map((label) => ({ label })))}${mailButton(url, t('guardian.button'))}${mailNote(`${esc(t('guardian.ignore'))}<br><br>${esc(t('guardian.keep'))}`)}`),
    text: [body, ...items.map((i) => `- ${i}`), url, t('guardian.ignore'), t('guardian.keep')].join('\n\n'),
  };
};

export type PdfMail = { id: string; url: string; count: number; answerKey: boolean; topics: { name: string; n: number }[] };
export const pdfMail = (to: string, p: PdfMail): Mail => {
  const body = `${t('pdf.body', { n: p.count })}${p.answerKey ? ` ${t('pdf.answers')}` : ''}`;
  const footer = t('pdf.footer', { days: PDF_LINK_DAYS });
  return {
    to,
    subject: t('pdf.subject', { n: p.count }),
    html: mailHtml(t('pdf.title'), `${mailP(esc(body))}${mailRows(p.topics.map((x) => ({ label: x.name, value: t('pdf.count', { n: x.n }) })))}${mailButton(p.url, t('pdf.button'))}${mailNote(esc(footer))}`),
    text: [t('pdf.title'), body, p.topics.map((x) => `- ${x.name}: ${t('pdf.count', { n: x.n })}`).join('\n'), p.url, footer].join('\n\n'),
    idempotencyKey: `pdf-${p.id}`,
  };
};

/** Ödenen tutarın Apple payı ve vergiler düştükten sonra kalan kısmı (App Store Connect fiyat tablosu, 119,99 -> 68,24). Yüzde 15 komisyon başlayınca 0.6906 olur. */
const APPLE_NET = 0.5687;
const money = (n: number, digits = 2) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
const ALWAYS: SaleEvent[] = ['new', 'renewed', 'off'];
const SOMETIMES: SaleEvent[] = ['on', 'failed', 'ended', 'refund', 'unrefund'];
export const summaryMail = (to: string, s: Summary): Mail => {
  const date = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('tr-TR', { ...o, timeZone: 'UTC' }).format(new Date(s.day));
  const month = date({ month: 'long' }), day = date({ day: 'numeric', month: 'long', weekday: 'long' });
  const fresh = s.events.new ?? 0;
  const title = fresh ? t('summary.new', { n: fresh }) : t('summary.none');
  const body = s.paid < 0 ? t('summary.refunded', { day, paid: money(-s.paid) })
    : fresh || s.events.renewed ? t('summary.body', { day, paid: money(s.paid), net: money(s.paid * APPLE_NET, 0) }) : t('summary.unpaid', { day });
  const events = [...ALWAYS, ...SOMETIMES.filter((e) => s.events[e])].map((e) => ({ label: t(`summary.event.${e}`), value: String(s.events[e] ?? 0) }));
  const now = [
    { label: t('summary.active'), value: String(s.active.monthly + s.active.yearly) },
    { label: t('summary.monthly'), value: String(s.active.monthly) },
    { label: t('summary.yearly'), value: String(s.active.yearly) },
    { label: t('summary.renewing'), value: String(s.active.renewing) },
    { label: t('summary.monthPaid', { month }), value: `${money(s.monthPaid)} TL` },
    { label: t('summary.monthNet', { month }), value: t('summary.about', { net: money(s.monthPaid * APPLE_NET, 0) }) },
  ];
  const lines = (list: typeof now) => list.map((r) => `${r.label}: ${r.value}`).join('\n');
  return {
    to,
    subject: `${date({ day: 'numeric', month: 'long' })}: ${title.toLocaleLowerCase('tr-TR')}${s.paid ? `, ${money(s.paid)} TL` : ''}`,
    html: mailHtml(title, `${mailP(esc(body))}${mailRows(events)}${mailRows(now)}${mailNote(esc(t('summary.footer')))}`),
    text: [title, body, lines(events), lines(now), t('summary.footer')].join('\n\n'),
    idempotencyKey: `summary-${s.day}`,
  };
};
