<div align="center">

# barru-25d

**Mesin video cerita vertikal bergaya komik tinta 2.5D, seluruhnya digambar dari kode.**

Tanpa AI pembuat gambar atau video. Tanpa API berbayar. Dirender di komputermu sendiri.

![Format](https://img.shields.io/badge/format-1080x1920_24fps-1f6feb)
![Node.js](https://img.shields.io/badge/Node.js-three.js-3c873a)
![Diuji di](https://img.shields.io/badge/diuji_di-macOS-555555)
![Claude Code](https://img.shields.io/badge/Claude_Code-skill-c96442)

[Contoh video](#contoh-video) · [Gaya thriller](#gaya-thriller) · [Pasang](#pasang) · [Pakai dengan AI](#pakai-dengan-ai) · [Video pertama](#video-pertama) · [Panduan lengkap](docs/panduan.md)

<img src="assets/previews/banner.webp" width="100%" alt="Cuplikan enam video yang dibuat dengan barru-25d">

</div>

> **For AI agents:** read [`AGENTS.md`](AGENTS.md) first. It has the workflow, the rules and the error table in English.

## Contoh video

Semua video di bawah dibuat dengan mesin ini. **Klik gambarnya untuk menonton versi penuh dengan suara**, atau buka kodenya untuk disalin.

<table>
<tr>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/anak-koboi/proof.mp4"><img src="assets/previews/anak-koboi.webp" width="200" alt="Cuplikan video Anak Koboi"></a><br><b>Anak Koboi</b><br><sub>cerita 14 adegan dengan narasi<br>32 dtk · <a href="examples/anak-koboi/film.js">kode</a></sub></td>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/kucing-pasar/proof.mp4"><img src="assets/previews/kucing-pasar.webp" width="200" alt="Cuplikan video Kucing Pasar"></a><br><b>Kucing Pasar</b><br><sub>kejar-kejaran dengan narasi<br>10 dtk · <a href="examples/kucing-pasar/film.js">kode</a></sub></td>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/surat-terakhir/proof.mp4"><img src="assets/previews/surat-terakhir.webp" width="200" alt="Cuplikan video Surat Terakhir"></a><br><b>Surat Terakhir</b><br><sub>drama satu ruangan dengan narasi<br>9 dtk · <a href="examples/surat-terakhir/film.js">kode</a></sub></td>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/vfx/proof.mp4"><img src="assets/previews/vfx.webp" width="200" alt="Cuplikan video Efek"></a><br><b>Efek</b><br><sub>hujan, petir, api, salju, balon kata<br>17 dtk · <a href="examples/vfx/film.js">kode</a></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/crowd-vehicles/proof.mp4"><img src="assets/previews/crowd-vehicles.webp" width="200" alt="Cuplikan video Kerumunan dan Kendaraan"></a><br><b>Kerumunan dan Kendaraan</b><br><sub>pasukan, massa, kapal, mobil<br>17 dtk · <a href="examples/crowd-vehicles/film.js">kode</a></sub></td>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/toons-3d/proof.mp4"><img src="assets/previews/toons-3d.webp" width="200" alt="Cuplikan video Karakter Unik"></a><br><b>Karakter Unik</b><br><sub>enam bentuk badan berbeda<br>21 dtk · <a href="examples/toons-3d/film.js">kode</a></sub></td>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/gents-3d/proof.mp4"><img src="assets/previews/gents-3d.webp" width="200" alt="Cuplikan video Pria Berjas"></a><br><b>Pria Berjas</b><br><sub>menyapa, bicara, tertawa<br>16 dtk · <a href="examples/gents-3d/film.js">kode</a></sub></td>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/light/proof.mp4"><img src="assets/previews/light.webp" width="200" alt="Cuplikan video Cahaya"></a><br><b>Cahaya</b><br><sub>sebelum dan sesudah<br>15 dtk · <a href="examples/light/film.js">kode</a></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/interior/proof.mp4"><img src="assets/previews/interior.webp" width="200" alt="Cuplikan video Ruangan"></a><br><b>Ruangan</b><br><sub>surat, peta, singgasana, harta<br>14 dtk · <a href="examples/interior/film.js">kode</a></sub></td>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/motions/proof.mp4"><img src="assets/previews/motions.webp" width="200" alt="Cuplikan video Gerakan"></a><br><b>Gerakan</b><br><sub>jalan, lari, lompat, menari<br>14 dtk · <a href="examples/motions/film.js">kode</a></sub></td>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/buildings/proof.mp4"><img src="assets/previews/buildings.webp" width="200" alt="Cuplikan video Bangunan"></a><br><b>Bangunan</b><br><sub>desa, jembatan, kastel, kota<br>13 dtk · <a href="examples/buildings/film.js">kode</a></sub></td>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/environment/proof.mp4"><img src="assets/previews/environment.webp" width="200" alt="Cuplikan video Alam"></a><br><b>Alam</b><br><sub>empat tempat, empat waktu<br>10 dtk · <a href="examples/environment/film.js">kode</a></sub></td>
</tr>
</table>

<details>
<summary><b>Dua video lagi: serangan beruang</b> (video penuhnya menampilkan luka dan darah bergaya kartun)</summary>
<br>

<table>
<tr>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/grizzly-attack-3d/proof.mp4"><img src="assets/previews/grizzly-attack-3d.webp" width="200" alt="Cuplikan video Serangan Beruang 3D"></a><br><b>Serangan Beruang 3D</b><br><sub>kamera mengelilingi tokoh<br>8 dtk · <a href="examples/grizzly-attack-3d/film.js">kode</a></sub></td>
<td align="center" valign="top" width="25%"><a href="https://cdn.jsdelivr.net/gh/barrukurniawan/barru-25d@main/examples/grizzly-attack/proof.mp4"><img src="assets/previews/grizzly-attack.webp" width="200" alt="Cuplikan video Serangan Beruang 2D"></a><br><b>Serangan Beruang 2D</b><br><sub>versi gambar berlapis<br>8 dtk · <a href="examples/grizzly-attack/film.js">kode</a></sub></td>
</tr>
</table>

</details>

## Gaya thriller

Gaya terbaru, untuk cerita tegang di garasi, mobil malam hari, kantor polisi, atau penjara. Tokohnya model 3D, jadi kamera bebas bergerak, tetapi hasilnya terbaca seperti gambar tangan: **garis luar hitam tebal, warna datar, lipatan kain sedikit dan panjang, satu bayangan tegas**, serta satu lampu hangat di ruangan biru.

![Enam adegan bergaya thriller](assets/gallery-thriller.jpg)

| Bagian | Isi |
|---|---|
| **Tokoh** | 7 orang dengan siluet berbeda, 14 ekspresi, ditambah topeng, lakban, dan rambut yang berdiri saat tersetrum |
| **Tempat** | garasi dalam dan luar, mobil, kantor polisi, ruang TV, sel penjara, masing-masing lengkap dengan lampu dan sudut kameranya |
| **Tangan** | jari beruas dan berkuku yang menutup sampai menyentuh bendanya: pistol, tongkat setrum, HP lipat, topeng |
| **Kontak berdua** | berebut pistol, menyeret, memukul, menepuk bahu, masuk mobil |
| **Layar** | berita TV, serial, panggilan, dan pesan yang bergerak |

```js
const P = Places3.build('garage-interior', { set: 'garasi' }), pelaku = toon3d('pria-bertopeng'), pistol = Props3.toyPistol3d({ look: 'steel', s: 1.32 });
World3.add(pelaku); World3.add(pistol);                                       // di build()
pelaku.mask(true); Noir.hold.pistol(pelaku, pistol, t, { x: 0, z: 0 });       // di drawFrame: lengan, jari, dan pistol diatur sekaligus
```

Mulai dari [`examples/noir-check/film.js`](examples/noir-check/film.js) dan [panduan gaya thriller](docs/panduan.md#cerita-tegang-gaya-tinta-tebal). Jangan campur tokohnya dengan tokoh komik atau koboi dalam satu film.

<details>
<summary><b>Lihat ketujuh tokoh dan cara mereka memegang benda</b></summary>

![Tujuh tokoh thriller](assets/gallery-thriller-cast.jpg)
![Pistol, HP lipat, dan topeng di tangan](assets/gallery-thriller-hands.jpg)
</details>

## Yang tersedia

| Bahan | Isi | Rujukan |
|---|---|---|
| **Tempat dan benda 3D** | 82 aset: alam, bangunan, ruangan, perabot, kendaraan, efek | [`SKILL.md`](SKILL.md) |
| **Karakter 3D** | 29 orang siap pakai (7 di antaranya [gaya thriller](#gaya-thriller)), seekor beruang, dan kuda yang bisa ditunggangi | [`references/3d-engine.md`](references/3d-engine.md) |
| **Karakter 2D** | 12 warga pasar dan keluarga kucing, bisa lari, berdiri, marah, dan berteriak | [`SKILL.md`](SKILL.md#people-and-cats-drawn-in-2d) |
| **Kerumunan** | warga desa, massa, pasukan, jamaah, warga kota koboi | [Panduan](docs/panduan.md#kerumunan-dan-kendaraan) |
| **Gerakan** | 146 gerakan: jalan, duduk, berdoa, berkelahi, menari, menyetir | [`references/motions.md`](references/motions.md) |
| **Cahaya** | 15 suasana sinematik: api, emas, jendela, hutan, lampu, senja, bulan, badai, ledakan, garasi, jalan malam, mobil, kantor polisi, ruang TV, penjara | [Panduan](docs/panduan.md#cahaya) |
| **Gambar 2D** | 74 aset: tubuh, kepala, hewan, properti | [`references/body-templates.md`](references/body-templates.md) |
| **Suara** | musik dan efek suara dari kode, teks yang mengikuti narasi | [Panduan](docs/panduan.md#teks-suara-dan-musik) |

Daftar semua nama ada di [`registry.json`](registry.json), dan gambarnya di [Galeri aset](#galeri-aset).

## Pasang

**Kebutuhan:** [Git](https://git-scm.com), [Node.js](https://nodejs.org), [Google Chrome](https://www.google.com/chrome/), [ffmpeg](https://ffmpeg.org), dan [uv](https://docs.astral.sh/uv/). Di Mac dengan [Homebrew](https://brew.sh):

```bash
brew install git node ffmpeg uv
```

**Sebagai skill Claude Code:**

```bash
git clone https://github.com/barrukurniawan/barru-25d.git ~/.claude/skills/barru-25d
cd ~/.claude/skills/barru-25d
./setup.sh
```

**Untuk AI lain atau dipakai sendiri**, di folder mana pun:

```bash
git clone https://github.com/barrukurniawan/barru-25d.git
cd barru-25d
./setup.sh
```

Pemasangan berhasil kalau baris terakhir bertuliskan `ready`. `setup.sh` juga memasang skill kedua untuk Claude Code, **barru-cinematic**, yang mengatur kamera dan adegan.

> Baru diuji di macOS. Linux belum diuji. Di Windows, coba lewat WSL karena skripnya butuh shell Unix. Teks memakai font Futura bawaan Mac, jadi hurufnya bisa berbeda di sistem lain.

## Pakai dengan AI

**Claude Code.** Langsung minta:

> buat video style barru tentang tukang pos yang menerima surat pertamanya

**Model AI lain.** Aplikasinya harus bisa membaca dan menulis file serta menjalankan perintah. Sebaiknya pilih model yang juga bisa melihat gambar, supaya ia bisa memeriksa hasilnya sendiri. Buka folder `barru-25d` di aplikasi itu, lalu tempel:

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

Kalau AI-nya hanya bisa chat, tempel isi `AGENTS.md`, `examples/starter/film.js`, dan bagian `SKILL.md` yang diperlukan, lalu jalankan perintahnya sendiri. Mutu hasil bergantung pada modelnya, jadi mulai dari satu adegan pendek.

## Video pertama

Jalankan semua perintah dari folder `barru-25d`.

**1. Salin film pemula.** Folder `films/` tidak ikut ke GitHub, jadi aman untuk karyamu.

```bash
mkdir -p films
cp -R examples/starter films/video-saya
```

**2. Lihat gambar diamnya**, lalu ubah `films/video-saya/film.js` dan ulangi sampai pas. Angka di belakang adalah detik yang ingin dilihat.

```bash
node engine/render.mjs films/video-saya stills 0.5,2,3.5,5
```

Hasilnya ada di `films/video-saya/build/stills/sheet.jpg`:

![Hasil film pemula](assets/tutorial-starter.jpg)

**3. Render videonya.** Angka `3` berarti tiga bagian dikerjakan bersamaan. Pakai `1` kalau komputer terasa berat.

```bash
node engine/render.mjs films/video-saya video 3
```

**4. Buat suaranya, lalu gabungkan.**

```bash
.venv/bin/python engine/audio.py films/video-saya
./engine/mux.sh films/video-saya films/video-saya/out.mp4
```

Videomu ada di `films/video-saya/out.mp4`. Langkah berikutnya ada di [panduan lengkap](docs/panduan.md): mengganti [cahaya](docs/panduan.md#cahaya), menambah [kerumunan](docs/panduan.md#kerumunan-dan-kendaraan) dan [efek](docs/panduan.md#efek), memasang [narasi](docs/panduan.md#teks-suara-dan-musik), dan mengatasi [masalah](docs/panduan.md#masalah-yang-sering-muncul).

## Galeri aset

<details>
<summary><b>Bangunan dan alam</b></summary>

![Bangunan](assets/gallery-buildings-assets.jpg)
![Alam](assets/gallery-environment-assets.jpg)
</details>

<details>
<summary><b>Isi ruangan</b></summary>

![Isi ruangan](assets/gallery-interior-assets.jpg)
</details>

<details>
<summary><b>Kerumunan dan kendaraan</b></summary>

![Kerumunan dan kendaraan](assets/gallery-crowd-vehicles.jpg)
</details>

<details>
<summary><b>Warga pasar dan kucing 2D</b></summary>

![Dua belas warga pasar dan keluarga kucing](assets/gallery-warga.jpg)
</details>

<details>
<summary><b>Dunia koboi</b></summary>

![Dunia koboi](assets/gallery-koboi.jpg)
</details>

<details>
<summary><b>Cahaya dan efek</b></summary>

![Delapan cahaya, sebelum dan sesudah](assets/gallery-light.jpg)
![Efek](assets/gallery-vfx.jpg)
</details>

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

![Lima ruangan dengan pria dan beruang](assets/gallery-interior.jpg)
![Bangunan dengan karakter](assets/gallery-buildings.jpg)
![Empat tempat, empat waktu](assets/gallery-environment.jpg)
</details>

## Batas kemampuan

- **Hewan 3D** baru beruang dan kuda. Hewan lain masih berupa gambar 2D.
- **Wajah** bisa bergerak pada pria berjas dan karakter unik, tetapi tidak pada pria telanjang dada dan orang di kerumunan. Gerak bibir belum mengikuti kata yang diucapkan.
- **Gerakan** pria juga jalan di karakter unik, tetapi badan yang sangat pendek atau bulat perlu dicek dulu lewat gambar diam.
- **Cahaya** punya satu sumber utama per adegan, ditambah 4 lampu kecil tanpa bayangan.
- **Kain dan rambut** masih kaku. Tulisan di surat dan buku hanya coretan.
- **Ukuran** hanya vertikal 1080x1920.

## Pengembangan

```text
AGENTS.md             petunjuk untuk semua model AI
SKILL.md              aturan lengkap dan tabel aset
docs/panduan.md       panduan membuat dan mengubah film
cinematic/SKILL.md    aturan kamera dan adegan
references/           rujukan rinci: gerakan, karakter 3D, tubuh 2D, gaya
examples/             contoh film; mulai dari examples/starter
films/                tempat videomu, tidak ikut ke GitHub
engine/               mesin gambar, karakter, render, dan suara
src/                  aset 3D (TypeScript, tidak perlu di-build)
assets/               gambar 2D (SVG), galeri, dan pratinjau video
tools/                pembuat, pemeriksa, dan pembanding
registry.json         daftar semua aset dan gerakan
style-rules.json      aturan garis, bayangan, dan warna
BATCH_PLAN.md         cara menambah aset baru
```

Setelah menambah atau mengubah aset, jalankan ini. Perintah terakhir harus mencetak `ok` enam kali.

```bash
npm run typecheck
npm run assets
npm run motions
npm run check
```

Untuk memastikan film lama tidak berubah, bandingkan setiap piksel dengan versi bertag terakhir (daftarnya: `git tag -n`):

```bash
npm run compare
```

Pratinjau video di halaman ini dibuat dengan `sh tools/build-previews.sh` (butuh `brew install webp`). Versi penuhnya diputar lewat jsDelivr, karena halaman file GitHub tidak memutar video sebesar ini; berkas aslinya ada di `examples/<nama>/proof.mp4`.
