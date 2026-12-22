# <python with numpy> audio.py <film dir>   synthesises score + sfx from script.json "sfx"/"dur", mixes build/voice.wav -> build/mix.wav
# sfx kinds: whoosh, thump, paper, chime. Everything is generated here, so there is nothing to license.
import sys, json, wave, numpy as np
d = sys.argv[1]; sc = json.load(open(f"{d}/script.json")); SR = 48000; dur = sc["dur"]; N = int(dur * SR); rs = np.random.default_rng(4); mus, fx = np.zeros((N, 2)), np.zeros((N, 2))
def add(buf, at, x, g=1.0, pan=0.0):
    i = int(at * SR); x = x[: max(0, N - i)]
    if len(x): buf[i:i + len(x), 0] += x * g * (1 - max(0, pan)); buf[i:i + len(x), 1] += x * g * (1 + min(0, pan))
def band(n, lo, hi): f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(rs.standard_normal(n)); s *= np.exp(-((np.log(np.maximum(f, 1)) - np.log((lo * hi) ** .5)) / (np.log(hi / lo) / 2)) ** 2); x = np.fft.irfft(s, n); return x / np.abs(x).max()
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def piano(m, l=3.2): t = np.arange(int(l * SR)) / SR; f = hz(m); return sum(np.sin(2 * np.pi * f * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.1 + .9 * k)) / k ** 1.7 for k in range(1, 7)) * np.minimum(1, t / .006)
def pad(ms, l): t = np.arange(int(l * SR)) / SR; e = np.minimum(1, t / .7) * np.minimum(1, (l - t) / .8); return sum(np.sin(2 * np.pi * hz(m) * t * dt + p) for m in ms for dt, p in ((1, 0), (1.003, 1), (.997, 2))) * np.clip(e, 0, 1) / (3 * len(ms))
for c in sc["chords"]: add(mus, c["t"], pad(c["n"], c["l"]), .11); [add(mus, c["t"] + i * c.get("arp", .18), piano(m + 12), .075, (-.3, .3)[i % 2]) for i, m in enumerate(c["n"])]
def whoosh(l=.7): n = int(l * SR); t = np.linspace(0, 1, n); return (band(n, 250, 1100) * (1 - t) + band(n, 700, 3800) * t) * np.sin(np.pi * t ** 1.4) ** 2
def thump(): t = np.arange(int(.5 * SR)) / SR; return np.sin(2 * np.pi * (46 * t + 5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 9)
def paper(): n = int(.42 * SR); t = np.linspace(0, 1, n); g = np.repeat(rs.random(42) ** 2, n // 42 + 1)[:n]; g = np.convolve(g, np.ones(240) / 240, "same"); return band(n, 1800, 8500) * g * np.sin(np.pi * t) ** .6
def chime(): t = np.arange(int(1.6 * SR)) / SR; return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in ((1318.5, 4), (1975.5, 5), (2637, 7))) / 3 * np.minimum(1, t / .004)
for s in sc["sfx"]: add(fx, s["t"], dict(whoosh=whoosh, thump=thump, paper=paper, chime=chime)[s["k"]](), s.get("g", .3), s.get("pan", 0))
add(fx, 0, band(N, 120, 900), .012)                                                      # room tone
w = wave.open(f"{d}/build/voice.wav"); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; assert w.getframerate() == SR
k = int(sc.get("tail", .16) * SR); ir = rs.standard_normal(k) * np.exp(-np.linspace(0, 7, k)); wet = np.fft.irfft(np.fft.rfft(v, len(v) + k) * np.fft.rfft(ir, len(v) + k)); wet /= np.abs(wet).max() + 1e-9
vo = np.zeros(N); i = int(sc.get("delay", 0) * SR); L = min(N - i, len(wet)); vo[i:i + L] = (np.pad(v / np.abs(v).max(), (0, k)) * .72 + wet * .05)[:L]
env = np.convolve(np.abs(vo), np.ones(9600) / 9600, "same"); duck = (1 - .5 * np.clip(env / .1, 0, 1))[:, None]
mix = mus * duck + fx + vo[:, None]; fade = int(.35 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]; mix = np.tanh(mix * 1.15) * .93
o = wave.open(f"{d}/build/mix.wav", "wb"); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype("<i2").tobytes()); print("mix.wav", dur, "s, peak", round(float(np.abs(mix).max()), 3))
