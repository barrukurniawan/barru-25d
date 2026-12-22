# Core Universal Asset Pack: rencana 5 batch

Aset 3D siap pakai untuk video cerita. Satu batch dikerjakan sampai tuntas, lalu berhenti dan menunggu perintah "Lanjut Batch N".

| Batch | Folder | Isi | Status |
|---|---|---|---|
| 1 | `src/assets/environment/` | langit, gunung, bukit, pohon, semak, batu, tanah, air | **selesai**, 18 aset |
| 2 | `src/assets/buildings/` | rumah, kabin, menara, gedung, kota, tenda, jembatan, pagar, papan jalan | belum |
| 3 | `src/assets/interior-props/` | ruangan, meja, kursi, kasur, rak, lampu, benda cerita | belum |
| 4 | `src/assets/crowd-vehicles/` | siluet kerumunan, gerobak, perahu, kapal layar, mobil | belum |
| 5 | `src/assets/vfx/` | api, asap, cuaca, petir, benturan, cahaya, balon kata | belum |

## Aturan untuk semua batch
1. Kode lengkap. Tidak ada placeholder, tidak ada bagian yang disingkat.
2. Gaya: `style-rules.json` (bagian `scene3d`) dan `src/core/toonStyle.ts`. `MeshToonMaterial` dengan gradient 2 nada (`DataTexture`, `NearestFilter`), tinta `#141414` sebagai inverted hull (`BackSide`), `EdgesGeometry` untuk sudut tajam. Siluet harus terbaca di 9:16 dan 16:9.
3. Warna hanya lewat slot: setiap mesh punya `userData.colorSlot`. Slot baru ditambahkan di `src/core/types.ts`, `src/core/palette.ts`, dan ke 4 tema di `src/core/themes.ts`. Ganti tema tidak boleh membangun ulang geometri.
4. Skala: 1 unit = 1 meter, orang dewasa 1,75. Titik nol di tengah bawah, y = 0 menyentuh tanah (kecuali awan dan langit).
5. Setiap factory mengembalikan `{ group, rig, sockets?, update?(delta, elapsed), meta }`. `update` hanya boleh bergantung pada `elapsed`, karena frame dirender tidak berurutan.
6. `meta` diukur otomatis oleh `describe()`: `id, category, zDepthZone (sky | far-bg | mid-bg | stage | foreground | overlay), relativeScale, boundingSize {width, height, depth}, isTileable (+ tileWidth), colorSlots, rigParts`.
7. Aset tileable: tepi kiri dan kanan harus sama persis sepanjang sumbu X.

## Urutan kerja satu batch
1. Tulis factory, lalu daftarkan di `index.ts` folder itu (`...Catalog`) dan di `src/index.ts` (`catalog`).
2. `npm run typecheck`
3. Render tiap aset sendirian dan di dalam adegan, lihat, perbaiki (contoh: `examples/environment/film.js`).
4. `node tools/build-assets.mjs --registry`, lalu `npm run check` harus mencetak dua kali `ok`.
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

## Batch 2: `src/assets/buildings/`
- `houseMedievalCottage`: jendela memakai slot `windowGlow`
- `cabinWoodenRustic`
- `castleFortressTower`: `rig.gate`, `rig.flag`
- `buildingModernBlock`: kisi jendela `windowGlow`
- `citySkylineFar`: tileable, `far-bg`, 2 versi (kota tua dengan kubah, dan modern)
- `tentCampModular`
- `bridgeStoneArch`
- `wallFenceStrips`: tileable, pagar kayu runcing dan tembok batu rendah
- `roadSignpost`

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
