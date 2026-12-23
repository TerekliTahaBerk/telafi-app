# Tanıtım videosu

Dikey (1080×1920), 60 kare/sn, 34,5 saniye. Remotion ile çizilir; ekranlar uygulamanın simülatördeki gerçek kaydıdır.

- `src/sahne/`: yedi sahne, sırayla Kanca, Cek, Oku, Tekrar, Karanlik, Kitapcik, Kapanis. Hepsi videonun başından sayılan tek saati kullanır.
- `src/zaman.ts`: seslendirme cümlelerinin videodaki yeri (`SES`). Değişirse `karistir.py` içindeki aynı liste de değişir.
- `src/halkalar.ts`: yanlış yağmuru, önceden hesaplanan fizik. Halka sayısı değişirse `kaynak/carpmalar.json` yeniden yazılır.
- `python3 karistir.py`: seslendirme, müzik ve efektleri `public/ses/karisim.wav` dosyasına karıştırır (numpy, scipy, ffmpeg ister).
- `./kareler.sh 0.5 12 30`: verilen saniyelerin karelerini tek resimde toplar.
- `./ciz.sh Telafi out/telafi-appstore.mp4`: son dosya. `TelafiYakinda` aynı videonun "Çok yakında" ile biten hâlidir.
- Kapak görseli `Kapak` kompozisyonunun 162. karesidir: `npx remotion still Kapak out/telafi-kapak.png --frame=162`.

Kayıtlar, ses dosyaları ve çıktılar depoda değildir; bu Mac'te `video/kaynak`, `video/public` ve `video/out` içinde durur.
