import type { Pack } from '../legal.ts';

const keep = [
  'Hesap bilgileri, defter, fotoğraflar, izin ve onay kayıtları, abonelik kaydı: hesap silinene kadar.',
  'PDF kitapçık: {linkDays} gün.',
  'Giriş kodu kaydı (e-posta adresi ve kodun özeti): kodun süresi dolduktan sonra en çok 2 gün.',
  'IP ve e-posta özetleri: en çok 3 gün.',
  'Oturum: 180 gün hiç kullanılmazsa.',
  'Uygulamayı kullandığın gün ve saatler: 1 yıl.',
  'Hata kayıtları: 90 gün. Hesap daha önce silinirse bu kaydın hesapla bağı kalmaz.',
  'Veritabanı yedekleri: en çok {backupDays} gün. Silinen hesap son yedekten de bu süre içinde çıkar.',
  'Apple’ın abonelik bildirimlerinin türü ve işlem numarası: 180 gün. Hesap daha önce silinirse bu kaydın hesapla bağı kalmaz.',
  'Aynı bildirimlerin RevenueCat’e ilettiğimiz kopyası: bizde en çok 2 gün. RevenueCat’te, silinmesi istenene ya da RevenueCat’i bırakana kadar durur, hesap silinince kendiliğinden silinmez.',
];

export default {
  updated: 'Son güncelleme',
  more: 'Diğer sayfalar',
  docs: {
    privacy: {
      title: 'Gizlilik politikası',
      intro: 'Neyi topladığımızı, kime gönderdiğimizi ve nasıl sildiğimizi burada anlatıyoruz. Hukuki sebepler ve KVKK hakların [aydınlatma metninde](/aydinlatma).',
      sections: [
        { h: 'Kısaca', b: [[
          'Çektiğin soruları, cevaplarını ve notlarını defterini tutmak için saklıyoruz.',
          'İzin verirsen fotoğrafı ve soruyu yapay zekâ sağlayıcımız Anthropic’e gönderiyoruz.',
          'Reklam göstermiyoruz, verini satmıyoruz, seni başka uygulama ve sitelerde izlemiyoruz.',
          'Verini istediğin an indirebilir, hesabını uygulamadan silebilirsin.',
        ]] },
        { h: 'Topladığımız veriler', b: [[
          'Hesap: e-posta adresin, saat dilimin, sınavın ve alanın.',
          'Defter: soru fotoğrafı, sorunun metni ve şıkları, senin cevabın, doğru cevap, neden yapamadığın, konusu, kendine yazdığın not, yapay zekânın yazdığı açıklama ve haftalık içgörü, sonraki çözümlerin ve tarihleri.',
          'Eski kayıtlar: 25 Aralık 2026’dan önce doğum yılını ve 18 yaşından küçükler için velinin e-posta adresini soruyorduk. Artık sormuyoruz. O tarihten önce yazdıysan bu bilgiler onay tarihleriyle birlikte hesabında durur.',
          'İzin: yapay zekâ iznini verdiğin ve geri aldığın tarihler.',
          'Abonelik: Apple’ın ilettiği işlem numarası, ürün, bitiş tarihi ve yenilenme durumu. Bildirimde ödediğin tutar ve App Store ülken de yazar. Kartını ve Apple hesabındaki bilgileri görmeyiz.',
          'Güvenlik: giriş denemelerini sınırlamak için IP adresinin ve e-postanın özeti. IP adresinin kendisini kaydetmeyiz.',
          'Ölçüm: aylık hakkını saymak için soru ekleme ve PDF tarihleri; her yapay zekâ isteğinin türü, uzunluğu ve maliyeti; uygulamayı hangi gün ve saatte kullandığın. Bu kayda soru içeriği ve hangi ekrana baktığın girmez. Bu sayıları ve okuttuğun, kaydettiğin, çözdüğün soru sayısını yalnızca uygulamayı işleten kişi kendi yönetim panelinde görür.',
          'Hatalar: uygulama kapanır, bir ekran açılmaz ya da sunucu bir işi bitiremezse hatanın teknik metni, çıktığı ekran, uygulama ve iOS sürümü, kaç kez çıktığı ve hesabının numarası. Kayda sorunun metnini, fotoğrafını ve notunu yazmayız; teknik metnin içine e-posta adresi, uzun bir numara ya da uzun bir alıntı karışırsa saklamadan önce sileriz. Bu kaydı da yalnızca uygulamayı işleten kişi görür.',
        ]] },
        { h: 'Toplamadığımız veriler', b: [[
          'Adını sormuyoruz. Konumunu, rehberini ve reklam kimliğini almıyoruz.',
          'Fotoğrafın içindeki konum ve cihaz bilgisini (EXIF) fotoğrafı saklamadan önce siliyoruz.',
          'Uygulamada reklam ve başka şirketlerin analitik ya da izleme aracı yok. Kullanım sayılarını kendi sunucumuzda tutarız. Bu web sayfaları çerez kullanmıyor.',
          'Tekrar hatırlatmaları telefonunda kurulur, bunun için sunucumuza veri gitmez.',
        ]] },
        { h: 'Yapay zekâya ne gidiyor', b: [
          'Sen izin vermeden yapay zekâya hiçbir şey göndermeyiz. İzni her istekten hemen önce yeniden kontrol ederiz.',
          [
            'Soruyu okumak için: fotoğraf ve sınavın.',
            'Hatanı açıklamak için: soru metni, şıklar, doğru cevap, senin cevabın, seçtiğin neden ve konu adı. Soruda şekil varsa fotoğraf da gider.',
            'Haftalık içgörü için: ders ve konu adları ile soru sayıları.',
          ],
          'E-posta adresin ve kendine yazdığın not gitmez. Fotoğraf ise olduğu gibi gider: karede adın, yüzün ya da başkasına ait bir bilgi varsa onu da göndermiş olursun. Yalnızca soruyu çek.',
          'Açıklamaları ve içgörü cümlesini yapay zekâ yazar, bir insan kontrol etmez. Hata yapabilir.',
          'Anthropic’in [ticari koşullarına](https://www.anthropic.com/legal/commercial-terms) göre gönderdiklerimiz model eğitiminde kullanılamaz. Anthropic bunları en çok 30 gün sakladığını açıklıyor. Güvenlik sistemi bir isteği kural ihlali olarak işaretlerse bu süre 2 yıla çıkabilir, kanun gerektirirse uzayabilir.',
        ] },
        { h: 'Veriyi işleyen şirketler', b: [
          [
            'Hetzner Online GmbH, Almanya: sunucumuz. Veritabanı, fotoğraflar ve yedekler burada durur.',
            'Anthropic, ABD: yapay zekâ. Gönderilenler ABD’de saklanır, model başka ülkelerdeki sunucularda da çalışabilir.',
            'Resend (Plus Five Five, Inc.), ABD: giriş kodu ve PDF mailleri. Gönderilen mailler orada 30 gün durur.',
            'Apple: abonelik ve ödeme. Satın alırken Apple’a hesabını eşleştiren rastgele bir numara iletiriz, adını ya da e-postanı iletmeyiz. Apple ödemeyi kendi gizlilik koşullarına göre işler.',
            'RevenueCat, Inc., ABD: abonelik gelirimizin takibi. Plus aldıysan Apple’ın bize gönderdiği abonelik bildirimini iletiriz: işlem numarası, ürün, tutar, ülke, tarihler ve satın alırken Apple’a ilettiğimiz rastgele numara. E-postanı ve defterini iletmeyiz.',
          ],
          'Verini, bu sayfada yazılanla en az aynı düzeyde korumayan bir şirketle paylaşmayız. Bunların dışında yalnızca yetkili bir makam kanuna uygun olarak isterse bilgi veririz.',
        ] },
        { h: 'Ne kadar saklıyoruz', b: [keep, 'Çevrimdışı çalışabilmek için defterinin bir kopyası telefonunda da durur. Uygulamayı telefondan silersen bu kopya da silinir, sunucudaki hesabın silinmez.'] },
        { h: 'Nasıl koruyoruz', b: [
          [
            'Uygulama ile sunucu arasındaki bağlantı şifrelidir.',
            'Veritabanı ve fotoğraf deposu internete açık değildir. Fotoğraflar sana özel üretilen, en çok 30 dakika geçerli bağlantılarla açılır.',
            'Giriş kodlarını ve oturum anahtarlarını açık hâlde saklamayız.',
            'Sunucu günlüklerine e-posta adresi, soru metni ve fotoğraf yazmayız.',
          ],
          'Hiçbir sistem tamamen güvenli değildir. Verini etkileyen bir ihlal olursa sana ve yetkili kuruma haber veririz.',
        ] },
        { h: '18 yaşından küçüksen', b: [
          'Yaşını sormayız ve velinden ayrıca onay almayız. Bu sayfayı, kullanım koşullarını ve yapay zekâ iznini velinle birlikte oku, izni birlikte ver.',
          'Veliler için: çocuğunuzun verisi Hesap ekranından indirilebilir, yapay zekâ izni oradan geri alınabilir, hesap oradan silinebilir. Size daha önce onay maili geldiyse içindeki bağlantıyla hesabı siz de silebilirsiniz.',
          { mail: 'Veli olarak bir isteğiniz varsa şu adrese yazın: {email}' },
        ] },
        { h: 'Kontrol sende', b: [
          [
            'Yapay zekâ iznini Hesap ekranından geri alabilirsin. Defterin durur, yeni fotoğraf yüklenmez.',
            'Verini indirebilirsin: hesabın, izinlerin, soruların, cevapların ve fotoğrafların tek bir zip dosyasında gelir.',
            'Bir soruyu silersen fotoğrafı da silinir.',
            'Hesabını Hesap ekranından silebilirsin. Kayıtlar hemen, fotoğraf ve PDF dosyaları kısa süre içinde silinir. Plus aldıysan RevenueCat’teki abonelik kaydının silinmesini ayrıca isteyebilirsin.',
          ],
          'Hesabı silmek Apple aboneliğini iptal etmez. Aboneliğin varsa onu ayrıca App Store’dan iptal et.',
        ] },
        { h: 'Değişiklikler ve iletişim', b: [
          'Bu sayfayı değiştirirsek üstteki tarihi yenileriz. Yapay zekâya giden verileri genişletmeden önce senden yeniden izin isteriz.',
          'Veri sorumlusu: {seller}.',
          { mail: 'Soruların için: {email}' },
        ] },
      ],
    },
    notice: {
      title: 'Aydınlatma metni',
      intro: 'Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu’nun (KVKK) 10. maddesi gereğince Telafi kullanıcılarını ve velilerini bilgilendirir. Aynı konuların günlük dille anlatımı [gizlilik politikasında](/gizlilik).',
      sections: [
        { h: 'Veri sorumlusu', b: ['{seller}. Telafi uygulamasını yayımlayan ve işleten kişidir.', { mail: 'İletişim: {email}' }] },
        { h: 'Hangi veriyi, neden ve hangi hukuki sebeple işliyoruz', b: [
          [
            'E-posta adresi, saat dilimi, oturum kaydı: hesap açmak ve giriş yapmak için. Sözleşmenin kurulması ve ifası (m. 5/2-c).',
            'Sınav, alan, soru fotoğrafı, soru metni ve şıklar, cevaplar, yanlış nedeni, konu, not, tekrar tarihleri, soru ekleme ve PDF tarihleri: yanlış defterini tutmak, tekrar takvimini ve kullanım haklarını hesaplamak için. Sözleşmenin ifası (m. 5/2-c).',
            'Doğum yılı, velinin e-posta adresi, onay tarihleri: 25 Aralık 2026’dan beri toplamıyoruz. Daha önce alınanları, o dönemdeki onayı gösterebilmek için hesap silinene kadar saklıyoruz. Bir hakkın korunması (m. 5/2-e).',
            'Soru fotoğrafı, soru metni ve şıklar, cevaplar, yanlış nedeni, konu adı, soru sayıları: yapay zekâ ile soruyu okumak, hatayı açıklamak ve haftalık içgörü cümlesini yazmak için. Açık rıza (m. 5/1).',
            'E-posta adresi ve seçilen sorular: PDF kitapçığı hazırlayıp göndermek için. Sözleşmenin ifası (m. 5/2-c).',
            'Apple işlem numarası, ürün, bitiş tarihi, yenilenme durumu: aboneliği hesaba tanımlamak için. Sözleşmenin ifası (m. 5/2-c).',
            'Apple’ın abonelik bildirimindeki işlem numarası, ürün, tutar, ülke, tarihler ve hesabı eşleştiren rastgele numara: abonelik gelirini takip etmek için. Meşru menfaat (m. 5/2-f).',
            'IP adresinin ve e-postanın özeti: kötüye kullanımı önlemek için. Meşru menfaat (m. 5/2-f).',
            'Yapay zekâ isteğinin türü, uzunluğu ve maliyeti: hizmetin maliyetini izlemek için. Meşru menfaat (m. 5/2-f).',
            'Uygulamanın kullanıldığı gün ve saatler ile okutulan, kaydedilen ve çözülen soru sayısı: uygulamanın ne kadar kullanıldığını görmek ve geliştirmek için. Meşru menfaat (m. 5/2-f).',
            'Uygulamada ve sunucuda çıkan hataların teknik kaydı, uygulama ve iOS sürümü: hatayı bulup düzeltmek için. Meşru menfaat (m. 5/2-f).',
          ],
          'Sağlık, din ya da biyometrik veri gibi özel nitelikli veri istemiyoruz. Fotoğraflarda böyle bir bilginin görünmemesine dikkat edin.',
        ] },
        { h: 'Verileri nasıl topluyoruz', b: ['Verileri elektronik ortamda topluyoruz: uygulamaya yazılanlar, uygulamadan yüklenen fotoğraflar, Apple’ın abonelik bildirimleri ve bağlantı sırasında sunucuya ulaşan IP adresi.'] },
        { h: 'Verileri kimlere aktarıyoruz', b: [
          [
            'Hetzner Online GmbH (Almanya): barındırma. Hesap, defter, fotoğraf ve yedeklerin tamamı.',
            'Anthropic (ABD): yapay zekâ. Yalnızca açık rıza varsa soru fotoğrafı, soru metni ve şıklar, cevaplar, yanlış nedeni, konu adı ve soru sayıları.',
            'Resend, Plus Five Five, Inc. (ABD): e-posta gönderimi. Alıcının adresi ve mailin içeriği.',
            'Apple: abonelik. Hesabı eşleştiren rastgele bir numara.',
            'RevenueCat, Inc. (ABD): abonelik gelirinin takibi. Yalnızca Plus alanlar için, Apple’ın abonelik bildirimi: işlem numarası, ürün, tutar, ülke, tarihler ve aynı rastgele numara.',
            'Yetkili kamu kurumları: yalnızca kanunun gerektirdiği hâllerde.',
          ],
          'Verileri satmıyoruz, reklam amacıyla kimseye vermiyoruz.',
        ] },
        { h: 'Yurt dışına aktarım', b: [
          'Sunucumuz Almanya’da, yapay zekâ, e-posta ve abonelik takibi sağlayıcılarımız ABD’dedir. Bu nedenle veriler Türkiye dışında işlenir ve aktarım Kanun’un 9. maddesine tabidir. Anthropic’in modeli başka ülkelerdeki sunucularda da çalışabilir.',
          'Soru içeriğinin Anthropic’e aktarılması için uygulamada ayrıca açık rıza istiyoruz. Rıza verilmezse ya da geri alınırsa hesap kapanmaz. Fotoğraf yükleme, okuma, yeni açıklama ve içgörü cümlesi çalışmaz, mevcut defter kullanılmaya devam eder.',
          'Rıza vermeden önce bilinmesi gereken riskler: bu ülkelerin veri koruma kuralları Türkiye’dekinden farklıdır, haklarınızı orada kullanmanız daha zor olabilir ve oradaki resmî makamlar kendi kanunlarına göre verilere erişmek isteyebilir.',
        ] },
        { h: 'Saklama süreleri', b: [keep] },
        { h: '18 yaşından küçük kullanıcılar ve veliler', b: [
          'Telafi’yi 18 yaşından küçükler de kullanabilir. Yaş sormayız ve ayrı bir veli onayı almayız. 18 yaşından küçük kullanıcıların bu metni ve yapay zekâ iznini velisiyle birlikte okumasını isteriz.',
          'Veli, çocuğu adına aşağıdaki hakları kullanabilir ve hesabın bütün verileriyle silinmesini isteyebilir. 25 Aralık 2026’dan önce gönderilmiş onay maillerindeki bağlantı da hesabı silmek için çalışır.',
          'Uygulamada sohbet, herkese açık profil, başka kullanıcılarla paylaşım ve reklam yoktur. Açıklamaları bir insanın değil yapay zekânın yazdığını kullanıcıya söyleriz.',
        ] },
        { h: 'Haklarınız', b: [
          'Kanun’un 11. maddesine göre veri sorumlusuna başvurarak şunları isteyebilirsiniz:',
          [
            'Verinizin işlenip işlenmediğini öğrenmek, işlendiyse bilgi almak.',
            'İşleme amacını ve verinin bu amaca uygun kullanılıp kullanılmadığını öğrenmek.',
            'Yurt içinde ve yurt dışında verinin aktarıldığı kişileri bilmek.',
            'Eksik ya da yanlış verinin düzeltilmesini istemek.',
            'Kanun’daki şartlarla verinin silinmesini ya da yok edilmesini istemek.',
            'Düzeltme ve silmenin, verinin aktarıldığı kişilere bildirilmesini istemek.',
            'Yalnızca otomatik sistemlerle yapılan analizin aleyhinize bir sonuç doğurmasına itiraz etmek.',
            'Kanuna aykırı işleme yüzünden zarara uğrarsanız bu zararın giderilmesini istemek.',
          ],
          'Çoğu işlem için başvuru gerekmez: uygulamadaki Hesap ekranından verinizi indirebilir, izninizi geri alabilir ve hesabı silebilirsiniz.',
        ] },
        { h: 'Başvuru', b: [
          'Başvurunuzu yazılı olarak veri sorumlusuna iletebilirsiniz. En geç 30 gün içinde ücretsiz yanıtlarız. İşlem ayrıca bir maliyet gerektirirse Kişisel Verileri Koruma Kurulu’nun belirlediği ücret istenebilir.',
          { mail: 'Başvurunuzu hesabınızdaki e-posta adresinden şu adrese gönderebilirsiniz: {email}' },
          'Başvurunuz reddedilirse, yanıtı yetersiz bulursanız ya da süresinde yanıt alamazsanız yanıtı öğrendiğiniz tarihten itibaren 30 gün, her hâlde başvurudan itibaren 60 gün içinde Kurul’a şikâyette bulunabilirsiniz.',
        ] },
        { h: 'Avrupa Birliği’nde yaşıyorsanız', b: [
          'Genel Veri Koruma Tüzüğü (GDPR) sizin için geçerliyse hukuki dayanaklarımız şunlardır: hesap, defter, PDF ve abonelik için sözleşmenin ifası (m. 6/1-b), yapay zekâ için rıza (m. 6/1-a), güvenlik, kullanım ve maliyet ölçümü ile gelir takibi için meşru menfaat (m. 6/1-f).',
          'Verinize erişme, düzeltme, silme, işlemeyi kısıtlama, verinizi taşıma, meşru menfaate dayalı işlemeye itiraz etme ve rızayı geri alma hakkınız vardır. Rızayı geri almak önceki işlemeyi hukuka aykırı kılmaz. Yaşadığınız ülkenin veri koruma kurumuna şikâyette bulunabilirsiniz.',
          'Yapay zekâ sizin hakkınızda hukuki sonuç doğuran bir karar vermez.',
        ] },
      ],
    },
    terms: {
      title: 'Kullanım koşulları',
      intro: 'Telafi’yi kullanarak bu koşulları kabul edersin. 18 yaşından küçüksen bunları velinle birlikte oku.',
      sections: [
        { h: 'Telafi nedir', b: ['Telafi, YKS, LGS, ALES ve KPSS’ye hazırlananlar için bir yanlış defteridir. Yapamadığın sorunun fotoğrafını çekersin, uygulama soruyu metne çevirir, konusuna yerleştirir ve günü gelince yeniden sorar. Uygulamayı {seller} sunar.'] },
        { h: 'Kimler kullanabilir', b: ['Bu sınavlara hazırlanan herkes kullanabilir. 18 yaşından küçüksen Telafi’yi velinin bilgisi ve izniyle kullan. Plus’ı da velinin izniyle al.'] },
        { h: 'Hesabın', b: ['E-posta adresinle ve gönderdiğimiz kodla giriş yaparsın. Kodu kimseyle paylaşma. Hesap kişiseldir, başkasına kullandırma.'] },
        { h: 'Yüklediğin sorular', b: [
          'Yalnızca fotoğrafını çekme hakkın olan soruları, kendi çalışman için yükle. Kitap ve denemelerdeki sorular başkasının eseri olabilir. PDF kitapçığını satma, yayımlama, toplu dağıtma.',
          'Yüklediklerin sende kalır. Bize yalnızca hizmeti sunmak için gereken izni verirsin: saklamak, okutmak, sana göstermek ve PDF’e dizmek.',
          'Fotoğrafta kişisel bilgi, yüz ya da soruyla ilgisi olmayan bir şey olmasın.',
        ] },
        { h: 'Yapay zekâ hata yapabilir', b: ['Soruyu okuyan ve hatanı açıklayan bir yapay zekâdır, öğretmen değildir. Yanlış okuyabilir ya da yanlış açıklayabilir. Metni deftere eklemeden önce kontrol et, doğru cevabı kendi anahtarından gir. Yapay zekâ senin girdiğin doğru cevaptan başka bir sonuca varırsa açıklama göstermeyiz.', 'Telafi sınav sonucu, puan ya da yerleşme sözü vermez.'] },
        { h: 'Ücretsiz plan ve Plus', b: [
          [
            'Ücretsiz plan: ayda {freeQuestions} soru, haftalık içgörü özeti ve ayda {freePdf} PDF.',
            'Plus: ayda {plusQuestions} soru, ders ders içgörü ve makul kullanım sınırıyla PDF. Bu sınır günde {pdfDay}, ayda {pdfMonth} PDF’tir.',
          ],
          'Haklar her ayın birinde Türkiye saatine göre yenilenir, sonraki aya devretmez. Okunamayan soru hakkından düşmez. Sildiğin soru hakkını geri getirmez.',
        ] },
        { h: 'Yenileme ve iptal', b: [
          'Plus aylık ya da yıllık bir aboneliktir. Fiyatı satın almadan önce App Store’da gördüğün fiyattır. Ödemeyi Apple hesabından Apple alır.',
          'Abonelik, sen iptal edene kadar her dönem sonunda kendiliğinden yenilenir. Yenileme ücreti yeni dönem başlamadan önceki 24 saat içinde alınabilir, bu yüzden iptali bundan önce yap.',
          'İptal için iPhone’da Ayarlar’ı aç, adına dokun, Abonelikler’e gir. [Apple’ın anlatımı](https://support.apple.com/tr-tr/118428). İptal edersen dönem sonuna kadar Plus’ı kullanırsın.',
          'Abonelik bitince defterin silinmez. Bütün sorularını görmeye ve çözmeye devam edersin, yeni sorularda ücretsiz planın sınırı geçerli olur. Uygulamayı ya da hesabını silmek aboneliği iptal etmez.',
        ] },
        { h: 'İade', b: ['İadeleri Apple yapar. Apple’ın [Türkiye koşullarına](https://www.apple.com/tr/legal/internet-services/itunes/tr/terms.html) göre aboneliği hemen sonlandırıp kullanmadığın süre için oransal iade isteyebilirsin. Bunun için Apple Destek’e başvur.'] },
        { h: 'Yapma', b: [[
          'Başkasının hesabına ya da verisine girmeye çalışma.',
          'Sınırları aşmak için otomatik araç ya da birden çok hesap kullanma.',
          'Hukuka aykırı içerik yükleme.',
          'Devam eden bir sınavda uygulamayı kullanma.',
        ], 'Bunları yapan hesabı durdurabiliriz.'] },
        { h: 'Sınavlar ve kurumlar', b: ['Telafi bağımsız bir uygulamadır. ÖSYM, Millî Eğitim Bakanlığı ya da başka bir kurumla bağlantısı yoktur, onlar tarafından onaylanmamıştır. Sınav adlarını yalnızca hangi sınava hazırlandığını belirtmek için kullanıyoruz.'] },
        { h: 'Hizmet ve sorumluluk', b: ['Uygulamanın kesintisiz ve hatasız çalışacağının sözünü veremeyiz. Bakım, internet ya da sağlayıcı sorunları yüzünden durabilir. Önemli gördüğün verini uygulamadan indirip sakla.', 'Kanunun sınırlanmasına izin vermediği sorumluluğumuz ve tüketici olarak sahip olduğun haklar saklıdır.'] },
        { h: 'Apple’ın rolü', b: ['Uygulamanın lisansı için Apple’ın [standart lisans sözleşmesi](https://www.apple.com/legal/internet-services/itunes/dev/stdeula/) de geçerlidir. Uygulamanın desteğinden Apple değil {seller} sorumludur.'] },
        { h: 'Değişiklik, hukuk ve iletişim', b: [
          'Koşulları değiştirirsek üstteki tarihi yenileriz. Senin için önemli bir değişikliği yürürlüğe girmeden önce uygulamada duyururuz. Kabul etmezsen hesabını silebilirsin.',
          'Türkiye Cumhuriyeti hukuku uygulanır. Yaşadığın ülkenin tüketici olarak sana tanıdığı zorunlu haklar geçerli kalır. Türkiye’de tüketici hakem heyetine ve tüketici mahkemesine başvurabilirsin.',
          { mail: 'İletişim: {email}' },
        ] },
      ],
    },
    support: {
      title: 'Destek',
      intro: 'Sık karşılaşılan durumlar ve çözümleri.',
      sections: [
        { h: 'Fotoğraf okunmadı', b: ['Tek soruyu kareye sığdır, telefonu sayfaya paralel tut, gölge düşürme. Olmazsa yeniden dene ya da soruyu elle yaz. Okunamayan soru aylık hakkından düşmez.'] },
        { h: 'Soru yanlış okundu', b: ['Onay ekranında metne dokunup düzelt. Deftere eklediğin bir soruyu da sonradan düzenleyebilirsin.'] },
        { h: 'Açıklama yanlış ya da yok', b: ['Açıklamayı yapay zekâ yazar ve hata yapabilir. Kendi anahtarına ve öğretmenine güven. Yapay zekâ senin girdiğin doğru cevaba ulaşamazsa açıklama göstermeyiz. Önce doğru şıkkı girip girmediğine bak.'] },
        { h: 'Giriş kodu gelmedi', b: ['Gereksiz klasörüne ve adresi doğru yazdığına bak. Kod {codeMinutes} dakika geçerlidir ve yalnızca son gönderilen kod çalışır. Çok sık istersen bir saat kadar beklemen gerekebilir.'] },
        { h: 'Uygulama hâlâ doğum yılımı ya da velimi soruyor', b: ['Bu adımları 25 Aralık 2026’da kaldırdık. Kaydını yarım bıraktığın eski bir sürüm yine de sorabilir: ne yazarsan yaz devam edebilirsin, yazdığını kaydetmeyiz ve kimseye mail göndermeyiz. Veliler için: daha önce gelen maildeki bağlantıyla hesabı silebilirsiniz.'] },
        { h: 'PDF gelmedi', b: ['PDF, hesabındaki e-posta adresine gider. Gereksiz klasörüne bak. Bağlantı {linkDays} gün açık kalır, süresi dolarsa kitapçığı uygulamadan yeniden iste.'] },
        { h: 'Plus’ı aldım ama görünmüyor', b: ['Satın alırken kullandığın Apple hesabıyla açık olduğundan emin ol, Plus ekranında satın alımı geri yükle. Abonelik, satın aldığın Telafi hesabına bağlıdır.'] },
        { h: 'Aboneliği iptal etmek istiyorum', b: ['iPhone’da Ayarlar’ı aç, adına dokun, Abonelikler’den Telafi’yi seç. Dönem sonuna kadar Plus’ı kullanırsın, defterin silinmez. İade için [Apple’a başvur](https://reportaproblem.apple.com).'] },
        { h: 'Verimi indirmek ya da hesabımı silmek istiyorum', b: ['İkisi de uygulamadaki Hesap ekranında. Hesabı silmek geri alınamaz ve Apple aboneliğini iptal etmez.'] },
        { h: 'İnternetim yok', b: ['Defterini açıp çözmeye devam edebilirsin. Çektiğin fotoğraflar sırada bekler, bağlantı gelince yüklenir.'] },
        { h: 'Bize ulaş', b: ['Telafi’yi {seller} geliştiriyor.', { mail: 'Çözemediğin bir şey olursa yaz: {email}. Hesabındaki e-posta adresinden yazarsan daha çabuk buluruz. Kod ya da şifre gönderme.' }] },
      ],
    },
  },
} satisfies Pack;
