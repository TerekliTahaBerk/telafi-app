import type { ErrorCode, Me } from '@telafi/shared';

export type Step = 'birth-year' | 'guardian' | 'exam';
/** Kaydın eksik kalan ilk adımı; bittiyse null. */
export function nextStep(me: Me): Step | null {
  if (me.birthYear === null) return 'birth-year';
  if (me.isMinor && me.guardian.status === 'missing') return 'guardian';
  if (me.exam === null) return 'exam';
  return null;
}

/** Yedekten dönen telefonda oturum yoktur ama defter ve fotoğraf sırası vardır; başkası girerse onlar silinmelidir. */
export const keepsPhoneData = (owner: Me | null, next: Me) => owner?.id === next.id;

export const guardianBlocks = (me: Me) => me.isMinor && me.guardian.status !== 'approved';

/** Kameraya giden yol. Defter hep açıktır; yalnızca fotoğraf ve yapay zekâ izne bağlıdır. */
export function captureRoute(me: Me, waiting: number): '/guardian-status' | '/ai-consent' | '/limit' | '/camera' {
  if (guardianBlocks(me)) return '/guardian-status';
  if (!me.aiConsent) return '/ai-consent';
  if (me.usage.questions + waiting >= me.usage.questionLimit) return '/limit';
  return '/camera';
}

/** Elle yazmaya giden yol: yapay zekâ izni istemez, veli onayı ve aylık hak yine gerekir. */
export function writeRoute(me: Me, waiting: number) {
  const route = captureRoute({ ...me, aiConsent: true }, waiting);
  return route === '/camera' ? '/write' : route;
}

/** Yeni hesap bilgisi fotoğraf yüklemenin önündeki bir engeli kaldırdı mı: veli onayı, yapay zekâ izni ya da aylık hak. */
export const opensUploads = (before: Me, after: Me) =>
  (guardianBlocks(before) && !guardianBlocks(after)) || (!before.aiConsent && after.aiConsent) || after.usage.questionLimit > before.usage.questionLimit;

export type QueueState = 'waiting' | 'blocked' | 'rejected';
/** Yüklenemeyen fotoğrafa ne olacak: bekle ve dene, izin ya da hak aç, yeniden çek. */
export function queueStateFor(code: ErrorCode | 'offline'): QueueState {
  switch (code) {
    case 'quota_questions': case 'ai_consent_required': case 'guardian_required': return 'blocked';
    case 'photo_invalid': case 'bad_request': return 'rejected';
    default: return 'waiting';
  }
}
/** Sunucu yanıt vermiyorsa denemelerin arası açılır, en çok 5 dakika. */
export const retryDelay = (tries: number) => Math.min(5 * 60_000, 2000 * 2 ** Math.min(tries, 8));
