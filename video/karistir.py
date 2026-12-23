"""Videonun ses miksi: seslendirme + müzik + efektler -> public/ses/karisim.wav

Efektlerin saniyeleri src/ içindeki sahnelerle aynıdır. Dolan yuvarlaklar müziğin tonunda (Do majör) çalar.
Çalıştırma: python3 karistir.py
"""
import json, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

SR = 48000
SURE = 34.5
N = int(SR * SURE)
rng = np.random.default_rng(7)


def oku(yol, kanal=1):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', yol, '-ac', str(kanal), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, np.float32).astype(np.float64)
    return x.reshape(-1, kanal) if kanal > 1 else x


def db(v):
    return 10 ** (v / 20)


def zarf(x, gir=0.005, cik=0.02):
    x = x.copy()
    a, b = int(gir * SR), int(cik * SR)
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b)
    return x


ses = np.zeros(N)
efekt = np.zeros((N, 2))


def koy(x, an, kazanc=0.0, yon=0.0):
    """x sinyalini `an` saniyesine koyar; yon -1 sol, 1 sağ."""
    i = int(round(an * SR))
    if i < 0:
        x, i = x[-i:], 0
    x = x[: max(0, N - i)] * db(kazanc)
    a = (yon + 1) * np.pi / 4
    efekt[i:i + len(x), 0] += x * np.cos(a) * 1.414
    efekt[i:i + len(x), 1] += x * np.sin(a) * 1.414


# --- sentez ---------------------------------------------------------------
def t_(sure):
    return np.arange(int(sure * SR)) / SR


NOTA = dict(C=0, D=2, E=4, G=7, A=9)


def hz(ad):
    return 440 * 2 ** ((NOTA[ad[0]] + 12 * (int(ad[1]) + 1) - 69) / 12)


def can(ad, sure=0.7, parlak=0.35):
    """Yumuşak vurmalı nota (marimba/cam arası): dolan yuvarlak."""
    t, f = t_(sure), hz(ad)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + parlak * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 11) + 0.5 * parlak * np.sin(2 * np.pi * 3.98 * f * t) * np.exp(-t * 24)
    x += 0.25 * np.sin(2 * np.pi * (f / 2) * t) * np.exp(-t * 16)
    return zarf(x, 0.002, 0.05) * 0.5


def tik(f=1900, sure=0.05):
    t = t_(sure)
    n = sosfilt(butter(2, [1500, 7000], 'band', fs=SR, output='sos'), rng.normal(size=len(t)))
    return zarf((0.6 * np.sin(2 * np.pi * f * t) * np.exp(-t * 130) + 0.5 * n * np.exp(-t * 260)), 0.0005, 0.01)


def tok(r, hiz):
    """Halkanın çarpması: küçük halka tiz, büyük halka tok."""
    t = t_(0.14)
    f = 900 * (56 / r) ** 1.3 * rng.uniform(0.94, 1.06)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 55) + 0.5 * np.sin(2 * np.pi * f * 2.72 * t) * np.exp(-t * 90)
    n = sosfilt(butter(2, [900, 5000], 'band', fs=SR, output='sos'), rng.normal(size=len(t))) * np.exp(-t * 320)
    return zarf(x * 0.5 + n * 0.6, 0.0005, 0.03) * min(1, hiz / 30)


def esinti(sure, bas, son, tepe=0.7, q=1.2):
    """Süzgeci kayan gürültü: geçiş, fosforlu kalem, yükseliş."""
    n = int(sure * SR)
    x, y = rng.normal(size=n), np.zeros(n)
    blok = 512
    zi = np.zeros((1, 2))
    for i in range(0, n, blok):
        f = bas * (son / bas) ** (i / n)
        sos = butter(1, [f / q, min(f * q, SR * 0.45)], 'band', fs=SR, output='sos')
        y[i:i + blok], zi = sosfilt(sos, x[i:i + blok], zi=zi)
    p = np.arange(n) / n
    env = np.where(p < tepe, (p / tepe) ** 2, ((1 - p) / (1 - tepe)) ** 1.5)
    y *= env
    return y / (np.abs(y).max() + 1e-9)


def darbe(sure=0.9, f0=150, f1=44):
    t = t_(sure)
    f = f1 + (f0 - f1) * np.exp(-t * 26)
    return zarf(np.tanh(1.6 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5)), 0.001, 0.1)


# --- seslendirme ----------------------------------------------------------
# [videodaki başlangıç, kayıttaki başlangıç, bitiş]: src/zaman.ts içindeki SES ile aynı.
SES = [(0.2, 0.0, 2.5), (3.25, 3.02, 5.27), (6.98, 5.88, 8.62), (9.92, 9.09, 10.97), (12.15, 11.32, 14.9),
       (17.0, 15.15, 17.7), (20.2, 17.95, 20.15), (25.75, 20.43, 23.48), (29.96, 23.9, 26.7)]
v = oku('kaynak/ses-b.mp3')
v = sosfiltfilt(butter(2, 75, 'high', fs=SR, output='sos'), v)
for an, a, b in SES:
    p = zarf(v[int(a * SR):int(b * SR)], 0.012, 0.04)
    i = int(an * SR)
    ses[i:i + len(p)] += p
# hafif sıkıştırma: cümleler arasında seviye farkı kalmasın
guc = np.sqrt(np.convolve(ses ** 2, np.ones(int(0.03 * SR)) / int(0.03 * SR), 'same')) + 1e-9
esik = db(-20)
kaz = np.where(guc > esik, (guc / esik) ** (-0.4), 1)
kaz = np.convolve(kaz, np.ones(960) / 960, 'same')
ses *= kaz * db(5)

# --- müzik ----------------------------------------------------------------
m = oku('kaynak/muzik-b.mp3', 2)[:N]
m = np.vstack([m, np.zeros((N - len(m), 2))])
# Karanlık temada (23.5-25.32) müzik kapı arkasından gelir, sarı açılınca geri döner.
kisik = np.stack([sosfiltfilt(butter(4, 420, 'low', fs=SR, output='sos'), m[:, k]) for k in (0, 1)], 1)
t = np.arange(N) / SR
w = np.interp(t, [23.46, 23.52, 25.2, 25.5], [0, 1, 1, 0])[:, None]
m = m * (1 - w) + kisik * w * 0.85
konusma = np.zeros(N)
for an, a, b in SES:
    konusma[int((an - 0.08) * SR):int((an + b - a + 0.05) * SR)] = 1
# Logo vuruşu (7.0) ve son akor (32.0) kısılmadan duyulsun.
konusma[int(6.85 * SR):int(7.32 * SR)] = 0
konusma[int(31.93 * SR):] = 0
# kısılma: hızlı iner, yavaş döner
d = np.zeros(N); y = 0.0
a1, a2 = 1 - np.exp(-1 / (0.05 * SR)), 1 - np.exp(-1 / (0.22 * SR))
for i in range(N):
    y += (konusma[i] - y) * (a1 if konusma[i] > y else a2)
    d[i] = y
taban = np.interp(t, [0, 3, 3.4, 6.85, 6.98, 32.2, 33.4], [4, 4, 10, 10, -3, -3, 5])
muzik = m * db(taban - 7.5 * d * np.interp(t, [6.9, 7.0], [0.35, 1]))[:, None]
muzik *= np.interp(t, [33.9, 34.45], [1, 0])[:, None]

# --- efektler -------------------------------------------------------------
kalem = oku('kaynak/efekt/kalem-2.mp3')
kalem = sosfiltfilt(butter(2, 700, 'high', fs=SR, output='sos'), kalem); kalem /= np.abs(kalem[:int(.9 * SR)]).max()
def ciz(sure, kay=0.25): return zarf(kalem[int(kay * SR):int((kay + sure) * SR)], 0.01, 0.03)
dek, vis = oku('kaynak/efekt/deklansor-2.mp3'), oku('kaynak/efekt/vis-2.mp3')
kagit = oku('kaynak/efekt/kagit-2.mp3')

koy(ciz(0.5), 0.02, -7)
koy(ciz(0.2, 0.3), 1.66, -2, 0.2); koy(ciz(0.2, 0.5), 1.84, -2, 0.2)
koy(darbe(0.25, 220, 90), 1.86, -17)
koy(ciz(0.42, 0.4), 2.1, -6, -0.3)
koy(esinti(0.7, 2200, 300, 0.4), 3.0, -20)
for an, hiz, r, x in json.load(open('kaynak/carpmalar.json')):
    koy(tok(r, hiz), an, -4, (x - 540) / 700)
koy(esinti(1.0, 200, 5200, 0.97, 1.6), 6.0, -4)
koy(darbe(1.1, 170, 41), 7.0, -7)
for i, n in enumerate(('C5', 'E5', 'G5', 'C6', 'E6')): koy(can(n), 7.0 + i * 0.045, -15, (i - 2) * 0.25)
koy(vis, 7.85, -11)
koy(tik(), 9.72, -9, 0.4)
koy(can('G5', 0.3), 10.36, -12); koy(can('C6', 0.4), 10.45, -12)
koy(dek, 11.59, -1)
koy(vis, 12.0, -14, 0.4)
for i in range(3): koy(esinti(0.27, 1500, 3800, 0.6), 12.72 + i * 0.29, -17, -0.3 + 0.3 * i)
for i in range(5): koy(tik(1500 + 140 * i), 13.6 + i * 0.045, -10, (i - 2) * 0.2)
koy(can('E5', 0.4), 14.11, -11); koy(can('C6', 0.5), 14.19, -10)
koy(vis, 14.26, -15, 0.4)
koy(can('G4', 0.4), 14.97, -9); koy(tik(900), 14.97, -14)
koy(esinti(0.6, 1500, 3600, 0.6), 15.37, -17)
koy(esinti(0.45, 300, 1800, 0.7), 16.7, -11)
koy(tik(), 17.52, -4); koy(vis, 17.55, -16, 0.4)
koy(tik(), 18.94, -4); koy(tik(1500), 19.12, -8)
koy(esinti(0.4, 500, 1600, 0.6), 19.18, -20)
for an, n, g in ((19.6, 'C5', -6), (20.5, 'D5', -6), (21.0, 'E5', -6), (21.5, 'G5', -6), (22.0, 'C6', -4)): koy(can(n, 0.9), an, g)
koy(can('E5', 1.0), 22.0, -14); koy(can('G5', 1.0), 22.0, -14)
koy(vis, 21.95, -20)
for i, n in enumerate(('C5', 'E5', 'G5', 'A5', 'C6')): koy(can(n, 0.5), 22.42 + i * 0.03, -19, (i - 2) * 0.3)
koy(tik(700, 0.08), 23.49, -5); koy(darbe(0.4, 120, 50), 23.5, -13)
for i in range(12): koy(can(('C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6', 'C7', 'D7')[i], 0.6, 0.2), 23.75 + i * 0.0833, -17, -0.6 + i * 0.1)
koy(can('E7', 0.8, 0.2), 25.0, -16, 0.6)
koy(esinti(0.45, 300, 3000, 0.75), 25.3, -8)
for an, n in ((26.13, 'C5'), (26.38, 'E5'), (26.78, 'G5')): koy(tik(), an, -6); koy(can(n, 0.4), an + 0.13, -11)
koy(kagit, 26.62, 2)
for an, s, k in ((27.92, .2, .3), (28.1, .1, .4), (28.2, .14, .3), (28.31, .14, .5), (28.42, .12, .4), (28.52, .2, .3), (28.73, .08, .5), (28.86, .3, .4)): koy(ciz(s, k), an, -3, 0.1)
koy(esinti(0.45, 260, 4200, 0.9, 1.5), 29.56, -7)
koy(darbe(1.1, 170, 41), 30.0, -9)
for i, n in enumerate(('C5', 'E5', 'G5', 'C6', 'E6')): koy(can(n), 30.0 + i * 0.045, -16, (i - 2) * 0.25)
koy(can('C6', 1.2), 32.0, -13); koy(can('G5', 1.2), 32.0, -15); koy(tik(900), 32.0, -12)

# --- toplam ---------------------------------------------------------------
top = ses[:, None] * np.ones((1, 2)) + muzik + efekt
import tempfile, os
ham = os.path.join(tempfile.gettempdir(), 'telafi-ham.f32')
top.astype(np.float32).tofile(ham)
girdi = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', ham]
olc = subprocess.run(['ffmpeg', '-hide_banner', *girdi, '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(olc[olc.rindex('{'):olc.rindex('}') + 1])
kaz = -14 - float(j['input_i'])
os.makedirs('public/ses', exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', *girdi, '-af', f'volume={kaz:.2f}dB,aresample=192000,alimiter=limit=0.8:attack=3:release=60:level=disabled', '-ar', str(SR), '-c:a', 'pcm_s16le', 'public/ses/karisim.wav'], check=True)
print('ham', j['input_i'], 'LUFS, kazanç %.1f dB' % kaz)
r = lambda x, a, b: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9)
for an, a, b in SES:
    s = an + b - a
    print('%5.2f-%5.2f  ses %.1f  müzik %.1f  efekt %.1f' % (an, s, r(ses, an, s), r(muzik, an, s), r(efekt, an, s)))
for a, b in ((0, 3), (3, 6), (6, 7), (7, 7.2), (8, 9.7), (16, 16.9), (22.5, 23.4), (23.6, 25.2), (29, 29.6), (32.8, 34)):
    print('%5.1f-%5.1f toplam %.1f müzik %.1f efekt %.1f' % (a, b, r(top, a, b), r(muzik, a, b), r(efekt, a, b)))
