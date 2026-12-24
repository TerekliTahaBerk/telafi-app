# Fotoğraf okuma: doğruluk ve maliyet

**Durum (22 Aralık 2026): gerçek modelle ölçüldü, toplam 1,5 dolar.** Kendi yazdığımız sorularla: önce 37, okuma yönergesi değişince 57. Gerçek telefon fotoğrafıyla henüz denenmedi.

## Sonuç

| | Haiku 5.5, 1. ölçüm | Haiku 5.5, 2. ölçüm | Sonnet 5.6 | Haiku 5.5, bugünkü yönerge |
|---|---|---|---|---|
| Metin ve şıklar birebir | 34/37 | 35/37 | 36/37 | 56–57/57 |
| Şıklar birebir | 37/37 | 37/37 | 37/37 | 57/57 |
| Konu beklenenle aynı | 34/37 | 37/37 | 36/37 | 46–49/57 |
| Modelin kendi çözümü doğru | 37/37 | 36/37 | 36/37 | 56/57 |
| Soru olmayan fotoğrafa soru uydurma | 0/3 | 0/3 | 0/3 | 0/3 |
| Okuma süresi (ortanca) | 1,3 sn | 1,4 sn | 1,6 sn | 1,5 sn |

**Konu her altı sorudan birinde beklenenden farklı.** Model konuyu eskiden metinden önce, şimdi sonra yazıyor. Nedeni bu sanıldı, ama aynı 57 fotoğrafta ikişer kez denenen dört düzenin hepsi 47-49 arasında kaldı, sonraki ölçümlerde 46 da çıktı; eski kodun kendisi de 48 ve 49 verdi. Önceki 37/37 şanslı bir ölçümdü. Farkların çoğu yakın konular: mol kavramı yerine kimyasal hesaplamalar, tek cümlelik soruda paragraf yerine cümlede anlam. Öğrenci konuyu kontrol ekranında değiştirebilir. Aynı denemede metin ve şıklar yeni yönergeyle 57, 57 ve 56; eskisiyle 55 ve 56 kez birebir çıktı.

- **Birden çok soru tam görünüyorsa** model seçim yapmaz, uygulama "Birden çok soru var" der. Eski yönerge "ana soru hangisi belli değilse" diyordu ve model bazen ilk soruyu okuyordu. Yeni kural 12 çok sorulu sayfada üçer okumada 36/36 uyardı (eskisi 32/36). Kenarında yarım komşu soru olan 12 fotoğrafta asıl soruyu 36/36 okudu. Eski yönergenin 40 okumada hiç yakalamadığı fotoğrafı yenisi 40/40 yakaladı.
- Haiku'nun 5 metin farkından 4'ünde sorunun baskı numarası metne karışmış, soru doğru. Birinde model sütun grafiğinin değerlerini metne kendisi eklemiş. Sayı ya da işaret hatası çıkmadı.
- Birinci ölçümden sonra, numaranın ardından rakam ya da formül geliyorsa numara siliniyor. Harf geliyorsa silinmiyor, çünkü "1. Dünya Savaşı" gibi başlayan sorular bozulurdu. Öğrenci metni kontrol ekranında düzeltebilir.
- Sonnet'in "yanlışı" bizim hatamızdı: devre çiziminde üreteci kısa devre eden bir tel vardı. Çizim düzeltildi. Haiku bunu fark etmemişti.
- Haiku'nun açıklamalarında doğru cevap hep doğru, ama "şunu yapmış olabilirsin" tahmini bazen tutmuyor (15. soruda hesap yanlış) ve ara sıra "siz" diye hitap ediyor. TBMM sorusunda ikinci ölçümde kendiyle çelişti. Modelin çözümü işaretlenen cevaptan farklı olduğu için uygulama böyle bir durumda açıklama yerine uyarı gösterir.

## Ölçüm nasıl yapılıyor

```bash
bash scripts/okuma-olc.sh
```

- Haiku 5.5 ve Sonnet 5.6 ile okur, açıklama da yazdırır. Soruların hepsini biz yazdık: 42 YKS, 7 LGS, 4 ALES, 4 KPSS. Beşi şekilli, biri tablolu.
- Sorular kâğıt gibi basılıp gölge, eğim, bulanıklık ve kalem işareti eklenerek fotoğrafa çevrilir. Gerçek fotoğrafta sonuç daha düşük çıkabilir.
- İki tuzak var: çok bulanık fotoğraf ve alışveriş listesi. Ayrıca birden çok sorusu tam görünen 12 sayfa (uyarmalı) ve komşu soruları kenarda kesik 12 fotoğraf (okumalı).
- 5 dolara varınca durur. Sonuç `apps/api/tmp/okuma/sonuc.md` dosyasına yazılır.

## Elimize geçen para

App Store Connect'teki fiyat ekranından, 22 Aralık 2026. Vergi ve Apple komisyonu düşülmüş hâli:

| Abonelik | Fiyat | %30 komisyonla | %15 komisyonla |
|---|---|---|---|
| Aylık | 99,99 TL | 55,41 TL | 67,28 TL |
| Yıllık | 599,99 TL | 332,49 TL (ayda 27,71) | 403,74 TL (ayda 33,65) |

%15, abonenin ikinci yılında ya da Small Business Program'a kabul edilince geçerli.

Aylık 99,99 TL'nin yolu, kendi hesabımız (toplam Apple'ın yazdığıyla kuruşu kuruşuna aynı): 16,66 TL KDV (%20), 4,17 TL ikinci bir vergi (%5, dijital hizmet vergisi olmalı), 23,75 TL Apple komisyonu (%30), kalan 55,41 TL.

## Soru başına bedel

Kur 51,35 TL (TCMB, 21 Aralık 2026 alış). Bir soru, bir okuma ve bir açıklama demek. İkinci ölçümde sayılan ortalama: okuma 1.663 girdi ve 208 çıktı tokeni, açıklama 462 girdi ve 545 çıktı tokeni. YKS konu listesi 14.745 token.

| Model | Soru başına | Ayda 500 soru | Aylık abonede başabaş | Yıllık abonede başabaş |
|---|---|---|---|---|
| Haiku 5.5 | 0,04 TL | 19 TL | 1.458 soru | 729 soru |
| Sonnet 5.6 | 0,79 TL (ölçüm ortalaması) | 393 TL | 70 soru | 35 soru |

Haiku satırı konu listesi önbellekten okununca geçerli. Liste eskiden önbellekte 5 dakika kalıyordu; seyrek gelen her soru onu yeniden yazdırıyor, soru başına bedeli 0,13 TL'ye çıkarıyordu. Artık bir saat kalıyor ve sunucu 50 dakikada bir tek tokenlik, kullanıcı verisi içermeyen bir istekle tazeliyor. O sınavda 16 saat soru gelmezse tazeleme durur. 22 Aralık 2026'da canlıdaki sunucudan ayrı bir denemeyle ölçüldü: 50. dakikada dokunulan liste 100. dakikada önbellekten okundu (15.068 token), dokunulmayan kopya baştan yazıldı (15.070 token).

Tazelemenin bedeli kullanıcı sayısına bağlı değil, dört sınavın toplamı için hesapla:

- Her sınavda her gün soru gelirse ayda yaklaşık 12 TL. En kötü aralıkta, liste her seferinde soğuyup yeniden yazılırsa, yaklaşık 22 TL.
- Eski düzene göre kazanç, bir sınavda günde ayrı saatlerde üç soru gelince başlar. Günde tek soru gelirse yeni düzen günde 0,20 TL daha pahalı.

Sunucu, mail, içgörü cümlesi ve başarısız okumalar bu hesapta yok.

**Kısa konu listesi denendi, kullanılmadı.** Uzun kimlikler yerine numara ya da yalnızca konu adı yazmak listeyi yarıya indiriyor. Ama aynı 57 fotoğrafta doğru konu 46–47'den numarayla 43–45'e, adla 44–46'ya düştü; adla yazınca yanlış derse giden soru 3–4'ten 6–7'ye çıktı. Kazancı önbellek sıcakken soru başına yalnızca 0,3 kuruş.

## Ne anlama geliyor

- **Sonnet 5.6 bu fiyatla 500 soruda zarar ettirir**, okumada kazandırdığı da az. Varsayılan Haiku 5.5 kaldı.
Plus hakkı 24 Aralık 2026'da 500'den 300'e indirildi. Hakkını sonuna kadar kullanan aboneden kalan, sunucu, mail ve kendi gelir vergimiz düşülmeden:

| | 500 soru | 300 soru |
|---|---|---|
| Yapay zekâ gideri | 19 TL | 11 TL |
| Aylık abone | ayda 36 TL | ayda 44 TL |
| Yıllık abone | ayda 9 TL | ayda 16 TL |

- Kaç kişinin sınıra ulaşacağını bilmiyoruz.

Karar senin: ilk aylarda üst sınıra yakın kalırsak yıllık fiyatı artırmak ya da aylık soru hakkını düşürmek gerekebilir. Small Business Program'a başvurmak da geliri yaklaşık beşte bir artırır. Koddan yapılabilecek ilk iş YKS konu listesini kısaltmak; üst sınırın çoğu ondan geliyor. Doğruluğu etkileyebileceği için dokunmadım.
