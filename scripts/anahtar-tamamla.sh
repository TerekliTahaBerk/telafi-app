#!/usr/bin/env bash
# Coolify'a girilecek ayarları panoya kopyalar. Hiçbir değeri ekrana yazmaz.
#
# 1. Claude Console'da "telafi-api" anahtarını oluştur ve kopyala.
# 2. Bu betiği çalıştır: anahtarı panodan .env.local'a alır, sonra panoya Coolify satırlarını koyar.
# 3. Coolify > telafi-app > Environment Variables > Developer view: EN ALTA yapıştır, kaydet.
#    Aynı adlı satırlardan sonuncusu geçerli olur; var olan satırları silme.
set -euo pipefail
cd "$(dirname "$0")/.."
ENV_FILE=${ENV_FILE:-.env.local} python3 -I - <<'PY'
import os, re, subprocess, sys

path = os.environ['ENV_FILE']
text = open(path).read()

def value(name):
    m = re.search(rf'(?m)^{name}=(.*)$', text)
    return m.group(1).strip().strip('"') if m else ''

if not value('ANTHROPIC_API_KEY'):
    clip = subprocess.run(['pbpaste'], capture_output=True, text=True).stdout.strip()
    if not re.fullmatch(r'sk-ant-[A-Za-z0-9_-]{20,}', clip):
        sys.exit('Panoda Claude anahtarı yok. Önce Claude Console\'da anahtarı oluşturup kopyala, sonra yeniden çalıştır.')
    text, n = re.subn(r'(?m)^ANTHROPIC_API_KEY=.*$', lambda _: f'ANTHROPIC_API_KEY={clip}', text)
    if n != 1:
        sys.exit(f'{path} içinde ANTHROPIC_API_KEY satırı bir kez geçmeli.')
    with open(path, 'w') as f:
        f.write(text)
    print('Claude anahtarı .env.local dosyasına yazıldı.')

secret = ['ANTHROPIC_API_KEY', 'RESEND_API_KEY', 'APPLE_IAP_KEY', 'REVIEW_CODE']
plain = ['APPLE_IAP_KEY_ID', 'APPLE_ISSUER_ID', 'SUPPORT_EMAIL', 'REVIEW_EMAIL']
values = {n: value(n) for n in secret + plain}
values['APPLE_ISSUER_ID'] = value('ASC_ISSUER_ID')
key_path = os.path.expanduser(value('APPLE_IAP_KEY_PATH'))
if key_path:
    # Çok satırlı dosya tek satıra iner; sunucu \n yazısını satır sonuna çevirir.
    values['APPLE_IAP_KEY'] = open(key_path).read().strip().replace('\n', '\\n')
missing = [n for n, v in values.items() if not v]
if missing:
    sys.exit('Eksik: ' + ', '.join(missing))

lines = ['']
for n in secret + plain:
    # Sırlar imaj derlemesine girmesin, yalnızca çalışırken okunsun.
    if n in secret:
        lines.append('# coolify: buildtime=false')
    lines.append(f'{n}="{values[n]}"')
subprocess.run(['pbcopy'], input='\n'.join(lines) + '\n', text=True, check=True)
print(f'{len(values)} ayar panoya kopyalandı. Coolify\'da Developer view\'ın en altına yapıştırıp kaydet.')
PY
