import type { ModelReply, ModelRequest } from './ai.ts';

/** Anahtar olmadan yerel deneme için kendi yazdığımız sorular. Üretimde yüklenmez. */
const READS = [
  { topic: 'problemler', text: 'Bir top kumaşın önce $\\frac{1}{3}$’ü, sonra kalanın yarısı satılıyor. Geriye 12 metre kumaş kaldığına göre kumaşın tamamı kaç metredir?', options: ['24', '30', '36', '42', '48'], solved: 'C' },
  { topic: 'koklu-sayilar', text: '$\\sqrt{75} - \\sqrt{27} + \\sqrt{12}$ işleminin sonucu kaçtır?', options: ['$2\\sqrt{3}$', '$3\\sqrt{3}$', '$4\\sqrt{3}$', '$5\\sqrt{3}$', '$6\\sqrt{3}$'], solved: 'C' },
  { topic: 'fonksiyonlar', text: '$f(x) = 3x - 5$ olduğuna göre $f(4) + f^{-1}(4)$ toplamı kaçtır?', options: ['8', '9', '10', '11', '12'], solved: 'C' },
];
let n = 0;
export async function fakeReply(r: ModelRequest): Promise<ModelReply> {
  await new Promise((ok) => setTimeout(ok, 1200));
  const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  const out = (output: unknown): ModelReply => ({ stop: 'end_turn', output, usage });
  const said = JSON.stringify(r.content);
  if (r.system.includes('transcribe one photographed')) {
    const q = READS[n++ % READS.length]!;
    const ids = [...r.system.matchAll(/^(\S+) \| /gm)].map((m) => m[1]!);
    const four = r.system.includes('A, B, C, D in order');
    return out({
      status: 'ok', topicId: ids.find((i) => i.includes('matematik') && i.endsWith(q.topic)) ?? ids.find((i) => i.endsWith('-diger')), text: q.text,
      options: q.options.slice(0, four ? 4 : 5).map((text, i) => ({ letter: 'ABCDE'[i], text })), figure: null, confidence: 0.95,
    });
  }
  if (r.system.includes('Put the letter you reach'))
    return out({ solved: said.match(/answer key: ([A-E])/)?.[1] ?? 'C', explanation: 'Kalan parçayı bütünün parçası sandın. Önce ne kaldığını yaz, sonraki adımı kalana uygula.', hint: 'İlk satıştan sonra kumaşın kaçta kaçı kaldı?' });
  return out({ sentence: 'Yolu biliyorsun, hesapta kaçırıyorsun.', subjects: [] });
}
