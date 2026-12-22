# Style analysis: Zelva Studio 2.5D Shorts

Studied 2026-12-22 in the browser, by seeking through each video and tiling frames (nothing downloaded, no Zelva frames are stored in this repo):
- A `L9qhJ-tpdeQ` He Built The Monster That Killed Him (76 s) - every 1.0 s, plus 0.1-0.2 s steps through several transitions, frame-difference curve at 0.2 s
- B `4dQZZ1sYVwY` How He Won the Impossible Medal Twice (85 s) - every 1.5 s, first 12.6 s at 0.2-0.4 s steps, caption timing measured at 0.1 s for the first 30 s
- C `nS2rfO9gUKY` She Ate Toothpaste for 39 Days (91 s) - every 1.6 s

Not analysed: the soundtrack (score, effects, voice were not listened to). The sound recipe in `audio.py` is our own.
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
- Centre y = 1544 of 1920 (80%), always the same place. Widest seen about 730 px.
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
| costume morphs, crowds, back views | not automatic: draw a second card and swap it inside a whip |
