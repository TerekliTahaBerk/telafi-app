# Durum raporu, 22 Aralık 2026

**App Store Connect'teki alanlar dolu, derleme 1.0.0 sürümüne bağlı, sunucu çalışıyor. Göndermek artık sana kaldı.** İncelemeye hiçbir şey gönderilmedi. Uygulama TestFlight ile telefonuna kuruldu, "hepsi çalıştı" dedin. Sunucu kayıtlarında telefondan PDF ya da satın alma görünmüyor (10:18); ikisi doğrulanmış sayılmaz.

## Bitti
- Sunucu `https://telafi.digiones.com` adresinde çalışıyor. Coolify'da yalnızca yula.co içindeki kendi uygulamama dokundum.
- App Store Connect: kayıt, iki abonelik, 5 dilde metinler ve ekran görüntüleri, imzalı derleme (202612220044, Apple işledi). Onaydan sonra kendiliğinden yayına çıkmaz.
- Onayınla girildi: App Review iletişim bilgisi, güncel inceleme notu, inceleme hesabının adresi ve şifresi (şifreyi sen yapıştırdın, doğru olduğu denetlendi), gizlilik etiketi (yayınlandı), yaş sınıfı (sonuç 4+), içerik hakları ve destek adresi. Adres canlı sayfalarda görünüyor.
- Resend anahtarı alındı, gerçek bir deneme maili senin adresine ulaştı.
- Simülatörde uçtan uca, yerel sunucu ve sahte modelle: kayıt, veli onayı, soru, tekrar, PDF, sınırlar, hesap silme.
- Gerçek okuma ölçüldü (0,67 dolar): Haiku 5.5 iki ölçümde 37 sorunun 34 ve 35'ini birebir, şıkların hepsini doğru okudu. Sorular bizim, fotoğraflar yapay.
- Canlı sunucuda inceleme hesabıyla denendi: giriş, 13 örnek soru, izinsizken okumanın kapalı olması, gerçek okuma (yaklaşık 2 sn), açıklama, içgörü, PDF, PDF maili ve hesap silme. Giriş kodu maili senin adresine teslim edildi.
- Gerçek bir iPhone sunucuya bağlanabilir: sertifika ve Apple'ın bağlantı kuralları GitHub'daki bir Mac'te denetlendi, geçti (`gh workflow run canli`).
- Bir kullanıcı başkasının verisine ulaşamıyor, izinsiz kullanıcı için modele istek gitmiyor (ikisi de testli).

## Bitmedi ya da denenmedi
- Gerçek telefonla çekilmiş soru fotoğrafının ne kadar doğru okunduğu ölçülmedi.
- Tamamlanan satın alma: Apple'ın sandbox bildirim geçmişi boş. Bildirim yolu sağlam, Apple'ın deneme bildirimi sunucuya ulaştı.
- Telefondan istenen PDF: sunucu kaydında yok.

## Senin yapacakların
1. Derleme TestFlight'ta sana açık ("İç test" grubu, içinde yalnızca sen varsın). Telefonunda Plus satın almayı ve bir PDF oluşturmayı tamamla.
2. Yıllık fiyatı, satıcı adını ve şifreleme beyanını ("muaf olmayan şifreleme yok") onayla.
3. Abonelik grubunu ve sürümü "Add for Review" ile aynı gönderime ekle, gönder.

## Maliyet
Ölçülen token sayılarıyla, Haiku 5.5 ile 500 soru ayda 19–64 TL. Elimize geçen aylık abonede 55 TL, yıllıkta ayda 28 TL. Hakkını her ay dolduran yıllık abone zarar ettirebilir. Fiyat ya da soru hakkı senin kararın. Ayrıntı: `docs/OKUMA.md`.

## Bilmen gerekenler
- **Hukuki metinleri hiçbir avukat görmedi.** Fotoğrafların yurt dışındaki modele gitmesi için KVKK 9. madde işlemleri yapılmadı.
- `~/.config/telafi` klasörünü yedekle. İçinde Apple'ın yalnızca bir kez indirttiği iki anahtar ve Telafi'nin imza sertifikası var.
- Destek adresi `telafi@kirmaba.resend.app`. Gelen mail Resend'de "Receiving" altında görünür, sana ayrıca bildirim gelmez.
- Yalnızca Türkiye'de satışta. Avrupa Birliği için satıcı (DSA) beyanı gerekir.
- Yayından önce Claude anahtarı ve sunucunun ürettiği sırlar (veritabanı, uygulama, depolama) yenilenmeli: bir ekran görüntüsünde okunur çıktılar, sohbet kaydında duruyorlar.
- Yeni anahtarları kişisel bir cihazdan ve ağdan gir.
- Yedekler aynı sunucuda duruyor. Her yayında 20–30 saniye kesinti olur.
- ALES, KPSS Türkçe/Matematik/Güncel ve YDT konu adları resmî listeden değil, çıkarım.
- Kararlarım: `docs/KARARLAR.md`.
