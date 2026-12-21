# Durum

Bağlam sıfırlanırsa önce `docs/GOREV.md` (yalnızca bu Mac'te), sonra bu dosya, sonra `docs/KARARLAR.md` okunur.

Son güncelleme: 2026-12-22, 02:50

| Aşama | Durum |
| --- | --- |
| 1. İskelet, CI, API yayını | Bitti. API `https://telafi.digiones.com` adresinde çalışıyor; veritabanı ve depolama sağlam, mail ve yapay zekâ anahtarı eksik. |
| 2. Giriş, yaş, veli, izin | API bitti ve testli. Uygulama ekranları yazıldı. Gerçek mail gönderilmedi. |
| 3. Fotoğraf okuma | API bitti, sahte modelle denendi. Gerçek model hiç çağrılmadı; ölçüm betiği hazır (`docs/OKUMA.md`). |
| 4. Defter, tekrar | API ve ekranlar yazıldı. Simülatörde uçtan uca deneme sürüyor. |
| 5. İçgörü | API ve ekranlar yazıldı. Model cümlesi gerçek modelle denenmedi. |
| 6. PDF ve mail | PDF yerelde beş dilde basıldı. CI aynı imajın içindeki Chromium ile her push'ta basıyor. Canlı sunucuda bir kullanıcı akışıyla denenmedi. |
| 7. Abonelik | StoreKit ve sunucu doğrulaması yazıldı, imza denetimi testli. Gerçek satın alma yapılmadı. |
| 8. Hukuki sayfalar, mağaza | Sayfalar 5 dilde yayında. App Store Connect'te metinler, abonelikler ve adresler girildi. Ekran görüntüsü ve derleme yok. |
| 9. Derleme ve yükleme | İmzasız arşiv alındı ve denetlendi. Yükleme App Store Connect API anahtarını bekliyor. |

## Testler
`bash scripts/check.sh`: tip denetimi, ortak kod 12, API 104, mobil 36 test, anahtar taraması. CI her push'ta aynısını çalıştırır.

## Yerelde çalıştırma
- `npm run db:local` bu projeye ait Postgres'i 5544 portunda açar (veriler `tmp/pg`).
- `bash scripts/dev-api.sh` API'yi ve işçiyi sahte modelle açar. Mailler `apps/api/tmp/mail` içine yazılır. İnceleme hesabı `inceleme@telafi.test`, kod betiğin içinde; yalnızca yerelde geçerli.
- `bash scripts/ios-release.sh --arsiv` imzasız arşiv alır. Seçeneksiz hâli yükler ama incelemeye göndermez.

## Yayın
- Coolify'da yula.co / production içindeki `telafi-app`. Kendiliğinden yayınlamaz, Redeploy düğmesi gerekir. Her yayında 20–30 saniye kesinti olur.
- Ortamdaki öteki yedi kaynağa dokunulmaz.
- `yedek` servisi günde bir yedek alır ve geçici bir Postgres'e geri yükleyerek dener. Yedek aynı sunucuda durur.

## Kullanıcıyı bekleyenler
`.env.local`: `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_PATH`. Tam liste `docs/SABAH.md` içinde olacak.
