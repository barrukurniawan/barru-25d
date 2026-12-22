# barru-25d

Buat video cerita vertikal (1080x1920, 24 fps) bergaya komik tinta 2.5D. Semua gambar dibuat dari kode: tanpa AI pembuat gambar atau video, tanpa API berbayar.

Bisa dipakai lewat **Claude Code** sebagai skill, lewat **model AI lain** yang bisa membaca file dan menjalankan perintah, atau **sendiri** tanpa AI.

![Lima ruangan dengan pria dan beruang](assets/gallery-interior.jpg)

> **For AI agents:** read [`AGENTS.md`](AGENTS.md) first. It has the workflow, the rules and the error table in English.

## Daftar isi
1. [Yang kamu dapat](#1-yang-kamu-dapat)
2. [Pasang](#2-pasang)
3. [Pakai dengan AI](#3-pakai-dengan-ai)
4. [Tutorial: video pertama](#4-tutorial-video-pertama)
5. [Mengubah isi video](#5-mengubah-isi-video)
6. [Teks, suara, dan musik](#6-teks-suara-dan-musik)
7. [Masalah yang sering muncul](#7-masalah-yang-sering-muncul)
8. [Batas kemampuan](#8-batas-kemampuan)
9. [Contoh video](#9-contoh-video)
10. [Galeri aset](#10-galeri-aset)
11. [Isi folder](#11-isi-folder)

## 1. Yang kamu dapat

| Bahan | Isi | Daftar lengkap |
|---|---|---|
| Tempat dan benda 3D | 55 aset: alam, bangunan, ruangan, perabot, benda cerita, kendaraan, efek (api, hujan, petir, balon kata) | [`SKILL.md`](SKILL.md), `registry.json` |
| Karakter 3D | 10 orang (pria, wanita, anak) dan seekor beruang | [`references/3d-engine.md`](references/3d-engine.md) |
| Kerumunan 3D | warga desa, massa marah, pasukan, jamaah; semuanya bergerak | [Kerumunan dan kendaraan](#kerumunan-dan-kendaraan) |
| Gerakan | 132 gerakan siap panggil: jalan, duduk, berdoa, berkelahi, menari, menyetir | [`references/motions.md`](references/motions.md) |
| Gambar 2D | 74 aset: tubuh, kepala, hewan, properti | [`references/body-templates.md`](references/body-templates.md) |
| Cahaya | 9 suasana sinematik: api, emas, jendela, hutan, lampu, senja, bulan, badai, ledakan | [Cahaya](#cahaya) |
| Waktu | `day`, `sunset`, `night`, `dramaticDark`, diganti dengan satu kata | [`SKILL.md`](SKILL.md) |
| Suara | musik dan efek suara dibuat dari kode | [Bagian 6](#6-teks-suara-dan-musik) |

## 2. Pasang

**Yang dibutuhkan:** [Git](https://git-scm.com), [Node.js](https://nodejs.org), [Google Chrome](https://www.google.com/chrome/), [ffmpeg](https://ffmpeg.org), dan [uv](https://docs.astral.sh/uv/) (untuk Python).

Di Mac dengan [Homebrew](https://brew.sh), yang belum ada bisa dipasang begini:

```bash
brew install git node ffmpeg uv
```

Lalu pilih salah satu.

**A. Untuk Claude Code** (jadi skill otomatis):

```bash
git clone https://github.com/barrukurniawan/barru-25d.git ~/.claude/skills/barru-25d
cd ~/.claude/skills/barru-25d
./setup.sh
```

`setup.sh` juga memasang skill kedua, **barru-cinematic**, untuk mengatur kamera dan adegan.

**B. Untuk AI lain atau dipakai sendiri** (folder bebas):

```bash
git clone https://github.com/barrukurniawan/barru-25d.git
cd barru-25d
./setup.sh
```

Pemasangan berhasil kalau baris terakhir bertuliskan `ready`.

Sudah diuji di macOS saja. Linux belum diuji. Di Windows, coba lewat WSL, karena `setup.sh` dan `mux.sh` butuh shell Unix. Font teksnya Futura, bawaan Mac; di sistem lain hurufnya bisa berbeda.

## 3. Pakai dengan AI

### Claude Code
Langsung minta:

> buat video style barru tentang tukang pos yang menerima surat pertamanya

### Model AI lain
Syaratnya, aplikasi AI itu harus bisa **membaca dan menulis file** serta **menjalankan perintah** di komputermu. Chat biasa di browser hanya bisa menuliskan `film.js`; perintahnya kamu jalankan sendiri.

Sebaiknya pilih model yang juga **bisa melihat gambar**, supaya ia bisa memeriksa hasilnya sendiri. Kalau tidak bisa, kamu yang melihat gambarnya dan memberi tahu apa yang salah.

Buka folder `barru-25d` di aplikasi itu, lalu tempel:

```text
Baca AGENTS.md sampai selesai, lalu examples/starter/film.js, lalu SKILL.md.
Ikuti aturannya. Pakai hanya aset dan gerakan yang ada di registry.json.

Buat video 15 detik tentang: [TULIS CERITAMU]
Suasana: [siang / senja / malam / gelap dramatis]

Urutan kerja:
1. Tulis cerita dan daftar adegan, lalu tunggu persetujuan saya.
2. Salin examples/starter ke films/[NAMA], lalu ubah film.js dan script.json.
3. Render gambar diam dulu, lihat hasilnya, dan perbaiki.
4. Setelah bagus, baru render video, buat suara, dan gabungkan.
5. Laporkan dengan jujur apa yang belum bagus atau belum dicek.
```

Kalau AI-nya hanya bisa chat, tempel isi `AGENTS.md`, `examples/starter/film.js`, dan bagian `SKILL.md` yang diperlukan ke dalam obrolan.

Hasilnya bergantung pada kemampuan model. Minta satu adegan pendek dulu sebelum video panjang.

## 4. Tutorial: video pertama

Semua perintah dijalankan dari dalam folder `barru-25d`.

**Langkah 1. Salin film pemula.** Folder `films/` tidak ikut ter-push ke GitHub, jadi aman untuk karyamu.

```bash
mkdir -p films
cp -R examples/starter films/video-saya
```

**Langkah 2. Lihat gambar diamnya.** Angka di belakang adalah detik yang ingin dilihat.

```bash
node engine/render.mjs films/video-saya stills 0.5,2,3.5,5
```

Buka `films/video-saya/build/stills/sheet.jpg`. Hasilnya seperti ini:

![Hasil film pemula](assets/tutorial-starter.jpg)

**Langkah 3. Ubah `films/video-saya/film.js`**, lalu ulangi langkah 2 sampai gambarnya pas. Selalu perbaiki lewat gambar diam dulu, karena jauh lebih cepat daripada merender video.

**Langkah 4. Render videonya.** Angka `3` berarti tiga bagian dikerjakan bersamaan. Kalau komputer terasa berat, pakai `1`.

```bash
node engine/render.mjs films/video-saya video 3
```

**Langkah 5. Buat musik dan efek suara.**

```bash
.venv/bin/python engine/audio.py films/video-saya
```

**Langkah 6. Gabungkan gambar dan suara.**

```bash
./engine/mux.sh films/video-saya films/video-saya/out.mp4
```

Videomu ada di `films/video-saya/out.mp4`.

### Isi `film.js` pemula
Setiap film punya empat bagian: bangun tempat, atur gerakan, atur kamera, gambar.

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

Satu aturan penting: gambar hanya boleh bergantung pada `t` (detik). Frame dirender tidak berurutan, jadi `Math.random()` atau hitungan dari frame sebelumnya akan membuat video berkedip.

## 5. Mengubah isi video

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

![Delapan cahaya, sebelum dan sesudah](assets/gallery-light.jpg)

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

Contoh lengkap: [`examples/light/film.js`](examples/light/film.js).

### Karakter memakai benda
Panggil di dalam `pre`, setelah karakter diberi gerakan:

```js
Motion.play(man, 'sit-chair', tt, Motion.seat(chair));       // duduk di kursi
Motion.play(man, 'lie-down', tt, Motion.lie(bed));           // berbaring di ranjang
Motion.hold(man, 'R', lantern);                              // pegang dengan tangan kanan
Motion.hold(man, 'both', letter);                            // pegang dengan dua tangan
World3.lampAt(0, candle.sockets.light, 2.3, tt);             // cahaya lilin
```

Contoh lengkap di dalam ruangan ada di [`examples/interior/film.js`](examples/interior/film.js).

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

Contoh lengkap: [`examples/crowd-vehicles/film.js`](examples/crowd-vehicles/film.js).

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

![Efek](assets/gallery-vfx.jpg)

Cara menempelkan balon ke mulut tokoh ada di [`examples/vfx/film.js`](examples/vfx/film.js).

## 6. Teks, suara, dan musik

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
| `sfx` | efek: `whoosh, thump, paper, chime, slap, crowd, paws, meow, purr, boom, roar, waves, wheels, march, engine, rain, thunder, fire, wind` |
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

4. Ulangi langkah 4 sampai 6 dari tutorial.

## 7. Masalah yang sering muncul

| Masalah | Penyebab dan solusi |
|---|---|
| `Cannot find module 'playwright'` atau `three.js` tidak ada | `./setup.sh` belum selesai, jalankan lagi |
| `uv: command not found` | pasang [uv](https://docs.astral.sh/uv/), lalu `./setup.sh` lagi |
| Chrome tidak ditemukan | pasang Google Chrome versi biasa |
| `PAGE ERROR ... is not defined` | ada nama yang salah tulis di `film.js` |
| `PAGE ERROR ... has already been declared` | nama itu sudah dipakai mesin, lihat daftarnya di [`AGENTS.md`](AGENTS.md) |
| `Pack3.create... is not a function` | nama aset salah, cek dengan perintah di bagian 5 |
| Orang di kerumunan menutupi tokoh utama | tambah `keep` di `crowd3d`, lihat [Kerumunan dan kendaraan](#kerumunan-dan-kendaraan) |
| Benda tidak terlihat | ada di luar gambar kamera, atau masuk `set` lain |
| Karakter diam | `acting.pose(tt)` atau `Motion.play` belum dipanggil di `pre` |
| Teks tidak muncul | `build/captions.json` belum ada, atau `caption(...)` belum dipanggil |
| `mix.wav` tidak ada saat menggabungkan | jalankan `audio.py` dulu |
| Render terlalu berat | pakai `video 1` |

## 8. Batas kemampuan
- Karakter 3D: satu pria telanjang dada, tiga pria berjas, enam karakter unik (dua di antaranya perempuan, satu anak), dan satu beruang. Gambar 2D punya lebih banyak tubuh.
- Semua 111 gerakan pria jalan di karakter unik, tetapi badan yang sangat pendek atau sangat bulat perlu dicek dulu dengan `stills`, terutama saat memegang benda atau duduk di lantai.
- Mulut dan alis bergerak pada pria berjas dan karakter unik, tidak pada pria telanjang dada dan orang di kerumunan. Gerak bibirnya mengikuti waktu, belum mengikuti kata di suara.
- Cahaya hanya punya satu sumber utama per adegan, ditambah 4 lampu kecil tanpa bayangan.
- Kain dan rambut kaku. Tulisan di surat dan buku hanya coretan.
- Ukuran keluaran 1080x1920. Layar lebar belum jadi pilihan resmi.
- Gayanya mirip Zelva Studio, tetapi tidak sama persis.

Kelima batch aset di [`BATCH_PLAN.md`](BATCH_PLAN.md) sudah selesai. File itu juga menjelaskan cara menambah aset baru.

## 9. Contoh video

| Video | Isi | Lama |
|---|---|---|
| [vfx](examples/vfx/proof.mp4) | hujan, petir menyambar rumah, kebakaran, pintu didobrak, sinar pagi, salju | 16,8 dtk |
| [crowd-vehicles](examples/crowd-vehicles/proof.mp4) | gerobak di jalan ramai, perahu, kapal layar, pasukan, massa marah, mobil malam | 17,4 dtk |
| [toons-3d](examples/toons-3d/proof.mp4) | enam karakter unik: pandai besi, petani, koki, bocah, nona, ibu berkerudung | 21 dtk |
| [gents-3d](examples/gents-3d/proof.mp4) | tiga pria berjas: menyapa, bicara, berjalan, tertawa | 16 dtk |
| [light](examples/light/proof.mp4) | delapan cahaya, adegan yang sama sebelum dan sesudah | 15,2 dtk |
| [interior](examples/interior/proof.mp4) | lima ruangan: surat, peta, singgasana, peti harta, ranjang | 13,5 dtk |
| [motions](examples/motions/proof.mp4) | gerakan siap pakai dalam lima adegan | 14 dtk |
| [buildings](examples/buildings/proof.mp4) | desa, jembatan, kemah malam, kastel, kota | 12,5 dtk |
| [environment](examples/environment/proof.mp4) | empat alam, empat waktu | 10 dtk |
| [grizzly-attack-3d](examples/grizzly-attack-3d/proof.mp4) | serangan beruang, kamera mengelilingi karakter (ada darah gambar) | 8,2 dtk |
| [grizzly-attack](examples/grizzly-attack/proof.mp4) | serangan beruang versi gambar 2D (ada darah gambar) | 8,2 dtk |
| [kucing-pasar](examples/kucing-pasar/proof.mp4) | kucing dikejar orang sepasar, dengan narasi | 9,8 dtk |
| [surat-terakhir](examples/surat-terakhir/proof.mp4) | tukang pos dan surat pertamanya, dengan narasi | 8,6 dtk |

Kode tiap video ada di `film.js` dalam folder yang sama. Salin yang paling mirip dengan idemu.

## 10. Galeri aset

**Kerumunan dan kendaraan**
![Kerumunan dan kendaraan](assets/gallery-crowd-vehicles.jpg)

**Isi ruangan**
![Isi ruangan](assets/gallery-interior-assets.jpg)

**Bangunan**
![Bangunan](assets/gallery-buildings-assets.jpg)

**Alam**
![Alam](assets/gallery-environment-assets.jpg)

<details>
<summary><b>Gerakan pria dan beruang</b></summary>

![Gerakan pria](assets/gallery-motions.jpg)
![Gerakan beruang](assets/gallery-motions-bear.jpg)
</details>

<details>
<summary><b>Tubuh dan properti 2D</b></summary>

![Tubuh](assets/gallery.png)
![Tampak samping](assets/gallery-side.png)
![Paket frontier](assets/gallery-frontier.png)
![Properti frontier](assets/gallery-frontier-props.png)
</details>

<details>
<summary><b>Contoh adegan</b></summary>

![Bangunan dengan karakter](assets/gallery-buildings.jpg)
![Empat tempat, empat waktu](assets/gallery-environment.jpg)
</details>

## 11. Isi folder

```text
AGENTS.md             petunjuk untuk semua model AI
SKILL.md              aturan lengkap dan tabel aset
cinematic/SKILL.md    aturan kamera dan adegan (hanya panduan, tanpa kode)
registry.json         daftar semua aset dan gerakan
style-rules.json      aturan garis, bayangan, dan warna
BATCH_PLAN.md         rencana dan cara menambah aset
references/           panduan rinci: gerakan, karakter 3D, tubuh 2D, gaya
examples/             contoh film; mulai dari examples/starter
films/                tempat videomu (kamu buat sendiri, tidak ikut ter-push)
engine/               mesin gambar, render, suara, penggabungan
src/                  aset 3D (TypeScript, tidak perlu di-build); dipakai semua film 3D, jangan dihapus
assets/               gambar 2D (SVG) dan galeri; bukan salinan src/assets
tools/                pembuat, pemeriksa, dan pembanding aset
```

Kalau menambah atau mengubah aset, jalankan ini. Perintah terakhir harus mencetak `ok` empat kali.

```bash
npm run typecheck
npm run assets
npm run motions
npm run check
```

Supaya perubahan tidak merusak film yang sudah bagus, bandingkan dengan versi bertag terakhir:

```bash
npm run compare
```

Perintah itu menggambar detik yang sama dengan versi lama dan versi sekarang, lalu membandingkan setiap piksel. Kalau ada yang berubah, gambar lama, sekarang, dan selisihnya disimpan berdampingan. Tag adalah versi yang hasilnya sudah disetujui; daftarnya muncul dengan `git tag -n`.
