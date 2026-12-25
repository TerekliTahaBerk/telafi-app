"""Çizilmiş reels'leri denetler ve plan panolarının karelerini çıkarır. Çalıştırma: python3 sosyal/olc.py

Boyut, kare hızı, süre (takvim.mjs hesabı), ses düzeyi ve tepesi sınır dışındaysa satırın sonunda BAK yazar.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V, K = 'video/out/reels/', 'sosyal/plan/kare/'
L = json.load(open('sosyal/takvim.json'))
kos = lambda *a: subprocess.run(a, capture_output=True, text=True, check=True)
AN = json.loads(kos('node', '-e', "import('./sosyal/takvim.mjs').then(m=>console.log(JSON.stringify(Object.fromEntries(m.hepsi.map(r=>[r.id,m.anlar(r)])))))").stdout)


def kare(id, an, ad):
    # Video bt709, jpg bt601: çevrilmezse renkler kayar.
    kos('ffmpeg', '-v', 'error', '-y', '-ss', f'{an:.2f}', '-i', f'{V}{id}.mp4', '-frames:v', '1', '-vf', 'scale=540:-1:in_color_matrix=bt709:out_color_matrix=bt601:out_range=pc:flags=lanczos', '-q:v', '4', f'{K}{ad}.jpg')


def olc(r):
    f = f"{V}{r['id']}.mp4"
    p = json.loads(kos('ffprobe', '-v', 'error', '-show_entries', 'format=duration,size:stream=codec_name,width,height,pix_fmt,r_frame_rate', '-of', 'json', f).stdout)
    v, boy, hesap = p['streams'][0], float(p['format']['duration']), AN[r['id']]['boy']
    e = kos('ffmpeg', '-hide_banner', '-nostats', '-i', f, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-').stderr
    duzey, tepe = float(re.findall(r'I: +(-?[\d.]+) LUFS', e)[-1]), float(re.findall(r'Peak: +(-?[\d.]+)', e)[-1])
    if not r.get('ek'): kare(r['id'], 0.7, r['id'])
    iyi = (v['width'], v['height'], v['pix_fmt'], v['r_frame_rate']) == (1080, 1920, 'yuv420p', '30/1') and abs(boy - hesap) < 0.15 and -18 < duzey < -13 and tepe <= -1
    return f"{r['id']}  {boy:5.1f} s  {duzey:5.1f} LUFS  tepe {tepe:4.1f}  {int(p['format']['size']) / 1e6:4.1f} MB  {'tamam' if iyi else f'BAK (hesap {hesap:.2f})'}"


with ThreadPoolExecutor(4) as e: S = list(e.map(olc, L))
print('\n'.join(S))
a = AN['h1-pzt']
for ad, id, an in [('adim-1', 'h1-pzt', 0.7), ('adim-2', 'h1-pzt', a['bit'] - 2.6), ('adim-3', 'h1-pzt', a['bit'] + 2.2), ('adim-4', 'h1-pzt', a['son'] - 0.5), ('adim-5', 'h1-pzt', a['boy'] - 0.4)]: kare(id, an, ad)
for i, g in enumerate(('pzt', 'sal', 'car', 'paz', 'cum')): kare(f'h1-{g}', AN[f'h1-{g}']['son'] + 1.1, f'son-{i + 1}')
kotu = [s for s in S if 'BAK' in s]
print(len(S), 'video,', f'{len(kotu)} tanesine bak' if kotu else 'hepsi tamam')
sys.exit(bool(kotu))
