"""Reels seslendirmesi: ElevenLabs kayıtlarını sözlere böler -> public/ses/soz/*.wav ve src/reels/soz.json.

Sözler `sosyal/takvim.json` içindeki `ses` alanından gelir; kapanış sözleri aşağıdadır.
  python3 seslendir.py metin [kayıt]   ElevenLabs'e verilecek metni yazar (model eleven_v4, ses Gülsu Çağıran)
  python3 seslendir.py                 kaynak/soz/<kayıt>.mp3 + .json (sözcük zamanları) dosyalarını keser
Sahnelerin süresi soz.json'dan hesaplanır: söz değişirse önce bunu, sonra ./reels.sh'yi çalıştır.
"""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile

SR = 48000
KANCA, TUZAK, CEVAP = 'excited', 'teasing', 'confident'
SON = [('yanlis', 'curious', 'Yanlış mı yaptın?'), ('kacirdin', 'curious', 'Sen de mi kaçırdın?'), ('takildin', 'curious', 'Takıldığın oldu mu?'), ('bakmadiysan', 'warmly', 'Bakmadıysan,'),
       ('edegilsen', 'warmly', 'Şıkkın E değilse,'), ('netin', 'warmly', 'Netin düştüyse,'), ('tatil', 'warmly', 'Tatil bitmeden,')]
# Açılış filmi (src/acilis/): sırası sahne sırası.
ACILIS = [('ekim', 'deadpan', 'Ekimde yanlış.'), ('kasim', 'deadpan', 'Kasımda yanlış.'), ('aralik', 'frustrated', 'Aralıkta yine yanlış.'), ('cunku', 'casually', 'Çünkü dönüp bakmadın.'),
          ('tutar', 'warmly', 'Telafi, yanlışlarını senin yerine tutar.'), ('cek', 'upbeat', 'Soruyu çek.'), ('okur', 'upbeat', 'Okur, konusunu bulur.'), ('soyler', 'warmly', 'Nerede takıldığını söyler.'),
          ('sorar', 'upbeat', 'Günü gelince aynı soruyu yeniden sorar.'), ('dogru', 'confident', 'Bu sefer doğru.'), ('gece', 'casually', 'Gece de açık.'), ('kitapcik', 'upbeat', 'İstersen kitapçığını yapar, kâğıtta çözersin.'),
          ('son-acilis-soru', 'curious', 'Yanlış mı yaptın?'), ('son-acilis-telafi', '+' + CEVAP, 'Telafi et.'), ('son-acilis-cagri', 'warmly', "App Store'dan indir, ilk yanlışını çek.")]
# Sonradan yenilenen sözler: ilk kayıttaki yerleri atlanır, `ek` kaydından gelir.
EK = ('h2-car-kanca', 'son-edegilsen-soru', 'son-edegilsen-telafi')
os.chdir(os.path.dirname(os.path.abspath(__file__)))


def plan():
    """{kayıt: [(ad, yönerge, söz)]}; bir kayıt tek seferde üretilir, ses tonu tutarlı kalsın diye."""
    k = {}
    for r in json.load(open('../sosyal/takvim.json')):
        s, kalip, h = r['ses'], r['kalip'], r['hafta']
        kayit = {'sure': f"{'ogle' if r.get('ek') else 'sure'}{h}", 'hangisi': f'hangi{h}'}.get(kalip, kalip)
        ton = lambda a: {'kanca': KANCA, 'tuzak': TUZAK, 'cevap': CEVAP}.get(a) or ('casually' if a.startswith('soz') else 'deadpan' if a.startswith('cevap') else 'upbeat')
        k.setdefault(kayit, []).extend((f"{r['id']}-{a}", ton(a), m) for a, m in s.items())
    son = [x for ad, ton, soru in SON for x in ((f'son-{ad}-soru', ton, soru), (f'son-{ad}-telafi', '+' + CEVAP, 'Telafi et.'))]
    son += [('son-siradaki-soru', 'warmly', 'Sıradaki yanlışını'), ('son-siradaki-telafi', '=' + CEVAP, 'telafi et.'), ('son-cagri', 'warmly', 'Soruyu çek, yarın yeniden sorsun.')]
    k['kapanis'] = son
    k['acilis'] = [(ad if ad[:4] == 'son-' else f'acilis-{ad}', ton, soz) for ad, ton, soz in ACILIS]
    ek = [x for p in k.values() for x in p if x[0] in EK]
    return {a: [x for x in p if x[0] not in EK] for a, p in k.items()} | {'ek': ek}


def metin(parca):
    m = ''
    for i, (_, ton, soz) in enumerate(parca):
        ara = '' if not i else ' [short pause] ' if ton[0] == '+' else ' ' if ton[0] == '=' else '\n[long pause]\n'
        m += f"{ara}[{ton.lstrip('+=')}] {soz}"
    return m


def oku(yol):
    ham = subprocess.run(['ffmpeg', '-v', 'error', '-i', yol, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(ham, np.float32).copy()


def sozcukler(yol):
    """Yönergeleri ([excited], [long pause]) atar, gerçek sözcükleri bırakır."""
    ic, cikti = False, []
    for w in json.load(open(yol))['words']:
        if w.get('type', 'word') != 'word': continue
        ic = ic or w['text'].startswith('[')
        if not ic: cikti.append(w)
        if w['text'].endswith(']'): ic = False
    return cikti


def kes(kayit, parca, eksik):
    """Bu kayıtta olmayan sözler `eksik` listesine düşer; başka güne taşınan soru kaydıyla birlikte bulunur."""
    x, w = oku(f'kaynak/soz/{kayit}.mp3'), sozcukler(f'kaynak/soz/{kayit}.json')
    n = SR // 100
    guc = 20 * np.log10(np.sqrt(np.convolve(x[:len(x) // n * n].reshape(-1, n).__pow__(2).mean(1), np.ones(3) / 3, 'same')) + 1e-6)
    esik = np.percentile(guc, 95) - 38
    yazi, yer, i = [a['text'] for a in w], [], 0
    for ad, _, soz in parca:
        s = soz.split()
        j = next((j for j in range(i, len(w)) if yazi[j:j + len(s)] == s), None)
        if j is None: eksik.append((ad, _, soz)); continue
        yer.append((ad, j, j + len(s))); i = j + len(s)

    def ara(j):
        """j. sözcükten önceki sessizlik: (önceki sözün bitişi, sonraki sözün başı), 10 ms'lik adımlarla."""
        if j == 0: return 0, max(0, int(np.argmax(guc > esik)) - 3)
        if j == len(w): return min(len(guc), len(guc) - int(np.argmax(guc[::-1] > esik)) + 6), 0
        lo, hi = int(w[j - 1]['start'] * 100) + 5, int(w[j]['end'] * 100)
        sessiz, en, bas = guc[lo:hi] < esik, (0, lo, lo), None
        for j, s in enumerate([*sessiz, False]):
            if s and bas is None: bas = j
            if not s and bas is not None: en, bas = max(en, (j - bas, lo + bas, lo + j)), None
        assert en[0] >= 8, (kayit, w[j - 1]['text'], w[j]['text'], 'arada sessizlik yok')
        return en[1] + 6, max(en[1] + 6, en[2] - 4)
    cikti = {}
    for ad, ilk, son in yer:
        b, s = ara(ilk)[1], ara(son)[0]
        p = x[b * n:s * n].copy()
        g = guc[b:s]; ses = g[g > g.max() - 25]
        p *= 10 ** ((-20 - 10 * np.log10(np.mean(10 ** (ses / 10)))) / 20)
        p = np.tanh(p * 1.2) / 1.2 if np.abs(p).max() > 0.7 else p
        p[:240] *= np.linspace(0, 1, 240); p[-1440:] *= np.linspace(1, 0, 1440)
        wavfile.write(f'public/ses/soz/{ad}.wav', SR, (np.clip(p, -1, 1) * 32767).astype(np.int16))
        cikti[ad] = round(len(p) / SR, 2)
    print(f'{kayit:8} {len(cikti):3} söz')
    return cikti


if __name__ == '__main__':
    P = plan()
    if sys.argv[1:2] == ['metin']:
        for k in sys.argv[2:] or P: print(f'--- {k}\n{metin(P[k])}\n')
    else:
        os.makedirs('public/ses/soz', exist_ok=True)
        sure = {}
        eksik = []
        for k, p in P.items(): sure |= kes(k, p, eksik)
        for parca in eksik:
            for k in P:
                bulunan = kes(k, [parca], [])
                if bulunan: sure |= bulunan; break
            else: sys.exit(f'kayıtta yok, ElevenLabs\'te üret: {parca}')
        sure = {ad: sure[ad] for p in P.values() for ad, _, _ in p}
        json.dump(sure, open('src/reels/soz.json', 'w'), indent=1, ensure_ascii=False)
        print(len(sure), 'söz, toplam', round(sum(sure.values()), 1), 'saniye')
