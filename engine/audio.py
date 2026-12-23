# <python with numpy> audio.py <film dir>   synthesises score + sfx from script.json "sfx"/"dur", mixes build/voice.wav -> build/mix.wav
# sfx kinds: whoosh, thump, paper, chime, slap, crowd, paws, meow, purr, boom, roar, waves, wheels, march, engine, rain, thunder, fire, wind, zap, rip, clack, slam, heart, breath, riser ("l" = length in s where it applies). Everything is generated here, so there is nothing to license.
# "chords": sustained pads. "pattern": [{k:pluck|tick|shaker, from, to, step, n:[midi or null], g}] = a driving groove. "cut": [[from, to, gain]] silences the MUSIC, e.g. right before the turn.
# "silence": [[from, to]] = nothing at all, cut hard, also effects and room tone (0.25 - 0.35 s, not over a word): the world stops when the hero vanishes.
import sys, os, json, wave, numpy as np
d = sys.argv[1]; sc = json.load(open(f"{d}/script.json")); SR = 48000; dur = sc["dur"]; N = int(dur * SR); rs = np.random.default_rng(4); mus, fx = np.zeros((N, 2)), np.zeros((N, 2))
def add(buf, at, x, g=1.0, pan=0.0):
    i = int(at * SR); x = x[: max(0, N - i)]
    if len(x): buf[i:i + len(x), 0] += x * g * (1 - max(0, pan)); buf[i:i + len(x), 1] += x * g * (1 + min(0, pan))
def band(n, lo, hi): f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(rs.standard_normal(n)); s *= np.exp(-((np.log(np.maximum(f, 1)) - np.log((lo * hi) ** .5)) / (np.log(hi / lo) / 2)) ** 2); x = np.fft.irfft(s, n); return x / np.abs(x).max()
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def piano(m, l=3.2): t = np.arange(int(l * SR)) / SR; f = hz(m); return sum(np.sin(2 * np.pi * f * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.1 + .9 * k)) / k ** 1.7 for k in range(1, 7)) * np.minimum(1, t / .006)
def pad(ms, l): t = np.arange(int(l * SR)) / SR; e = np.minimum(1, t / .7) * np.minimum(1, (l - t) / .8); return sum(np.sin(2 * np.pi * hz(m) * t * dt + p) for m in ms for dt, p in ((1, 0), (1.003, 1), (.997, 2))) * np.clip(e, 0, 1) / (3 * len(ms))
for c in sc.get("chords", []): add(mus, c["t"], pad(c["n"], c["l"]), .11); [add(mus, c["t"] + i * c.get("arp", .18), piano(m + 12), .075, (-.3, .3)[i % 2]) for i, m in enumerate(c["n"])]
def whoosh(l=.7): n = int(l * SR); t = np.linspace(0, 1, n); return (band(n, 250, 1100) * (1 - t) + band(n, 700, 3800) * t) * np.sin(np.pi * t ** 1.4) ** 2
def thump(): t = np.arange(int(.5 * SR)) / SR; return np.sin(2 * np.pi * (46 * t + 5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 9)
def paper(): n = int(.42 * SR); t = np.linspace(0, 1, n); g = np.repeat(rs.random(42) ** 2, n // 42 + 1)[:n]; g = np.convolve(g, np.ones(240) / 240, "same"); return band(n, 1800, 8500) * g * np.sin(np.pi * t) ** .6
def chime(): t = np.arange(int(1.6 * SR)) / SR; return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in ((1318.5, 4), (1975.5, 5), (2637, 7))) / 3 * np.minimum(1, t / .004)
def pluck(m): t = np.arange(int(.5 * SR)) / SR; f = hz(m); return sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (7 + 4.5 * k)) / k ** 1.25 for k in range(1, 9)) * np.minimum(1, t / .003)
def tick(m=0): t = np.arange(int(.09 * SR)) / SR; return (np.sin(2 * np.pi * 1150 * t) + .6 * np.sin(2 * np.pi * 1720 * t)) * np.exp(-t * 60)
def shaker(m=0): n = int(.07 * SR); return band(n, 5000, 11000) * np.exp(-np.linspace(0, 6, n))
def slap(): n = int(.16 * SR); t = np.arange(n) / SR; return band(n, 500, 4200) * np.exp(-t * 45) + .7 * np.sin(2 * np.pi * 120 * t) * np.exp(-t * 34)
def boom(): t = np.arange(int(1.1 * SR)) / SR; return np.sin(2 * np.pi * (38 * t + 6 * (1 - np.exp(-t * 14)))) * np.exp(-t * 4.2)
def voice(f0, F, env):                                                                    # harmonics of a gliding pitch shaped by moving formants [(freq array, width, gain)]
    ph = 2 * np.pi * np.cumsum(f0) / SR; return sum(np.sin(k * ph) * sum(a * np.exp(-((k * f0 - f) / w) ** 2) for f, w, a in F) for k in range(1, 26)) * env
def crowd(l=3.0):                                                                          # angry crowd: a dozen shouting voices, each with its own pitch, vowel and syllables
    n = int(l * SR); t = np.arange(n) / SR; o = np.zeros(n)
    for i in range(13): b = rs.uniform(125, 300); sy = np.clip(np.sin(2 * np.pi * rs.uniform(1.5, 3.1) * t + rs.uniform(0, 6)) * 1.7 + rs.uniform(-.5, .3), 0, 1); f = b * (1 + .16 * sy + .02 * np.sin(2 * np.pi * 5.5 * t + i)); o += voice(f, [(rs.uniform(620, 850), 170, 1), (rs.uniform(1050, 1450), 200, .7), (2600, 350, .25)], sy)
    o = o / np.abs(o).max() + .22 * band(n, 300, 2400); e = np.minimum(1, t / .5) * np.minimum(1, (l - t) / .6); return o * np.clip(e, 0, 1)
def paws(l=2.0): o = np.zeros(int((l + .1) * SR)); [o.__setitem__(slice(int(x * SR), int(x * SR) + 2400), band(2400, 180, 1500) * np.exp(-np.linspace(0, 7, 2400)) * rs.uniform(.6, 1)) for c in np.arange(0, l - .12, 1 / 2.9) for x in (c, c + .07, c + .17, c + .23) if x < l - .06]; return o
def meow(l=.42, up=1.0): n = int(l * SR); u = np.linspace(0, 1, n); f = up * (560 + 330 * np.sin(np.pi * np.minimum(1, u * 1.25)) - 90 * u); return voice(f, [(850 + 900 * np.sin(np.pi * u), 420, 1), (2700 + 0 * u, 600, .45)], np.sin(np.pi * u ** .7) ** 1.2)
def purr(l=1.2): n = int(l * SR); t = np.arange(n) / SR; return band(n, 60, 420) * (.25 + .75 * np.clip(np.sin(2 * np.pi * 25 * t), 0, 1) ** 2) * np.clip(np.minimum(t / .3, (l - t) / .4), 0, 1)
def roar(l=1.4):                                                                          # big animal: rough low pitch + throat noise, opens and closes
    n = int(l * SR); u = np.linspace(0, 1, n); e = np.minimum(1, u / .09) * np.clip((1 - u) / .45, 0, 1) ** .8; j = np.interp(np.arange(n), np.arange(0, n, 900), rs.uniform(.86, 1.14, len(np.arange(0, n, 900)))); f = (74 + 46 * np.sin(np.pi * u ** .7)) * j
    return np.tanh((voice(f, [(330 + 260 * np.sin(np.pi * u), 190, 1), (1050, 330, .55), (2300, 600, .2)], e) / 6 + band(n, 160, 1500) * e * (.55 + .45 * np.sin(2 * np.pi * 31 * u * l) ** 2)) * 2.2)
def swell(l, a=.35, b=.5): t = np.arange(int(l * SR)) / SR; return np.clip(np.minimum(t / a, (l - t) / b), 0, 1)          # fade in and out
def waves(l=3.0): n = int(l * SR); t = np.arange(n) / SR; return (band(n, 180, 1400) * (.35 + .65 * np.sin(np.pi * t / 1.9) ** 2) + .35 * band(n, 1500, 6000) * np.sin(np.pi * t / 1.9 + .5) ** 6) * swell(l)
def wheels(l=3.0):                                                                        # wooden cart on stones: rumble, knocks, a creak each turn
    n = int(l * SR); t = np.arange(n) / SR; o = .3 * band(n, 60, 420)
    for x in np.arange(.05, l - .1, .17): k = int((x + rs.uniform(0, .05)) * SR); m = min(2600, n - k); o[k:k + m] += (band(2600, 220, 1700) * np.exp(-np.linspace(0, 8, 2600)) * rs.uniform(.3, .9))[:m]
    return (o + .12 * voice(330 + 60 * np.sin(2 * np.pi * .6 * t), [(900, 500, 1)], np.clip(np.sin(2 * np.pi * .6 * t), 0, 1) ** 5)) * swell(l, .2, .3)
def march(l=2.6, up=1.94):                                                                # many boots, nearly together; up = steps per second
    n = int(l * SR); o = np.zeros(n)
    for x in np.arange(.04, l - .15, 1 / up):
        for _ in range(9): k = int((x + abs(rs.normal(0, .016))) * SR); m = min(5200, n - k); o[k:k + m] += ((band(5200, 90, 700) + .5 * band(5200, 900, 4200)) * np.exp(-np.linspace(0, 9, 5200)) * rs.uniform(.5, 1))[:m]
    return o * swell(l, .05, .3)
def engine(l=3.0): n = int(l * SR); t = np.arange(n) / SR; f = 46 + 16 * t / l; return (voice(f, [(95, 60, 1), (210, 120, .5), (520, 260, .16)], 1 + .1 * np.sin(2 * np.pi * 11 * t)) + .5 * band(n, 120, 900)) * (.35 + .65 * (t / l) ** 1.5) * swell(l, .3, .4)
for p in sc.get("pattern", []): [add(mus, x, {"pluck": pluck, "tick": tick, "shaker": shaker}[p["k"]](m), p.get("g", .1), p.get("pan", 0)) for i, x in enumerate(np.arange(p["from"], p["to"], p["step"])) for m in [p["n"][i % len(p["n"])]] if m is not None]
t_ = np.arange(N) / SR; gate = np.ones(N)
for a, b, g in sc.get("cut", []): gate *= 1 - (1 - g) * np.clip(np.minimum((t_ - a) / .05, (b - t_) / .3), 0, 1)
def grains(o, every, size, lo, hi, a=.2, b=1.0):                                            # many tiny sounds at uneven times: drops, sparks
    x = rs.uniform(0, every)
    while x < len(o) / SR - .06: k, m = int(x * SR), int(size * rs.uniform(.6, 1.5) * SR); o[k:k + m] += (band(m, lo, hi) * np.exp(-np.linspace(0, 7, m)) * rs.uniform(a, b) ** 2)[:len(o) - k]; x += rs.exponential(every)
    return o
def rain(l=3.0): n = int(l * SR); t = np.arange(n) / SR; return grains(.5 * band(n, 1400, 9500) * (1 + .12 * np.sin(2 * np.pi * .7 * t)) + .3 * band(n, 250, 1300), .02, .012, 900, 5200, .1, .6) * swell(l)
def thunder(l=2.6):                                                                       # sharp crack, then a rolling rumble that comes back a few times
    n = int(l * SR); t = np.arange(n) / SR; o = band(n, 900, 7000) * np.exp(-t * 26) * .9; o += sum(np.roll(band(n, 300, 3500) * np.exp(-t * 30), int(x * SR)) * (t > x) * g for x, g in ((.05, .7), (.11, .5), (.2, .4)))
    r = .25 + sum(g * np.exp(-((t - x) / w) ** 2) for x, w, g in ((.25, .2, 1), (.75, .25, .7), (1.35, .35, .55), (2.0, .4, .3))); return o + 1.5 * band(n, 28, 170) * r * np.clip((l - t) / (l * .55), 0, 1)
def fire(l=3.0): n = int(l * SR); t = np.arange(n) / SR; return grains(.42 * band(n, 50, 420) * (.7 + .3 * np.sin(2 * np.pi * 3.1 * t) * np.sin(2 * np.pi * .9 * t)) + .1 * band(n, 700, 3500), .055, .009, 1500, 7500, .2, 1.0) * swell(l)
def wind(l=3.0): n = int(l * SR); t = np.arange(n) / SR; k = .5 + .5 * np.sin(2 * np.pi * .33 * t - 1); return (band(n, 150, 520) * (1 - .4 * k) + .8 * band(n, 480, 1150) * k ** 2) * swell(l)
# thriller: electric shock, tape torn off, metal on metal, heavy door, one heart beat, a frightened breath, a rising tone before a shock
def zap(l=.45): n = int(l * SR); t = np.arange(n) / SR; g = np.repeat(rs.random(int(l * 90) + 2) > .32, SR // 90 + 1)[:n]; o = np.sign(np.sin(2 * np.pi * 100 * t)) * .35 + .5 * np.sign(np.sin(2 * np.pi * 50.7 * t)) * np.sin(2 * np.pi * 1900 * t); return (grains(.9 * band(n, 2200, 9500) * g + .8 * o * g, .012, .004, 3000, 12000, .4, 1)) * swell(l, .004, .06)
def rip(l=.34): n = int(l * SR); u = np.linspace(0, 1, n); return grains(band(n, 1300, 7500) * (.35 + .65 * u) * (.55 + .45 * np.sign(np.sin(2 * np.pi * (70 + 60 * u) * u * l))), .006, .003, 2500, 9000, .3, 1) * swell(l, .02, .05)
def clack(): t = np.arange(int(.22 * SR)) / SR; k = lambda x, a: (t > x) * np.exp(-np.maximum(0, t - x) * 70) * a * (np.sin(2 * np.pi * 2310 * t) + .7 * np.sin(2 * np.pi * 3470 * t) + .5 * np.sin(2 * np.pi * 5230 * t)); return k(0, .8) + k(.075, 1) + .5 * band(len(t), 900, 6000) * (np.exp(-t * 90) + (t > .075) * np.exp(-np.maximum(0, t - .075) * 80))
def slam(): t = np.arange(int(.8 * SR)) / SR; return np.sin(2 * np.pi * (58 * t + 4 * (1 - np.exp(-t * 30)))) * np.exp(-t * 8) + .7 * band(len(t), 140, 1500) * np.exp(-t * 22) + .25 * band(len(t), 1500, 5200) * np.exp(-t * 14) * (np.sin(2 * np.pi * 23 * t) > 0)
def heart(): t = np.arange(int(.5 * SR)) / SR; b = lambda x, f: (t > x) * np.sin(2 * np.pi * f * np.maximum(0, t - x)) * np.exp(-np.maximum(0, t - x) * 24); return b(0, 52) + .7 * b(.17, 44)
def breath(l=1.1): n = int(l * SR); u = np.linspace(0, 1, n); return band(n, 700, 3400) * np.sin(np.pi * np.clip(u / .42, 0, 1)) ** 1.5 * .55 + band(n, 350, 1900) * np.sin(np.pi * np.clip((u - .46) / .54, 0, 1)) ** 1.3 * (1 + .25 * np.sin(2 * np.pi * 13 * u * l))
def riser(l=1.2): n = int(l * SR); u = np.linspace(0, 1, n); return (sum(np.sin(2 * np.pi * np.cumsum(f * 2 ** (1.4 * u)) / SR) for f in (110, 116.5, 220, 233)) / 4 + .5 * band(n, 900, 5000) * u) * u ** 2.2 * np.clip((1 - u) / .02, 0, 1)
mus *= gate[:, None]; KIND = dict(whoosh=whoosh, thump=thump, paper=paper, chime=chime, slap=slap, crowd=crowd, paws=paws, meow=meow, purr=purr, boom=boom, roar=roar, waves=waves, wheels=wheels, march=march, engine=engine, rain=rain, thunder=thunder, fire=fire, wind=wind, zap=zap, rip=rip, clack=clack, slam=slam, heart=heart, tick=tick, breath=breath, riser=riser)
for s in sc.get("sfx", []): x = KIND[s["k"]](**{k: s[k] for k in ("l", "up") if k in s}); add(fx, s["t"], x / np.abs(x).max(), s.get("g", .3), s.get("pan", 0))
add(fx, 0, band(N, 120, 900), .012)                                                      # room tone
v = np.zeros(SR)                                                                         # no build/voice.wav: music and effects only
if os.path.exists(f"{d}/build/voice.wav"): w = wave.open(f"{d}/build/voice.wav"); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; assert w.getframerate() == SR
k = int(sc.get("tail", .16) * SR); ir = rs.standard_normal(k) * np.exp(-np.linspace(0, 7, k)); wet = np.fft.irfft(np.fft.rfft(v, len(v) + k) * np.fft.rfft(ir, len(v) + k)); wet /= np.abs(wet).max() + 1e-9
vo = np.zeros(N); i = int(sc.get("delay", 0) * SR); L = min(N - i, len(wet)); vo[i:i + L] = (np.pad(v / (np.abs(v).max() + 1e-9), (0, k)) * .72 + wet * .05)[:L]
env = np.convolve(np.abs(vo), np.ones(9600) / 9600, "same"); duck = (1 - .5 * np.clip(env / .1, 0, 1))[:, None]
duck2 = (1 - sc.get("duck_fx", .45) * np.clip(env / .1, 0, 1))[:, None]; bed = mus * duck + fx * duck2; on = env > .05
lv = lambda x: 20 * np.log10(np.sqrt((x[on] ** 2).mean()) + 1e-9)
if on.any(): print("voice over bed: %.1f dB (keep 10 or more, or the words drown)" % (lv(vo) - lv(bed.mean(1))))
mix = bed + vo[:, None]
for a, b in sc.get("silence", []):
    if np.abs(vo[int(a * SR):int(b * SR)]).max() > .02: print("warning: the voice speaks inside silence %.2f - %.2f" % (a, b))
    mix *= (1 - np.clip(np.minimum((t_ - a) / .004, (b - t_) / .004), 0, 1))[:, None]
fade = int(.35 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]; mix = np.tanh(mix * 1.15) * .93
o = wave.open(f"{d}/build/mix.wav", "wb"); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype("<i2").tobytes()); print("mix.wav", dur, "s, peak", round(float(np.abs(mix).max()), 3))
