# Core Universal Asset Pack: rencana 5 batch

Aset 3D siap pakai untuk video cerita. Satu batch dikerjakan sampai tuntas, lalu berhenti dan menunggu perintah "Lanjut Batch N".

| Batch | Folder | Isi | Status |
|---|---|---|---|
| 1 | `src/assets/environment/` | langit, gunung, bukit, pohon, semak, batu, tanah, air | **selesai**, 18 aset |
| 2 | `src/assets/buildings/` | rumah, kabin, kastel, gedung, kota, tenda, jembatan, pagar, papan jalan | **selesai**, 11 aset |
| 2b | `engine/motions-*.js` | 109 gerakan pria dan 21 gerakan beruang (`references/motions.md`) | **selesai**, 130 gerakan |
| 3 | `src/assets/interior-props/` | ruangan, meja, kursi, kasur, rak, lampu, benda cerita | belum |
| 4 | `src/assets/crowd-vehicles/` | siluet kerumunan, gerobak, perahu, kapal layar, mobil | belum |
| 5 | `src/assets/vfx/` | api, asap, cuaca, petir, benturan, cahaya, balon kata | belum |

## Aturan untuk semua batch
1. Kode lengkap. Tidak ada placeholder, tidak ada bagian yang disingkat.
2. Gaya: `style-rules.json` (bagian `scene3d`) dan `src/core/toonStyle.ts`. `MeshToonMaterial` dengan gradient 2 nada (`DataTexture`, `NearestFilter`), tinta `#141414` sebagai inverted hull (`BackSide`), `EdgesGeometry` untuk sudut tajam. Siluet harus terbaca di 9:16 dan 16:9. Di film, `engine/world3d.js` menggambar semuanya dengan mesin karakter `engine/ink3d.js` (tinta, dua nada, sapuan kuas, bayangan, lensa), jadi aset dan karakter 3D selalu sewarna.
3. Warna hanya lewat slot: setiap mesh punya `userData.colorSlot`. Slot baru ditambahkan di `src/core/types.ts`, `src/core/palette.ts`, dan ke 4 tema di `src/core/themes.ts`. Ganti tema tidak boleh membangun ulang geometri.
4. Skala: 1 unit = 1 meter, orang dewasa 1,75. Titik nol di tengah bawah, y = 0 menyentuh tanah (kecuali awan dan langit).
5. Setiap factory mengembalikan `{ group, rig, sockets?, update?(delta, elapsed), meta }`. `update` hanya boleh bergantung pada `elapsed`, karena frame dirender tidak berurutan.
6. `meta` diukur otomatis oleh `describe()`: `id, category, zDepthZone (sky | far-bg | mid-bg | stage | foreground | overlay), relativeScale, boundingSize {width, height, depth}, isTileable (+ tileWidth), colorSlots, rigParts`.
7. Aset tileable: tepi kiri dan kanan harus sama persis sepanjang sumbu X.
8. Benda buatan manusia dirakit dengan `Builder` (`src/core/build.ts`): `bin(nama, slot, gaya)` untuk tiap mesh, `put` untuk tiap potong (papan, batu, genteng; otomatis punya garis tinta dan rona sendiri), `fill` untuk bidang polos, `ink` untuk goresan, `flush(group, '', true)` di akhir. Alat siap pakai: `box, beam, pole, drum, stone, plate, windowUnit, doorLeaf, lantern, coverRoof, coneRoof, ivy, flagGeometry`.
9. Permukaan: `paint` = `wood, bark, stone, plaster, roof, grass, earth, snow, leaf, cloth, water, plain`. Api memakai slot `fire` dan `fireCore` (selalu menyala).
10. Batas 100.000 segitiga per aset.

## Urutan kerja satu batch
1. Tulis factory, lalu daftarkan di `index.ts` folder itu (`...Catalog`) dan di `src/index.ts` (`catalog`).
2. `npm run typecheck`
3. Render tiap aset sendirian dan di dalam adegan, lihat, perbaiki (contoh: `examples/environment/film.js` dengan t = 100 + nomor katalog, dan `examples/buildings/film.js`).
4. `node tools/build-assets.mjs --registry`, lalu `npm run check` harus mencetak tiga kali `ok`.
5. Perbarui tabel aset di `SKILL.md`, status di file ini, dan gambar galeri.

## Batch 1: `src/assets/environment/` (selesai)
| File | Aset |
|---|---|
| `skyCloudsPack.ts` | `sky-cloud-puffy`, `sky-cloud-overcast`, `sky-cloud-storm` |
| `mountainsRidgeFar.ts` | `mountains-ridge-far`: tile 84 m, `rig.ridgeBack`, `rig.ridgeFront` |
| `hillsRollingMid.ts` | `hills-rolling-mid`: tile 60 m, `rig.hillBack`, `rig.hillFront` |
| `trees/treePine.ts`, `treeOak.ts`, `treeDead.ts`, `treePalm.ts` | `rig.trunk`, `rig.canopy` (pivot di pangkal dahan) |
| `foliageRocksPack.ts` | `bush-round`, `bush-jagged`, `rock-boulder`, `rock-cluster` |
| `groundStrips.ts` | `ground-grass`, `ground-soil`, `ground-snow`, `ground-cobblestone`: tile 16 m, permukaan tepat di y = 0 |
| `waterSurfaceStrip.ts` | `water-surface-strip`: tile 16 m, `rig.waveBack`, `rig.waveFront` |

## Batch 2: `src/assets/buildings/` (selesai)
| File | Aset |
|---|---|
| `houseMedievalCottage.ts` | `house-medieval-cottage`: `rig.door`, `rig.lantern`; `doorOpen`, `ivy` |
| `cabinWoodenRustic.ts` | `cabin-wooden-rustic`: `rig.door`, `rig.lantern`; `doorOpen`, `snow` |
| `castleFortressTower.ts` | `castle-fortress-tower`: `rig.gate` (naik 3,5 m), `rig.flag`; `gateOpen`, `wind` |
| `buildingModernBlock.ts` | `building-modern-block`: `rig.entrance`, `rig.fan`; `floors`, `bays`, `lit`, `balconies` |
| `citySkylineFar.ts` | `city-skyline-old-town`, `city-skyline-modern`: tile 90 m, `rig.far`, `rig.near`, `rig.beacons`; `lit`, `rise` |
| `tentCampModular.ts` | `tent-camp-modular`: `rig.flap`, `rig.fire`, `rig.pot`; `modules`, `flapOpen`, `burning` |
| `bridgeStoneArch.ts` | `bridge-stone-arch`: `rig.parapetFront`, `rig.parapetBack`, `rig.lamps`; `bridgeDeckHeight(x)` |
| `wallFenceStrips.ts` | `fence-wooden-palisade`, `wall-stone-low`: tile 8 m, `rig.barrier`, `rig.plants` |
| `roadSignpost.ts` | `road-signpost`: `rig.boards`, `rig.lantern`; `sockets.board0` ... untuk teks |

## Batch 3: `src/assets/interior-props/`
- `interiorRoomShell`: dinding belakang modular, lantai di y = 0, lubang jendela sungguhan
- `furnitureTableWooden`: `sockets.surfaceTop`
- `furnitureChairsPack`: kursi biasa dan `throneOrnate`, `sockets.seatAnchor`
- `furnitureBedSimple`: `rig.blanket`
- `furnitureBookshelf`
- `lightingPropsPack`: `lantern`, `wallTorch`, `candle`; `rig.flame`, `PointLight` opsional, `update` untuk kedipan
- `storyPropsPack`: peti dengan `rig.lid` (pivot engsel belakang), `scrollLetter`, `mapSheet`, `moneyBag`, `openBook`; `sockets.handGrip`

## Batch 4: `src/assets/crowd-vehicles/`
- `crowdSilhouetteStrip`: tileable, 2 varian (warga, dan pasukan atau massa marah), `THREE.InstancedMesh`
- `vehicleWoodenCart`: `rig.wheelFront`, `rig.wheelBack`, pivot di as roda
- `vehicleRowboat`: `rig.oarLeft`, `rig.oarRight`
- `vehicleSailingShip`: `rig.sails`, `rig.flag`
- `vehicleModernCar`: 4 roda di rig, lampu depan `windowGlow`

## Batch 5: `src/assets/vfx/` (semua dengan `update` yang berulang mulus)
- `vfxFireLoop`: 3 lapis datar
- `vfxSmokeDust`: 3 ukuran
- `vfxWeatherParticles`: `rain`, `snow`, `embers`
- `vfxLightningBolt`: 2 warna dan kilat
- `vfxImpactComic`: bintang benturan dan garis kecepatan
- `vfxLightRays`: `AdditiveBlending`
- `uiStoryCallout`: balon bicara dan balon pikiran, panah lengkung, selalu menghadap kamera
