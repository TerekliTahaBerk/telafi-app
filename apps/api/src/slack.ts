import { env } from './env.ts';
import { ApiFail } from './errors.ts';
import { limit } from './limit.ts';
import { log } from './log.ts';

/** Kişinin kimliği bilerek yoktur: Slack'e gitmez. Metin ve yığın temizlenmiş gelir. */
export type Notice = { fingerprint: string; source: 'app' | 'server'; kind: string; place: string; message: string; stack: string; version?: string; os?: string; at: Date; before: Date | null };

const DAY = 86_400_000;
const HOURLY = 20;
const time = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'short', timeStyle: 'medium' });
/** Uygulamadan gelen metin güvenilmez: kanala seslenemesin, bağlantı ekleyemesin, kod kutusunu kapatamasın. */
const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/`/g, "'");

function title({ kind, at, before }: Notice): string | undefined {
  if (!before) return 'Yeni hata';
  if (at.getTime() - before.getTime() > DAY) return 'Hata geri geldi';
  return kind === 'crash' ? 'Hata sürüyor' : undefined;
}

function text(head: string, n: Notice): string {
  const app = [n.version, n.os].filter(Boolean).join(' · ');
  return [
    `*${head}* · ${n.source} · ${safe(n.kind)}`,
    ...(n.place ? [`Yer: ${safe(n.place)}`] : []),
    ...(app ? [`Sürüm: ${safe(app)}`] : []),
    `Saat: ${time.format(n.at)}`,
    `\`\`\`${safe([n.message, ...n.stack.split('\n').filter(Boolean).slice(0, 5)].join('\n'))}\`\`\``,
  ].join('\n');
}

/** Sınırlar veritabanında durur: api ve worker ayrı süreçlerdir, çöken süreç de belleğindekini unutur. */
const free = (key: string, max: number, seconds: number) => limit(key, max, seconds).then(() => true, (e) => {
  if (e instanceof ApiFail) return false;
  throw e;
});

async function send(url: string, n: Notice) {
  const head = title(n);
  if (!head || !(await free(`slack:${n.fingerprint}`, 1, 600))) return;
  if (!(await free('slack', HOURLY, 3600))) return log('warn', 'slack_limit', { source: n.source, kind: n.kind });
  const res = await fetch(url, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: text(head, n), unfurl_links: false, unfurl_media: false }), signal: AbortSignal.timeout(3000),
  });
  if (!res.ok) log('warn', 'slack_failed', { reason: String(res.status) });
}

const sending = new Set<Promise<void>>();
/** Beklenmez, hata fırlatmaz. Adres gizlidir; hata metninde geçebildiği için günlüğe yalnızca hatanın adı yazılır. */
export function toSlack(n: Notice) {
  const url = env.SLACK_ERROR_WEBHOOK_URL;
  if (!url) return;
  const job = send(url, n).catch((e: Error) => log('warn', 'slack_failed', { reason: e.name })).finally(() => sending.delete(job));
  sending.add(job);
}
/** Yoldaki bildirimler bitince döner. Süreç kapanmadan önce ve testlerde beklenir. */
export const slackSent = async () => { await Promise.all(sending); };
