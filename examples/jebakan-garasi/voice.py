# voice.py   puts the spoken lines of script.json ("lines": [{t, x, c: [chunks], fast}]) on their seconds: build/voice.wav + build/captions.json. Placeholder voice of macOS; the user's own recording replaces build/voice.wav
import json, os, re, subprocess, wave, numpy as np
d = os.path.dirname(os.path.abspath(__file__)); sc = json.load(open(f"{d}/script.json")); SR = 48000; out = np.zeros(int(sc["dur"] * SR)); caps = []; os.makedirs(f"{d}/build/v", exist_ok=True); last = 0
for i, L in enumerate(sc["lines"]):
    a, w = f"{d}/build/v/{i}.aiff", f"{d}/build/v/{i}.wav"; subprocess.run(["say", "-v", "Damayanti", "-r", "222", "-o", a, L["x"]], check=True)
    cut = "silenceremove=start_periods=1:start_threshold=-45dB"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a, "-ar", str(SR), "-ac", "1", "-af", f"{cut},areverse,{cut},areverse,atempo={L.get('fast', 1.08)}", w], check=True)
    x = np.frombuffer(wave.open(w).readframes(10 ** 9), np.int16) / 32768; k = int(L["t"] * SR); out[k:k + len(x)] += x[:len(out) - k]; dur = len(x) / SR
    if L["t"] < last: print("overlap at", L["t"], last)
    last = L["t"] + dur; n = [len(re.sub(r"\W", "", c)) + 1.5 * c.count(",") for c in L["c"]]; t = L["t"]
    for c, m in zip(L["c"], n): e = t + dur * m / sum(n); caps.append({"text": c, "s": round(t, 3), "e": round(e, 3)}); t = e
    print(f'{L["t"]:5.2f} - {last:5.2f}  {L["x"]}')
o = wave.open(f"{d}/build/voice.wav", "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(out, -1, 1) * 32767).astype("<i2").tobytes()); json.dump(caps, open(f"{d}/build/captions.json", "w"), ensure_ascii=False, indent=1)
