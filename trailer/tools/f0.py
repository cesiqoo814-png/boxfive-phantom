# median pitch (autocorrelation) + loudness of wav files: python f0.py a.wav b.wav ...
import sys, numpy as np, soundfile as sf
for p in sys.argv[1:]:
    x, sr = sf.read(p); x = x.mean(1) if x.ndim > 1 else x
    N = int(0.05 * sr); f0 = []
    for i in range(0, len(x) - N, N // 2):
        a = x[i:i + N] * np.hanning(N)
        if np.sqrt((a ** 2).mean()) < 0.02: continue
        r = np.correlate(a, a, 'full')[N - 1:]; lo, hi = int(sr / 300), int(sr / 50)
        k = lo + np.argmax(r[lo:hi])
        if r[k] > 0.45 * r[0]: f0.append(sr / k)
    f0 = np.array(f0); rms = 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); pk = 20 * np.log10(np.abs(x).max() + 1e-9)
    # trim info: first / last sample above -40 dB
    thr = 10 ** (-40 / 20); nz = np.where(np.abs(x) > thr)[0]
    print(f'{p.split("/")[-1]:16s} dur {len(x) / sr:5.2f}  speech {nz[0] / sr:4.2f}-{nz[-1] / sr:5.2f}  f0 med {np.median(f0) if len(f0) else 0:5.1f} Hz (p10 {np.percentile(f0, 10) if len(f0) else 0:5.1f}, p90 {np.percentile(f0, 90) if len(f0) else 0:5.1f})  rms {rms:5.1f} dB  peak {pk:5.1f} dB  sr {sr}')
