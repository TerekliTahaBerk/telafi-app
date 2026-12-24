import type { MathSvg, Reason } from '@telafi/shared';
import type { Draft } from '@/lib/options';
import { kv } from './db';
import { onSignOut } from './session';

export type Unsaved = { draft: Draft; math: Record<string, MathSvg>; reason: Reason | null; note: string; wasActive: boolean; /** Elle yazılan, sunucunun henüz bilmediği soru. */ fresh?: boolean };
/**
 * Onay ile neden ekranı arasında duran, henüz kaydedilmemiş hal. Deftere eklenmemiş sorununki telefonda da
 * durur: doğru cevap günler sonra girilebilir. Defterdeki sorunun düzeltmesi ve elle yazılan yeni soru ekrandan çıkınca biter.
 */
const drafts = new Map<string, Unsaved>(Object.entries(kv.get('drafts') ?? {}));
const save = () => kv.set('drafts', Object.fromEntries([...drafts].filter(([, d]) => !d.wasActive && !d.fresh)));
export const getDraft = (id: string) => drafts.get(id);
export function setDraft(id: string, d: Unsaved) {
  drafts.set(id, d);
  save();
}
export function dropDraft(id: string) {
  if (drafts.delete(id)) save();
}
onSignOut(() => drafts.clear());
