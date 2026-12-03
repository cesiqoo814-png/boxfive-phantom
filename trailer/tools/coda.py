# The game's music-box waltz (first phrase), rendered offline with the same FM "tine" as web/js/audio.js. → audio/musicbox_coda.wav
import re, numpy as np, soundfile as sf, scipy.signal as sg
R = '/Users/rentamac/Documents/boxfive-trailer/'; SR = 48000; BEAT = 0.72
src = open(R + 'game/web/js/audio.js').read()
MEL = eval(re.search(r'const BOX_MEL = (\[.*?\]);', src, re.S).group(1)); BASS = eval(re.search(r'const BOX_BASS = (\[.*?\]);', src, re.S).group(1))
N = int(7.5 * SR); out = np.zeros(N); mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
def tine(m, t, vel):
    f = mtof(m); n = int(2.8 * SR); tt = np.arange(n) / SR
    dev = f * 1.6 * (0.05 / 1.6) ** np.clip(tt / 0.5, 0, 1)                      # FM depth falls from 1.6 f to 0.05 f in half a second
    ph = 2 * np.pi * f * tt + (dev / (f * 3.5)) * np.sin(2 * np.pi * f * 3.5 * tt) * 1.0
    env = np.minimum(tt / 0.003, 1) * vel * (0.0008 / vel) ** np.clip(tt / 2.6, 0, 1)
    y = np.sin(ph) * env + np.sin(2 * np.pi * f * 5.4 * tt) * vel * 0.12 * (0.0001 / (vel * 0.12)) ** np.clip(tt / 0.25, 0, 1)
    i = int(t * SR); y = y[:max(0, N - i)]; out[i:i + len(y)] += y
t = 0.05; beats = 0
for m, d in MEL:
    if beats >= 6: break
    tine(m, t, 0.22); t += d * BEAT; beats += d
for i, (b, ch) in enumerate(BASS[:2]):
    bt = 0.05 + i * 3 * BEAT; tine(b + 12, bt, 0.16); tine(ch[0], bt + BEAT, 0.07); tine(ch[1], bt + 2 * BEAT, 0.07)
tine(MEL[4][0] - 12, 0.05 + 6 * BEAT, 0.12)                                        # let the phrase settle on the tonic an octave down
L = int(2.0 * SR); rng = np.random.default_rng(3); ir = rng.standard_normal((L, 2)) * np.exp(-np.arange(L) / (0.3 * SR))[:, None]
ir = sg.sosfilt(sg.butter(2, [300, 6000], 'bandpass', fs=SR, output='sos'), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(axis=0))
dry = np.stack([out, out], 1); wet = sg.fftconvolve(dry, ir, axes=0)[:N] * 0.22
y = dry + wet; y *= 0.5 / np.abs(y).max(); sf.write(R + 'audio/musicbox_coda.wav', y, SR, subtype='PCM_16'); print('coda', N / SR, 's', 'notes', beats)
