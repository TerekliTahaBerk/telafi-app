# Tasarım farkları

22 Aralık 2026'da yenilenen tasarım ile o günkü uygulama (`42a249d`) arasındaki farklar. Tasarım dosyaları repoda yok, yalnızca yerelde `tasarim/` içinde. Durum sütunu iş bittikçe güncellenir.

19 dosya yeni, 13 dosya değişti. Eposta, Giriş, Karşılama, Konu, Limit, Neden, PdfGonderildi, PdfSayfa, Plus, SinavSec, YzIzin ve marka dosyaları aynı kaldı.

## Ortak

| Konu | Tasarım | Uygulama | Yapılacak | Durum |
| --- | --- | --- | --- | --- |
| Navbar | Yüzen hap: 4 sekme, 68 yükseklik, yarı saydam beyaz ve bulanık zemin. Yanında ayrı, 68'lik mavi kamera düğmesi. | Ekrana yapışık çubuk, 5 bölme, kamera ortada. | Tek bileşen. Seçili zemin sekmeler arasında kayar. İçerik çubuğun üstünde biter. | Yazıldı |
| Yükleniyor | Beş yuvarlak dağılıp T olur, 1,8 sn döngü. | Dönen iOS göstergesi. | `LogoLoader` | Yazıldı |
| Düğme bekliyor | Düğme yerinde durur, yazının yerine beş nokta sıçrar. | Düğmenin içinde iOS göstergesi. | `Button` içinde | Yazıldı |
| Liste geliyor | Boş yuvarlaklardan pembe bir dalga geçer. | Yok. | `Skeleton` | Yazıldı |
| Yanlış eklendi | Yuvarlak yukarıdan düşer, bir kez seker, 700 ms, hafif titreşim. | Yok. | Eklendi ekranı | Yazıldı |
| Telafi edildi | Yuvarlak içten dolar, sarı halka açılır, 450 ms, başarı titreşimi. | Yok. | Çözüm ekranı | Yazıldı |
| Soru okunuyor | Fosforlu kalem satırı izler, satır başına 340 ms. | Yok. | Okunuyor ekranı | Yazıldı |
| Hareketi Azalt | Hepsi kapalı. | Yalnızca iOS'un kendi geçişleri. | Bütün hareketlerde ve titreşimlerde denetlenir. | Yazıldı |

## Ekranlar

| Ekran | Fark | Yapılacak | Durum |
| --- | --- | --- | --- |
| Açılış (yeni) | Mavi zeminde A'dan E'ye beş beyaz yuvarlak T'ye dönüşür, altında Telafi yazısı belirir. | Açılış resmi yuvarlakların ilk hâliyle değişir, üstüne hareket gelir. | Yazıldı |
| Defter (değişti) | "Bugünkü 7 tekrarı çöz" büyük düğme oldu, sarı not Nedenler'e gidiyor, açıklama satırı kalktı. | Uygulanır. | Yazıldı |
| Defter yükleniyor (yeni) | "Defterin açılıyor" ve iskelet satırlar. | Uygulanır. | Yazıldı |
| Defter boş (değişti) | Satırlar 54 yüksekliğinde, navbar yeni. | Uygulanır. | Yazıldı |
| Bağlantı yok (yeni) | Koyu üst bant, sıradaki fotoğraflar ve çekildikleri zaman. | Sıra ekranının çevrimdışı hâli olur. Defterde aynı bant görünür, defter gezilmeye devam eder. | Yazıldı |
| Bir sorun oldu (yeni) | Pembe alanda dağılmış T, "Defterin şu an açılmıyor", destek bağlantısı. | Uygulanır. | Yazıldı |
| Kamera (değişti) | Soru canlı görüntüde bulunur, sarı köşeler üstüne oturur, halka dolunca kendiliğinden çeker. Otomatik çekim düğmesi, galeri ve sıra küçük resimleri. | Kendi kamera modülümüz: iOS Vision ile cihazda metin bulma. Emin değilse çerçeve sarı olmaz ve elle çekilir. | Yazıldı |
| Kamera izni kapalı (yeni) | Pembe alan, "Kameraya erişemiyoruz", Ayarları aç, Galeriden seç. | Uygulanır. | Yazıldı |
| Okunuyor (yeni) | Dört adım, fosforlu kalem, dolan şıklar, "Sıradaki soruyu çek". | Sunucu yanıtı akarken okur ve biten adımı yazar. Uygulama yalnızca biten adımı işaretler. | Yazıldı |
| Kadrajı düzelt (yeni) | Tam fotoğraf üstünde dört köşe, "Bu alanı oku", "Kadrajı sıfırla". | Tam fotoğraf onaya kadar telefonda tutulur. Yeni alan aynı soru için yeniden okunur, ek hak kullanmaz. | Yazıldı |
| Okunamadı (yeni) | "Şıkların bir kısmı dışarıda kalmış. D ve E şıkkını göremedik." | Görülmeyen şıkları sunucu ayırt eder. "Eksiği elle yaz" okunan kısmı dolu açar. | Yazıldı |
| Onay (değişti) | "Sarı yerden emin değiliz", metinde yalnızca şüpheli yer sarı. | Model emin olmadığı parçaları ayrıca bildirir. Şüphe yoksa eski cümle kalır. | Yazıldı |
| Eklendi (değişti) | Üstte soru kâğıdı ve düşen yuvarlak, altta 1, 3, 7, 15, 30. gün çizgisi, "Şimdilik bu kadar". | Uygulanır. | Yazıldı |
| Hatırlatma izni (yeni) | Örnek bildirim, üç saat seçeneği. | Uygulanır. Eski saat listesi "Başka bir saat" altında durur, kapatma da kalır. | Yazıldı |
| Çözüm (değişti) | Sonuç alttan açılan sarı ya da pembe kartta. | Uygulanır. | Yazıldı |
| Tekrar bitti (yeni) | Büyük yuvarlaklar, "9 sorunun 6'sını telafi ettin", sıradaki tekrarlar, "3 yanlışı şimdi çöz". | Uygulanır. | Yazıldı |
| Soru (değişti) | Tekrar günü gelmişse "günü bugün" der. | Uygulanır. | Yazıldı |
| İçgörü, Gidişat (yeni içerik) | 8 haftalık eklenen ve telafi çubukları, çalışılan günler. | Sunucu haftaları ve günleri cevap geçmişinden sayar. | Yazıldı |
| İçgörü, Nedenler (yeni) | Ders ve neden tablosu, yuvarlağın büyüklüğü soru sayısı. "15 soruyu çöz". | Açık sorulardan çizilir, çözme düğmesi o hücrenin sorularını açar. | Yazıldı |
| İçgörü, Konular (yeni) | Konu başına telafi oranı, 1–30. gün doğru oranı çizgisi. | Uygulanır. | Yazıldı |
| İçgörü, kilitli (yeni) | Ücretsiz planda soluk örnek tablo ve "Plus'ı incele". | Nedenler ve Konular için. Gidişat herkese açık. | Yazıldı |
| PDF seç (değişti) | Navbar yeni, düğme hazırlanıyor ekranına gidiyor. | Uygulanır. | Yazıldı |
| PDF hazırlanıyor (yeni) | "22 sorunun 14'ü hazır" ve çubuk. | Sunucu dizilen soruyu sayar, çubuk onu gösterir. | Yazıldı |
| Hesap (değişti) | Navbar yeni, hatırlatma ve silme yeni ekranlara gidiyor. | Uygulanır. | Yazıldı |
| Hesap silme (yeni) | Soru sayısı, Plus uyarısı, "Sorularımı PDF olarak al". | Uygulanır. İki adımlı onay kalır. | Yazıldı |
| Plus açıldı (yeni) | Mavi ekran, T'ye dönüşen yuvarlaklar, açılan haklar, yenilenme günü. | Uygulanır. | Yazıldı |
| Kod (değişti) | Altı yuvarlak hane. | Uygulanır. | Yazıldı |
| Doğum yılı (değişti) | Liste kendi alanında kayar, 1984'e kadar iner. | Uygulanır. | Yazıldı |
| Veli bekleniyor (yeni) | Üç adımlı çizgi, "Sınavımı seç", "Maili tekrar gönder". | Uygulanır. | Yazıldı |
| Veli onayı (değişti) | Gönderince bekleme ekranına gider. | Uygulanır. | Yazıldı |

## Karanlık tema ve yeni yerleşim (22 Aralık)

Tasarım ikinci kez değişti. Yalnızca karanlık tema gelmedi: açık temada da kenardan kenara pembe bantlar yerine 28 köşeli kartlar var.

| Ekran | Tasarımda | Önceki hâli | Durum |
|---|---|---|---|
| Renkler | Açık soru açıkta kırmızı halka, karanlıkta koyu nokta. Telafi açıkta lacivert, karanlıkta ışık veren sarı. Kart, seçili satır, düğme ve metin iki temada ayrı. | Tek tema, 60 dosyada `C.*`. Navbar ve ışık halkasında sabit renk kodu. | Bitti |
| Görünüm (yeni) | Otomatik, Açık, Karanlık; üç küçük önizleme, PDF notu. | Yok. | Bitti |
| Sistem | Durum çubuğu, klavye, açılış ve pencereler temaya uyar. | Hep açık. | Bitti |
| Navbar | Karanlıkta koyu cam, seçili zemin #363F58, yazı beyaz. | Yalnız açık. | Bitti |
| Düğmeler | 54 yüksek, 27 köşe. Pasif düğme seçili zemininde. | 56 yüksek, gri pasif. | Bitti |
| Defter | Hap biçiminde ders sekmeleri; üstte bütün soruların yuvarlakları, "29 soru bekliyor" ve ipucu tek kartta; konular ikinci kartta tek satır. | Altı çizgili sekme, büyük başlık, bantlı konu satırları, sarı ipucu. | Bitti |
| Konu | Özet kartı, "Neden yapamadın?" çubukları, soru kartı. | Bantlı liste. | Bitti |
| Soru | "Temiz metin / Fotoğraf" anahtarı, "Ne oldu?" kartı. | Metin ve fotoğraf alt alta. | Bitti |
| Tekrar çöz | Üstte küçük yuvarlaklar ortada, şıklar hap, sonuç yüzen kart. | Pembe bant ilerleme, düz şıklar, alt kart. | Bitti |
| Tekrar bitti | Büyük yuvarlaklar, "Sıradaki tekrarlar" kartı. | Bant. | Bitti |
| Boş defter, yükleniyor, hata, bağlantı yok | Kart içinde; hata ekranında düşen yuvarlak; bağlantı yok küçük hap. | Bantlar, üstte lacivert şerit. | Bitti |
| İçgörü (4 ekran) | Hap sekmeler, başlık fosforsuz, grafikler kartta, büyük sayılar; seçili neden mavi; günlerin sağında "28 günün 21'i". | Altı çizgili sekme, sarı başlık, kenardan kenara. | Bitti |
| İzin ekranları, hatırlatma | Soru cevap kartı; büyük saat ve bildirim kartı; hap saatler. | Bantlar. | Bitti |
| Okunuyor, kadraj, onay, neden, eklendi | Kâğıt 28 köşe, adımlar kartta, alanlar kartta, nedenler ayrı haplar, aralık çizgisi. | Bantlar ve düz satırlar. | Bitti |
| PDF (3 ekran) | Konular ve anahtarlar iki kartta; kâğıt aşağı doğru erir, gönderildi ekranında aynı kâğıt. | Bantlar. | Bitti |
| Karşılama, giriş, kod, yaş, veli, sınav | Solan yuvarlak alanı; hap giriş kutusu; tekerlek gibi yıl seçimi; sınavlar ayrı haplar. | Köşeli kutu, liste, bantlar. | Bitti |
| Hesap, Plus, Plus açıldı, sınır, silme | Dört kart; 20 noktalı kullanım; Plus açıldı artık temaya uyar (mavi ekran kalktı). | Düz liste, bantlar, mavi ekran. | Bitti |
| Hareket | Telafi 600 ms dolar, büyüme ve halka kalktı. Dalga 1,6 sn. Açılışta yıldız yok. | 450 ms büyüme, halka, 1,5 sn. | Bitti |

Her ekranın açık ve karanlık görüntüsü simülatörde tasarımla yan yana kondu. Karşılaştırırken bulunup düzeltilenler:

- Seçim ve yükleme animasyonları uygulamayı düşürüyordu: Reanimated değişken renkleri canlandıramıyor. Artık saydamlık canlanıyor, bunu bir test koruyor.
- Uygulamanın teması telefonunkinden farklıysa kenarlık ve gölgeler telefonun temasında kalıyordu.
- Kamera izni ekranında açık temada durum çubuğu beyaz kalıyordu.
- Karanlıkta kod ekranının etkin hanesi tasarımdaki gibi aralıklı halka değildi; yazılan kod yuvarlakların arkasında silik görünüyordu.
- Bağlantı yokken sırada bekleyen fotoğraflar listenin en altındaydı.
- Sunucu yanıt vermediğinde, telefon bağlıyken bile "Bağlantı yok" yazıyordu. "Yeniden dene" sürerken düğme tepki vermiyordu.
- Büyük yazıda defterdeki konu ve içgörüdeki ders adları kelime ortasından bölünüyordu.
- Sayfada alt alta birkaç soru varken kamera, çerçevedeki soruyu değil ekranın ortasındakini arıyordu; çerçeve ortadan yukarıda olduğu için hiç bulamıyordu.

## Bilerek ayrılan yerler

- **PDF "Sınırsız" yazılmıyor.** Gerçek sınır günde 10, ayda 100. Satın alma ekranında yanlış söz olur.
- **Hesap başlığında ad yerine e-posta var.** Uygulama ad sormuyor.
- **Navbar iOS'un güvenli alanının üstünde duruyor.** Tasarımda alt boşluk 20. Alt çizgisi olan telefonlarda çubuk çizginin üstünde kalsın diye 34.
- **Bağlantı yokken defter kapanmıyor.** Tasarımdaki ekran sıra ekranında. Çevrimdışı defter çalışan bir özellik.
- **Okunuyor ekranında önce çekilen fotoğraf durur.** Metin sunucudan gelmeden yazılmış gibi gösterilmez.
- **"Fotoğrafı düzeltiyoruz" yerine "Fotoğrafı gönderiyoruz".** Uygulama fotoğrafı düzeltmiyor, gönderiyor.
- **Okunamadı ekranında fotoğrafın üstüne kırmızı halka çizilmez.** Şıkkın nerede kesildiği bilinmiyor. Yerine hangi şıkların okunduğu, hangilerinin eksik olduğu gösterilir.
- **Çalışılan günler takvim haftasıyla dizilir.** Gün başlıkları Pazartesi'den başladığı için içinde bulunulan haftanın gelecek günleri boş kalır.
- **Az veriyle grafik çizilmez.** Yerine kaç soru ya da tekrar daha gerektiği yazar.
- **Veli satırı Hesap ekranında kalır.** Tasarımda yok, uygulamada çalışıyor.
- **Dil seçimi kalktı.** Uygulama yalnızca Türkçe; Arapça düzen denetimi de bu yüzden yapılmadı.
- **Hatırlama çizgisi "eklenmesinden" değil, soruyu son gördüğünden beri geçen güne göre çizilir.** Tekrar aralıkları da böyle sayılır. Altında yazar.
- **Haftanın notu Gidişat'ın altında kalır.** Tasarımda yok, uygulamada çalışan bir özellik. "Ders ders" cümleleri de Nedenler'in altında.
- **Doğum yılı seçili gelmez.** Tasarımda 2008 seçili duruyor; yaş veli onayını belirlediği için kullanıcı kendisi seçer.
- **Bekleyen veli onayında "yakında haber vereceğiz" denmez.** Onay gelince bu ekranda görünür, ayrıca bildirim gitmez.
- **Hata ekranında alt çubuk kalır.** Kullanıcı deftere ulaşamasa da hesabına ve desteğe ulaşabilsin.
- **Telafi, o hafta açıkken doğru çözülen sorudur.** Aynı hafta yeniden yanlış yapılan sayılmaz.
