# Durum

Bağlam sıfırlanırsa önce `docs/GOREV.md`, sonra bu dosya okunur.

Son güncelleme: 2026-12-22, 01:45

| Aşama | Durum |
| --- | --- |
| 1. İskelet, CI, API yayını | Kod yazıldı, henüz commit edilmedi. Coolify yayını yapılmadı. |
| 2. Giriş, yaş, veli, izin | API tarafı yazıldı, 15 test geçti (geçici konu listesiyle). Uygulama ekranları yok. |
| 3–9 | Başlanmadı. |

## Bekleyenler
- `packages/shared/src/taxonomy.json`: arka plandaki yardımcı MEB ve ÖSYM kaynaklarından çıkarıyor. Olmadan tip denetimi ve testler çalışmaz.
- Kullanıcıdan: `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, App Store Connect API anahtarı, AB satıcı (DSA) beyanı.

## Yerelde çalıştırma
- `npm run db:local` bu projeye ait Postgres'i 5544 portunda açar (veriler `tmp/pg`).
- `npm test`, `npm run typecheck`, `npm run secrets:check`.
- API: `apps/api` içinde `npm run dev`. Anahtar yoksa mailler `apps/api/tmp/mail` klasörüne yazılır.

## Yayın
- `compose.yaml` Coolify'da yula.co projesinin production ortamına kurulacak. Parolaları Coolify üretir.
- Yedek: `yedek` servisi günde bir yedek alır ve geçici bir Postgres'e geri yükleyerek dener.
