# Videolar

Hepsi dikey (1080×1920), Remotion ile çizilir; ekranlar uygulamanın simülatördeki gerçek kaydıdır.

## Açılış filmi

Paylaşılan tanıtım videosu, 30 kare/sn, 31 saniye: `CRF=18 ./reels.sh acilis` -> `out/reels/acilis.mp4`. Tarayıcıdan yükleme sınırı 10 MB, CRF 18 bunun altında kalır.

- `src/acilis/zaman.json`: sözlerin ve sahne geçişlerinin saniyeleri. Geçişler müziğin vuruşunda (120 tempo), değişirse `python3 src/acilis/muzik.py` yeniden çalışır.
- `src/acilis/Acilis.tsx`: sahneler. Aynı soru üç ay üst üste D, yanlışlar deftere uçar, çek, oku, tekrar, dördüncü satırda C, gece, kitapçık, "Telafi et."
- Sözler `seslendir.py` içindeki `ACILIS` listesinde, kaydı `kaynak/soz/acilis.mp3`.
- Kapak 4,4. saniyenin karesi, 84 piksel aşağı kaydırılmış hâliyle: `out/acilis-kapak.png`. Profil ızgarası üstten kestiği için.

## İlk tanıtım videosu

Paylaşılmadı; sahnelerinin bir bölümü açılış filminde kullanılıyor. 60 kare/sn, 34,5 saniye.

- `src/sahne/`: yedi sahne, sırayla Kanca, Cek, Oku, Tekrar, Karanlik, Kitapcik, Kapanis. Hepsi videonun başından sayılan tek saati kullanır.
- `src/zaman.ts`: seslendirme cümlelerinin videodaki yeri (`SES`). Değişirse `karistir.py` içindeki aynı liste de değişir.
- `src/halkalar.ts`: yanlış yağmuru, önceden hesaplanan fizik. Halka sayısı değişirse `kaynak/carpmalar.json` yeniden yazılır.
- `python3 karistir.py`: seslendirme, müzik ve efektleri `public/ses/karisim.wav` dosyasına karıştırır (numpy, scipy, ffmpeg ister).
- `./kareler.sh 0.5 12 30`: verilen saniyelerin karelerini tek resimde toplar.
- `./ciz.sh Telafi out/telafi-appstore.mp4`: son dosya. `TelafiYakinda` aynı videonun "Çok yakında" ile biten hâlidir.
- Kapak görseli `Kapak` kompozisyonunun 162. karesidir: `npx remotion still Kapak out/telafi-kapak.png --frame=162`.

## Günlük reels

`src/reels/` altında, 1080×1920, 30 kare/sn. Her gün `sosyal/takvim.json` içinde bir satır; `kalip` hangi sahnenin çizeceğini söyler: `sure`, `hata`, `sozcuk`, `hangisi`, `defter`. `"ek": true` aynı günün ikinci videosu, saati `saat` alanında. Yeni hafta için kod yazılmaz, veri eklenir.

- `./reels.sh h1` bir haftayı, `./reels.sh h2-pzt` tek videoyu `out/reels/` içine çizer. Ses 3 dB yükseltilir, tepe -1,5 dB'de tutulur.
- `Son.tsx` ortak kapanış: "Yanlış mı yaptın?", ardından "Telafi et."
- `python3 seslendir.py` seslendirmeyi böler (`public/ses/soz/`) ve süreleri `src/reels/soz.json` içine yazar; sahne zamanları oradan hesaplanır. Kayıtlar ElevenLabs'ten (`eleven_v4`, Gülsu Çağıran), `kaynak/soz/` içinde. Metin: `python3 seslendir.py metin`.
- `python3 efekt.py` kısa sesleri üretir (`public/ses/efekt/`). Kalem sesi ElevenLabs kaydından kesilir (`kaynak/efekt/`), ötekiler kodla üretilir.
- Kare bakmak için: `KOMP=h1-pzt KARE=30 ./kareler.sh 0.5 6 10 16`. Bitmiş videoları `python3 ../sosyal/olc.py` denetler.

Kayıtlar, ses dosyaları ve çıktılar depoda değildir; bu Mac'te `video/kaynak`, `video/public` ve `video/out` içinde durur.
