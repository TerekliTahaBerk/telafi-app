import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { CODE_MINUTES, type Locale } from '@telafi/shared';
import { Resend } from 'resend';
import { env, isProd } from './env.ts';
import { ApiFail } from './errors.ts';
import { esc, ltr, mailButton, mailHtml, mailNote, mailP } from './html.ts';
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

export const codeMail = (to: string, code: string, l: Locale): Mail => {
  const body = t(l, 'code.body', { minutes: CODE_MINUTES });
  return {
    to,
    subject: t(l, 'code.subject'),
    html: mailHtml(l, t(l, 'code.title'),
      `<p dir="ltr" style="margin:0 0 20px;font-size:40px;font-weight:700;letter-spacing:0.2em">${code}</p>${mailP(esc(body))}${mailNote(esc(t(l, 'code.ignore')))}`),
    text: `${t(l, 'code.title')}: ${code}\n\n${body}\n\n${t(l, 'code.ignore')}`,
  };
};

export const guardianMail = (to: string, studentEmail: string, url: string, l: Locale): Mail => {
  const items = [t(l, 'guardian.item1'), t(l, 'guardian.item2'), t(l, 'guardian.item3')];
  const body = (email: string) => t(l, 'guardian.body', { email });
  // Adres kaçışlı metne sonradan yerleştirilir; öğrencinin yazdığı hiçbir şey HTML olarak çalışmaz.
  const html = esc(body('\u0001')).replace('\u0001', ltr(studentEmail));
  return {
    to,
    subject: t(l, 'guardian.subject'),
    html: mailHtml(l, t(l, 'guardian.title'),
      `${mailP(html)}<ul style="margin:0 0 24px;padding:0;list-style:none;border-top:1px solid #D5DBEA">${items.map((i) => `<li style="margin:0;padding:14px 0;border-bottom:1px solid #D5DBEA;font-size:16px;line-height:1.45">${esc(i)}</li>`).join('')}</ul>${mailButton(url, t(l, 'guardian.button'))}${mailNote(`${esc(t(l, 'guardian.ignore'))}<br><br>${esc(t(l, 'guardian.keep'))}`)}`),
    text: [body(studentEmail), ...items.map((i) => `- ${i}`), url, t(l, 'guardian.ignore'), t(l, 'guardian.keep')].join('\n\n'),
  };
};
