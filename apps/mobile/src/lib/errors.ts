import type { ErrorCode } from '@telafi/shared';
import type { Key } from '@/i18n/catalogs';

const KEYS: Partial<Record<ErrorCode | 'offline', Key>> = {
  offline: 'error.offline',
  rate_limited: 'error.rate_limited',
  code_wrong: 'error.code_wrong',
  code_expired: 'error.code_expired',
  code_locked: 'error.code_locked',
  mail_failed: 'error.mail_failed',
  guardian_same_email: 'error.guardian_same_email',
  guardian_required: 'error.guardian_required',
  ai_consent_required: 'error.ai_consent_required',
  quota_questions: 'error.quota_questions',
  quota_pdf: 'error.quota_pdf',
  not_editable: 'error.not_editable',
  not_found: 'error.not_found',
  purchase_other_account: 'plus.other',
};
export const errorKey = (code: ErrorCode | 'offline'): Key => KEYS[code] ?? 'error.server';
