import type { Question } from '@telafi/shared';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { ReviewScreen } from './review-screen';

/** Sunucunun henüz bilmediği, bomboş bir soru. Kaydedilince bu numarayla gönderilir. */
const blank = (id: string, at: string): Question => ({
  id, clientId: id, status: 'failed', failure: null, exam: null, topicId: null, text: '', options: [], math: {}, hasFigure: false, confidence: null, missing: [], unsure: [], photoUrl: null,
  yourAnswer: null, correctAnswer: null, reason: null, note: '', explanation: null, hint: null, explanationStatus: 'none', stage: 0, filled: false, dueOn: null, createdAt: at, updatedAt: at,
});

/** Fotoğraf çekmeden, elle yazılan soru. Yapay zekâ izni istemez; izin yoksa metin sağlayıcıya gitmez, yalnızca açıklaması olmaz. */
export function WriteScreen() {
  const [question] = useState(() => blank(randomUUID(), new Date().toISOString()));
  return <ReviewScreen question={question} fresh />;
}
