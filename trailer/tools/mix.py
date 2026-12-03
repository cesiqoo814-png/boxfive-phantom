# Sound for the trailer: the Toccata cut to the picture, the Phantom's English voice-over, a few effects.
# usage: python mix.py [A|B]   → audio/mix.wav (48 kHz stereo) + a level report
import sys, numpy as np, soundfile as sf, scipy.signal as sg
R = '/Users/rentamac/Documents/boxfive-trailer/'; SR = 48000; DUR = 3487 / 30; SH = 19 / 30; TITLE_END = 3217 / 30; ENTER = 3157 / 30; VOICE = sys.argv[1] if len(sys.argv) > 1 else 'A'
N = int(DUR * SR); rng = np.random.default_rng(7)
db = lambda x: 10 ** (x / 20)
def load(p):
    x, sr = sf.read(p, always_2d=True); x = x.astype(np.float64)
    if sr != SR: x = sg.resample_poly(x, SR, sr, axis=0)
    return np.repeat(x, 2, axis=1) if x.shape[1] == 1 else x[:, :2]
def fade(x, i=0.01, o=0.01):
    x = x.copy(); a, b = int(i * SR), int(o * SR)
    if a: x[:a] *= np.linspace(0, 1, a)[:, None] ** 2
    if b: x[-b:] *= np.linspace(1, 0, b)[:, None] ** 2
    return x
def put(bus, x, t, g=0.0):
    i = int(t * SR); x = x[:max(0, N - i)]; bus[i:i + len(x)] += x * db(g)
rms = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)

# ---------- music: flourish 1, a held silence for the voice, then from the pedal on ----------
m = load(R + 'audio/src/toccata48.wav'); music = np.zeros((N, 2))
put(music, fade(m[:int(4.15 * SR)], 0, 0.08), 0.0)
SRC_END = 113.99                                                                         # the great chord at source 112.37 rings to here; the next note (114.03) never sounds
put(music, fade(m[int(12.5 * SR):int(SRC_END * SR)], 0.01, 0.06), 6.0 - SH)
# let that last chord die away in the hall instead of stopping: its final half second through a long dark reverb
_tail = m[int((SRC_END - 0.5) * SR):int(SRC_END * SR)] * np.hanning(int(0.5 * SR) * 2)[int(0.5 * SR):, None] ** 0.3
_L = int(3.2 * SR); _ir = np.random.default_rng(11).standard_normal((_L, 2)) * np.exp(-np.arange(_L) / (0.55 * SR))[:, None]
_ir = sg.sosfilt(sg.butter(2, [120, 3500], 'bandpass', fs=SR, output='sos'), _ir, axis=0); _ir /= np.sqrt((_ir ** 2).sum(axis=0))
_rev = sg.fftconvolve(_tail, _ir, axes=0); _rev *= db(-8) * np.sqrt((_tail ** 2).mean()) / (np.sqrt((_rev ** 2).mean()) + 1e-9)
  # video time = source time − 6.5 s − SH
# voice-over cues: (file, first speech s, last speech s, start in the film s, music duck dB)
VO = [('heavy', 0.64, 2.91, 3.1, 0), ('seat', 0.63, 5.01, 29.75 - SH, -10), ('water', 0.47, 4.02, 43.4 - SH, -8), ('score', 0.63, 3.47, 51.0 - SH, -8), ('mask', 0.51, 2.61, 70.6 - SH, -12), ('kept', 0.46, 3.19, 100.6 - SH, -7)]
if VOICE == 'B': VO = [('heavy', 0.69, 3.86, 2.6, 0), ('seat', 0.47, 5.41, 29.5 - SH, -10), ('water', 0.57, 3.59, 43.4 - SH, -8), ('score', 0.74, 3.61, 51.0 - SH, -8), ('mask', 0.78, 2.75, 70.6 - SH, -12), ('kept', 0.35, 3.03, 100.6 - SH, -7)]
g = np.zeros(N)                                                                           # gain automation in dB
t = np.arange(N) / SR
for name, s0, s1, at, duck in VO:
    if not duck: continue
    a, b = at - 0.35, at + (s1 - s0) + 0.45
    env = np.clip((t - a) / 0.35, 0, 1) * np.clip((b - t) / 0.6, 0, 1)
    g = np.minimum(g, duck * np.clip(env, 0, 1))
_end = SRC_END - 6.5 - SH; g += -60 * np.clip((t - (_end - 0.45)) / 0.45, 0, 1) ** 1.6      # the great chord on Enter rings out in full, then a short fade just before the next note                                        # final fade under the title
music *= db(g)[:, None]
put(music, fade(_rev, 0.3, 1.4), SRC_END - 0.5 - 6.5 - SH)                                   # the hall's answer, after the fade, so it decays on its own

# ---------- voice: low shelf, a little presence, gentle compression, a dark hall ----------
def biquad(kind, f, gain=0, q=0.707):
    A = 10 ** (gain / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w)
    if kind == 'ls': s = 2 * np.sqrt(A) * al; b = [A * ((A + 1) - (A - 1) * c + s), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - s)]; a = [(A + 1) + (A - 1) * c + s, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - s]
    elif kind == 'pk': b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]
    elif kind == 'hp': b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; a = [1 + al, -2 * c, 1 - al]
    return np.array(b) / a[0], np.array(a) / a[0]
def comp(x, thr=-26, ratio=3.0, att=0.006, rel=0.18):
    e = np.abs(x).max(axis=1); out = np.zeros_like(e); z = 0.0; ka, kr = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR))
    for i, v in enumerate(e): z = ka * z + (1 - ka) * v if v > z else kr * z + (1 - kr) * v; out[i] = z
    lv = 20 * np.log10(out + 1e-9); gr = np.where(lv > thr, (thr + (lv - thr) / ratio) - lv, 0.0)
    return x * db(gr)[:, None]
L = int(2.4 * SR); ir = rng.standard_normal((L, 2)) * np.exp(-np.arange(L) / (0.36 * SR))[:, None]   # RT60 ≈ 2.5 s
ir = sg.sosfilt(sg.butter(2, [180, 4200], 'bandpass', fs=SR, output='sos'), ir, axis=0); ir[:int(0.022 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(axis=0))
voice = np.zeros((N, 2)); rep = []
for name, s0, s1, at, duck in VO:
    x = load(R + f'vo/{VOICE}_{name}.wav'); x = fade(x[int((s0 - 0.06) * SR):int((s1 + 0.3) * SR)], 0.03, 0.2)
    for k in (biquad('hp', 58), biquad('ls', 125, 3.5), biquad('pk', 260, -1.5, 1.0), biquad('pk', 3100, 2.5, 1.1)): x = sg.lfilter(k[0], k[1], x, axis=0)
    x = comp(x); x *= db(-17.0 - rms(x[np.abs(x).max(axis=1) > 0.01]))                    # speech at about −17 dBFS RMS
    wet = sg.fftconvolve(np.vstack([x, np.zeros((L, 2))]), ir, axes=0)[:len(x) + L] * db(-15)
    y = np.vstack([x, np.zeros((L, 2))]) + wet
    put(voice, y, at - 0.06)
    i0, i1 = int(at * SR), int((at + s1 - s0) * SR); rep.append((name, round(at, 2), round(at + s1 - s0, 2), round(rms(x), 1), round(rms(music[i0:i1]), 1)))

# ---------- effects (the game's own CC0 recordings + two synthesised hits) ----------
fx = np.zeros((N, 2))
S = lambda n: load(R + f'audio/src/{n}.wav')
put(fx, fade(S('sfx_rattle')[:int(3.2 * SR)], 0.5, 0.6), 2.2, -24)                         # the crystals shiver
put(fx, fade(S('sfx_fall'), 0.02, 0.1), 6.7 - SH, -15)
put(fx, fade(S('sfx_shatter'), 0, 0.2), 8.47 - SH, -9)
boom = load(R + 'audio/boom.wav'); put(fx, boom, 8.45 - SH, -7); put(fx, boom, 73.74 - SH, -11); put(fx, boom, 87.48 - SH, -6)
put(fx, fade(S('sfx_thunder')[int(0.2 * SR):int(2.1 * SR)], 0.01, 0.9), 87.5 - SH, -10)        # the grasshopper
put(fx, fade(S('amb_lake')[int(4 * SR):int(11.9 * SR)], 0.8, 0.9), 42.65 - SH, -25)
put(fx, fade(S('amb_wind')[int(3 * SR):int(5.7 * SR)], 0.15, 0.3), 65.98 - SH, -24)
put(fx, fade(S('amb_crowd')[int(6 * SR):int(11.2 * SR)], 0.4, 0.05), 68.6 - SH, -27)
put(fx, fade(S('sfx_match')[:int(1.6 * SR)], 0.005, 0.6), 31.0 - SH, -22)
tk = np.arange(int(0.09 * SR)) / SR; tick = (np.sin(2 * np.pi * 1900 * tk) * np.exp(-tk / 0.006) * 0.7 + np.sin(2 * np.pi * 520 * tk) * np.exp(-tk / 0.02))[:, None] * np.ones((1, 2))
CLICKS = [553, 931, 1052, 1226, 1433, 1749, 1988, 2314, 2625, 3176]                                  # v1 frames at 30 fps (shifted below)
for f in CLICKS: put(fx, tick, f / 30 - SH, -21)

put(fx, load(R + 'audio/musicbox_coda.wav'), TITLE_END + 0.1, -9)                             # the music-box coda; its tail rings under the signature
mix = music + voice + fx
pk = np.abs(mix).max();
if pk > 0.97: mix = np.tanh(mix / pk * 1.2) / np.tanh(1.2) * 0.97                          # soft knee only if the sum would clip
sf.write(R + 'audio/mix.wav', mix, SR, subtype='PCM_24')
for nm, bus in (('music', music), ('voice', voice), ('fx', fx)): sf.write(R + f'audio/stem_{nm}.wav', bus, SR, subtype='PCM_16')
print('peak before limiter %.2f dBFS' % (20 * np.log10(pk)))
print('VO cue: name, in, out, voice RMS dBFS, music RMS under it dBFS'); [print('  ', r, 'margin %.1f dB' % (r[3] - r[4])) for r in rep]
