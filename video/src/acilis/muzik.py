"""Açılış filminin müziği: kaynak/muzik-b.mp3 -> public/ses/muzik-acilis.wav

Müziğin vuruşu Telafi'nin geldiği ana oturur, bir ölçü (2 saniye) atlanır ki son akor çağrının bittiği yere düşsün.
Karanlık sahnede müzik boğuklaşır. Saniyeler zaman.json'dan; orası değişirse yeniden çalıştır: python3 src/acilis/muzik.py
"""
import json, os, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt

SR = 48000
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
Z = json.load(open('src/acilis/zaman.json'))
b = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'kaynak/muzik-b.mp3', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
m = np.frombuffer(b, np.float32).astype(np.float64).reshape(-1, 2)
bas, kes, atla, k = int((Z['muzikVurus'] - Z['telafi']) * SR), int(Z['muzikKes'] * SR), int(Z['muzikAtla'] * SR), int(0.012 * SR)
w = np.linspace(0, 1, k)[:, None]
gecis = m[kes - k:kes] * (1 - w) + m[kes + atla - k:kes + atla] * w
m = np.vstack([m[bas:kes - k], gecis, m[kes + atla:]])
t = np.arange(len(m)) / SR
kisik = sosfiltfilt(butter(4, 420, 'low', fs=SR, output='sos'), m, axis=0) * 1.1
g = np.interp(t, [Z['gece'] - 0.03, Z['gece'] + 0.03, Z['kitapcik'] - 0.1, Z['kitapcik']], [0, 1, 1, 0])[:, None]
m = m * (1 - g) + kisik * g
m[:int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR))[:, None]
wavfile.write('public/ses/muzik-acilis.wav', SR, (np.clip(m, -1, 1) * 32767).astype(np.int16))
print('müzik', round(len(m) / SR, 2), 'sn')
