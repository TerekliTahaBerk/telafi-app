# Kararlar

Geri alınabilir kararlar, en yenisi altta. Her satır: tarih, karar, neden.

- 2026-12-22: Mağaza adı "Telafi: Yanlış Defteri", bundle ID `com.digiones.telafi`. Görevdeki öneriler; kullanıcı "tam yetkin var" dedi. Bundle ID ilk derleme yüklenene kadar değişebilir.
- 2026-12-22: API ve hukuki sayfalar `https://telafi.digiones.com` altında. `*.digiones.com` zaten Coolify sunucusuna gidiyor, DNS değişikliği gerekmiyor.
- 2026-12-22: Mail göndereni `telafi@onlinedershanem.com`. Resend'de doğrulanmış tek domain bu, kullanıcı domain ayarını değiştirme dedi.
- 2026-12-22: Repo GitHub'da herkese açık. `tasarim/` ve `docs/GOREV.md` commit edilmiyor, yalnızca yerelde duruyor. Repo private yapılırsa `.gitignore` içindeki iki satır silinip eklenebilir.
- 2026-12-22: Coolify'da önceden duran 7 kaynağa dokunulmuyor. Telafi kaynaklarının hepsi `telafi-` ile başlayacak.
- 2026-12-22: Satıcı ve veri sorumlusu, App Store Connect hesabındaki kişi (bireysel hesap). Destek adresi sabaha onaylanacak.
- 2026-12-22: Coolify'da yalnızca yula.co projesinin production ortamı kullanılıyor (kullanıcı bağlantıyı yeniden verdi). "yula.co" proje adı olarak okundu; adres `telafi.digiones.com` kalıyor.
- 2026-12-22: Giriş kodu maili kuyruğa girmeden doğrudan gönderilir. Kuyruğa girseydi kod veritabanında açık dururdu. Diğer mailler kuyrukta.
- 2026-12-22: 18 altı biri doğum yılını sonradan 18 üstüne çeviremez; yoksa veli onayı atlanırdı.
- 2026-12-22: Depo olarak Garage 2.6 (S3 uyumlu, tek düğüm) kullanılıyor. Dışarı açık değil, dosyalar API'nin kısa süreli imzalı adresiyle açılıyor.
- 2026-12-22: Konu listesi MEB ve ÖSYM kaynaklarından çıkarıldı (`docs/KONULAR.md`). ALES ile KPSS Türkçe, Matematik ve Güncel Bilgiler için ÖSYM yalnızca genel kapsam yayımlıyor; bu derslerin konu adları ve YDT soru tipleri çıkarım.
- Sınav, öğrencinin seçtiği sınavdır; model yalnızca o sınavın konu listesinden seçer. Kullanıcı Onay ekranında değiştirebilir.
- Model soruyu çözüp başka bir şıkka varırsa açıklama yazılmaz; "cevabı bir daha denetle" denir. Yanlış açıklama göstermekten iyidir.
- Okunamayan soruyu elle yazmak da deftere soru ekler, o yüzden bir hak kullanır. Okuma hataları hak kullanmaz.
- Okuma ve açıklama için varsayılan model Haiku 5.5 (en ucuz). Karşılaştırma yapılınca ortam değişkeniyle değiştirilebilir.
- Hafta başında 5 soru birikene kadar içgörüde geçen haftanın özeti durur. Sayıları kod hesaplar; model sayı yazarsa cümlesi kullanılmaz.
- PDF'e yalnızca telafi bekleyen sorular girer, en çok 100 soru. Bağlantı 7 gün imzalı açılır, sonra dosya silinir.
- Sandbox aboneliği üretim sunucusunda da geçerli: App Review ve TestFlight böyle dener.
- Aynı Apple aboneliği iki Telafi hesabını açamaz; ilk hesap silindiyse yeni hesaba geçer.
- App Store Connect uygulama kimliği 6850419592, SKU telafi-ios. Çin (anakara) dağıtım dışı: ek güvenlik ve yapay zekâ beyanı istiyor.
- İlk sürüm yalnızca Türkiye mağazasında. Sınavlar Türkiye'ye ait; AB için gereken DSA satıcı beyanı da hesapta yok. App Store Connect'ten sonradan genişletilebilir.
- Kullanıcı başına 30 günde en çok 150 (Plus'ta 2500) yapay zekâ çağrısı yapılır. Soru hakkından düşmeyen okuma hataları ve yeniden yazılan açıklamalar sınırsız para harcatmasın diye.
- Bitmiş bir dönemin iadesi süren aboneliği kapatmaz. Fotoğraf olarak yalnızca JPEG, PNG, WebP ve HEIF kabul edilir.
- Yarım saatten uzun süren okuma, açıklama ve PDF işi başarısız sayılır; kullanıcı yeniden deneyebilir.
- Veli bağlantısı öğrenci 18 yaşını geçince kapanır; yoksa veli bir yetişkinin hesabını silebilirdi.
- İnceleme hesabını sunucu 13 kendi sorumuzla doldurur. Yapay zekâ izni kapalı bırakılır; inceleyen izin ekranını görsün.
- App Store derlemesi EAS yerine `scripts/ios-release.sh` ile bu Mac'te, temiz bir kopyadan alınır. EAS hesabı ya da ücret gerekmez.
- Sürüm onaylanınca kendiliğinden yayına çıkmaz; "Manually release this version" seçili.
- İki abonelik ürünü aynı seviyede. İngilizce metin hem ABD hem Birleşik Krallık yerelinde var.
- Okuma ölçümü 37 kendi sorumuz ve 3 tuzak fotoğrafla hazır (`scripts/okuma-olc.sh`), 5 dolarda durur. Ölçülene kadar iki iş de Haiku 5.5'te; Sonnet 5.6 bu fiyatla 500 soruda zarar ettirir (`docs/OKUMA.md`).
- 6,3 inç mağaza görüntüleri 6,9 inç setinden küçültülür; "Telafi 17 Pro" simülatörü için izin verilirse oradan yeniden çekilir.
- App Store Connect'teki sürüm numarası derlemeyle aynı olsun diye 1.0.0 yazıldı.
- Derleme, Telafi'ye ait ayrı bir dağıtım sertifikası ve anahtarlıkla (`~/.config/telafi`) imzalanıyor. İlk denemede MathKids'in anahtarlığı kullanılmaya çalışıldı ve şifre penceresi açıldı; artık ona dokunulmuyor.
- App Store Connect anahtarı "Telafi Build" yalnızca App Manager yetkili. Bulutta imzalama için yetkisi büyütülmedi.
- Claude anahtarı bir yıl geçerli olacak şekilde hazırlandı (29 Aralık 2027). Süresi dolmadan yenilenmezse okuma durur.
- Destek ve inceleme adresleri Resend'in hazır alma adresinde (`kirmaba.resend.app`) önerildi. Domain ayarı değişmedi, kişisel mail herkese görünmüyor.
