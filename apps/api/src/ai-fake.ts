import type { ModelReply, ModelRequest } from './ai.ts';

/** Anahtar olmadan yerel deneme için kendi yazdığımız sorular. Üretimde yüklenmez. */
const READS: { topic: string; text: string; options: string[]; unsure: string[]; missing?: string[] }[] = [
  { topic: 'problemler', text: 'Bir kırtasiyeci tanesi 60 TL olan defterlere önce %20 zam, ardından zamlı fiyata %25 indirim yapıyor. Buna göre defterin son fiyatı kaç TL olur?', options: ['50', '52', '54', '57', '60'], unsure: ['%20'] },
  { topic: 'problemler', text: 'Bir top kumaşın önce $\\frac{1}{3}$’ü, sonra kalanın yarısı satılıyor. Geriye 12 metre kumaş kaldığına göre kumaşın tamamı kaç metredir?', options: ['24', '30', '36', '42', '48'], unsure: ['12 metre'] },
  { topic: 'koklu-sayilar', text: '$\\sqrt{75} - \\sqrt{27} + \\sqrt{12}$ işleminin sonucu kaçtır?', options: ['$2\\sqrt{3}$', '$3\\sqrt{3}$', '$4\\sqrt{3}$', '$5\\sqrt{3}$', '$6\\sqrt{3}$'], unsure: [] },
  { topic: 'fonksiyonlar', text: '$f(x) = 3x - 5$ olduğuna göre $f(4) + f^{-1}(4)$ toplamı kaçtır?', options: ['8', '9', '10', '11', '12'], unsure: [] },
  // Son iki şıkkı çerçevenin dışında kalan soru: "okuyamadık" ekranı da yerelde görülebilsin.
  { topic: 'problemler', text: 'Ardışık dört çift sayının toplamı 100 olduğuna göre en küçüğü kaçtır?', options: ['20', '22', '24', '', ''], unsure: [], missing: ['D', 'E'] },
];
let n = 0;
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
export async function fakeReply(r: ModelRequest): Promise<ModelReply> {
  const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  const out = (output: unknown): ModelReply => ({ stop: 'end_turn', output, usage });
  const said = JSON.stringify(r.content);
  if (r.maxTokens === 1) return { ...out(undefined), stop: 'max_tokens' };
  if (r.system.includes('transcribe one photographed')) {
    const q = READS[n++ % READS.length]!;
    const ids = [...r.system.matchAll(/^(\S+) \| /gm)].map((m) => m[1]!);
    const four = r.system.includes('A, B, C, D in order');
    const read = {
      status: q.missing ? 'unreadable' : 'ok', text: q.text,
      options: q.options.slice(0, four ? 4 : 5).map((text, i) => ({ letter: 'ABCDE'[i], text })), missing: q.missing ?? [], figure: null,
      topicId: ids.find((i) => i.includes('matematik') && i.endsWith(q.topic)) ?? ids.find((i) => i.endsWith('-diger')), confidence: 0.95, unsure: q.unsure,
    };
    // Gerçek model gibi parça parça yazar; ekrandaki adımlar buradan ilerler.
    const json = JSON.stringify(read);
    for (let i = 1; i <= 10; i++) { await pause(350); r.onText?.(json.slice(0, (json.length * i) / 10)); }
    return out(read);
  }
  await pause(1200);
  if (r.system.includes('Put the letter you reach'))
    return out({ solved: said.match(/answer key: ([A-E])/)?.[1] ?? 'C', explanation: 'Kalan parçayı bütünün parçası sandın. Önce ne kaldığını yaz, sonraki adımı kalana uygula.', hint: 'İlk satıştan sonra kumaşın kaçta kaçı kaldı?' });
  return out({ sentence: 'Yolu biliyorsun, hesapta kaçırıyorsun.', subjects: [] });
}
