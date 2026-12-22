# Durum raporu, 22 Aralık 2026

**Yeni tasarım ve karanlık tema bitti. Mağaza yalnızca Türkçe, yeni görüntüler yüklü. Yeni derleme ise yüklenemedi: Mac'in diski dolu, derleme üç kez yarıda kaldı.** İncelemeye hiçbir şey gönderilmedi.

**Şu an gönderme.** 1.0.0 sürümüne hâlâ eski tasarımlı derleme (202612220044) bağlı, ekran görüntüleri ise yeni tasarımdan.

## Nerede denendi
| | Ne |
| --- | --- |
| Senin telefonunda, **eski** derlemeyle | Giriş maili, bir soru, bir PDF ve maili, aylık Plus (TestFlight, para çekilmedi) |
| Yalnızca simülatörde | Yeni ekranların tamamı iki temada, tema seçimi ve açılış, navbar, animasyonlar, Reduce Motion, otomatik çekim (kamera yerine örnek sayfa), okuma adımları, içgörü grafikleri, VoiceOver metinleri, karanlıktayken istenen PDF'in açık çıkması |
| Hiç denenmedi | **Yeni tasarım gerçek telefonda.** 60 fps, karanlıktaki ışıklarla kaydırma, titreşimler, gerçek kamerayla soruyu bulma, telefonla çekilmiş fotoğrafın okunma doğruluğu. Yıllık Plus, yenilenme, iptal ve iade gerçek Apple bildirimiyle |

## Yeni derleme gelince telefonunda bakman iyi olur
1. Kitaptan bir soru çek: çerçeve soruya oturuyor mu, kendiliğinden çekiyor mu?
2. Karanlık temada defteri hızlıca kaydır: takılıyor mu?
3. Hesap > Görünüm'den temayı değiştir, uygulamayı kapatıp aç.

## Senin yapacakların
1. Diskte en az 6 GB yer aç ya da npm ve CocoaPods önbelleklerini silmeme izin ver. Sonra `AZ_YER=1 bash scripts/ios-release.sh` yeterli; derlemeyi sürüme ben bağlarım.
2. Yıllık fiyatı, satıcı adını ve şifreleme beyanını ("muaf olmayan şifreleme yok") onayla.
3. Yeni derleme bağlandıktan sonra abonelik grubunu ve sürümü "Add for Review" ile aynı gönderime ekle, gönder. Onaydan sonra kendiliğinden yayına çıkmaz.

## Bilmen gerekenler
- **Yalnızca Türkçe.** Görevdeki "5 dil" ve "Arapça" satırlarını, sonradan "sadece Türkçe olsun" dediğin için uygulamadım. App Store Connect'teki öteki beş dili kaldırdım.
- Telefonun kendi açılış ekranı iOS'un ayarını izler, uygulamadaki seçimi bilemez. Uygulamanın kendi ilk karesinden itibaren tema doğru.
- Yapay zekâ 57 örnek sorunun 56'sını birebir okudu, 48'inde konuyu doğru buldu. Konu onay ekranında değiştirilebilir. Ayrıntı: `docs/OKUMA.md`.
- 500 soru ayda 19–64 TL tutar. Elimize aylık abonede 55 TL, yıllıkta ayda 28 TL geçer: hakkını her ay dolduran yıllık abone zarar ettirebilir.
- **Hukuki metinleri hiçbir avukat görmedi.** Fotoğrafların yurt dışındaki modele gitmesi için KVKK 9. madde işlemleri yapılmadı.
- Yayından önce Claude anahtarı ve sunucunun ürettiği sırlar yenilenmeli: bir ekran görüntüsünde okunur çıktılar. Yenilerini kişisel bir cihazdan ve ağdan gir.
- `~/.config/telafi` klasörünü yedekle: Apple'ın bir kez indirttiği iki anahtar ve imza sertifikası orada.
- Destek adresi `telafi@kirmaba.resend.app`. Gelen mail Resend'de "Receiving" altında görünür, sana bildirim gelmez.
- Yalnızca Türkiye'de satışta. Avrupa Birliği için satıcı (DSA) beyanı gerekir.
- Yedekler aynı sunucuda duruyor. Her yayında yaklaşık 30 saniye kesinti olur.
- ALES, KPSS Türkçe/Matematik/Güncel ve YDT konu adları resmî listeden değil, çıkarım.
