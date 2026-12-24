/** Uygulamanın bildirdiği hata türleri. `unreachable`: telefon bağlıyken sunucudan yanıt alınamadı. */
export const APP_PROBLEMS = ['crash', 'render', 'error', 'action', 'purchase', 'unreachable'] as const;
export type AppProblem = (typeof APP_PROBLEMS)[number];
export type ProblemReport = { kind: AppProblem; place: string; message: string; stack: string; at: string; n: number };
/** Tek istekte gönderilecek en çok kayıt; telefon da en çok bu kadarını saklar. */
export const PROBLEMS_PER_REPORT = 20;

const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi;
const QUERY = /(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/g;

/** Hata metninden kişiye ve soruya ait olabilecek her şeyi çıkarır. Telefonda gönderilmeden, sunucuda yazılmadan önce çalışır. */
export const cleanMessage = (text: string) => text
  .replace(/\s+/g, ' ')
  .replace(/[^\s@"'<>()]+@[^\s@"'<>()]+\.[^\s@"'<>()]+/g, '…')
  .replace(QUERY, '$1')
  .replace(/\bBearer \S+/g, 'Bearer …')
  .replace(UUID, '…')
  .replace(/(["'`])(?:(?!\1).){40,}\1/g, '$1…$1')
  .replace(/[\w-]{32,}|\b\d{6,}\b/g, '…')
  .trim().slice(0, 300);

/** Yığından yalnızca kod satırları kalır; ilk satırdaki hata metni ve telefondaki klasör yolu atılır. */
export const cleanStack = (stack: string) => stack.split('\n').map((line) => line.trim())
  .filter((line) => /^at .*(?::\d+\)?|\(native\)|<anonymous>\)?)$/.test(line))
  .slice(0, 12).map((line) => line.replace(QUERY, '$1').replace(/\(address at \S*\/(\S+)\)$/, '($1)').replace(UUID, '…').slice(0, 240)).join('\n');
