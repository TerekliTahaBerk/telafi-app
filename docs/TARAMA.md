# Uygulama taraması

24 Aralık 2026. Bütün ekranların kodu okundu, önemli akışlar iPhone 17 Pro Max simülatöründe yerel sunucu ve sahte modelle denendi. "Denendi" simülatörde görüldü, "Kodda" yalnızca kodda okundu demektir.

**Hepsi düzeltildi.** 1–6 ve 8, 24 Aralık 01.10'da; 1.0.1 sürümünde. Kalanlar aynı gün 10.45'te, bir sonraki sürüm için. Uygulamadakiler simülatörde tek tek denendi, sunucudaki toplu silme düzeltmesi testle doğrulandı. Hiçbiri gerçek telefonda denenmedi. "Öneri" sütunu taramada yazılandır, son hâli `docs/KARARLAR.md` içinde. Satır numaraları düzeltmeden önceki koda aittir.

## Önce düzeltilecekler

| # | Ne oluyor | Nerede | Öneri | Nasıl görüldü |
| --- | --- | --- | --- | --- |
| 1 ✓ | Tekrar çözerken soru boş geçilemiyor. Tek çıkış turu bitiren "Bitir". Tur yeniden açılınca aynı soru yine başa geliyor. | `practice-screen.tsx:90` | "Boş geç": cevap yazılmaz, soru turun sonunda bir kez daha gelir. Yanında "Bilemedim": yanlış sayılır, doğrusu gösterilir. | Denendi |
| 2 ✓ | Yanlış cevapta doğru şık da çözüm de görünmüyor. Yalnızca ipucu, "Tekrar dene" ve "Sonraya bırak" var. Cevap anahtarı yanlış girilmişse öğrenci bunu anlayamıyor. | `practice-screen.tsx:133` | "Doğrusunu gör": doğru şık ve açıklama. Oradan "Düzelt". | Denendi |
| 3 ✓ | Okunan soruda sol üstteki "‹ Yeniden çek" geri düğmesi gibi duruyor, sormadan siliyor. Okunmuş soru aylık haktan düşmüş oluyor ve geri gelmiyor. Kamera hemen yeniden çekiyor. | `review-screen.tsx:60`, `capture-screen.tsx:70`, `apps/api/src/questions.ts:162` | Sol üst "Sonra bak" olur. "Yeniden çek" ayrı düğmeye iner ve aynı sorunun fotoğrafını değiştirir, ikinci hak düşmez. | Denendi |
| 4 ✓ | Doğru şık bilinmiyorsa soru kaydedilemiyor ve ekranda "sonra tamamla" yok. | `lib/options.ts:27` | "Cevabı sonra gireceğim": soru sırada bekler. | Denendi |
| 5 ✓ | Düzeltirken geri basınca değişiklikler sormadan kayboluyor. | `review-screen.tsx:60` | Değişiklik varsa "Kaydetmeden çık?" sorusu. | Denendi |
| 6 ✓ | Boş şıkla kaydedilebiliyor, çözerken boş bir şık çıkıyor. | `lib/options.ts:27` | Boş şık varsa uyar ve kaydettirme. | Denendi |

## Sonra

| # | Ne oluyor | Nerede | Öneri | Nasıl görüldü |
| --- | --- | --- | --- | --- |
| 7 ✓ | Tur yarıda bitince kaç sorunun kaldığı yazmıyor. İlkinde yanlış, ikincide doğru yapılan soru yalnızca telafi edilmiş sayılıyor. | `round-done.tsx:39` | "Bugün 14 soru kaldı" ve "Kaldığın yerden sürdür". | Denendi |
| 8 ✓ | "Sonraya bırak" yanlış sayıldıktan sonra çıkıyor, adı yanıltıyor. | `practice-screen.tsx:146` | "Sıradaki soru". | Denendi |
| 9 ✓ | İlerleme yuvarlaklarında yanlış, geçilen ve görülmeyen soru aynı. | `practice-screen.tsx` | Üç ayrı görünüm. | Denendi |
| 10 ✓ | Defterde bir ders seçiliyken düğme bütün derslerin tekrarını karışık açıyor. Tek ders çözülemiyor. | `notebook-screen.tsx:113` | Seçili dersin tekrarları için ikinci düğme. | Denendi |
| 11 ✓ | Konu listesinde hangi sorunun açık, hangisinin telafi edildiği görünmüyor. | `topic-screen.tsx:57` | Satır başına yuvarlak. | Denendi |
| 12 ✓ | Soru ekranı cevabı baştan gösteriyor. Hemen ardından çözülünce telafi sayılıyor ve soru 3 gün sonraya gidiyor. | `question-screen.tsx:68` | Tekrar günü gelmiş soruda cevap "Cevabı göster" ile açılır. | Denendi |
| 13 ✓ | Çözerken fotoğraf yalnızca şekilli soruda görünüyor. Metin yanlış okunduysa anlaşılmıyor. | `practice-screen.tsx:97` | "Fotoğrafa bak". | Kodda |
| 14 ✓ | Bildirim izni hiç verilmemişken de Hesap "Her gün 19.30" yazıyor. | `account-screen.tsx:63` | İzin yoksa "İzin kapalı". | Kodda |
| 15 ✓ | Hazırlanan kitapçık ekrandan çıkınca uygulamada bir daha bulunamıyor, yalnızca maildeki bağlantı kalıyor. Ücretsiz planda ayda 1 hak var. | `pdf-screen.tsx:39` | PDF sekmesinde "Son kitapçığın". | Kodda |

## Küçükler

- ✓ PDF'te "Tümünü seç" yok, konular derse göre ayrılmıyor. (Denendi)
- ✓ Notu ya da nedeni değiştirmek için bütün düzeltme akışından geçiliyor. (Kodda)
- ✓ Ders sekmelerinin sırası açık soru sayısına göre değişiyor, sekmeler yer değiştiriyor. (Denendi)
- ✓ Soru arama yok. (Kodda)
- ✓ Yapay zekâ izni vermeyen hiç soru ekleyemiyor; elle yazma yalnızca okunamayan fotoğraftan sonra açılıyor. (Kodda, `lib/access.ts:20`)
- ✓ Sunucu tek bir cevabı geçersiz bulursa sıradaki 200 cevaba kadar hepsi siliniyor. (Kodda, `data/notebook.ts:62`)
- ✓ VoiceOver, otomatik çekim kapalıyken de düğmeyi "Otomatik çekim açık" diye okuyor. (Denendi, `camera-screen.tsx:153`)
- ✓ Okunan soru silinince ana ekranda bir an "1 soru senden bir şey bekliyor" görünüp kayboluyor. (Denendi)

## Yayın sırası

Önce sunucu, sonra uygulama. "Bilemedim" sunucuda boş cevap, elle yazma ise yeni bir adres ister (`PUT /v1/questions/manual/:clientId`); eski sunucu ikisini de bilmez. Mağazadaki eski sürümler yeni sunucuyla çalışır. Toplu silmenin düzeltmesi sunucudadır: geçersiz cevap atlanır, ötekiler kaydedilir. Bu yüzden eski sürümlerde de geçerlidir.
