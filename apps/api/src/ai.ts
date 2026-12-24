import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { z } from 'zod';
import { assertAiAllowed } from './access.ts';
import { type Db, one, pool } from './db.ts';
import { env } from './env.ts';
import { ApiFail } from './errors.ts';
import { log } from './log.ts';
import { reportCaught, type ServerProblem } from './problems.ts';
import { plan } from './users.ts';

/** 1M token başına dolar: girdi, çıktı, önbellek okuma, önbellek yazma. platform.claude.com fiyat sayfası, 2026-12-22. */
const PRICES: Record<string, [number, number, number, number]> = {
  'claude-haiku-5-5': [0.1, 0.5, 0.01, 0.125],
  'claude-sonnet-5-6': [2, 10, 0.1, 2.5],
  'claude-opus-5-6': [4, 20, 0.2, 5],
};
/** `cacheWriteHour`, `cacheWrite` içindeki bir saatlik kısımdır; iki kat girdi fiyatından yazılır. */
export type Usage = { input: number; output: number; cacheRead: number; cacheWrite: number; cacheWriteHour?: number };
export const costUsd = (model: string, u: Usage) => {
  const p = PRICES[model] ?? PRICES['claude-opus-5-6']!;
  const hour = u.cacheWriteHour ?? 0;
  return (u.input * p[0] + u.output * p[1] + u.cacheRead * p[2] + (u.cacheWrite - hour) * p[3] + hour * 2 * p[0]) / 1e6;
};

export type AiKind = 'read' | 'explain' | 'insight';
export type ModelRequest = {
  model: string;
  system: string;
  content: Anthropic.ContentBlockParam[];
  schema: z.ZodType;
  maxTokens: number;
  effort: 'low' | 'medium' | 'high';
  /** Yönerge önbellekte beş dakika yerine bir saat kalsın. */
  keepHour?: boolean;
  /** Yanıt yazılırken o ana kadarki metinle çağrılır. Bitmemiş ve denetlenmemiştir; yalnızca ilerleyişi göstermek için. */
  onText?: (soFar: string) => void;
};
export type ModelReply = { stop: string | null; output: unknown; usage: Usage };

let client: Anthropic | undefined;
let transport = async (r: ModelRequest): Promise<ModelReply> => {
  if (env.AI_FAKE) return (await import('./ai-fake.ts')).fakeReply(r);
  if (!env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY yok');
  client ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 3, timeout: 90_000 });
  // Şema denetimi aşağıda yapılır; SDK'nın ayrıştırıcısı yarım yanıtta hata atardı.
  const { type, schema } = zodOutputFormat(r.schema);
  const stream = client.messages.stream({
    model: r.model,
    max_tokens: r.maxTokens,
    system: [{ type: 'text', text: r.system, cache_control: { type: 'ephemeral', ttl: r.keepHour ? '1h' : '5m' } }],
    messages: [{ role: 'user', content: r.content }],
    output_config: { format: { type, schema }, effort: r.effort },
  });
  if (r.onText) stream.on('text', (_, soFar) => r.onText!(soFar));
  const m = await stream.finalMessage();
  const text = m.content.find((b) => b.type === 'text')?.text;
  let output: unknown;
  if (m.stop_reason === 'end_turn' && text) try { output = JSON.parse(text); } catch { /* aşağıda şema hatası sayılır */ }
  return {
    stop: m.stop_reason,
    output,
    usage: {
      input: m.usage.input_tokens, output: m.usage.output_tokens, cacheRead: m.usage.cache_read_input_tokens ?? 0,
      cacheWrite: m.usage.cache_creation_input_tokens ?? 0, cacheWriteHour: m.usage.cache_creation?.ephemeral_1h_input_tokens ?? 0,
    },
  };
};
/** Testler modele giden isteği görmek ve yanıtı belirlemek için bunu değiştirir. */
export const setModel = (fn: typeof transport) => { transport = fn; };

export class AiFail extends Error {}

/**
 * Okunamayan fotoğraf ve yeniden yazılan açıklama soru hakkından düşmez ama para harcar.
 * Bu tavan olağan kullanımın kat kat üstündedir; yalnızca kötüye kullanımı durdurur.
 */
export const AI_CALLS_PER_MONTH = { free: 150, plus: 2500 } as const;
export async function aiCallsLeft(db: Db, userId: string) {
  const r = await one<{ n: number }>(db, "select count(*)::int as n from ai_calls where user_id = $1 and at > now() - interval '30 days'", [userId]);
  return r!.n < AI_CALLS_PER_MONTH[(await plan(db, userId)).plan];
}

const record = (userId: string | null, kind: AiKind | 'warm', model: string, u: Usage, ok: boolean) => pool.query(
  `insert into ai_calls (user_id, kind, model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, cost_usd, ok)
   select $1::uuid, $2, $3, $4, $5, $6, $7, $8, $9 where $1::uuid is null or exists (select 1 from users where id = $1::uuid)`,
  [userId, kind, model, u.input, u.output, u.cacheRead, u.cacheWrite, costUsd(model, u), ok]);

/** Modelin hata metni isteğin içeriğini taşıyabilir; yalnızca türü ve durum kodu kullanılır. */
const nameOf = (e: unknown) => [(e as Error).name, (e as { status?: number }).status].filter(Boolean).join(' ');

/** Yönergeyi önbellekte tutmak için bir tokenlik istek. Kullanıcı verisi taşımaz, yanıtı kullanılmaz. */
export async function touchCache(req: Pick<ModelRequest, 'model' | 'system' | 'schema' | 'effort' | 'keepHour'>): Promise<boolean> {
  try {
    const { usage } = await transport({ ...req, maxTokens: 1, content: [{ type: 'text', text: '.' }] });
    await record(null, 'warm', req.model, usage, true);
    return true;
  } catch (e) {
    log('warn', 'cache_touch', { model: req.model, status: (e as { status?: number }).status, name: (e as Error).name });
    await reportCaught('ai', nameOf(e), { place: 'warm' });
    return false;
  }
}

/**
 * Kullanıcı verisi taşıyan her istek için tek kapı. İzin her çağrıdan hemen önce yeniden denetlenir;
 * yanıt şemaya uymuyorsa hiçbir alanı kullanılmaz.
 */
export async function askModel<S extends z.ZodType>(userId: string, kind: AiKind, req: Omit<ModelRequest, 'schema'> & { schema: S }): Promise<z.infer<S>> {
  await assertAiAllowed(pool, userId);
  if (!(await aiCallsLeft(pool, userId))) {
    await reportCaught('ai', 'Kullanıcı aylık istek tavanına ulaştı', { place: kind, userId });
    throw new AiFail('limit');
  }
  let reply: ModelReply;
  try {
    reply = await transport(req);
  } catch (e) {
    // İçerik değil yalnızca hata türü yazılır.
    log('error', 'ai_request', { kind, model: req.model, status: (e as { status?: number }).status, name: (e as Error).name });
    await reportCaught('ai', nameOf(e), { place: kind, userId });
    throw new AiFail('request');
  }
  const parsed = reply.stop === 'end_turn' ? req.schema.safeParse(reply.output) : undefined;
  await record(userId, kind, req.model, reply.usage, Boolean(parsed?.success));
  if (!parsed?.success) {
    log('warn', 'ai_output', { kind, model: req.model, stop: reply.stop });
    await reportCaught('ai', `Yanıt kullanılamadı (${reply.stop})`, { place: kind, userId });
    throw new AiFail('output');
  }
  return parsed.data as z.infer<S>;
}

/** Modelin hatasını `askModel` zaten yazar; izin geri çekildiyse ortada hata yoktur. */
export const jobFailed = async (kind: ServerProblem, e: unknown, userId: string) => {
  if (!(e instanceof AiFail || e instanceof ApiFail)) await reportCaught(kind, e, { userId });
};
