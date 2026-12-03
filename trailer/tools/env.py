# fine loudness envelope + low-band (pedal) energy: python env.py file.wav t0 t1 [step]
import sys, numpy as np, soundfile as sf
x, sr = sf.read(sys.argv[1]); x = x.mean(1) if x.ndim > 1 else x
t0, t1 = float(sys.argv[2]), float(sys.argv[3]); st = float(sys.argv[4]) if len(sys.argv) > 4 else 0.1
N = 1024; pk = np.abs(x).max()
for s in np.arange(t0, t1, st):
    a = x[int(s * sr):int((s + st) * sr)]
    if len(a) < 16: break
    r = 20 * np.log10(np.sqrt((a ** 2).mean()) / pk + 1e-9)
    bar = '#' * max(0, int((r + 50) / 1.2))
    print(f'{s:7.2f} {r:6.1f} {bar}')
