# Style analysis: Zelva Studio 2.5D Shorts

Studied 2026-12-22 in the browser, by seeking through each video and tiling frames (no Zelva frames are stored in this repo; for the bear scenes, video F was downloaded for frame-by-frame study and deleted afterwards):
- A `L9qhJ-tpdeQ` He Built The Monster That Killed Him (76 s) - every 1.0 s, plus 0.1-0.2 s steps through several transitions, frame-difference curve at 0.2 s
- B `4dQZZ1sYVwY` How He Won the Impossible Medal Twice (85 s) - every 1.5 s, first 12.6 s at 0.2-0.4 s steps, caption timing measured at 0.1 s for the first 30 s
- C `nS2rfO9gUKY` She Ate Toothpaste for 39 Days (91 s) - every 1.6 s

Round 2, same day, same method (all four: whole video at 1.0-1.4 s steps, close-ups of selected moves, frame-difference scan of the whole video at 0.3 s):
- D `92633A3xa6w` He Broke Out To Fight Lions (115 s) - animal lead, comedy
- E `HSxJah-b38E` She Survived Her Own Execution (99 s) - crowd, dialogue, drama
- F `znIzAn88lSU` Why He Let Maggots Eat Him Alive (93 s) - survival, revenge
- G `u3DRph6VJGo` History's Most Shameless Gold Digger (80 s) - two-hander, satire

Sound: nobody has listened to the tracks. Only levels were measured (section 8). Timbre, instruments and mix choices in `audio.py` are our own.
Method from SciSam, "Claude + Three.js = IMPOSSIBLE Viral Animations" (`Woq60Io0qUM`): have Claude study the frames first, build cards in 3D space, then check the film frame by frame. That video also reports that Zelva's clips are AI-generated; the frames agree with it (legs, costumes and scenery appear mid-move), but Zelva does not state it.

## 1. Look
- **Ink**: near-black warm outline, thick on characters (about 7-10 px in a close-up at 1080 wide), thin swelling-and-tapering fold lines, tick marks for stubble and cloth. Lines are stable, no boil.
- **Colour**: flat fill + exactly one hard-edged shadow tone, sometimes a thin warm rim. No soft gradients on characters.
- **Light**: a low sun. Peach/orange patches with hard edges cut across blue shade; windows throw their own bars on the floor. This warm/cool split carries the whole look.
- **Faces**: big and odd. Long jaw or thick neck, small pupils in large pale eyes, coral nose and cheeks, heavy brows. Hair is a black mass with a few blue or white strokes. Every character is readable from silhouette and one colour.
- **Backgrounds**: also drawn, but with thinner lines and fewer details; C is almost a 3D render with ink characters on top. Behind a close-up they are clearly out of focus.
- **Texture**: light print grain and flecks; black areas are slightly worn.

Palette sampled from A (dominant colours): sky/shade blue `#3c72b1` `#4b72c6` `#235eb8`, night `#151d44` `#2e417c`, skin light `#e8949c` `#fd958b`, skin shade `#a35864`, coral `#eb7456` `#e6633b`, peach light `#ffc684` `#fea2a6`, ochre/gold `#dfa149` `#eeba47`, lavender `#d1a3e5` `#c2bad1`, plum `#7a4d54`, ink `#080c04`.
Per scene: 1 cool family + 1 warm family + ink. Danger or death = night blue; triumph = gold; past or poverty = brown.

## 2. Camera
- 24 fps, 1080x1920. The picture is almost never still: A's frame difference stays well above zero except for two short holds (about 39 s and 49 s), used as a pause before a turn.
- Mostly one continuous flight. Hard cuts are rare; scene changes are hidden in a move of about 0.4-0.8 s:
  - **extreme close-up -> pull back** reveals place and situation (A 0-2.5, 22-23.4)
  - **orbit round the back of the head**; on the other side something has changed, e.g. clothes (A 9.2-10.8)
  - **whip pan with motion blur** (A 34.4, 49.2)
  - **push through a door or window** into the next place (B 4.8-5.6)
  - **rise to a top view**, people become a pattern (A 50.6-52, C 56-60)
  - **foreground wipe** by a shoulder or head (B 10-10.8)
- **Rack focus**: a head in the foreground goes soft while the background person becomes sharp (A 23-26).
- **Object at the lens**: a hand pushes the key prop towards the camera, face blurred behind it (C 4.8, 53.3).
- Low angle = power, top view = trapped, tiny figure in a huge set = alone.

## 3. Captions (measured in B)
- Futura Bold/Heavy, sentence case with punctuation, one line, `#e6c044`-like yellow, thick black outline, no box.
- Centre y = 1544 of 1920 (80%), always the same place. Widest seen about 730 px. Longer chunks wrap to two lines on the same spot (D, E, F).
- 1-3 words, on screen about 0.6-1.4 s, next one follows without a gap.
- In: about 0.1 s fade while settling from slightly larger to 100% within 0.3 s. No karaoke colouring.
- Place/date label only when needed: white, same font, two lines, upper part of the frame (C 9.6 "Northern Canada / 1963").

## 4. Story
| Beat | When | What |
|---|---|---|
| Hook | 0-3 s | a face or action that raises a question, in the middle of the event. No title card, no greeting |
| Who/where | 3-10 s | plain facts, one per shot |
| Pressure | 10-60% | each sentence makes it worse or stranger; one dry joke is allowed |
| Turn | ~60-80% | a choice, betrayal or reveal; the film slows down |
| Last line | end | one fact that changes how the opening looks (190 years, medal twice, both survive). No call to action seen |
Short sentences in the present tense, "the emperor" / "the stable boy" instead of names; B gives the real name only in the last line. 76-91 s long. A new picture idea every 1-3 s, always tied to the word being spoken.

## 5. How it is rebuilt here
| Reference | Here |
|---|---|
| painted characters | `shape()` on Canvas, separate head, body and held-object cards |
| painted sets | textures drawn by code on real walls, floor, boxes in three.js |
| camera flights | `camKeys` through a real 3D room, so parallax is true |
| lens blur | one blur value per depth layer, animated for rack focus |
| whip blur | 8-16 sub-frames averaged |
| body turn front > side > back | one card per view, `pickView` + `viewYaw`, swapped inside an orbit with 14 sub-frames |
| crowds | `Folk.crowd()` with people of `Folk.CAST`: every person redrawn each frame, out of step |
| second set, time jump | `Stage.layer(name, comp, set)` + `Stage.show(set)`, `Stage.grade` for the colour script |
| costume morphs | not automatic: draw a second card and swap it inside a whip or a wipe |

## 6. Round 2: what the four new videos add
**Pace, measured.** A big picture change (new framing or place) comes about every 1.7-1.9 s in all four. Most of them are camera moves, not cuts:

| Video | big changes | hard cuts | share of cuts |
|---|---|---|---|
| D | 67 | 8 | 12% |
| E | 54 | 3 | 6% |
| F | 49 | 7 | 14% |
| G | 47 | 4 | 9% |

(Counted by script: a "cut" is one frame that holds more than half of the change. Slow pushes are not counted, so treat the numbers as close, not exact.) Almost no 0.3 s step is still: 0-2%.

**Moves not in round 1**
- **Body turn as an opener** (G 0-1.9): she faces us, turns to profile, then we are behind her and rising; the suitors on the floor appear. One second, three views, new information.
- **Wipe by the hero's own head or hat** (G 6.3-6.9, 20.4): camera goes past the back of the head, which fills the lens; the place or person behind it is new.
- **Wipe by a heap** (G 12.6-13.8): gold coins slide through the foreground, next person is behind them.
- **Object at the lens as a threat** (F 60.3-62.2): rifle muzzle, black circle, face behind it stays sharp. Also a rake (D 67) and an open hand (F 11).
- **Inside looking out** (D 39.8 from the fridge, 41.1 from a hole): we sit where the thing is.
- **Hold the pose, change the light** (F 36.3 > 37.4): he crawls, day turns to night, he is still crawling. Time passes without a cut.
- **Object between two people** (G 3.6, E 46.0): faces are cropped, only the hands and the thing they pass.

**Crowds (E)** are built in planes, never as one mass:
1. backs of heads at the lens, almost black, blurred, thin warm edge (E 0.2)
2. one or two big, fully drawn people with their own silhouette and colour (E 56, 78)
3. two or three rows behind them with less detail, fading into haze
4. for power: straight top view, the crowd becomes a ring round one person (E 86)
Mouths and fists move out of step. Every front-row person has a different head shape.

**Animals (D)**: one solid mass plus one colour mark you can recognise from behind (cream cap, blue back). Fur = short ticks and a jagged edge, no shading. The acting is human: half-shut lids, side glance, smirk; the body stays an animal. Comic symbols are allowed in comedy only (dust clouds 1.4, stars 16.4).

**Two-handers (G)**: each person owns one colour pair for the whole film (yellow + blue against black-green). The same staging returns at the end with the power reversed.

## 7. Round 2: story
- **First second is already the middle**: E opens on a raised sword and a line of dialogue, F on the bear, D on the escape. No set-up.
- **Dialogue** (E, F): spoken lines go in the same yellow caption, no quote marks, no name; the picture shows who speaks. One or two lines per scene, the rest is narration.
- **Rule of repeats** (D 52-80): try, escape, keeper reacts, try again. Same beat, shorter every time, tool gets sillier (branch, rocks, rake, mud ball).
- **Plant and pay off** (E 33-36 > 97): a strange line early, forgotten, then it is the last line.
- **Withheld name** (B, F): the real name comes only at the end, with one fact the viewer already knows (F: a film and its Oscar).
- **Last lines seen**: a fact that flips the opening (A, C), a mirrored sentence ("He walked away with... / She walked away from...", G), a joke on a proverb (D), a prophecy that comes true (E), the real name (B, F).
- **Colour script**: each chapter has its own light, and the last scene is calmer or darker than the first (D sunset, G black hall). The change of light says "new chapter" before the words do.

## 8. Sound, by the numbers only
- YouTube's own loudness figure for the four files: D -14.4, E -16.7, F -15.7, G -16.1 dB. Mix ours to -14 LUFS.
- A, played once with the output muted and sampled about 4-5 times a second: typical level -20 dB, loud parts -13 dB, quiet parts -33 dB. Twice it falls close to silence for 0.2-0.3 s (about 21.2 s and 26.5 s). So the music is not a flat bed: leave a hole right before a turn.
- Our recipe: driving plucks while things go wrong, `cut` to nothing just before the turn, one warm chord on the reveal. `audio.py` prints how far the voice sits above everything else; keep 10 dB or more.
