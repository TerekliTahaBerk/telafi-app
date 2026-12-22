# Sabah raporu, 22 Aralık 2026

**Uygulama henüz "Submit for Review" düğmesine hazır değil.** Kod, sunucu, mağaza metinleri ve ekran görüntüleri hazır. Anahtarlar boş olduğu için derleme yüklenmedi, gerçek okuma ve gerçek mail hiç denenmedi.

## Bitti
- Sunucu `https://telafi.digiones.com` adresinde çalışıyor. Coolify'da yalnızca yula.co içine kendi uygulamamı ekledim, öteki yedi kaynağa dokunmadım.
- App Store Connect: uygulama kaydı, aylık ve yıllık abonelik, 5 dilde metinler ve ekran görüntüleri. Sürüm onaylanınca kendiliğinden yayına çıkmaz.
- Simülatörde uçtan uca, yerel sunucu ve sahte modelle: kayıt, veli onayı, soru, tekrar, PDF, sınırlar, hesap silme.
- Bir kullanıcı başkasının verisine ulaşamıyor, izinsiz kullanıcı için modele istek gitmiyor (ikisi de testli). Git geçmişinde anahtar yok.

## Bitmedi ya da denenmedi
- İmzalı derleme ve yükleme (App Store Connect anahtarı yok). Son koddan imzasız arşiv alındı, denetlendi.
- Gerçek modelle okuma, gerçek mail, tamamlanan satın alma, gerçek telefon ve canlı kamera.
- Mağazadaki okuma örnek veriyle çalışan sahte modelden. Kamera görüntüsü, galeriden seçilen fotoğrafın kırpma ekranı.
- 6,3 inç görüntüler 6,9 inç olanların küçültülmüşü. "Telafi 17 Pro" simülatörüne izin verirsen oradan yeniden çekerim.

## Okuma doğruluğu ve maliyet
Doğruluk ölçülmedi, 37 soruluk ölçüm hazır. **Tahmin:** Haiku 5.5 ile 500 soru ayda 27–104 TL, elimize geçen ise aylık abonede 55 TL, yıllıkta ayda 28 TL. Hakkını her ay dolduran yıllık abone büyük olasılıkla zarar ettirir. Ayrıntı: `docs/OKUMA.md`.

## Sırayla senin yapacakların
1. `.env.local` dosyasına `ANTHROPIC_API_KEY`, `RESEND_API_KEY` ve üç `ASC_` satırını yaz. Resend anahtarı için Chrome'daki pencere mailine gelen 6 haneli kodu bekliyor. App Store Connect anahtarı en az App Manager yetkili olmalı.
2. Bana "devam" de: okumayı ölçer, test mailini yalnızca sana atar, derlemeyi yükler ve sürüme bağlarım. Göndermem.
3. Coolify'da `telafi-app` ortam değişkenlerine aynı iki anahtarı, `SUPPORT_EMAIL` (Apple gerçek iletişim ister), `REVIEW_EMAIL`, `REVIEW_CODE` (6 rakam) ve App Store Connect'ten alınan In-App Purchase anahtarını (`APPLE_IAP_KEY`, `APPLE_IAP_KEY_ID`, `APPLE_ISSUER_ID`) gir, Redeploy'a bas.
4. App Store Connect, sürüm 1.0.0, App Review Information: adını, telefonunu, mailini, 3. adımdaki inceleme mailini ve kodunu gir; notu `store/review-notes.md` ile değiştir.
5. `docs/MAGAZA.md` içindeki gizlilik etiketi, yaş sınıfı, içerik hakları ve şifreleme taslaklarını oku, uygunsa gir. Telif satırına adını yazdım, yanlışsa değiştir.
6. Fiyat kararı: yıllık fiyat ya da 500 soru hakkı kalsın mı?
7. Sürüm sayfasında In-App Purchases and Subscriptions bölümünden iki Plus ürününü ekle (ilk abonelikler sürümle birlikte gönderilmek zorunda), sonra Submit for Review.

## Bilmen gerekenler
- **Hukuki metinleri hiçbir avukat görmedi.** Fotoğrafların yurt dışındaki modele gitmesi için KVKK 9. madde işlemleri yapılmadı.
- Yalnızca Türkiye'de satışta. Avrupa Birliği için satıcı (DSA) beyanı gerekir.
- Yedekler aynı sunucuda duruyor. Her yayında 20–30 saniye kesinti olur.
- ALES, KPSS Türkçe/Matematik/Güncel ve YDT konu adları resmî listeden değil, çıkarım.
- Kararlarım: `docs/KARARLAR.md`.
