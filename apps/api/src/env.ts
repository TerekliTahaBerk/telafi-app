import { z } from 'zod';

const opt = z.string().trim().optional().transform((v) => v || undefined);
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(8080),
  PUBLIC_URL: z.url().default('http://localhost:8080').transform((u) => u.replace(/\/$/, '')),
  DATABASE_URL: z.string().default('postgres://postgres@127.0.0.1:5544/telafi'),
  /** Kod, oturum ve imzalı bağlantı özetleri bu sırla üretilir. */
  APP_SECRET: z.string().min(32),
  ANTHROPIC_API_KEY: opt,
  AI_READ_MODEL: z.string().default('claude-haiku-5-5'),
  AI_TEXT_MODEL: z.string().default('claude-haiku-5-5'),
  /** Yalnızca yerelde: modele gitmeden örnek yanıt verir. Üretimde açılamaz. */
  AI_FAKE: opt.transform((v) => v === '1'),
  RESEND_API_KEY: opt,
  MAIL_FROM: z.string().default('Telafi <telafi@localhost>'),
  /** Doluysa mail yalnızca bu adreslere gider (virgülle). Test ortamı için. */
  MAIL_ALLOW_ONLY: opt,
  SUPPORT_EMAIL: opt,
  /** Günlük abonelik özetinin gideceği adres. Boşsa özet gönderilmez. */
  REPORT_EMAIL: opt,
  /** Yeni ve geri gelen hataların bildirileceği Slack kanalının webhook adresi. Gizlidir. Boşsa bildirim gitmez. */
  SLACK_ERROR_WEBHOOK_URL: opt,
  /** Kökten panelindeki Telafi İstatistikleri'nin açık anahtarı. Gizli değildir. Boşsa istatistik ucu kapalıdır. */
  STATS_PUBLIC_KEY: opt,
  /** Hukuki sayfalardaki satıcı ve veri sorumlusu. App Store'da görünen adla aynı olmalı. */
  SELLER_NAME: z.string().trim().min(1).default('Taha Berk Terekli'),
  S3_ENDPOINT: opt,
  S3_BUCKET: z.string().default('telafi'),
  S3_REGION: z.string().default('us-east-1'),
  S3_ACCESS_KEY: opt,
  S3_SECRET_KEY: opt,
  LOCAL_STORAGE_DIR: z.string().default('tmp/depo'),
  CHROMIUM_PATH: opt,
  APPLE_BUNDLE_ID: z.string().default('com.digiones.telafi'),
  APPLE_APP_ID: opt.transform((v) => (v ? Number(v) : undefined)),
  /** App Store Connect > In-App Purchase anahtarı. Boşsa hak yalnızca imzalı işlem ve bildirimlerle yürür. */
  APPLE_IAP_KEY: opt,
  APPLE_IAP_KEY_ID: opt,
  APPLE_ISSUER_ID: opt,
  /** RevenueCat'in uygulama ayarlarında yazan "Apple Server Notification URL". Boşsa bildirimler iletilmez. */
  REVENUECAT_APPLE_URL: opt,
  /** Yalnızca simülatördeki StoreKit test dosyası için. Üretimde açılamaz. */
  ALLOW_XCODE_IAP: opt.transform((v) => v === '1'),
  /** App Review hesabı. İkisi birden doluysa sabit kod çalışır; silinince kapanır. */
  REVIEW_EMAIL: opt.transform((v) => v?.toLowerCase()),
  REVIEW_CODE: opt,
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Değerleri değil yalnızca alan adlarını yaz.
  console.error('Ortam değişkeni hatalı:', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  process.exit(1);
}
export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
if (isProd && env.ALLOW_XCODE_IAP) throw new Error('ALLOW_XCODE_IAP üretimde açılamaz');
if (isProd && !env.S3_ENDPOINT) throw new Error('Üretimde S3_ENDPOINT zorunlu');
if (isProd && env.AI_FAKE) throw new Error('AI_FAKE üretimde açılamaz');
