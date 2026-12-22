# Durum raporu, 22 Aralık 2026

**Yeni tasarım ve karanlık tema bitti. Mağaza yalnızca Türkçe, yeni görüntüler yüklü. Yeni derleme (202612221440) 1.0.0 sürümüne ve TestFlight'a bağlı, bütün alanlar dolu.** 22 Aralık 19.44'te App Review'a gönderildi: sürüm, abonelik grubu ve iki abonelik aynı gönderimde.

## Nerede denendi
| | Ne |
| --- | --- |
| Senin telefonunda, **eski** derlemeyle | Giriş maili, bir soru, bir PDF ve maili, aylık Plus (TestFlight, para çekilmedi) |
| Yalnızca simülatörde | Yeni ekranların tamamı iki temada, tema seçimi ve açılış, navbar, animasyonlar, Reduce Motion, otomatik çekim (kamera yerine örnek sayfa), okuma adımları, içgörü grafikleri, VoiceOver metinleri, karanlıktayken istenen PDF'in açık çıkması |
| Hiç denenmedi | **Yeni tasarım gerçek telefonda.** 60 fps, karanlıktaki ışıklarla kaydırma, titreşimler, gerçek kamerayla soruyu bulma, telefonla çekilmiş fotoğrafın okunma doğruluğu. Yıllık Plus, yenilenme, iptal ve iade gerçek Apple bildirimiyle |

## TestFlight'taki yeni sürümde telefonunda bakman iyi olur
1. Kitaptan bir soru çek: çerçeve soruya oturuyor mu, kendiliğinden çekiyor mu?
2. Karanlık temada defteri hızlıca kaydır: takılıyor mu?
3. Hesap > Görünüm'den temayı değiştir, uygulamayı kapatıp aç.

## Senin yapacakların
1. Apple'dan gelen maili bekle (48 saate kadar sürebilir diyor). Ret gelirse nedenini bana ilet.
2. Onay gelince uygulama **kendiliğinden yayına çıkar**. Vazgeçersen onaydan önce söyle.

## Bilmen gerekenler
- **Yalnızca Türkçe.** Görevdeki "5 dil" ve "Arapça" satırlarını, sonradan "sadece Türkçe olsun" dediğin için uygulamadım. App Store Connect'teki öteki beş dili kaldırdım.
- Telefonun kendi açılış ekranı iOS'un ayarını izler, uygulamadaki seçimi bilemez. Uygulamanın kendi ilk karesinden itibaren tema doğru.
- Yapay zekâ 57 örnek sorunun 56-57'sini birebir okudu, 46-49'unda konuyu doğru buldu. Konu onay ekranında değiştirilebilir. Ayrıntı: `docs/OKUMA.md`.
- 500 soru ayda yaklaşık 19 TL tutar. Elimize aylık abonede 55 TL, yıllıkta ayda 28 TL geçer. Konu listesini önbellekte sıcak tutmak, kullanıcı sayısından bağımsız, hepsi için ayda en çok 22 TL kadar ekler.
- **Hukuki metinleri hiçbir avukat görmedi.** Fotoğrafların yurt dışındaki modele gitmesi için KVKK 9. madde işlemleri yapılmadı.
- Yayından önce Claude anahtarı ve sunucunun ürettiği sırlar yenilenmeli: bir ekran görüntüsünde okunur çıktılar. Yenilerini kişisel bir cihazdan ve ağdan gir.
- `~/.config/telafi` klasörünü yedekle: Apple'ın bir kez indirttiği iki anahtar ve imza sertifikası orada.
- Destek adresi `telafi@kirmaba.resend.app`. Gelen mail Resend'de "Receiving" altında görünür, sana bildirim gelmez.
- Mağazadan gerçek para ile alınan Plus, taklit Apple imzasıyla testten geçti. Apple gerçek ortamı yayından önce açmıyor (401), bu yüzden ilk gerçek satın almayı yayın günü sen dene.
- Yalnızca Türkiye'de satışta. Avrupa Birliği için satıcı (DSA) beyanı gerekir.
- Yedekler aynı sunucuda duruyor. Her yayında yaklaşık 30 saniye kesinti olur.
- ALES, KPSS Türkçe/Matematik/Güncel ve YDT konu adları resmî listeden değil, çıkarım.
