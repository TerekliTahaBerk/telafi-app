"""Reels sahnelerinin kısa sesleri -> public/ses/efekt/*.wav. Hepsi burada üretilir, telifli ses yoktur.

Kalem sesi `kaynak/efekt/kalem-2.mp3` kaydından kesilir. Çalıştırma: python3 efekt.py
"""
import os, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, sosfiltfilt

SR = 48000
rng = np.random.default_rng(7)
os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.makedirs('public/ses/efekt', exist_ok=True)
t_ = lambda s: np.arange(int(s * SR)) / SR


def zarf(x, gir=0.002, cik=0.03):
    x = x.copy(); a, b = int(gir * SR), int(cik * SR)
    x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b)
    return x


def yaz(ad, x, tepe):
    x = x / (np.abs(x).max() + 1e-9) * 10 ** (tepe / 20)
    wavfile.write(f'public/ses/efekt/{ad}.wav', SR, (x * 32767).astype(np.int16))


def can(yari, sure=0.8, parlak=0.35):
    """Yumuşak vurmalı nota; `yari` la4'ten yarım ses uzaklığı."""
    t, f = t_(sure), 440 * 2 ** (yari / 12)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + parlak * np.sin(4 * np.pi * f * t) * np.exp(-t * 11) + 0.5 * parlak * np.sin(2 * np.pi * 3.98 * f * t) * np.exp(-t * 24)
    return zarf(x, 0.002, 0.05)


def tik(f, sure=0.06):
    t = t_(sure)
    n = sosfilt(butter(2, [1500, 7000], 'band', fs=SR, output='sos'), rng.normal(size=len(t)))
    return zarf(0.6 * np.sin(2 * np.pi * f * t) * np.exp(-t * 120) + 0.4 * n * np.exp(-t * 260), 0.0005, 0.01)


def esinti(sure, bas, son, tepe):
    n = int(sure * SR); x, y, zi = rng.normal(size=n), np.zeros(n), np.zeros((1, 2))
    for i in range(0, n, 512):
        f = bas * (son / bas) ** (i / n)
        y[i:i + 512], zi = sosfilt(butter(1, [f / 1.3, min(f * 1.3, SR * 0.45)], 'band', fs=SR, output='sos'), x[i:i + 512], zi=zi)
    p = np.arange(n) / n
    return y * np.where(p < tepe, (p / tepe) ** 2, ((1 - p) / (1 - tepe)) ** 1.5)


def darbe(sure=0.8, f0=160, f1=46):
    t = t_(sure); f = f1 + (f0 - f1) * np.exp(-t * 26)
    return zarf(np.tanh(1.6 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6)), 0.001, 0.1)


ham = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'kaynak/efekt/kalem-2.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
kalem = sosfiltfilt(butter(2, 700, 'high', fs=SR, output='sos'), np.frombuffer(ham, np.float32).astype(np.float64))

yaz('tik', tik(1500), -15)
yaz('tak', tik(1150), -17)
yaz('son', tik(2100, 0.09), -9)
yaz('kalem', zarf(kalem[int(.3 * SR):int(.75 * SR)], 0.01, 0.05), -7)
yaz('gecis', esinti(0.5, 300, 3000, 0.7), -13)
yaz('darbe', darbe(), -8)
yaz('nota', can(-2), -11)
akor = np.zeros(int(1.6 * SR))
for i, n in enumerate((3, 7, 10, 15, 19)):
    c = can(n, 1.3); k = int(i * 0.045 * SR); akor[k:k + len(c)] += c * (0.8 if i < 4 else 0.6)
yaz('dogru', akor, -7)
# 8 saniyelik yatak: dakikada 120 vuruş, sessiz bir marimba; saniye tiklerinin altına girer.
yatak = np.zeros(8 * SR)
for i, n in enumerate((-9, None, -2, 3, None, -2, 5, None, -9, None, -2, 7, None, 3, 5, -2, -12, None, -5, 3, None, -5, 7, None, -14, None, -7, 0, None, -2, 3, 5)):
    if n is None: continue
    c = can(n, 0.6, 0.2); k = int(i * 0.25 * SR); u = min(len(c), len(yatak) - k); yatak[k:k + u] += c[:u] * (1 if i % 4 == 0 else 0.6)
yaz('yatak', yatak, -20)
print(sorted(os.listdir('public/ses/efekt')))
