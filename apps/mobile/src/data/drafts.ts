import type { MathSvg, Reason } from '@telafi/shared';
import type { Draft } from '@/lib/options';
import { onSignOut } from './session';

export type Unsaved = { draft: Draft; math: Record<string, MathSvg>; reason: Reason | null; note: string; wasActive: boolean };
/** Onay ile neden ekranı arasında duran, henüz kaydedilmemiş hal. */
const drafts = new Map<string, Unsaved>();
export const getDraft = (id: string) => drafts.get(id);
export const setDraft = (id: string, d: Unsaved) => void drafts.set(id, d);
export const dropDraft = (id: string) => void drafts.delete(id);
onSignOut(() => drafts.clear());
