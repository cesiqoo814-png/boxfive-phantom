# spectral-flux onsets + loudness envelope of a wav: python onsets.py file.wav [t0 t1] [thresh]
import sys, numpy as np, soundfile as sf
x, sr = sf.read(sys.argv[1]); x = x.mean(1) if x.ndim > 1 else x
t0 = float(sys.argv[2]) if len(sys.argv) > 2 else 0; t1 = float(sys.argv[3]) if len(sys.argv) > 3 else len(x) / sr
th = float(sys.argv[4]) if len(sys.argv) > 4 else 1.6
N, H = 2048, 256
w = np.hanning(N); nfr = 1 + (len(x) - N) // H
S = np.abs(np.array([np.fft.rfft(w * x[i * H:i * H + N]) for i in range(nfr)]))
L = np.log1p(200 * S); flux = np.maximum(0, np.diff(L, axis=0)).sum(1); flux = np.r_[0, flux]
rms = np.sqrt((S ** 2).mean(1)); db = 20 * np.log10(rms / rms.max() + 1e-9)
tt = (np.arange(nfr) * H + N / 2) / sr
med = np.array([np.median(flux[max(0, i - 40):i + 40]) for i in range(nfr)])
pk = [i for i in range(2, nfr - 2) if flux[i] > th * med[i] + 0.15 * flux.max() * 0.2 and flux[i] == flux[max(0, i - 6):i + 7].max()]
print('ONSETS (t, strength, dB after):')
out = []
for i in pk:
    if t0 <= tt[i] <= t1: out.append(f'{tt[i]:.2f}({flux[i] / flux.max():.2f},{db[min(nfr - 1, i + 8)]:.0f})')
print(' '.join(out))
print('LOUDNESS per 0.5 s (dB rel max):')
row = []
for s in np.arange(t0, t1, 0.5):
    m = (tt >= s) & (tt < s + 0.5); row.append(f'{s:.1f}:{db[m].max():.0f}' if m.any() else '')
print(' '.join(row))
