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

## Gizlilik etiketi (22 Aralık 2026'da onaylandı ve yayınlandı)

Tanımlar: [App privacy details](https://developer.apple.com/app-store/app-privacy-details/). İzleme (tracking): hayır. Aşağıdakilerin hepsi "kullanıcıyla ilişkili".

| Veri türü | Ne | Amaç |
| --- | --- | --- |
| Email Address | Hesap adresi, 18 yaşından küçüklerde velinin adresi | App Functionality |
| Photos or Videos | Soru fotoğrafı | App Functionality |
| Other User Content | Soru metni, cevaplar, neden, not, açıklama | App Functionality, Product Personalization |
| User ID | Hesap kimliği, satın almayı eşleştiren rastgele numara | App Functionality |
| Purchase History | Abonelik işlem numarası, ürün, bitiş tarihi | App Functionality |
| Product Interaction | Soru ekleme, tekrar çözme ve PDF tarihleri | App Functionality |
| Other Data Types | Doğum yılı, sınav ve alan, saat dilimi, IP adresinin özeti | App Functionality |

Toplanmayanlar: ad, telefon, konum, rehber, sağlık, ödeme bilgisi, reklam kimliği, arama geçmişi, çökme ve performans verisi.

Her sürümden önce bakılacaklar:
- Apple, saklanan IP adresinin kullanım amacına göre beyan edilmesini istiyor, özetlenmiş IP için ayrıca bir şey yazmıyor. Biz IP'nin özetini giriş denemelerini sınırlamak için en çok 3 gün tutuyoruz; bu yüzden Other Data Types altına yazdık.
- `apps/mobile/package.json` içinde analitik, reklam ya da çökme raporu paketi bulunmamalı. 22 Aralık 2026'da yoktu.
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
| Parental Controls | No | Veli onayı var, ama uygulamanın içinde değil, mailde işler |
| Age Assurance | No | Doğum yılını kullanıcı yazar, doğrulanmaz |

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

## Ekran görüntüleri

Başlıklar ve sıra `store/screenshots.json` içinde. Apple 1-10 görüntü istiyor, png ya da jpg, saydamlık olmadan. Zorunlu olan orta boy ekran: 1206×2622 ya da 1179×2556. Büyük ekran seti (1320×2868) verilmezse 6,5 inç seti istenir, bu yüzden ikisini de hazırlıyoruz; orta boy set `node scripts/shrink-shots.mjs` ile büyük setten üretilir ([kaynak](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications)). Uygulama iPad'i de desteklerse iPad görüntüsü de gerekir.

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
- [ ] Hetzner, Anthropic ve Resend ile veri işleme sözleşmeleri ve KVKK m. 9'daki yurt dışı aktarım yükümlülüğü bir avukatla konuşuldu
