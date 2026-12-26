# Durum

Bağlam sıfırlanırsa önce `docs/GOREV.md` (yalnızca bu Mac'te), sonra bu dosya, sonra `docs/KARARLAR.md` okunur.

Son güncelleme: 2026-12-25

| Aşama | Durum |
| --- | --- |
| 1. İskelet, CI, API yayını | Bitti. API `https://telafi.digiones.com` adresinde çalışıyor; veritabanı, depolama, mail, yapay zekâ ve Apple anahtarı hazır (`/health`). |
| 2. Giriş, izin | Bitti. Kayıt, izin, hesap silme ve oturum düşmesi simülatörde denendi. Doğum yılı ve veli onayı 25 Aralık'ta kaldırıldı. Eski sürümün adımları atladığı simülatörde yeni sunucuyla görüldü. Canlı sunucu giriş kodu mailini `telafi@koktenmat.com` adresinden gönderiyor, iki deneme de teslim edildi; Resend'deki `telafi-api` anahtarı yalnızca bu alan adından gönderebilir. |
| 3. Fotoğraf okuma | Bitti. Simülatörde sahte modelle uçtan uca denendi. Gerçek model 57 kendi sorumuzla ölçüldü (`docs/OKUMA.md`). Canlı sunucuda iki yapay fotoğraf okundu, biri açıklandı. Gerçek telefon fotoğrafı denenmedi. |
| 4. Defter, tekrar | Bitti. Çevrimiçi ve çevrimdışı tekrar, hatırlatmalar ve hesap değişimi simülatörde denendi. |
| 5. İçgörü | Bitti. Gidişat, Nedenler ve Konular grafikleri kullanıcının kendi cevaplarından çiziliyor. Canlı sunucuda gerçek modelle bir cümle üretildi. |
| 5b. Yeni tasarım, karanlık tema | Bitti. Her ekran iki temada simülatörde tasarımla yan yana kondu (`docs/TASARIM-FARK.md`). Gerçek telefonda akıcılık ve kameranın soruyu bulması ölçülmedi. |
| 6. PDF ve mail | PDF yerelde basıldı; uygulama karanlık temadayken istenen kitapçık da açık renkte çıktı. CI aynı imajın içindeki Chromium ile her push'ta basıyor. Canlı sunucuda inceleme hesabıyla 9 soruluk kitapçık basıldı, indirildi, maili gitti. Telefondan da bir kitapçık istendi, maili teslim edildi. |
| 7. Abonelik | StoreKit ve sunucu doğrulaması yazıldı, imza denetimi testli. Satın alma düğmesi Apple giriş penceresini açıyor, iptalden sonra eski hâline dönüyor. Apple'ın deneme bildirimi canlı sunucuya ulaştı. TestFlight'taki derlemeden aylık Plus alındı: Apple'ın `SUBSCRIBED / INITIAL_BUY` bildirimi geldi, abonelik kaydı oluştu. TestFlight aboneliğinin iki yenilemesi de (`DID_RENEW`) bildirimle geldi. Yıllık alım, iptal ve iade gerçek bildirimle görülmedi. Yayından sonra Apple'ın gerçek ortamı anahtarımızı tanıyor (24 Aralık, önceden 401); gerçek parayla satın alma denenmedi. Her sabah 9'da dünün abonelik özeti `REPORT_EMAIL` adresine gider (`apps/api/src/summary.ts`); gitmezse 23.30'a kadar yarım saatte bir yeniden denenir. Aynı bildirimler RevenueCat'e de iletiliyor (`apps/api/src/revenuecat.ts`, `REVENUECAT_APPLE_URL`); 24 Aralık'ta denendi, TestFlight alımı ve yenilemeleri panelde tutarıyla göründü. |
| 8. Hukuki sayfalar, mağaza | Uygulama, sayfalar ve mağaza yalnızca Türkçe. App Store Connect'teki öteki beş dil 22 Aralık'ta kaldırıldı; Türkçe metin, inceleme notu, 7'şer ekran görüntüsü ve aboneliklerin inceleme görüntüsü yeni ekranlara göre yenilendi. 24 Aralık'ta görseller baştan tasarlandı (8 başlıklı ekran görüntüsü, ürün sayfası ve arama banner'ı, `docs/MAGAZA.md` "Görseller"); 1.0.2 ile birlikte 24 Aralık 12.35'te incelemeye gitti, onaylanınca yayına çıkar. Gizlilik etiketi yayınlandı; yaş sınıfı (4+), içerik hakları ve destek adresi girildi. İnceleme iletişim bilgisi, güncel not ve inceleme hesabının adresi girildi, geri okunup doğrulandı. Giriş şifresi de girildi, sunucudaki kodla aynı. |
| 9. Derleme ve yükleme | `8b6dff5` imzalandı, yüklendi (202612221440), 1.0.0 sürümüne ve TestFlight'taki "İç test" grubuna bağlandı (yalnızca hesap sahibi). İlk abonelik Apple'ın kuralı gereği web sitesinden, abonelik grubu ve sürümle aynı gönderimde yollanır; API ile yollanamaz. Kullanıcının isteğiyle 22 Aralık 19.44'te dört öğe birlikte gönderildi, onaylandı ve 24 Aralık 02.00'de Türkiye mağazasında kendiliğinden yayına çıktı. İki abonelik de onaylı. `5f9f967` 1.0.1 olarak yüklendi (202612240635), TestFlight'ta. 24 Aralık 10.14'te App Review'a gönderildi, incelemeye girmeden geri çekildi. Yerine `d67de3f` 1.0.2 olarak yüklendi (202612240836), TestFlight'ta. Kullanıcının isteğiyle 24 Aralık 11.53'te iki aboneliğin 300 soruluk açıklamasıyla birlikte gönderildi, durum "Waiting for Review"; onaydan sonra kendiliğinden yayına çıkar. Yeni görseller için kullanıcının onayıyla geri çekildi, aynı üç öğe ve iki banner'la 12.35'te yeniden gönderildi, gece onaylandı, 25 Aralık 00.05'te Türkiye mağazasında görünüyordu. `c803a16` 1.0.3 olarak yüklendi (202612242226): açılış imzası, kalkan ekranlar, hata izleme, 200 soru. |
| 10. Tanıtım videosu | Yeni tasarım diliyle baştan kuruldu (31 saniye, `video/src/acilis/`), 24 Aralık'ta Instagram ve Facebook'ta reels olarak çıktı. İlk hâli (34,5 saniye) paylaşılmadı. Dosyalar `video/out` içinde, yalnızca bu Mac'te; nasıl çizildiği `video/README.md` içinde. |
| 10b. Kökten Matematik imzası | Açılışta logo çizilir, altında "Telafi bir Kökten Matematik ürünüdür" yazar. Simülatörde iki temada kare kare bakıldı; mağazadaki sürümde yok. |
| 11. Uygulama taraması | Bütün bulgular düzeltildi, simülatörde denendi (`docs/TARAMA.md`). Hepsi 1.0.2'de, sunucu tarafı canlıda. Gerçek telefonda hiçbiri denenmedi. |
| 12. Sosyal medya tasarımı | Tasarım anlayışı 7 panoda, 27 örnek kare (gönderi, hikâye, Reels kapağı, profil) ve metinleri hazır (`sosyal/README.md`). Dört haftalık günlük plan (`sosyal/PLAN.md`, `sosyal/TAKVIM.md`) ve 28 reels videosu hazır: her soru 5 saniye, ElevenLabs seslendirmesi (`video/out/reels/`, yalnızca bu Mac'te); soruların cevapları `sosyal/dogrula.py` ile yeniden hesaplandı. Gerçek telefonda bakılmadı; seslendirme yazıya döktürülerek denetlendi, kulakla dinlenmedi. Eski hesaplar boşaltıldı; Facebook Telafi'ye çevrildi, TikTok'un yalnızca adı eksik, Instagram'da yeni hesap hazır (`telafi.app`), Facebook sayfasına bağlı; ilk gönderi ve ilk reels 24 Aralık'ta ikisinde de çıktı (`sosyal/PLAN.md`, "Başlamadan önce"). |
| 13. Yönetim istatistikleri | Canlıda (25 Aralık 00.51). Sunucu `apps/api/src/stats.ts` ve `activity.ts`, veritabanı değişikliği `008_kullanim_saati.sql`; ekranlar koktenmat.com yönetim panelinde, Site analitiği'nin altında (online-dershanem `da2a056c`). Yerelde uydurma 64 kullanıcıyla sayılar veritabanıyla karşılaştırıldı; canlıda altı sayfa, kişi sayfası ve rapor gerçek verilerle açıldı, imzasız istek 401 aldı. Yayından sonra uygulamayı henüz kimse açmadı, yeni açılış kaydının canlıda yazıldığı görülmedi. |
| 14. Hata izleme | Canlıda (25 Aralık). Uygulamadaki ve sunucudaki hatalar `errors` tablosunda toplanır (`009_hatalar.sql`, `apps/api/src/problems.ts`), panelde "Hatalar" sekmesinde görünür (online-dershanem PR 753). Simülatörde bilerek çıkarılan dört hata (kapanma, açılamayan ekran, yakalanmayan söz, işlem hatası) yerel sunucuya ulaştı; panel yerelde uydurma 9 hatayla iki genişlikte denendi. Uygulama tarafı 1.0.3 ile gelir; önceki sürümlerden yalnızca sunucuda görülen hatalar gelir. App Store gizlilik etiketine Crash Data ve Other Diagnostic Data eklendi. Yeni ve 24 saat sonra geri gelen hatalar Slack'e de bildirilebilir (`apps/api/src/slack.ts`); `SLACK_ERROR_WEBHOOK_URL` boşken kapalıdır. Gizlilik ve aydınlatma metni Slack'i sayar (26 Aralık); değişken bu metin yayına çıktıktan sonra girilmeli. Koddaki satırı bulmak için derlemenin kaynak haritası `tmp/ios-release/harita/` altında (yalnızca bu bilgisayarda). iOS'un kendisinin kapattığı uygulama burada görünmez, App Store Connect'tedir. |

## Testler
`bash scripts/check.sh`: tip denetimi, ortak kod 8, API 170, mobil 157 test, anahtar taraması. CI her push'ta aynısını çalıştırır.

## Yerelde çalıştırma
- `npm run db:local` bu projeye ait Postgres'i 5544 portunda açar (veriler `tmp/pg`).
- `bash scripts/dev-api.sh` API'yi ve işçiyi sahte modelle açar. Mailler `apps/api/tmp/mail` içine yazılır. İnceleme hesabı `inceleme@telafi.test`, kod betiğin içinde; yalnızca yerelde geçerli.
- `bash scripts/ios-release.sh --arsiv` imzasız arşiv alır. Seçeneksiz hâli yükler ama incelemeye göndermez. Disk doluysa `AZ_YER=1` ile çalıştır; yine de 6 GB kadar boş yer olsun.

## Yayın
- Coolify'da yula.co / production içindeki `telafi-app`. Kendiliğinden yayınlamaz, Redeploy düğmesi gerekir. Her yayında 20–60 saniye kesinti olur (son yayın `eefe032`, 25 Aralık 00.51, 51 saniye; `008_kullanim_saati.sql` uygulandı).
- `gh workflow run canli`: sertifika, Apple bağlantı kuralları ve `/health`, bu ağın dışındaki bir Mac'ten denetlenir. En son 22 Aralık 20.49'da geçti; 24 Aralık'ta iki kez istendi, GitHub boş Mac bulamadığı için hiç başlamadı.
- Geliştirme ağı HTTPS'i kendi sertifikasıyla yeniden imzalıyorsa simülatör ona güvenmez: uygulama simülatörde canlıya doğrudan bağlanamaz (-1200, çevrimdışı görünür). Canlı deneme için `localhost` üzerinden bir aktarıcı kullanıldı; güven ayarı değiştirilmedi.
- Ortamdaki öteki yedi kaynağa dokunulmaz.
- `yedek` servisi günde bir yedek alır ve geçici bir Postgres'e geri yükleyerek dener. Yedek aynı sunucuda durur.

## İstatistik bağlantısı
Panel her isteği imzalar, sunucu `STATS_PUBLIC_KEY` ile doğrular (Coolify, `telafi-app`). Panelde "Telafi henüz bağlı değil" yazarsa altında girilecek değer durur: onu `STATS_PUBLIC_KEY` yap, yeniden yayınla. Kökten'in `NEXTAUTH_SECRET` değeri değişirse bu değer de değişir.

## Hata yığınını okumak
Paneldeki teknik ayrıntıda `main.jsbundle:1:1722086` gibi yerler yazar. `scripts/ios-release.sh` her derlemenin haritasını `tmp/ios-release/harita/<derleme>.map` olarak saklar (yalnızca bu Mac'te; gerçek arşivde henüz denenmedi). Kaynaktaki satır: `npx metro-symbolicate tmp/ios-release/harita/<derleme>.map 1 1722086`. Eski derlemelerin haritası yok.

## Plus soru hakkı: 500, 300, 200
Fiyatlar App Store Connect'te 25 Aralık 2026'ya kondu: aylık 119,99, yıllık 719,99 TL. Önceki aboneler 99,99 ve 599,99'da kalır. Uygulama fiyatı mağazadan okur, derleme gerekmez.

Karar 200 soru (25 Aralık). Kod ve mağaza metinleri (`store/`) 200 yazıyor, ama mağazadaki 1.0.2 hâlâ 300 satıyor. Bir dönem hangi hakla satıldıysa bitene kadar onda kalır (`oldPlus`, `apps/api/src/users.ts`): 1 Ocak 2027'den önce başlayan 500, sonrası 300. 200'e geçmek için sırayla:
1. 1.0.3 `c803a16` ile yüklendi (202612242226). Mağaza açıklaması ve iki aboneliğin açıklaması ("Ayda 200 soru") aynı gönderimde: 25 Aralık 01.40'ta iki abonelikle birlikte incelemeye gönderildi, onaylanınca kendiliğinden yayına çıkar.
2. Yayına çıkınca `oldPlus` içindeki 300'ün `until` gününü yaz (1.0.2'dekiler güncellensin diye bir hafta sonrası) ve sunucuyu yayınla.

24 Aralık'ta canlıda gerçek parayla alınmış Plus yoktu. Önceden alan biri varsa koşullardaki söz gereği değişikliği uygulamada duyur.

## Hak dönemi
Haklar ayın birinde değil, kişinin kendi gününde yenilenir (`plans` görünümü ve `quota_period`, `010_hak_donemi.sql`). Ücretsizde dönem kayıt gününün başında, Plus'ta Apple'ın bildirdiği alım anında başlar; biten Plus'tan sonra ücretsiz hak bittiği an yeniden başlar. Uygulama günü sunucudan okur, derleme gerekmez. 25 Aralık'ta yayınlandı, canlı panelde kullanıcıların günü kontrol edildi. TestFlight'taki deneme aboneliği her gün yenilendiği için onun günü hep yakındır.

## Kullanıcıyı bekleyenler
Açık kararlar. Tam liste `docs/SABAH.md` içinde. İnceleme hesabı canlı denemeden sonra silindi; ilk girişte sunucu örnek sorularla yeniden kurar.
