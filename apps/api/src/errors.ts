import type { ErrorCode } from '@telafi/shared';

const STATUS: Partial<Record<ErrorCode, number>> = {
  unauthorized: 401, forbidden: 403, not_found: 404, rate_limited: 429, server: 500, mail_failed: 502,
  guardian_required: 403, ai_consent_required: 403, quota_questions: 402, quota_pdf: 402,
  not_editable: 409, purchase_other_account: 409,
};
export class ApiFail extends Error {
  code: ErrorCode;
  status: number;
  constructor(code: ErrorCode, message?: string) {
    super(message ?? code);
    this.code = code;
    this.status = STATUS[code] ?? 400;
  }
}
