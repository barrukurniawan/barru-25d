# Panduan barru-25d

Rujukan lengkap untuk membuat dan mengubah film. Belum pernah membuat video? Mulai dari [Video pertama](../README.md#video-pertama).

## Daftar isi
- [Susunan film.js](#susunan-filmjs)
- [Mengubah isi video](#mengubah-isi-video): [cahaya](#cahaya), [memakai benda](#karakter-memakai-benda), [kerumunan dan kendaraan](#kerumunan-dan-kendaraan), [kuda dan koboi](#kuda-koboi-dan-pistol), [efek](#efek)
- [Teks, suara, dan musik](#teks-suara-dan-musik)
- [Masalah yang sering muncul](#masalah-yang-sering-muncul)

## Susunan film.js
Setiap film punya empat bagian: bangun tempat, atur gerakan, atur kamera, gambar. Ini isi [`examples/starter/film.js`](../examples/starter/film.js):

```js
// Starter film: copy this folder, then change place, time of day, movements, camera and captions.
const INK = '#141414', DURATION = 6;                         // ink colour, length in seconds
let man, acting;

// 1. BUILD: runs once. Put the place and the characters into the world (metres, y = 0 is the ground).
async function build() {
  World3.init({ theme: 'sunset', shadowReach: 15, focus: [0, 0, -3] });          // colours to start from: day, sunset, night, dramaticDark
  World3.floor('grass', { alt: 'grassAlt' });
  World3.add(Pack3.tileAlongX(Pack3.createGroundGrass({ depth: 50 }), 5), { z: -14 });
  World3.add(Pack3.tileAlongX(Pack3.createHillsRollingMid(), 3));
  World3.add(Pack3.tileAlongX(Pack3.createMountainsRidgeFar(), 3));
  World3.add(Pack3.createHouseMedievalCottage({ doorOpen: .6 }), { x: -4.6, z: -7 });       // not between the figure and the sun
  World3.add(Pack3.createTreeOak({ seed: 2 }), { x: 5.6, z: -10 });
  World3.add(Pack3.createCloudPuffy(), { x: 14, y: 60 });

  man = man3d({ clean: true, hairStyle: 'short', beardStyle: 'short' });
  World3.add(man);
  // 2. ACTING: movements by name, one after the other (all names: references/motions.md)
  acting = Motion.track(man, [['walk', { to: [1.6, .6] }], ['wave', { face: .3, for: 3 }]], { x: -1.8, z: .6, ry: Math.PI / 2 });
}

// 3. CAMERA: keys [second, { position, look-at point, lens angle }]
const cam = camKeys([
  [0, { pos: [-2.4, 1.5, 13], at: [-1.5, 2.2, 0], fov: 30 }],
  [3.5, { pos: [1.2, 1.4, 9], at: [1.5, 1.7, 0], fov: 30 }],
  [6, { pos: [1.2, 1.3, 6.2], at: [1.6, 1.4, 0], fov: 30 }],
]);

// 4. DRAW: called for every frame. The picture may depend on t only, never on the frame before.
function drawFrame(t) {
  World3.mood('sunset-back', { at: [1.6, 0, .6], focus: [0, 0, -3] });           // THE MAIN LIGHT, all names: engine/moods.js. Every scene picks one
  World3.frame(t, cam, { samples: 3, bg: 4, fg: 12, pre: tt => acting.pose(tt) });
  caption(Stage.g, window.CHUNKS, t);                        // texts from build/captions.json
}
```

> **Aturan penting:** gambar hanya boleh bergantung pada `t` (detik). Frame dirender tidak berurutan, jadi `Math.random()` atau hitungan dari frame sebelumnya membuat video berkedip.

## Mengubah isi video

Ukuran memakai meter. `x` = kiri dan kanan, `y` = tinggi, `z` = maju dan mundur; angka `z` lebih kecil berarti lebih jauh dari kamera.

| Ingin | Ubah |
|---|---|
| Ganti cahaya | nama di `World3.mood(...)`, lihat [Cahaya](#cahaya) |
| Tambah benda | `World3.add(Pack3.createTreePine({ seed: 3 }), { x: 3, z: -5 })` |
| Putar atau besarkan benda | tambahkan `ry: Math.PI / 2` atau `s: 1.2` di posisinya |
| Ganti gerakan | nama di `Motion.track`, misalnya `['run', { to: [1, .6] }]` atau `['dance-groove']` |
| Ganti penampilan pria | `man3d({ clean: true, hairStyle: 'bun', beardStyle: 'full' })` |
| Pakai pria berjas | `gent3d('pria-jas-muda')`, `gent3d('pria-jas-kurus')`, atau `gent3d('pria-jas-peci')` |
| Pakai karakter unik | `toon3d('pandai-besi')`, `'petani-jangkung'`, `'koki-bulat'`, `'bocah'`, `'nona-gaun'`, atau `'ibu-kerudung'` |
| Pakai warga pasar gambar 2D | `Folk.draw(g, 'tukang-ikan', { t })`, `'ibu-sayur'`, `'pak-tani'`, `'pak-peci'`, `'kuli-pasar'`, `'nenek-pasar'`, `'pemuda-keriting'`, `'juragan'`, `'bocah-topi'`, `'hansip'`, `'bude-daster'`, `'tukang-sate'`. Lihat semuanya di `examples/cast-sheet-2d` |
| Ganti bentuk tangan warga 2D | tiga preset: `Folk.handFist('back')` (mengepal), `Folk.handGrip(.8)` (menggenggam barang), `Folk.handOpenAction(.5)` (menunjuk), `Folk.handOpenAction(1, 'back')` (santai). Tangan close-up: `Folk.hand(g, preset, { skinColor: 'sawo', scale: 8, thing: 'sapu' })` |
| Ganti pola lengan warga 2D | `pose: 'A'` ayunan tinggi, `'B'` menunjuk serong depan, `'C'` di samping pinggang |
| Jajarkan warga tanpa tumpang tindih | `Folk.sheet(g, [['pak-tani', {}], ['nenek-pasar', {}]], { cols: 2, rows: 1 })` |
| Pakai kucing gambar 2D | `Puss.draw(g, pose, Puss.cam({ az: 84 }), Puss.COAT.oren, { fish: 1 })`. Pose: `Puss.gallop(p)` lari, `prowl(p)` mengendap, `sit()`, `lie()`, `crouch()` menunduk, `step()` melangkah, `stand()`. Sudut `az`: 0 depan, 90 samping, 180 belakang. Warna `oren`, `abu`, `belang`, `hitam` |
| Pakai anak kucing | tambah `{ build: Puss.KID, look: [24, 0, 0] }`. `look` = titik yang dilihat matanya |
| Warna baju warga tidak bentrok dengan tokoh utama | `Folk.crowd(layer, daftar, 6, { hero: '#f0892f' })` |
| Periksa film 2D sebelum render penuh | `node tools/gate-2d.mjs films/nama-film`. Aturannya di `AGENTS.md`, bagian "Quality Gate 2D" (khusus gaya seperti Kucing Pasar dan Surat Terakhir) |
| Periksa film 3D serius sebelum render penuh | `node tools/gate-3d.mjs films/nama-film`. Aturannya di `AGENTS.md`, bagian "Quality Gate 3D" (ukuran badan, pistol di tangan, narasi cocok dengan gambar, papan nama, tokoh gelap) |
| Hening total sesaat | `"silence": [[5.71, 6.03]]` di `script.json` |
| Buat dia bicara | `man.talk(t)`, atau satu bentuk mulut: `man.mouth('smile')` (pria berjas dan karakter unik) |
| Kamera mendekat | perkecil angka ketiga di `pos` |
| Kamera mengikuti karakter | samakan angka pertama `pos` dan `at` dengan `x` karakter pada detik itu |
| Pindah tempat | beri `set: 'desa'` dan `set: 'hutan'`, lalu `World3.show('hutan')` di `drawFrame` |
| Panjang video | `DURATION` di `film.js` **dan** `dur` di `script.json` |

Melihat semua nama yang tersedia:

```bash
node -e "const r=require('./registry.json');console.log(r.assets3d.map(a=>a.factory+'  '+a.title).join('\n'))"
```

```bash
node -e "const r=require('./registry.json');console.log(r.motions3d.map(m=>m.character+'  '+m.id+'  '+m.title).join('\n'))"
```

### Cahaya
Satu adegan, satu cahaya utama. Pilih satu nama dan panggil di awal `drawFrame`:

```js
World3.mood('fire-behind', { at: [0, 0, 0] });               // at = posisi kaki tokoh utama
```

![Delapan cahaya, sebelum dan sesudah](../assets/gallery-light.jpg)

| Nama | Suasana | Cocok untuk |
|---|---|---|
| `fire-behind` | api di belakang | ancaman, balas dendam, lari dari kebakaran |
| `gold-below` | emas menyala dari bawah | harta, godaan, rahasia, sihir |
| `window-rays` | sinar jendela | kenangan, doa, keputusan |
| `forest-rays` | sinar hutan | tersesat, kagum, pagi |
| `lamp-above` | lampu gantung | interogasi, rapat rahasia, kesepian |
| `sunset-back` | senja dari belakang | perpisahan, kemenangan, cinta |
| `moon-mist` | malam bulan berkabut | misteri, perburuan, jalan sendirian |
| `storm` | hujan badai | bahaya datang, pelarian, kabar buruk |
| `blast` | ledakan | perang, kecelakaan, puncak cerita |

| Ingin | Caranya |
|---|---|
| Cahaya berpindah saat ganti adegan | panggil nama lain: `World3.mood(t < 3 ? 'window-rays' : 'fire-behind', { at: [0, 0, 0] })` |
| Kobaran api di belakang tokoh | `World3.add(World3.fireWall(8, 3), { z: -5 })` |
| Bola api | `World3.add(World3.fireball(2.3, 4), { y: .9, z: -5 })`, angka 4 = detik meledak, lalu `World3.mood('blast', { at: [0, 0, 0], t0: 4 })` |
| Sinar masuk lewat jendela | `World3.solid(room)` supaya dinding menahan matahari |
| Cahaya ikut benda | `World3.heroAt(lantern.sockets.light)` atau `World3.heroAt([0, 1, .5])` di dalam `pre`, untuk suasana yang memakai lampu atau api |
| Lebih terang atau redup | `power: 1.3` atau `power: .7` |
| Tokoh besar seperti beruang | `s: 1.9` (tinggi tokoh dibagi 1,75) |
| Tepi menyala tidak muncul | ada rumah atau pohon besar yang menutup matahari di belakang tokoh; geser benda itu |
| Tanpa suasana | `World3.theme('day')` |

Contoh lengkap: [`examples/light/film.js`](../examples/light/film.js).

### Karakter memakai benda
Panggil di dalam `pre`, setelah karakter diberi gerakan:

```js
Motion.play(man, 'sit-chair', tt, Motion.seat(chair));       // duduk di kursi
Motion.play(man, 'lie-down', tt, Motion.lie(bed));           // berbaring di ranjang
Motion.hold(man, 'R', lantern);                              // pegang dengan tangan kanan
Motion.hold(man, 'both', letter);                            // pegang dengan dua tangan
World3.lampAt(0, candle.sockets.light, 2.3, tt);             // cahaya lilin
```

Contoh lengkap di dalam ruangan ada di [`examples/interior/film.js`](../examples/interior/film.js).

### Kerumunan dan kendaraan
Kerumunan cukup dipanggil sekali di `build()`, lalu bergerak sendiri:

```js
World3.add(crowd3d({ who: 'desa', n: 60, area: [-6, 6, -9, -2], act: ['cheer', 'clap'], face: [0, 0] }));
```

| Bagian | Isi |
|---|---|
| `who` | `desa`, `massa` (marah, bawa obor dan garpu), `pasukan` (bawa tombak), `jamaah` |
| `n`, `area` | jumlah orang, dan kotak tempat berdiri: kiri, kanan, belakang, depan |
| `act` | nama gerakan, boleh digabung: `'walk+angry'` = kaki berjalan, tangan marah |
| `keep` | tempat yang harus kosong, misalnya `[[0, 0, 2]]` = 2 meter di sekitar tokoh utama |
| `go` | mereka berjalan: `{ speed: 1.2, angle: 0 }`, angka 0 = ke arah kamera |

Kendaraan dipasang seperti benda lain, lalu digerakkan di dalam `pre`:

```js
Pack3.rollWheels(car, z);                                    // roda berputar sejauh z meter
Motion.driveCar(man, car, tt);                               // duduk dan memegang setir
Pack3.rideWaves(boat, tt, { swell: 1 });                     // perahu ikut ombak
Motion.rowBoat(man, boat, tt);                               // mendayung, tangan tetap di dayung
Motion.follow(boy, 'wave', tt, ship, 'bow');                 // melambai dari haluan kapal
```

Contoh lengkap: [`examples/crowd-vehicles/film.js`](../examples/crowd-vehicles/film.js).

### Kuda, koboi, dan pistol
Semua ada di satu nama: `West`. Contoh lengkapnya di [`examples/anak-koboi/film.js`](../examples/anak-koboi/film.js).

```js
const { horse3d, horsePose, ride, revolver3d, aimGun, flash3d, shotAt, bottles3d, farmhouse } = West;
const kuda = horse3d({ coat: ['#7A4A34', '#43282A'] }), ketua = toon3d('koboi-ketua');              // warna: [terang, bayangan]
// di dalam pre: kuda dulu, baru penunggangnya, dengan pengaturan yang sama
horsePose(kuda, t, { z: 7 * t, gait: 'gallop' });  ride(ketua, kuda, t, { gait: 'gallop' });        // gallop, trot, walk, stand
```

| Mau apa | Pakai |
|---|---|
| tokoh | `toon3d('koboi-ketua')`, `koboi-rompi`, `koboi-kumis`, `koboi-janggut`, `koboi-muda`, `jagoan-muda`, `bocah-tani`, `kakek-tani`, `ayah-tani`, `juru-pidato`, `serdadu-biru`, `serdadu-jangkung` |
| warga kota | `crowd3d({ who: 'koboi' })` |
| topi untuk karakter mana pun | `hat: { kind: 'round', brim: .12, color: ['#7A5236', '#432C25'] }` |
| syal, jas, sabuk, sarung pistol, tali celana | `extra: [['kerchief', { color }], ['belt', {}], ['holster', {}]]` |
| ekspresi | `anak.faceState('crying', t)`, atau `angry`, `talking`, `laughing`, `neutral`. Panggil setelah gerakannya |
| badan proporsional untuk karakter lain | `toon3d(natural(TOONS['id'], { build: 'dewasa' }))`. Pilihan `build`: `dewasa`, `jangkung`, `kekar`, `gemuk`, `perempuan`, `remaja`, `anak` |
| pistol di tangan atau di sarung | `holdGun(orang, pistol, [0, 0, 1])`, `inHolster(orang, pistol)` |
| pistol pindah tangan | `handOver(pistol, pemberi, penerima, t, 9.4, 9.6, { a: { by: 'frame', turn: [0, Math.PI, 0] } })` |
| orang roboh | `Motion.play(orang, 'fallen-asymmetric', t - detikKena, tempat)` |
| tulisan di papan nama | `falseFront({ text: 'HOTEL' })`, `fortGate({ text: 'BENTENG' })` |
| tempat | `farmhouse()`, `barn()`, `railFence()`, `falseFront()`, `church()`, `fortGate()` |

![Koboi](../assets/gallery-koboi.jpg)

### Cerita tegang, gaya tinta tebal
Untuk cerita di garasi, mobil malam hari, kantor polisi, ruang tamu, dan penjara. Badannya 3D, tapi warnanya datar dan garisnya tebal seperti gambar tangan. Contoh lengkap: [`examples/noir-check/film.js`](../examples/noir-check/film.js). Contoh satu babak cerita 21 detik dengan satu gerakan kamera tanpa potongan: [`examples/jebakan-garasi/film.js`](../examples/jebakan-garasi/film.js) (masih versi uji).

```js
const P = Places3.build('garage-interior', { set: 'garasi' });                                      // di build(): ruangan, perabot, lampu, dan cahayanya sekaligus
P.light(t);                                                                                         // di drawFrame, sebelum World3.frame
return P.cam('wide');                                                                               // sudut kamera siap pakai, daftar namanya: P.cams
```

| Mau apa | Pakai |
|---|---|
| tokoh | `toon3d('korban-jaket-kuning')`, `pria-bertopeng`, `pria-penjara`, `korban-kacamata`, `sahabat-tracksuit`, `polisi-kekar`, `polisi-jangkung` |
| tempat | `garage-interior`, `garage-exterior`, `car-interior`, `police-office`, `living-room-tv`, `prison-cell` |
| ekspresi | `orang.faceState('shock', t)`, atau `fear`, `worried`, `suspicious`, `happy`, `pain`, `cold`, `flat`, `zapped`, `crying`, `angry`, `talking` |
| topeng, lakban, rambut berdiri | `pelaku.mask(true)`, `korban.tape(true)`, `korban.hairUp(1, t)` |
| benda di tangan | `Noir.hold.pistol(orang, pistol, t, tempat)`, atau `pistolTwo`, `baton`, `phone`, `phoneEar`, `photo`, `mask` |
| dua orang bersentuhan | `Noir.dragged(korban, pelaku, t, tempat)` (diseret), `Noir.wrestle(a, b, pistol, t, tengah, { win: 1.4 })` (berebut), `Noir.touch(...)` (tangan di bahu) |
| tangan kiri atau kanan | tambahkan `{ n: 'L' }` atau `{ n: 'R' }` pada `Noir.hold...`; letak jempol dan jari ikut dicerminkan sendiri |
| memegang benda lain | `orang.grasp('R', 'stick', benda)`; cara pegang: `pistol`, `support`, `phone`, `ear`, `photo`, `stick`, `over` |
| bentuk tangan kosong | `orang.hand('L', 'open')`, atau `relaxed`, `ground`, `fist`, `point`, `pinch`, `cup`; dua bentuk bisa dicampur: `hand('L', 'open', 'fist', 0.4)` |
| membentangkan plastik | `const plastik = Props3.sheetEdge3d()`, lalu `plastik.hang(orang)` setelah gerakan `spread-sheet` |
| TV tabung di sel penjara | `Props3.screenOn(P.part.tv, Screens.series())`, kelihatan dari sudut `bars` dan `side` |
| masuk mobil | `Noir.enterCar(orang, mobil, t)`, mobilnya dibuat dengan `{ doorway: true }` |
| isi layar TV dan HP | `Props3.screenOn(tv, Screens.news({ title, line }))`, atau `Screens.series()`, `call`, `message`, `photo` |
| pintu gulung garasi | `P.part.shutter.lift(0.5)`: 0 tertutup, 1 terbuka |

### Efek
Efek dipasang seperti benda lain dan bergerak sendiri. `start` = detik ke berapa di dalam film.

```js
World3.add(Pack3.createVfxWeatherParticles({ kind: 'rain', wind: 2.4 }));                       // rain, snow, embers
World3.add(Pack3.createVfxLightningBolt({ start: 3.7 }), { x: -4, z: -9 });                     // petir + kilat di seluruh gambar
World3.add(Pack3.createVfxFireLoop({ width: 2.3, height: 2.7 }), { z: -5 });                    // api
World3.add(Pack3.createVfxSmokeDust({ size: 'large' }), { y: 2, z: -5 });                       // asap, atau kind: 'dust'
World3.add(Pack3.createVfxImpactComic({ start: 5, word: 'BRAK!' }), { y: 1.3 });                // bintang benturan
World3.add(Pack3.createVfxLightRays({ kind: 'cone' }));                                         // slant, cone, halo
World3.add(Pack3.createUiStoryCallout({ text: 'Terima kasih!', to: [.1, .8] }), { y: 1.6 });    // speech, thought, shout, arrow
```

![Efek](../assets/gallery-vfx.jpg)

Cara menempelkan balon ke mulut tokoh ada di [`examples/vfx/film.js`](../examples/vfx/film.js).

## Teks, suara, dan musik

**Teks di layar** ada di `build/captions.json` dalam folder filmmu. `s` = detik mulai, `e` = detik selesai. Tulis 1 sampai 3 kata per potong.

```json
[
 { "text": "Setiap sore,", "s": 0.3, "e": 1.1 },
 { "text": "dia pulang", "s": 1.1, "e": 1.8 },
 { "text": "ke desa.", "s": 1.8, "e": 2.6 },
 { "text": "Hari ini,", "s": 3.1, "e": 3.8 },
 { "text": "ada yang", "s": 3.8, "e": 4.5 },
 { "text": "menunggu.", "s": 4.5, "e": 5.5 }
]
```

**Musik dan efek** diatur di `script.json`:

| Bagian | Isi |
|---|---|
| `chords` | nada panjang di latar: `t` mulai, `n` nada MIDI, `l` lama |
| `pattern` | nada berulang: `pluck`, `tick`, `shaker` |
| `sfx` | efek: `whoosh, thump, paper, chime, slap, crowd, paws, meow, purr, boom, roar, waves, wheels, march, engine, rain, thunder, fire, wind`; untuk cerita tegang: `zap` (setrum), `rip` (lakban ditarik), `clack` (logam), `slam` (pintu berat), `heart` (detak jantung), `breath` (napas takut), `riser` (nada naik sebelum kejutan) |
| `cut` | bagian yang musiknya dimatikan, misalnya sebelum kejutan |

**Suara narator** boleh ada, boleh tidak:

1. Rekam suaramu, lalu ubah ke format yang dibutuhkan:

   ```bash
   ffmpeg -i rekaman.m4a -ar 48000 -ac 1 -c:a pcm_s16le films/video-saya/build/voice.wav
   ```

2. Tulis potongan teksnya di `chunks` dalam `script.json`, dengan kata yang sama seperti rekaman.
3. Cocokkan waktu teks dengan suara. Perintah ini **menimpa** `captions.json`, dan pertama kali akan mengunduh model pengenal suara:

   ```bash
   .venv/bin/python engine/captions.py films/video-saya small id
   ```

4. Ulangi langkah 3 dan 4 di [Video pertama](../README.md#video-pertama).

## Masalah yang sering muncul

| Masalah | Penyebab dan solusi |
|---|---|
| `Cannot find module 'playwright'` atau `three.js` tidak ada | `./setup.sh` belum selesai, jalankan lagi |
| `uv: command not found` | pasang [uv](https://docs.astral.sh/uv/), lalu `./setup.sh` lagi |
| Chrome tidak ditemukan | pasang Google Chrome versi biasa |
| `PAGE ERROR ... is not defined` | ada nama yang salah tulis di `film.js` |
| `PAGE ERROR ... has already been declared` | nama itu sudah dipakai mesin, lihat daftarnya di [`AGENTS.md`](../AGENTS.md) |
| `Pack3.create... is not a function` | nama aset salah, cek dengan perintah di [Mengubah isi video](#mengubah-isi-video) |
| Orang di kerumunan menutupi tokoh utama | tambah `keep` di `crowd3d`, lihat [Kerumunan dan kendaraan](#kerumunan-dan-kendaraan) |
| Benda tidak terlihat | ada di luar gambar kamera, atau masuk `set` lain |
| Karakter diam | `acting.pose(tt)` atau `Motion.play` belum dipanggil di `pre` |
| Teks tidak muncul | `build/captions.json` belum ada, atau `caption(...)` belum dipanggil |
| `mix.wav` tidak ada saat menggabungkan | jalankan `audio.py` dulu |
| Render terlalu berat | pakai `video 1` |
