import type { Letter, Reason } from '@telafi/shared';
import type { PoolClient } from 'pg';
import { one, rows } from './db.ts';
import { renderMath } from './latex.ts';
import { replay } from './questions.ts';

type Text = [explanation: string, hint: string];
type Sample = {
  /** Kaç gün önce eklendi ve o günden sonra hangi günlerde nasıl çözüldü. */
  day: number; tries?: [day: number, answer: Letter][];
  topicId: string; reason: Reason; text: string; options: [string, string, string, string, string];
  correct: Letter; yours: Letter | null; say: Text;
};

/** App Review hesabı için kendi yazdığımız sorular. Gerçek sınavdan ya da kitaptan alınmadı. */
export const SAMPLES: Sample[] = [
  {
    day: 0, topicId: 'tyt-matematik-problemler', reason: 'dikkat', correct: 'C', yours: 'E',
    text: 'Bir manav elindeki elmaların $\\frac{2}{5}$’ini sabah, kalanın $\\frac{1}{3}$’ünü öğleden sonra satıyor. Geriye 48 elma kaldığına göre manavın başlangıçta kaç elması vardı?',
    options: ['90', '100', '120', '150', '180'],
    say: ['İkinci satış elmaların tamamının değil, kalanın $\\frac{1}{3}$’ü. Geriye bütünün $\\frac{2}{5}$’i kalır.', 'Sabahki satıştan sonra bütünün kaçta kaçı kaldı?'],
  },
  {
    day: 0, topicId: 'tyt-turkce-sozcukte-anlam', reason: 'dikkat', correct: 'B', yours: 'C',
    text: '“Soğuk” sözcüğü aşağıdaki cümlelerin hangisinde mecaz anlamda kullanılmıştır?',
    options: ['Soğuk su dişlerini sızlattı.', 'Bizi soğuk bir gülümsemeyle karşıladı.', 'Dışarıda soğuk bir rüzgâr esiyordu.', 'Çorba soğuk gelince geri gönderdi.', 'Soğuk havalarda bu yol kapanır.'],
    say: ['Rüzgârın soğukluğu ölçülebilir, yani gerçek anlamdır. Gülümsemede ise “içten olmayan” demektir.', 'Hangi cümlede sıcaklıktan söz edilmiyor?'],
  },
  {
    day: 1, topicId: 'tyt-matematik-problemler', reason: 'bilgi', correct: 'B', yours: 'E',
    text: 'Ali bir işi tek başına 12 günde, Zeynep aynı işi tek başına 6 günde bitiriyor. İkisi birlikte çalışırsa iş kaç günde biter?',
    options: ['3', '4', '6', '8', '9'],
    say: ['Günlerin ortalaması alınmaz, günlük işler toplanır: $\\frac{1}{12}+\\frac{1}{6}=\\frac{1}{4}$.', 'Her biri bir günde işin kaçta kaçını yapar?'],
  },
  {
    day: 1, topicId: 'ayt-matematik-turev-alma-kurallari', reason: 'dikkat', correct: 'C', yours: 'D',
    text: '$f(x)=x^{3}-4x^{2}+5x$ olduğuna göre $f\'(2)$ kaçtır?',
    options: ['$-3$', '$-1$', '1', '2', '5'],
    say: ['2, fonksiyonun değeri olan $f(2)$. Önce türev alınır: $f\'(x)=3x^{2}-8x+5$.', 'Sayıyı yerine koymadan önce ne yapmalısın?'],
  },
  {
    day: 2, topicId: 'tyt-matematik-olasilik', reason: 'dikkat', correct: 'A', yours: 'B',
    text: 'Bir torbada 4 kırmızı, 6 mavi bilye vardır. Torbadan geri konulmadan art arda iki bilye çekiliyor. İki bilyenin de kırmızı olma olasılığı kaçtır?',
    options: ['$\\frac{2}{15}$', '$\\frac{4}{25}$', '$\\frac{1}{5}$', '$\\frac{1}{3}$', '$\\frac{2}{5}$'],
    say: ['Bilye geri konulmadığı için ikinci çekilişte 9 bilye kalır: $\\frac{4}{10}\\cdot\\frac{3}{9}$.', 'İkinci çekilişte torbada kaç bilye var?'],
  },
  {
    day: 2, tries: [[1, 'D']], topicId: 'ayt-matematik-ustel-fonksiyon-ve-logaritma', reason: 'islem', correct: 'D', yours: 'C',
    text: '$\\log_{2}(x-1)=3$ olduğuna göre $x$ kaçtır?',
    options: ['5', '7', '8', '9', '10'],
    say: ['8, $x-1$ ifadesinin değeri. $x$ için 1 eklemek gerekir.', 'Logaritmayı üslü biçimde yaz.'],
  },
  {
    day: 3, topicId: 'tyt-kimya-mol-kavrami', reason: 'islem', correct: 'B', yours: 'D',
    text: '0,5 mol $\\mathrm{CO_{2}}$ gazı kaç gramdır? (C: 12 g/mol, O: 16 g/mol)',
    options: ['14', '22', '28', '44', '88'],
    say: ['44 gram, 1 mol $\\mathrm{CO_{2}}$ gazının kütlesi. Soruda yarım mol var.', '1 mol kaç gram eder?'],
  },
  {
    day: 3, topicId: 'tyt-fizik-hareket', reason: 'sure', correct: 'D', yours: null,
    text: 'Doğrusal bir yolda 20 m/s sabit hızla giden bir otomobil 3 dakikada kaç kilometre yol alır?',
    options: ['0,06', '0,36', '1,2', '3,6', '36'],
    say: ['Önce süreyi saniyeye çevir: 3 dakika 180 saniyedir. Yol $20\\cdot 180=3600$ metre olur.', 'Birimler aynı mı?'],
  },
  {
    day: 4, tries: [[1, 'D'], [4, 'C']], topicId: 'tyt-turkce-yazim-kurallari', reason: 'bilgi', correct: 'C', yours: 'D',
    text: 'Aşağıdaki cümlelerin hangisinde “de / da” nın yazımı yanlıştır?',
    options: ['Bu akşam sen de bize gel.', 'Anahtarı masada unutmuşum.', 'Kardeşimde bizimle gelecek.', 'Geldi de haber vermedi.', 'Toplantıda ilk sözü o aldı.'],
    say: ['Cümleden çıkarınca anlam bozulmuyorsa bağlaçtır ve ayrı yazılır: “Kardeşim de bizimle gelecek.”', '“de” sözcüğünü cümleden çıkarıp oku.'],
  },
  {
    day: 5, topicId: 'tyt-matematik-birinci-dereceden-denklemler', reason: 'islem', correct: 'D', yours: 'B',
    text: '$3(x-2)=2x+5$ olduğuna göre $x$ kaçtır?',
    options: ['3', '7', '9', '11', '13'],
    say: ['Parantezin önündeki 3, ikinci terimle de çarpılır: $3x-6=2x+5$.', 'Parantezi açarken iki terimi de çarp.'],
  },
  {
    day: 6, tries: [[1, 'B'], [4, 'B']], topicId: 'tyt-biyoloji-hucre-ve-organeller', reason: 'bilgi', correct: 'B', yours: 'A',
    text: 'Ökaryot bir hücrede oksijenli solunumun büyük bölümü hangi organelde gerçekleşir?',
    options: ['Ribozom', 'Mitokondri', 'Lizozom', 'Golgi aygıtı', 'Koful'],
    say: ['Ribozom protein üretir. Oksijenli solunumun büyük bölümü mitokondride olur.', 'ATP’nin çoğu nerede üretilir?'],
  },
  {
    day: 6, tries: [[1, 'C']], topicId: 'tyt-matematik-uslu-sayilar', reason: 'bilgi', correct: 'C', yours: 'E',
    text: '$\\frac{2^{5}+2^{5}}{2^{3}}$ işleminin sonucu kaçtır?',
    options: ['2', '4', '8', '16', '128'],
    say: ['Üsler yalnızca çarpmada toplanır. Burada iki tane $2^{5}$ var: $2\\cdot 2^{5}=2^{6}$.', 'İki tane $2^{5}$ kaç eder?'],
  },
  {
    day: 8, tries: [[1, 'B'], [5, 'B']], topicId: 'tyt-matematik-uslu-sayilar', reason: 'dikkat', correct: 'B', yours: 'C',
    text: '$3^{x+1}=81$ olduğuna göre $x$ kaçtır?',
    options: ['2', '3', '4', '5', '27'],
    say: ['4, üssün tamamı olan $x+1$ ifadesinin değeri. $x$ bundan bir eksiktir.', '81 sayısını 3’ün kuvveti olarak yaz.'],
  },
  {
    day: 10, topicId: 'tyt-matematik-problemler', reason: 'dikkat', correct: 'C', yours: 'E',
    text: 'Bir sınıftaki öğrencilerin %40’ı gözlüklüdür. Gözlüksüz öğrenci sayısı 18 olduğuna göre sınıfta kaç öğrenci vardır?',
    options: ['24', '27', '30', '36', '45'],
    say: ['45, 18 öğrenciyi sınıfın %40’ı sayınca çıkar. Oysa 18 kişi gözlüksüzlerdir, yani sınıfın %60’ı.', '18 öğrenci sınıfın yüzde kaçı?'],
  },
  {
    day: 12, tries: [[1, 'C'], [4, 'C']], topicId: 'tyt-matematik-problemler', reason: 'islem', correct: 'C', yours: 'B',
    text: 'Saatte 80 km sabit hızla giden bir araç 280 km yolu kaç saatte alır?',
    options: ['2,5', '3', '3,5', '4', '4,5'],
    say: ['3 saatte 240 km gidilir, 40 km daha kalır. O da yarım saat sürer.', '3 saatte kaç kilometre gider?'],
  },
  {
    day: 15, topicId: 'tyt-turkce-paragraf', reason: 'sure', correct: 'B', yours: null,
    text: '“Kitaplar bana yeni dünyalar açmadı, kendi dünyamı daha iyi görmemi sağladı.” diyen biri kitaplarla ilgili neyi vurgulamaktadır?',
    options: ['İyi seçilmeleri gerektiğini', 'Kendi yaşamını anlamasına yardım ettiklerini', 'Gezmenin yerini tuttuklarını', 'Boş zamanı değerlendirdiklerini', 'Hayal gücünü geliştirdiklerini'],
    say: ['Cümlenin ağırlığı ikinci yarıda: “kendi dünyamı daha iyi görmemi sağladı.”', 'Cümlede “açmadı” dedikten sonra ne söylüyor?'],
  },
  {
    day: 16, topicId: 'tyt-turkce-paragraf', reason: 'sure', correct: 'B', yours: null,
    text: '“Bir şehri tanımak için müzelerine değil, sabah erkenden fırınlarına bakarım.” sözüyle anlatılmak istenen aşağıdakilerden hangisidir?',
    options: ['Müzeler gereksizdir.', 'Şehir, gündelik hayatıyla tanınır.', 'Erken kalkan çok yer gezer.', 'Şehirlerin yemekleri birbirine benzer.', 'Gezmeden önce plan yapılmalıdır.'],
    say: ['Fırın burada gündelik hayatın örneği. Müzelerin gereksiz olduğu söylenmiyor.', 'Fırın neyin örneği olabilir?'],
  },
  {
    day: 17, topicId: 'tyt-fizik-elektrik-akimi-ve-devreler', reason: 'bilgi', correct: 'B', yours: 'E',
    text: '6 ohm ve 3 ohm’luk iki direnç paralel bağlanıyor. Eşdeğer direnç kaç ohm’dur?',
    options: ['1', '2', '3', '4,5', '9'],
    say: ['9, dirençler seri bağlansaydı doğru olurdu. Paralelde terslerinin toplamı alınır: $\\frac{1}{6}+\\frac{1}{3}=\\frac{1}{2}$.', 'Paralel bağlamada hangi değerler toplanır?'],
  },
  {
    day: 19, tries: [[1, 'B'], [4, 'B'], [11, 'B']], topicId: 'tyt-turkce-paragraf', reason: 'dikkat', correct: 'B', yours: 'C',
    text: '“Yağmur dinince sokağa ilk çıkan çocuklar olurdu.” cümlesinden aşağıdakilerden hangisi kesin olarak çıkarılabilir?',
    options: ['Çocuklar yağmuru sever.', 'Yağmur bir süre sonra dinerdi.', 'Büyükler sokağa çıkmazdı.', 'Sokak her zaman kalabalıktı.', 'Yağmur her gün yağardı.'],
    say: ['“İlk çıkan” denince arkadan başkalarının da çıktığı anlaşılır. Kesin olan yağmurun dindiğidir.', 'Cümlede açıkça söylenen ne var?'],
  },
  {
    day: 20, tries: [[1, 'B'], [4, 'B'], [11, 'B']], topicId: 'tyt-fizik-elektrik-akimi-ve-devreler', reason: 'bilgi', correct: 'B', yours: 'E',
    text: 'Uçları arasındaki gerilim 12 volt olan 4 ohm’luk bir dirençten kaç amper akım geçer?',
    options: ['0,3', '3', '8', '16', '48'],
    say: ['Gerilim ile direnç çarpılmaz, gerilim dirence bölünür: $\\frac{12}{4}=3$.', 'Gerilim, akım ve direnç arasındaki bağıntıyı yaz.'],
  },
  {
    day: 22, tries: [[1, 'C'], [4, 'C'], [11, 'C']], topicId: 'tyt-kimya-asitler-bazlar-ve-tuzlar', reason: 'bilgi', correct: 'C', yours: 'A',
    text: 'Oda sıcaklığında pH değeri 2 olan bir çözelti için aşağıdakilerden hangisi doğrudur?',
    options: ['Baziktir.', 'Nötrdür.', 'Asidiktir.', 'Kırmızı turnusolu maviye çevirir.', 'Tadı acıdır.'],
    say: ['pH 7’nin altındaysa çözelti asidik, üstündeyse baziktir.', 'pH 7 hangi çözeltiye aittir?'],
  },
  {
    day: 25, tries: [[1, 'C'], [4, 'C'], [11, 'B'], [12, 'C']], topicId: 'tyt-kimya-mol-kavrami', reason: 'islem', correct: 'C', yours: 'B',
    text: '2 mol su kaç gramdır? (H: 1 g/mol, O: 16 g/mol)',
    options: ['18', '34', '36', '38', '72'],
    say: ['34, bir su molekülünde tek hidrojen varmış gibi hesaplanınca çıkar. 1 mol su $2\\cdot 1+16=18$ gramdır.', 'Bir su molekülünde kaç hidrojen var?'],
  },
  {
    day: 28, tries: [[1, 'B'], [4, 'B'], [11, 'B'], [26, 'B']], topicId: 'tyt-matematik-koklu-sayilar', reason: 'islem', correct: 'B', yours: 'D',
    text: '$\\sqrt{50}-\\sqrt{18}$ işleminin sonucu kaçtır?',
    options: ['$\\sqrt{2}$', '$2\\sqrt{2}$', '$3\\sqrt{2}$', '$4\\sqrt{2}$', '8'],
    say: ['Kök içindeki sayılar birbirinden çıkarılmaz. Önce sadeleştir: $5\\sqrt{2}-3\\sqrt{2}$.', '50 ve 18 sayılarında hangi tam kareler var?'],
  },
  {
    day: 29, tries: [[1, 'B'], [4, 'B'], [11, 'B'], [26, 'B']], topicId: 'tyt-kimya-mol-kavrami', reason: 'islem', correct: 'B', yours: 'E',
    text: '0,25 mol helyum gazı kaç gramdır? (He: 4 g/mol)',
    options: ['0,25', '1', '2', '4', '16'],
    say: ['16, 4 sayısı 0,25’e bölününce çıkar. Kütle için mol sayısı ile mol kütlesi çarpılır.', '1 molü 4 gramsa çeyrek molü kaç gramdır?'],
  },
  {
    day: 31, tries: [[1, 'C'], [2, 'B'], [5, 'B'], [12, 'B'], [27, 'B']], topicId: 'tyt-matematik-problemler', reason: 'bilgi', correct: 'B', yours: 'C',
    text: 'Fiyatı 200 TL olan bir ürüne önce %10 zam, sonra %10 indirim yapılıyor. Ürünün son fiyatı kaç TL olur?',
    options: ['196', '198', '200', '202', '220'],
    say: ['Zam 200’ün, indirim 220’nin %10’u. İkisi eşit olmadığı için fiyat 200’e dönmez.', 'İndirim hangi fiyat üzerinden yapılıyor?'],
  },
  {
    day: 33, tries: [[1, 'D'], [4, 'D'], [11, 'D'], [26, 'D']], topicId: 'tyt-fizik-elektrik-akimi-ve-devreler', reason: 'bilgi', correct: 'D', yours: 'C',
    text: '4 ohm ve 8 ohm’luk iki direnç seri bağlanıyor. Eşdeğer direnç kaç ohm’dur?',
    options: ['2', '3', '4', '12', '32'],
    say: ['Seri bağlı dirençler çıkarılmaz, toplanır: $4+8=12$.', 'Seri bağlamada akım her iki dirençten de geçer mi?'],
  },
  {
    day: 34, tries: [[1, 'C'], [4, 'C'], [11, 'C'], [26, 'C']], topicId: 'tyt-turkce-noktalama-isaretleri', reason: 'bilgi', correct: 'C', yours: 'A',
    text: 'Aşağıdakilerden hangisinin sonuna soru işareti konmalıdır?',
    options: ['Neden geldiğini bilmiyorum', 'Kime sorduğunu söylemedi', 'Bugün hangi filme gidiyoruz', 'Nereye gittiğini anlattı', 'Ne güzel bir gün'],
    say: ['İçinde soru sözcüğü geçen her cümle soru değildir. İlk seçenek bir bilgi veriyor.', 'Hangi cümle senden cevap bekliyor?'],
  },
  {
    day: 36, tries: [[1, 'C'], [4, 'C'], [11, 'C'], [26, 'C']], topicId: 'tyt-matematik-uslu-sayilar', reason: 'islem', correct: 'C', yours: 'E',
    text: '$4^{3}\\cdot 2^{2}$ ifadesi aşağıdakilerden hangisine eşittir?',
    options: ['$2^{5}$', '$2^{6}$', '$2^{8}$', '$2^{10}$', '$8^{5}$'],
    say: ['Tabanlar farklıyken üsler toplanmaz. Önce $4^{3}=2^{6}$ yaz.', '4 sayısını 2’nin kuvveti olarak yaz.'],
  },
  {
    day: 37, tries: [[1, 'D'], [4, 'D'], [11, 'D'], [26, 'D']], topicId: 'tyt-cografya-cografi-konum-ve-yerel-saat', reason: 'dikkat', correct: 'D', yours: 'A',
    text: '30° doğu meridyeninde yerel saat 12.00 iken 45° doğu meridyeninde yerel saat kaçtır?',
    options: ['11.00', '11.30', '12.30', '13.00', '13.30'],
    say: ['Fark 60 dakika, ama doğudaki yer Güneş’i daha önce görür. Bu yüzden saat ileridir.', 'Doğuya gidince yerel saat ileri mi geri mi olur?'],
  },
  {
    day: 40, tries: [[1, 'B'], [4, 'B'], [11, 'B'], [26, 'B']], topicId: 'tyt-tarih-milli-mucadele', reason: 'bilgi', correct: 'B', yours: 'A',
    text: 'Türkiye Büyük Millet Meclisi hangi tarihte açıldı?',
    options: ['19 Mayıs 1919', '23 Nisan 1920', '30 Ağustos 1922', '29 Ekim 1923', '3 Mart 1924'],
    say: ['19 Mayıs 1919, Mustafa Kemal’in Samsun’a çıktığı gündür.', 'Bu gün bugün hangi bayram olarak kutlanıyor?'],
  },
  {
    day: 44, tries: [[1, 'C'], [4, 'C'], [11, 'C'], [26, 'C']], topicId: 'tyt-matematik-ebob-ve-ekok', reason: 'dikkat', correct: 'C', yours: 'A',
    text: '12 ile 18 sayılarının en küçük ortak katı kaçtır?',
    options: ['6', '24', '36', '72', '216'],
    say: ['6, bu sayıların en büyük ortak böleni. Ortak kat her iki sayıdan da küçük olamaz.', 'Aradığın sayı 18’den küçük olabilir mi?'],
  },
  {
    day: 47, tries: [[1, 'D'], [4, 'C'], [5, 'D'], [8, 'D'], [15, 'D'], [30, 'D']], topicId: 'tyt-fizik-is-guc-ve-enerji', reason: 'bilgi', correct: 'D', yours: 'C',
    text: 'Yatay düzlemdeki bir cisim, 10 newtonluk yatay kuvvetle kuvvet yönünde 4 metre çekiliyor. Bu kuvvetin yaptığı iş kaç jouledür?',
    options: ['2,5', '6', '14', '40', '400'],
    say: ['İş için kuvvet ile yol toplanmaz, çarpılır: $10\\cdot 4=40$.', 'İşin tanımında kuvvet ile yol arasında hangi işlem var?'],
  },
  {
    day: 49, tries: [[1, 'D'], [4, 'D'], [11, 'D'], [26, 'D']], topicId: 'tyt-biyoloji-mitoz-ve-eseysiz-ureme', reason: 'bilgi', correct: 'D', yours: 'B',
    text: '46 kromozomlu bir hücre mitoz geçiriyor. Oluşan her hücrede kaç kromozom bulunur?',
    options: ['22', '23', '44', '46', '92'],
    say: ['Kromozom sayısı mayozda yarıya iner. Mitozda değişmez.', 'Mitozun amacı kromozom sayısını azaltmak mı?'],
  },
];

/** İnceleme hesabında eksik olan örnekleri ekler. Yapay zekâ izni bilerek verilmez: inceleyen o ekranı kendisi görsün. */
export async function fillReviewAccount(c: PoolClient, userId: string) {
  const have = new Set((await rows<{ text: string }>(c, 'select text from questions where user_id = $1', [userId])).map((q) => q.text));
  if (!have.size) await c.query("update users set birth_year = coalesce(birth_year, 2000), exam = 'YKS', track = 'sayisal' where id = $1", [userId]);
  for (const s of SAMPLES) {
    if (have.has(s.text)) continue;
    const [explanation, hint] = s.say;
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
