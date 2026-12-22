# <python with faster-whisper> captions.py <film dir> [model] [lang]   reads script.json {"chunks":[...], "delay":0.25} + build/voice.wav
# -> build/captions.json [{text,s,e}]. Whisper only supplies timing; the text on screen is always the script text.
import sys, json, re, os
from faster_whisper import WhisperModel
d, size, lang = sys.argv[1], (sys.argv[2:] + ["small"])[0], (sys.argv[3:] + ["id"])[0]
sc = json.load(open(f"{d}/script.json")); segs, _ = WhisperModel(size, device="cpu", compute_type="int8").transcribe(f"{d}/build/voice.wav", language=lang, word_timestamps=True, initial_prompt=" ".join(sc["chunks"]))
ws = [(w.word, w.start, w.end) for s in segs for w in s.words]; n = lambda x: len(re.sub(r"\W", "", x)); tot, want = sum(n(w[0]) for w in ws), sum(n(c) for c in sc["chunks"])
pos, acc = [], 0                                  # letter position -> time, so a misheard word cannot shift the rest
for w, a, b in ws: pos.append((acc / tot, a, b)); acc += n(w)
out, acc = [], 0
for c in sc["chunks"]:
    st = min(pos, key=lambda p: abs(p[0] - acc / want)); acc += n(c); en = [p for p in pos if p[0] < acc / want - .012][-1]; out.append({"text": c, "s": round(st[1] + sc.get("delay", 0), 3), "e": round(en[2] + sc.get("delay", 0), 3)})
json.dump(out, open(f"{d}/build/captions.json", "w"), ensure_ascii=False, indent=1); print(" ".join(w[0].strip() for w in ws)); print(*[f'{o["s"]:.2f}-{o["e"]:.2f} {o["text"]}' for o in out], sep="\n")
