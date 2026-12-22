# Durum raporu, 22 Aralık 2026

**Derleme App Store Connect'te ve 1.0.0 sürümüne bağlı. Uygulama yine de "Submit for Review" için hazır değil:** canlı sunucuda mail ve yapay zekâ kapalı, App Review iletişim ve giriş bilgisi boş. İncelemeye hiçbir şey gönderilmedi.

## Bitti
- Sunucu `https://telafi.digiones.com` adresinde çalışıyor. Coolify'da yalnızca yula.co içindeki kendi uygulamama dokundum.
- App Store Connect: kayıt, iki abonelik, 5 dilde metinler ve ekran görüntüleri, imzalı derleme (202612220044, Apple işledi). Onaydan sonra kendiliğinden yayına çıkmaz.
- Onayınla girildi: gizlilik etiketi (yayınlandı), yaş sınıfı (sonuç 4+), içerik hakları ve destek adresi. Adres canlı sayfalarda görünüyor.
- Resend anahtarı alındı, gerçek bir deneme maili senin adresine ulaştı.
- Simülatörde uçtan uca, yerel sunucu ve sahte modelle: kayıt, veli onayı, soru, tekrar, PDF, sınırlar, hesap silme.
- Bir kullanıcı başkasının verisine ulaşamıyor, izinsiz kullanıcı için modele istek gitmiyor (ikisi de testli).

## Bitmedi ya da denenmedi
- Claude anahtarı yok: Console, tarayıcıyı doğrulayamadığı için oluşturmama izin vermedi. Gerçek okuma bu yüzden hiç denenmedi, doğruluk ölçülmedi.
- App Review notu App Store Connect'te eski sürümde. Apple, iletişim bilgisi girilmeden değiştirmeye izin vermiyor.
- Tamamlanan satın alma, gerçek telefon, canlı kamera, canlı sunucuda baştan sona kullanım.

## Senin yapacakların
1. Claude Console'da açık duran `telafi-api` formunda "Anahtar oluştur"a bas, anahtarı kopyala.
2. `bash scripts/anahtar-tamamla.sh` çalıştır. Anahtarı kaydeder, Coolify satırlarını panoya koyar.
3. Coolify, `telafi-app`, Environment Variables, Developer view: **en alta** yapıştır, kaydet. Var olan satırları silme.
4. App Review iletişimi için telefon numaranı yaz (+90 ile). Adını ve mailini de gireceğimi onaylamış olursun.
5. App Store Connect, sürüm sayfası, App Review Information: kullanıcı adı ve şifre alanlarına `.env.local` içindeki `REVIEW_EMAIL` ve `REVIEW_CODE` değerlerini yaz. Şifre alanını ben dolduramıyorum.

Sonra ben: sunucuyu yeniden yayına alır, okumayı ölçer (en çok 5 dolar), inceleme hesabını denerim. En son sen, abonelik grubunu ve sürümü "Add for Review" ile aynı gönderime ekleyip gönderirsin.

## Maliyet
**Tahmin:** Haiku 5.5 ile 500 soru ayda 27–104 TL. Elimize geçen ise aylık abonede 55 TL, yıllıkta ayda 28 TL. Hakkını her ay dolduran yıllık abone büyük olasılıkla zarar ettirir. Fiyat ya da soru hakkı senin kararın. Ayrıntı: `docs/OKUMA.md`.

## Bilmen gerekenler
- **Hukuki metinleri hiçbir avukat görmedi.** Fotoğrafların yurt dışındaki modele gitmesi için KVKK 9. madde işlemleri yapılmadı.
- `~/.config/telafi` klasörünü yedekle. İçinde Apple'ın yalnızca bir kez indirttiği iki anahtar ve Telafi'nin imza sertifikası var.
- Destek adresi `telafi@kirmaba.resend.app`. Gelen mail Resend'de "Receiving" altında görünür, sana ayrıca bildirim gelmez.
- Yalnızca Türkiye'de satışta. Avrupa Birliği için satıcı (DSA) beyanı gerekir.
- Yedekler aynı sunucuda duruyor. Her yayında 20–30 saniye kesinti olur.
- ALES, KPSS Türkçe/Matematik/Güncel ve YDT konu adları resmî listeden değil, çıkarım.
- Kararlarım: `docs/KARARLAR.md`.
