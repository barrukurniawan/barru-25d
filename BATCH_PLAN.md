# Core Universal Asset Pack: rencana 5 batch

Aset 3D siap pakai untuk video cerita. Satu batch dikerjakan sampai tuntas, lalu berhenti dan menunggu perintah "Lanjut Batch N".

| Batch | Folder | Isi | Status |
|---|---|---|---|
| 1 | `src/assets/environment/` | langit, gunung, bukit, pohon, semak, batu, tanah, air | **selesai**, 18 aset |
| 2 | `src/assets/buildings/` | rumah, kabin, kastel, gedung, kota, tenda, jembatan, pagar, papan jalan | **selesai**, 11 aset |
| 2b | `engine/motions-*.js` | 111 gerakan pria dan 21 gerakan beruang (`references/motions.md`) | **selesai**, 132 gerakan |
| 3 | `src/assets/interior-props/` | ruangan, meja, kursi, kasur, rak, lampu, benda cerita | **selesai**, 14 aset |
| 3b | `engine/moods.js`, `engine/light3d.js` | Paket Cahaya: cahaya utama dengan bayangan, cahaya tepi, berkas sinar, kabut, percikan, api besar, bola api | **selesai**, 9 suasana |
| 3c | `engine/people3d.js` | Orang berjas: kepala dengan bentuk sendiri, mulut dan alis bergerak, jas, dasi, pin, peci | **selesai**, 3 orang |
| 3d | `engine/toons3d.js` | Karakter unik dengan bentuk badan sendiri: pandai besi raksasa, petani jangkung, koki bulat, bocah, nona bergaun, ibu berkerudung | **selesai**, 6 orang |
| 4 | `src/assets/crowd-vehicles/` | siluet kerumunan, gerobak, perahu, kapal layar, mobil | **selesai**, 5 aset |
| 4b | `engine/crowd3d.js`, `engine/motion.js` | Kerumunan 3D yang bergerak (warga, massa, pasukan, jamaah), menyetir, mendayung, mendorong | **selesai**, 8 orang, 4 campuran |
| 5 | `src/assets/vfx/` | api, asap, cuaca, petir, benturan, cahaya, balon kata | **selesai**, 7 aset |

## Aturan untuk semua batch
1. Kode lengkap. Tidak ada placeholder, tidak ada bagian yang disingkat.
2. Gaya: `style-rules.json` (bagian `scene3d`) dan `src/core/toonStyle.ts`. `MeshToonMaterial` dengan gradient 2 nada (`DataTexture`, `NearestFilter`), tinta `#141414` sebagai inverted hull (`BackSide`), `EdgesGeometry` untuk sudut tajam. Siluet harus terbaca di 9:16 dan 16:9. Di film, `engine/world3d.js` menggambar semuanya dengan mesin karakter `engine/ink3d.js` (tinta, dua nada, sapuan kuas, bayangan, lensa), jadi aset dan karakter 3D selalu sewarna.
3. Warna hanya lewat slot: setiap mesh punya `userData.colorSlot`. Slot baru ditambahkan di `src/core/types.ts`, `src/core/palette.ts`, dan ke 4 tema di `src/core/themes.ts`. Ganti tema tidak boleh membangun ulang geometri.
4. Skala: 1 unit = 1 meter, orang dewasa 1,75. Titik nol di tengah bawah, y = 0 menyentuh tanah (kecuali awan dan langit).
5. Setiap factory mengembalikan `{ group, rig, sockets?, update?(delta, elapsed), meta }`. `update` hanya boleh bergantung pada `elapsed`, karena frame dirender tidak berurutan.
6. `meta` diukur otomatis oleh `describe()`: `id, category, zDepthZone (sky | far-bg | mid-bg | stage | foreground | overlay), relativeScale, boundingSize {width, height, depth}, isTileable (+ tileWidth), colorSlots, rigParts`.
7. Aset tileable: tepi kiri dan kanan harus sama persis sepanjang sumbu X.
8. Benda buatan manusia dirakit dengan `Builder` (`src/core/build.ts`): `bin(nama, slot, gaya)` untuk tiap mesh, `put` untuk tiap potong (papan, batu, genteng; otomatis punya garis tinta dan rona sendiri), `fill` untuk bidang polos, `ink` untuk goresan, `flush(group, '', true)` di akhir. Alat siap pakai: `box, beam, pole, drum, stone, plate, windowUnit, doorLeaf, lantern, coverRoof, coneRoof, ivy, flagGeometry`. Untuk benda kecil dan kain: `turned` (bentuk bubut), `strip` (kain, kertas, papan lengkung), `pad` (bantal), `arc`, `writing` (coretan tulisan), `part` (bagian bergerak dengan pivot), `socket` (titik pasang), `createFlame` di `src/core/flame.ts`.
9. Permukaan: `paint` = `wood, bark, stone, plaster, roof, grass, earth, snow, leaf, cloth, water, plain`. Api memakai slot `fire` dan `fireCore` (selalu menyala). Emas dan kertas: slot `gold` dan `paper`. Kain tipis, dinding ruangan, dan api memakai `rim: false` supaya tidak ada garis cahaya pucat di tepinya.
10. Batas 100.000 segitiga per aset.

## Urutan kerja satu batch
1. Tulis factory, lalu daftarkan di `index.ts` folder itu (`...Catalog`) dan di `src/index.ts` (`catalog`).
2. `npm run typecheck`
3. Render tiap aset sendirian dan di dalam adegan, lihat, perbaiki (contoh: `examples/environment/film.js` dengan t = 100 + nomor katalog, dan `examples/buildings/film.js`).
4. `node tools/build-assets.mjs --registry`, lalu `npm run check` harus mencetak empat kali `ok`.
5. Perbarui tabel aset di `SKILL.md`, status di file ini, dan gambar galeri.
6. `npm run compare`: film lama harus tetap sama dengan versi bertag terakhir. Kalau ada yang berubah, lihat gambarnya dan jelaskan alasannya. Film contoh baru didaftarkan di `tools/compare-films.mjs`.
7. `proof.mp4` di-commit **sekali**, setelah filmnya disetujui, paling besar sekitar 12 MB. Setiap versi yang pernah di-commit tersimpan selamanya di riwayat git dan membuat repo makin berat untuk diunduh.
8. Setelah disetujui dan di-push, beri tag, misalnya `v0.3-effects`. Tag adalah titik aman untuk kembali dan pembanding di langkah 6.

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

## Batch 3: `src/assets/interior-props/` (selesai)
| File | Aset |
|---|---|
| `interiorRoomShell.ts` | `interior-room-shell`: `rig.door`, `rig.fire`, `rig.ceiling`, `rig.rug`; `style`, `bays`, `left`, `right`; `sockets.window`, `door`, `fire`, `mantel`, `lamp` |
| `furnitureTableWooden.ts` | `furniture-table-wooden`: `rig.drawer`; `shape` (`farm`, `round`, `desk`); `sockets.surfaceTop`, `seatFront`, `seatBack` |
| `furnitureChairsPack.ts` | `furniture-chair-wooden` (`chair`, `stool`, `bench`), `furniture-throne-ornate`: `sockets.seatAnchor`, `feet` |
| `furnitureBedSimple.ts` | `furniture-bed-simple`: `rig.blanket`, `rig.pillow`; `width`, `filled`, `cover`; `sockets.lie`, `edge` |
| `furnitureBookshelf.ts` | `furniture-bookshelf`: `rig.book`; `fill`, `bookOut` |
| `lightingPropsPack.ts` | `light-lantern`, `light-wall-torch`, `light-candle`: `rig.flame`, `PointLight` opsional (`light: true`), `sockets.light`, `handGrip` |
| `storyPropsPack.ts` | `story-chest` (`rig.lid`, engsel belakang), `story-scroll-letter`, `story-map-sheet` (`rig.route`), `story-money-bag`, `story-open-book`: `sockets.handGrip` |

Pemakaian dengan karakter: `Motion.seat(kursi)`, `Motion.lie(ranjang)`, `Motion.hold(pria, 'R' | 'L' | 'both', benda)`, `World3.lampAt(i, socket, radius, t, warna)`.

## Batch 4: `src/assets/crowd-vehicles/` (selesai)
| File | Aset |
|---|---|
| `crowdSilhouetteStrip.ts` | `crowd-silhouette-strip`: tile 8 m, `THREE.InstancedMesh`, `rig.rowBack`, `rowMiddle`, `rowFront`, `mass`; `variant` (`warga`, `massa`, `pasukan`), `silhouette`, `density`, `turn` |
| `vehicleWoodenCart.ts` | `vehicle-wooden-cart`: `rig.wheelFront`, `rig.wheelBack` (pivot di as roda), `rig.tongue`; `load`, `cover`, `lamp`; `sockets.driver`, `passenger`, `load`, `pusher` |
| `vehicleRowboat.ts` | `vehicle-rowboat`: `rig.oarLeft`, `rig.oarRight` (pivot di dudukan dayung); `stripe`, `oarsIn`, `net`; `sockets.rower`, `passenger`, `guest` |
| `vehicleSailingShip.ts` | `vehicle-sailing-ship`: `rig.sails`, `rig.flag`, `rig.helm`; `kind` (`galleon`, `pinisi`), `sailsSet`, `ports`; `sockets.deck`, `helm`, `bow`, `stern`, `lookout` |
| `vehicleModernCar.ts` | `vehicle-modern-car`: 4 roda, `rig.doorLeft`, `rig.steering`, lampu depan `windowGlow`; `kind` (`mpv`, `sedan`, `pickup`), `roof`, `tinted`; `sockets.driver`, `passenger`, `headlightLeft`, `headlightRight` |

Alat bersama di `src/core/vehicle.ts`: `rollWheels(aset, meter, belok)`, `rideWaves(aset, detik, { swell, speed })`, `woodenWheel`, `carWheel`, `hullPoint`, `hullWidth`, `plankHull`. Titik nol perahu dan kapal = garis air (`groundContact: 'waterline'`). Kerumunan yang dekat kamera memakai `crowd3d` dari `engine/crowd3d.js`.

## Batch 5: `src/assets/vfx/` (selesai, semua dengan `update` yang berulang mulus)
| File | Aset |
|---|---|
| `vfxFireLoop.ts` | `vfx-fire-loop`: 3 lapis datar, ulang 4 detik; `width`, `height`, `tongues`, `licks`; `sockets.light`, `tip` |
| `vfxSmokeDust.ts` | `vfx-smoke-dust`: ulang 8 detik; `kind` (`smoke`, `dust`), `size` (`small`, `medium`, `large`), `wind`, `start`, `path` |
| `vfxWeatherParticles.ts` | `vfx-weather-particles`: ulang 6 detik, ikut kamera; `kind` (`rain`, `snow`, `embers`), `size`, `strength`, `wind`, `splash` |
| `vfxLightningBolt.ts` | `vfx-lightning-bolt`: 2 warna, `asset.flash` menerangi gambar; `height`, `slant`, `branches`, `pool`, `start`, `every`; `sockets.hit`, `sky` |
| `vfxImpactComic.ts` | `vfx-impact-comic`: bintang benturan dan garis kecepatan; `word`, `lines` (`ink`, `light`, `none`), `start`, `hold` |
| `vfxLightRays.ts` | `vfx-light-rays`: `AdditiveBlending`, ulang 8 detik; `kind` (`slant`, `cone`, `halo`), `length`, `width`, `rays`, `strength` |
| `uiStoryCallout.ts` | `ui-story-callout`: selalu menghadap kamera; `kind` (`speech`, `thought`, `shout`, `arrow`), `text`, `to`, `start`, `hold` |

Alat bersama: `src/core/vfx.ts` (gerakan berulang, `faces`, `Ribbons`) dan `src/core/text.ts` (tulisan di balon). Bagian yang menghadap kamera memakai `userData.faces`, digerakkan oleh `faceCamera`. Slot warna baru: `fireEdge, bolt, boltCore, drops, lightRay, bubble, dust`.

Sudah ada di Paket Cahaya, jangan dibuat dua kali: percikan api, debu, kilau emas, pijar ledakan (`air.bits` di `engine/moods.js`), berkas sinar matahari, kabut rendah, `World3.fireWall`, `World3.fireball`.
