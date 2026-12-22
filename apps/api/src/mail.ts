import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { CODE_MINUTES, PDF_LINK_DAYS } from '@telafi/shared';
import { Resend } from 'resend';
import { env, isProd } from './env.ts';
import { ApiFail } from './errors.ts';
import { esc, mailButton, mailHtml, mailNote, mailP } from './html.ts';
import { log } from './log.ts';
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
      `${mailP(esc(body))}<ul style="margin:0 0 24px;padding:0;list-style:none;border-top:1px solid #D5DBEA">${items.map((i) => `<li style="margin:0;padding:14px 0;border-bottom:1px solid #D5DBEA;font-size:16px;line-height:1.45">${esc(i)}</li>`).join('')}</ul>${mailButton(url, t('guardian.button'))}${mailNote(`${esc(t('guardian.ignore'))}<br><br>${esc(t('guardian.keep'))}`)}`),
    text: [body, ...items.map((i) => `- ${i}`), url, t('guardian.ignore'), t('guardian.keep')].join('\n\n'),
  };
};

export type PdfMail = { id: string; url: string; count: number; answerKey: boolean; topics: { name: string; n: number }[] };
export const pdfMail = (to: string, p: PdfMail): Mail => {
  const body = `${t('pdf.body', { n: p.count })}${p.answerKey ? ` ${t('pdf.answers')}` : ''}`;
  const footer = t('pdf.footer', { days: PDF_LINK_DAYS });
  const line = (x: { name: string; n: number }, i: number) => `<tr style="background:${i % 2 ? '#ffffff' : '#FDF1F3'}"><td style="padding:15px 12px;border-bottom:1px solid #EFB6C1;font-size:16px;font-weight:600">${esc(x.name)}</td><td align="right" style="padding:15px 12px;border-bottom:1px solid #EFB6C1;font-size:16px;font-weight:600;white-space:nowrap">${esc(t('pdf.count', { n: x.n }))}</td></tr>`;
  return {
    to,
    subject: t('pdf.subject', { n: p.count }),
    html: mailHtml(t('pdf.title'), `${mailP(esc(body))}<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;border-collapse:collapse;border-top:1px solid #EFB6C1">${p.topics.map(line).join('')}</table>${mailButton(p.url, t('pdf.button'))}${mailNote(esc(footer))}`),
    text: [t('pdf.title'), body, p.topics.map((x) => `- ${x.name}: ${t('pdf.count', { n: x.n })}`).join('\n'), p.url, footer].join('\n\n'),
    idempotencyKey: `pdf-${p.id}`,
  };
};
