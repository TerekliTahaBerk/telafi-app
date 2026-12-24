import { Zip, ZipDeflate, ZipPassThrough } from 'fflate';
import { one, pool, rows } from './db.ts';
import { ApiFail } from './errors.ts';
import { storage } from './storage.ts';

/** Kullanıcının bütün verisi. Fotoğraflar tek tek okunur; bellekte toplanmaz. */
export async function exportZip(userId: string): Promise<ReadableStream<Uint8Array>> {
  const user = await one(pool, 'select email, time_zone, exam, track, birth_year, created_at from users where id = $1', [userId]);
  if (!user) throw new ApiFail('unauthorized');
  const all = (sql: string) => rows(pool, sql, [userId]);
  const [questions, attempts, guardians, consents, insights, pdfs, subscriptions, usage, hours, problems] = await Promise.all([
    all('select id, status, exam, topic_id, text, options, your_answer, correct_answer, reason, note, explanation, hint, confidence, stage, filled, due_on, confirmed_at, created_at, photo_key from questions where user_id = $1 order by created_at'),
    all('select question_id, answer, correct, at from attempts where user_id = $1 order by at'),
    all('select guardian_email, text_version, requested_at, approved_at, revoked_at from guardian_consents where user_id = $1 order by requested_at'),
    all('select text_version, granted_at, revoked_at from ai_consents where user_id = $1 order by granted_at'),
    all('select week_start, sentence, subjects, created_at from insights where user_id = $1 order by week_start'),
    all('select question_ids, status, created_at, emailed_at from pdf_jobs where user_id = $1 order by created_at'),
    all('select product_id, started_at, expires_at, revoked_at, auto_renew from subscriptions where user_id = $1'),
    all('select kind, at from usage_events where user_id = $1 order by at'),
    all('select day, hour from activity_hours where user_id = $1 order by day, hour'),
    all('select h.day, e.kind, e.place, e.message, h.version, h.os, h.n from error_hits h join errors e on e.id = h.error_id where h.user_id = $1 order by h.last_at'),
  ]);
  const photos = questions.filter((q) => q.photo_key).map((q) => ({ key: q.photo_key as string, name: `fotograflar/${q.id}.jpg` }));
  const data = {
    hesap: user, veli_onaylari: guardians, yapay_zeka_izinleri: consents,
    sorular: questions.map(({ photo_key, ...q }) => ({ ...q, fotograf: photo_key ? `fotograflar/${q.id}.jpg` : null })),
    cevaplar: attempts, icgoruler: insights, kitapciklar: pdfs, abonelikler: subscriptions, kullanim: usage, kullanim_saatleri: hours, hatalar: problems,
  };
  let i = -1;
  let zip: Zip;
  return new ReadableStream<Uint8Array>({
    start(ctl) {
      zip = new Zip((err, chunk, final) => {
        if (err) return ctl.error(err);
        ctl.enqueue(chunk);
        if (final) ctl.close();
      });
    },
    async pull() {
      if (i < 0) {
        i = 0;
        const f = new ZipDeflate('telafi-verilerim.json', { level: 6 });
        zip.add(f);
        return f.push(new TextEncoder().encode(JSON.stringify(data, null, 2)), true);
      }
      for (; i < photos.length; ) {
        const p = photos[i++]!;
        const file = await storage.get(p.key);
        if (!file) continue;
        const f = new ZipPassThrough(p.name);
        zip.add(f);
        return f.push(new Uint8Array(file.body), true);
      }
      zip.end();
    },
  }, { highWaterMark: 1 });
}
