# App Store hazırlığı

Metinler `store/` klasöründe. `node scripts/check-store.mjs` uzunlukları, bağlantıları ve ürün kimliklerini denetler.

**Bu dosyadaki beyanların hiçbiri onaylanmadı.** "Kullanıcı onaylayacak" yazan her başlığı hesap sahibi okuyup App Store Connect'te kendisi onaylar. Taslaklar 22 Aralık 2026'daki koda göre yazıldı. Hukuki sayfaları ve bu dosyayı bir avukat görmedi.

## Temel bilgiler

| Alan | Değer |
| --- | --- |
| Uygulama kimliği | 6850419592 |
| Birincil dil | Türkçe |
| Birincil kategori | Education |
| Kids kategorisi | Hayır |
| Dağıtım | İlk sürümde yalnızca Türkiye |
| Telif satırı | 2026 Taha Berk Terekli (kullanıcı onaylayacak) |
| Gizlilik adresi | https://telafi.digiones.com/gizlilik |
| Destek adresi | https://telafi.digiones.com/destek |

Destek adresi gerçek bir iletişim bilgisi içermek zorunda. `SUPPORT_EMAIL` boşken sayfada adres görünmez. 22 Aralık 2026'da `telafi@kirmaba.resend.app` girildi, canlı sayfalarda görünüyor.

## Dil

Uygulama yalnızca Türkçe (kullanıcının kararı, 22 Aralık 2026). App Store Connect'te de yalnızca Türkçe metin, abonelik adı ve görüntü bulunur. Birincil dil Türkçe olduğu için telefonu başka dilde olan da Türkçe metni görür.

## Metin sınırları

| Alan | Sınır | Kaynak |
| --- | --- | --- |
| Ad | 2-30 karakter | [App information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-and-compliance-information) |
| Alt başlık | 30 karakter | aynı sayfa |
| Tanıtım metni | 170 karakter | [Platform version information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information) |
| Anahtar kelimeler | 100 bayt, her kelime iki karakterden uzun | aynı sayfa |
| Açıklama | 4000 karakter | aynı sayfa |
| İnceleme notu | 4000 bayt | aynı sayfa |
| Abonelik adı | 2-30 karakter | [In-app purchase information](https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-information) |
| Abonelik açıklaması | 45 karakter | aynı sayfa |
| Abonelik grubu adı | Apple belgesinde bir uzunluk sınırı bulunamadı. "Telafi Plus" 11 karakter. | |

- "Yenilikler" alanı ilk sürümde yoktur. 1.0.2 için yazıldı, yayına çıkmayan 1.0.1'dekileri de anlatır; her sürümden önce yenilenmeli.
- Apple, abonelikli uygulamaların mağaza bilgilerinde kullanım koşulları ve gizlilik bağlantısı istiyor ([kaynak](https://developer.apple.com/app-store/subscriptions/)). İkisi de açıklamanın sonunda.
- Fiyat metinlere yazılmaz. `store/subscriptions.json` içindeki fiyatlar yalnızca App Store Connect'e girmek içindir.

## Abonelik

Grup: Telafi Plus. Yıllık ve aylık ürün aynı düzeyde (level 1), çünkü ikisi de aynı hakları verir. Kimlikler `PRODUCTS` ile aynıdır.

| Ürün | Süre | Türkiye fiyatı |
| --- | --- | --- |
| `com.digiones.telafi.plus.aylik` | 1 ay | 119,99 TL (25 Aralık 2026'dan beri, önce 99,99) |
| `com.digiones.telafi.plus.yillik` | 1 yıl | 719,99 TL (25 Aralık 2026'dan beri, önce 599,99) |

Açıklamada "sınırsız PDF" demiyoruz, çünkü sınır var: günde 10, ayda 100. İçgörünün Gidişat sekmesi ücretsiz, Nedenler ve Konular Plus'ta; açıklama da böyle ayırıyor.

## Gizlilik etiketi (22 Aralık 2026'da yayınlandı, 24 Aralık'ta RevenueCat, 25 Aralık'ta istatistikler için güncellendi)

Tanımlar: [App privacy details](https://developer.apple.com/app-store/app-privacy-details/). İzleme (tracking): hayır. Aşağıdakilerin hepsi "kullanıcıyla ilişkili".

| Veri türü | Ne | Amaç |
| --- | --- | --- |
| Email Address | Hesap adresi | App Functionality |
| Photos or Videos | Soru fotoğrafı | App Functionality |
| Other User Content | Soru metni, cevaplar, neden, not, açıklama | App Functionality, Product Personalization |
| User ID | Hesap kimliği, satın almayı eşleştiren rastgele numara | App Functionality, Analytics |
| Purchase History | Abonelik işlem numarası, ürün, tutar, başlangıç ve bitiş tarihi | App Functionality, Analytics |
| Product Interaction | Soru ekleme, tekrar çözme ve PDF tarihleri; uygulamanın kullanıldığı gün ve saat | App Functionality, Analytics |
| Other Data Types | Sınav ve alan, saat dilimi, IP adresinin özeti | App Functionality |
| Crash Data | Uygulama kapandığında ya da ekran açılamadığında hatanın teknik metni | App Functionality |
| Other Diagnostic Data | Öteki hataların teknik metni, ekranı, uygulama ve iOS sürümü | App Functionality |

Son iki satır hata izlemeyle geldi (25 Aralık 2026), App Store Connect'e **henüz girilmedi**. Sunucu yayınlanmadan önce girilir.

Toplanmayanlar: ad, telefon, konum, rehber, sağlık, ödeme bilgisi, reklam kimliği, arama geçmişi, performans verisi.

Her sürümden önce bakılacaklar:
- Apple, saklanan IP adresinin kullanım amacına göre beyan edilmesini istiyor, özetlenmiş IP için ayrıca bir şey yazmıyor. Biz IP'nin özetini giriş denemelerini sınırlamak için en çok 3 gün tutuyoruz; bu yüzden Other Data Types altına yazdık.
- `apps/mobile/package.json` içinde analitik, reklam ya da çökme raporu paketi bulunmamalı. 25 Aralık 2026'da yoktu; hataları kendi kodumuz kendi sunucumuza gönderir (`apps/mobile/src/data/problems.ts`).
- Etikette var olan bir veri türüne yeni amaç eklenince form "kimlikle ilişkili: Yes" gösterse de yeni amacı "ilişkili değil" diye kaydediyor. Yayından sonra önizlemede "Data Not Linked to You" kutusu çıkarsa türü yeniden açıp "Yes"i elle seç.
- Bildirimler yalnızca telefonda kurulmalı. Uzak bildirim eklenirse Device ID de beyan edilir.

## Yaş sınıfı (22 Aralık 2026'da onaylandı ve girildi, sonuç 4+)

Tanımlar: [Age ratings values and definitions](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions). App Store Connect'in hesapladığı sonuç 4+.

| Soru | Cevap | Neden |
| --- | --- | --- |
| Şiddet, silah, cinsellik, küfür, korku, alkol, uyuşturucu, flört ve ilişki | None | Uygulamanın kendi içeriğinde yok |
| Medical or Treatment Information, Health or Wellness Topics | None / No | Yok |
| Gambling, Simulated Gambling, Contests, Loot Boxes | None / No | Yok |
| Unrestricted Web Access | No | Yalnızca kendi sayfalarımız ve Apple'ın abonelik sayfası açılır |
| User-Generated Content | No | Kullanıcının yüklediğini başka kimse görmez |
| Messaging and Chat, Social Media, Shared Location | No | Yok |
| Advertising | No | Yok |
| Parental Controls | No | Yok |
| Age Assurance | No | Yaş sorulmaz |

Apple'ın tanım sayfasında yapay zekâ için ayrı bir soru görmedik (sayfanın sonundaki Kore ve Vietnam bölümü okunmadı). App Store Connect API'sindeki alanlarda da böyle bir soru yok. Web formunda çıkarsa açıklamaları yapay zekânın yazdığı belirtilmeli.

## İçerik hakları (22 Aralık 2026'da onaylandı ve girildi)

Soru: Uygulama üçüncü taraf içeriği barındırıyor, gösteriyor ya da ona erişiyor mu?

Girilen cevap: üçüncü taraf içeriği yok (`DOES_NOT_USE_THIRD_PARTY_CONTENT`). Kullanıcı kendi çektiği soruları yalnızca kendisi görür. Bu sorular bir yayınevine ait olabilir; kullanım koşulları satmayı, yayımlamayı ve toplu dağıtmayı yasaklar. Üç yazı tipi de SIL Open Font License ile geliyor (`apps/api/fonts/OFL-*.txt`).

Ekran görüntülerinde yalnızca bizim yazdığımız sorular kullanılır.

## Şifreleme beyanı taslağı (kullanıcı onaylayacak)

Kaynak: [Complying with encryption export regulations](https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations).

Uygulama iletişimde HTTPS'i, oturum anahtarını saklamak için de Keychain'i kullanıyor. İkisi de işletim sisteminin parçası, kendi yazdığımız bir şifreleme yok. Taslak cevap: muaf olmayan şifreleme kullanılmıyor.

- Bunun için `apps/mobile/app.json` içinde `ios.config.usesNonExemptEncryption: false` olmalı. Bu satır eklendi.
- Apple, muaf kullanımda da ABD'ye yıl sonu bildirimi gerekebileceğini yazıyor. Bunun gerekip gerekmediğini kontrol etmedik.

## Görseller

Hepsini `node store/gorsel/ciz.mjs` çizer; başlıklar ve sıra `store/screenshots.json` içinde. Telefonun içindeki ekranlar 1.0.2'den alınmış gerçek simülatör çekimleri (`store/gorsel/ekran/`), üstlerinde oynama yok. Yalnız `kamera.png` 1.0.0'dan; o ekran 1.0.2'de aynı. Öne çıkan kartlar aynı çekimin büyütülmüş parçası. Başlığın noktası optik yuvarlak: yanlışken açık, telafi edilince dolu, karanlıkta ışıklı.

| Ne | Dosya | Apple'ın ölçüsü |
| --- | --- | --- |
| Ekran görüntüleri, 6,9 inç | `store/screenshots/tr/6.9/` | 1320×2868, 1-10 adet |
| Ekran görüntüleri, 6,3 inç | `node scripts/shrink-shots.mjs` üretir, commit edilmez | 1206×2622 |
| Ürün sayfasının tepesi (Header) | `store/banner/baslik.png` | 3840×1646, güvenli alan 1646×661 |
| Arama sonucu (Search Results) | `store/banner/arama.png` | 3840×2560, güvenli alan 2168×1030 |

Hepsi png, saydamlık yok ([ekran görüntüsü ölçüleri](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications)). Denetim: `node scripts/check-store.mjs`, `node scripts/check-shots.mjs`.

- Başlıkta fiyat, "ücretsiz", ÖSYM/MEB adı ya da başarı vaadi geçmez.
- Ekran görüntüleri yalnızca sürüm düzenlenebilirken değişir (Prepare for Submission, Rejected, Developer Rejected). Banner'lar sürümden ayrı incelemeye gidebilir ve iOS 27'den itibaren görünür; arama banner'ı orada ekran görüntülerinin yerine geçer.
- Banner görsel kitaplığına yüklenip sürümün Türkçe sayfasına yerleştirilir (`appAssetLibraryPlacements`); sürüm gönderilince onunla incelemeye girer, ayrı öğe eklenmez. Sürüm geri çekilince abonelik taslakları gönderimden düşer, yeni gönderime yeniden eklenmeleri gerekir.

## İncelemeye göndermeden önce

- [x] `SUPPORT_EMAIL` onaylandı, sunucuya girildi
- [ ] `SELLER_NAME` onaylandı
- [x] `REVIEW_EMAIL` ve `REVIEW_CODE` sunucuya girildi
- [x] `REVIEW_EMAIL` ve `REVIEW_CODE` App Store Connect'e girildi (`store/review-notes.md`)
- [x] İnceleme hesabıyla bir kez girildi; örnek soruları sunucu kendisi ekler
- [x] Hukuki sayfalar yayında
- [x] Yaş sınıfı ve içerik hakları girildi
- [x] Gizlilik etiketi tamamlandı ve yayınlandı
- [ ] Şifreleme cevabı onaylandı (derlemede "muaf olmayan şifreleme yok" yazıyor)
- [ ] Hetzner, Anthropic, Resend ve RevenueCat ile veri işleme sözleşmeleri ve KVKK m. 9'daki yurt dışı aktarım yükümlülüğü bir avukatla konuşuldu
