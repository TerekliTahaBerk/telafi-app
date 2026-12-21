import type { Letter, Reason } from '@telafi/shared';
import type { PoolClient } from 'pg';
import { one } from './db.ts';
import { renderMath } from './latex.ts';
import { replay } from './questions.ts';

type Text = [explanation: string, hint: string];
type Sample = {
  /** Kaç gün önce eklendi ve o günden sonra hangi günlerde nasıl çözüldü. */
  day: number; tries?: [day: number, answer: Letter][];
  topicId: string; reason: Reason; text: string; options: [string, string, string, string, string];
  correct: Letter; yours: Letter | null; tr: Text; en: Text;
};

/** App Review hesabı için kendi yazdığımız sorular. Gerçek sınavdan ya da kitaptan alınmadı. */
export const SAMPLES: Sample[] = [
  {
    day: 0, topicId: 'tyt-matematik-problemler', reason: 'dikkat', correct: 'C', yours: 'E',
    text: 'Bir manav elindeki elmaların $\\frac{2}{5}$’ini sabah, kalanın $\\frac{1}{3}$’ünü öğleden sonra satıyor. Geriye 48 elma kaldığına göre manavın başlangıçta kaç elması vardı?',
    options: ['90', '100', '120', '150', '180'],
    tr: ['İkinci satış elmaların tamamının değil, kalanın $\\frac{1}{3}$’ü. Geriye bütünün $\\frac{2}{5}$’i kalır.', 'Sabahki satıştan sonra bütünün kaçta kaçı kaldı?'],
    en: ['The second sale is $\\frac{1}{3}$ of what was left, not of the whole. That leaves $\\frac{2}{5}$ of the apples.', 'What fraction was left after the morning?'],
  },
  {
    day: 0, topicId: 'tyt-turkce-sozcukte-anlam', reason: 'dikkat', correct: 'B', yours: 'C',
    text: '“Soğuk” sözcüğü aşağıdaki cümlelerin hangisinde mecaz anlamda kullanılmıştır?',
    options: ['Soğuk su dişlerini sızlattı.', 'Bizi soğuk bir gülümsemeyle karşıladı.', 'Dışarıda soğuk bir rüzgâr esiyordu.', 'Çorba soğuk gelince geri gönderdi.', 'Soğuk havalarda bu yol kapanır.'],
    tr: ['Rüzgârın soğukluğu ölçülebilir, yani gerçek anlamdır. Gülümsemede ise “içten olmayan” demektir.', 'Hangi cümlede sıcaklıktan söz edilmiyor?'],
    en: ['A cold wind is literal. A cold smile means an unfriendly one.', 'Which sentence is not about temperature?'],
  },
  {
    day: 1, topicId: 'tyt-matematik-problemler', reason: 'bilgi', correct: 'B', yours: 'E',
    text: 'Ali bir işi tek başına 12 günde, Zeynep aynı işi tek başına 6 günde bitiriyor. İkisi birlikte çalışırsa iş kaç günde biter?',
    options: ['3', '4', '6', '8', '9'],
    tr: ['Günlerin ortalaması alınmaz, günlük işler toplanır: $\\frac{1}{12}+\\frac{1}{6}=\\frac{1}{4}$.', 'Her biri bir günde işin kaçta kaçını yapar?'],
    en: ['Do not average the days. Add the daily work: $\\frac{1}{12}+\\frac{1}{6}=\\frac{1}{4}$.', 'What part of the job does each do in one day?'],
  },
  {
    day: 1, topicId: 'ayt-matematik-turev-alma-kurallari', reason: 'dikkat', correct: 'C', yours: 'D',
    text: '$f(x)=x^{3}-4x^{2}+5x$ olduğuna göre $f\'(2)$ kaçtır?',
    options: ['$-3$', '$-1$', '1', '2', '5'],
    tr: ['2, fonksiyonun değeri olan $f(2)$. Önce türev alınır: $f\'(x)=3x^{2}-8x+5$.', 'Sayıyı yerine koymadan önce ne yapmalısın?'],
    en: ['2 is the value $f(2)$. Differentiate first: $f\'(x)=3x^{2}-8x+5$.', 'What comes before putting the number in?'],
  },
  {
    day: 2, topicId: 'tyt-matematik-olasilik', reason: 'dikkat', correct: 'A', yours: 'B',
    text: 'Bir torbada 4 kırmızı, 6 mavi bilye vardır. Torbadan geri konulmadan art arda iki bilye çekiliyor. İki bilyenin de kırmızı olma olasılığı kaçtır?',
    options: ['$\\frac{2}{15}$', '$\\frac{4}{25}$', '$\\frac{1}{5}$', '$\\frac{1}{3}$', '$\\frac{2}{5}$'],
    tr: ['Bilye geri konulmadığı için ikinci çekilişte 9 bilye kalır: $\\frac{4}{10}\\cdot\\frac{3}{9}$.', 'İkinci çekilişte torbada kaç bilye var?'],
    en: ['The first marble is not put back, so 9 are left: $\\frac{4}{10}\\cdot\\frac{3}{9}$.', 'How many marbles are left for the second draw?'],
  },
  {
    day: 2, tries: [[1, 'D']], topicId: 'ayt-matematik-ustel-fonksiyon-ve-logaritma', reason: 'islem', correct: 'D', yours: 'C',
    text: '$\\log_{2}(x-1)=3$ olduğuna göre $x$ kaçtır?',
    options: ['5', '7', '8', '9', '10'],
    tr: ['8, $x-1$ ifadesinin değeri. $x$ için 1 eklemek gerekir.', 'Logaritmayı üslü biçimde yaz.'],
    en: ['8 is the value of $x-1$. Add 1 to get $x$.', 'Rewrite the logarithm as a power.'],
  },
  {
    day: 3, topicId: 'tyt-kimya-mol-kavrami', reason: 'islem', correct: 'B', yours: 'D',
    text: '0,5 mol $\\mathrm{CO_{2}}$ gazı kaç gramdır? (C: 12 g/mol, O: 16 g/mol)',
    options: ['14', '22', '28', '44', '88'],
    tr: ['44 gram, 1 mol $\\mathrm{CO_{2}}$ gazının kütlesi. Soruda yarım mol var.', '1 mol kaç gram eder?'],
    en: ['44 grams is the mass of 1 mole of $\\mathrm{CO_{2}}$. The question asks for half a mole.', 'What is the mass of 1 mole?'],
  },
  {
    day: 3, topicId: 'tyt-fizik-hareket', reason: 'sure', correct: 'D', yours: null,
    text: 'Doğrusal bir yolda 20 m/s sabit hızla giden bir otomobil 3 dakikada kaç kilometre yol alır?',
    options: ['0,06', '0,36', '1,2', '3,6', '36'],
    tr: ['Önce süreyi saniyeye çevir: 3 dakika 180 saniyedir. Yol $20\\cdot 180=3600$ metre olur.', 'Birimler aynı mı?'],
    en: ['Turn the time into seconds first: 3 minutes is 180 seconds. The distance is $20\\cdot 180=3600$ metres.', 'Do the units match?'],
  },
  {
    day: 4, tries: [[1, 'D'], [4, 'C']], topicId: 'tyt-turkce-yazim-kurallari', reason: 'bilgi', correct: 'C', yours: 'D',
    text: 'Aşağıdaki cümlelerin hangisinde “de / da” nın yazımı yanlıştır?',
    options: ['Bu akşam sen de bize gel.', 'Anahtarı masada unutmuşum.', 'Kardeşimde bizimle gelecek.', 'Geldi de haber vermedi.', 'Toplantıda ilk sözü o aldı.'],
    tr: ['Cümleden çıkarınca anlam bozulmuyorsa bağlaçtır ve ayrı yazılır: “Kardeşim de bizimle gelecek.”', '“de” sözcüğünü cümleden çıkarıp oku.'],
    en: ['If the sentence still works without it, “de” is a separate word: “Kardeşim de bizimle gelecek.”', 'Read the sentence without “de”.'],
  },
  {
    day: 5, topicId: 'tyt-matematik-birinci-dereceden-denklemler', reason: 'islem', correct: 'D', yours: 'B',
    text: '$3(x-2)=2x+5$ olduğuna göre $x$ kaçtır?',
    options: ['3', '7', '9', '11', '13'],
    tr: ['Parantezin önündeki 3, ikinci terimle de çarpılır: $3x-6=2x+5$.', 'Parantezi açarken iki terimi de çarp.'],
    en: ['The 3 multiplies both terms in the bracket: $3x-6=2x+5$.', 'Multiply both terms when you open the bracket.'],
  },
  {
    day: 6, tries: [[1, 'B'], [4, 'B']], topicId: 'tyt-biyoloji-hucre-ve-organeller', reason: 'bilgi', correct: 'B', yours: 'A',
    text: 'Ökaryot bir hücrede oksijenli solunumun büyük bölümü hangi organelde gerçekleşir?',
    options: ['Ribozom', 'Mitokondri', 'Lizozom', 'Golgi aygıtı', 'Koful'],
    tr: ['Ribozom protein üretir. Oksijenli solunumun büyük bölümü mitokondride olur.', 'ATP’nin çoğu nerede üretilir?'],
    en: ['Ribosomes make proteins. Most of aerobic respiration happens in the mitochondrion.', 'Where is most ATP made?'],
  },
  {
    day: 6, tries: [[1, 'C']], topicId: 'tyt-matematik-uslu-sayilar', reason: 'bilgi', correct: 'C', yours: 'E',
    text: '$\\frac{2^{5}+2^{5}}{2^{3}}$ işleminin sonucu kaçtır?',
    options: ['2', '4', '8', '16', '128'],
    tr: ['Üsler yalnızca çarpmada toplanır. Burada iki tane $2^{5}$ var: $2\\cdot 2^{5}=2^{6}$.', 'İki tane $2^{5}$ kaç eder?'],
    en: ['Exponents add only when you multiply. Here there are two of $2^{5}$: $2\\cdot 2^{5}=2^{6}$.', 'How much are two of $2^{5}$?'],
  },
  {
    day: 8, tries: [[1, 'B'], [5, 'B']], topicId: 'tyt-matematik-uslu-sayilar', reason: 'dikkat', correct: 'B', yours: 'C',
    text: '$3^{x+1}=81$ olduğuna göre $x$ kaçtır?',
    options: ['2', '3', '4', '5', '27'],
    tr: ['4, üssün tamamı olan $x+1$ ifadesinin değeri. $x$ bundan bir eksiktir.', '81 sayısını 3’ün kuvveti olarak yaz.'],
    en: ['4 is the value of the whole exponent, $x+1$. $x$ is one less.', 'Write 81 as a power of 3.'],
  },
];

/** Boş inceleme hesabını doldurur. Yapay zekâ izni bilerek verilmez: inceleyen o ekranı kendisi görsün. */
export async function fillReviewAccount(c: PoolClient, userId: string) {
  if (await one(c, 'select 1 from questions where user_id = $1 limit 1', [userId])) return;
  const u = (await one<{ locale: string }>(c, "update users set birth_year = coalesce(birth_year, 2000), exam = 'YKS', track = 'sayisal' where id = $1 returning locale", [userId]))!;
  for (const s of SAMPLES) {
    const [explanation, hint] = u.locale === 'tr' ? s.tr : s.en;
    const options = s.options.map((text, i) => ({ letter: 'ABCDE'[i], text }));
    const math = renderMath([s.text, ...s.options, explanation, hint]);
    const q = (await one<{ id: string }>(c, `insert into questions (user_id, client_id, status, exam, topic_id, text, options, math, confidence, your_answer, correct_answer, reason, note,
        explanation, hint, explanation_status, confirmed_at, created_at)
      values ($1, gen_random_uuid(), 'active', 'YKS', $2, $3, $4, $5, 1, $6, $7, $8, '', $9, $10, 'ready', now() - make_interval(days => $11), now() - make_interval(days => $11)) returning id`,
    [userId, s.topicId, s.text, JSON.stringify(options), JSON.stringify(math), s.yours, s.correct, s.reason, explanation, hint, s.day]))!;
    for (const [after, answer] of s.tries ?? [])
      await c.query(`insert into attempts (user_id, question_id, client_id, answer, correct, at) values ($1, $2, gen_random_uuid(), $3, $4, now() - make_interval(days => $5))`,
        [userId, q.id, answer, answer === s.correct, s.day - after]);
    await replay(c, userId, q.id);
  }
}
