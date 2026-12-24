# Durum raporu, 25 Aralık 2026

**Telafi yayında.** Apple 1.0.0'ı ve iki aboneliği onayladı, uygulama 24 Aralık 02.00'den beri Türkiye App Store'unda: https://apps.apple.com/tr/app/id6850419592

**1.0.2 de yayında** (24 Aralık gecesi onaylandı).

**Son değişiklikler** (25 Aralık):
- Veli onayı ve doğum yılı adımı kalktı. Sunucu tarafı eski sürümlerde de adımları atlatır, yeni derleme beklemez.
- Mailler `telafi@koktenmat.com` adresinden gider.
- Kullanıcı, soru, harcama ve Plus sayıları koktenmat.com yönetim panelinde, "Telafi İstatistikleri" bölümünde.
- Uygulama ve sunucu hataları için panelde "Hatalar" sekmesi hazır, yayınlanmadı. Uygulamanın içindeki hatalar yeni derlemeyle gelmeye başlar.
- Aylık haklar ayın birinde değil, kayıt ya da Plus gününde yenilenecek. Yazıldı, sunucu yayınlanmadı.
- Açılışta "Telafi bir Kökten Matematik ürünüdür" imzası var. Telefonlara yalnızca yeni derlemeyle gelir; derleme yüklenmedi. Mağaza açıklamasındaki "velinin onayı gerekir" cümlesi de yeni sürümle birlikte kalkar.

## Nerede denendi
| | Ne |
| --- | --- |
| Senin telefonunda, **eski** derlemeyle | Giriş maili, bir soru, bir PDF ve maili, aylık Plus (TestFlight, para çekilmedi) |
| Yalnızca simülatörde | Yeni ekranların tamamı iki temada, tema seçimi ve açılış, navbar, animasyonlar, Reduce Motion, otomatik çekim (kamera yerine örnek sayfa), okuma adımları, içgörü grafikleri, VoiceOver metinleri, karanlıktayken istenen PDF'in açık çıkması |
| Hiç denenmedi | **Yeni tasarım gerçek telefonda.** 60 fps, karanlıktaki ışıklarla kaydırma, titreşimler, gerçek kamerayla soruyu bulma, telefonla çekilmiş fotoğrafın okunma doğruluğu. Yıllık Plus, iptal ve iade gerçek Apple bildirimiyle |

## TestFlight'taki yeni sürümde telefonunda bakman iyi olur
1. Kitaptan bir soru çek: çerçeve soruya oturuyor mu, kendiliğinden çekiyor mu?
2. Karanlık temada defteri hızlıca kaydır: takılıyor mu?
3. Hesap > Görünüm'den temayı değiştir, uygulamayı kapatıp aç.
4. Tekrarda "Boş geç" ve "Bilemedim"i dene. Turu yarıda bırakıp uygulamayı kapat, açınca kaldığı yerden devam ediyor mu?
5. Defterde bir soru ara, bir soruyu da "Elle yaz" ile ekle.

## Senin yapacakların
1. **İlk gerçek satın almayı dene.** Gerçek parayla Plus hiç alınmadı. Apple gerçek ortamı yayınla birlikte açtı, anahtarımızı tanıyor.
2. Claude anahtarını ve sunucunun ürettiği sırları yenile (aşağıda).
3. 1.0.2'yi telefonunda dene, sorun görürsen söyle.

## Bilmen gerekenler
- **Yalnızca Türkçe.** Görevdeki "5 dil" ve "Arapça" satırlarını, sonradan "sadece Türkçe olsun" dediğin için uygulamadım. App Store Connect'teki öteki beş dili kaldırdım.
- Telefonun kendi açılış ekranı iOS'un ayarını izler, uygulamadaki seçimi bilemez. Uygulamanın kendi ilk karesinden itibaren tema doğru.
- Yapay zekâ 57 örnek sorunun 56-57'sini birebir okudu, 46-49'unda konuyu doğru buldu. Konu onay ekranında değiştirilebilir. Ayrıntı: `docs/OKUMA.md`.
- Plus 1 Ocak'ta 500'den 300 soruya iniyor, 1.0.3 yayına çıkınca 200'e inecek (`docs/DURUM.md`, "Plus soru hakkı"). 200 soru ayda yaklaşık 7 TL, 300 soru 11 TL tutar. 25 Aralık'tan itibaren aylık Plus 119,99, yıllık 719,99 TL; elimize aylıkta 68 TL, yıllıkta ayda 34 TL geçer. Apple'ın %15 komisyon programına (Small Business Program) 24 Aralık'ta başvuruldu, cevap e-postayla gelecek; onaylanırsa aylıkta 83, yıllıkta ayda 41 TL olur. İndirim, onayın geldiği mali ay bittikten 15 gün sonra başlar. Konu listesini önbellekte sıcak tutmak, kullanıcı sayısından bağımsız, hepsi için ayda en çok 22 TL kadar ekler.
- **Satışları iki yerden görürsün:** her sabah 9'da gelen özet maili ve RevenueCat'teki Telafi projesi (TestFlight alımları yalnızca "Sandbox data" açıkken görünür). Kesin para App Store Connect'te.
- **Hukuki metinleri hiçbir avukat görmedi.** Fotoğrafların yurt dışındaki modele gitmesi için KVKK 9. madde işlemleri yapılmadı. Veli onayı da kalktığı için 18 yaşından küçüklerin verisi yalnızca kendi izinleriyle işleniyor; avukata önce bunu sor.
- **Uygulama yayında, Claude anahtarı ve sunucunun ürettiği sırlar hâlâ yenilenmedi:** bir ekran görüntüsünde okunur çıktılar. Yenilerini kişisel bir cihazdan ve ağdan gir.
- `~/.config/telafi` klasörünü yedekle: Apple'ın bir kez indirttiği iki anahtar ve imza sertifikası orada.
- Destek adresi `telafi@kirmaba.resend.app`. Gelen mail Resend'de "Receiving" altında görünür, sana bildirim gelmez.
- Mağazadan gerçek para ile alınan Plus yalnızca taklit Apple imzasıyla test edildi.
- Yalnızca Türkiye'de satışta. Avrupa Birliği için satıcı (DSA) beyanı gerekir.
- Yedekler aynı sunucuda duruyor. Her yayında 20–60 saniye kesinti olur.
- ALES, KPSS Türkçe/Matematik/Güncel ve YDT konu adları resmî listeden değil, çıkarım.
