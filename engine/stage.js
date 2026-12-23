// stage.js - 2.5D stage: drawn cards and drawn rooms in a real 3D space (three.js), rendered layer by layer.
// Each layer is blurred on its own (lens focus), whips get real sub-frame motion blur, then bloom + paper grain.
const W = 1080, H = 1920, FPS = 24, PAD = 70;
THREE.ColorManagement.enabled = false;            // colours on screen = colours painted on the canvas
const Stage = {
  layers: {}, order: [],
  init() {
    this.gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; this.gl.setSize(W + PAD * 2, H + PAD * 2, false); this.gl.setClearColor(0, 0);
    this.cam = new THREE.PerspectiveCamera(34, W / H, .05, 60); this.cam.setViewOffset(W, H, -PAD, -PAD, W + PAD * 2, H + PAD * 2);
    this.out = document.getElementById('c'); this.g = this.out.getContext('2d'); this.acc = makeCanvas(W, H); this.a = this.acc.getContext('2d'); this.one = makeCanvas(W, H); this.o = this.one.getContext('2d'); this.sm = makeCanvas(W / 6, H / 6);
    const n = makeCanvas(540, 540), q = n.getContext('2d'), r = rng(77), im = q.createImageData(540, 540); for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (r() - .5) * 120; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } q.putImageData(im, 0, 0); this.noise = n;
  },
  pre: null,                                     // pre(t): move objects for this sub-frame, so things that travel WITH the camera stay sharp while the set streaks
  cur: null, show(set) { this.cur = set; },
  grade: null,                                   // grade(t) -> [multiplyColour, amount, liftColour, amount] : colour script for day / dusk / night
  vignette: 0,                                   // 0..1: darker edges of the picture (drawn 2D films: .4 - .55)
  // Stage.layers[name].filter = 'saturate(.7) brightness(.86)' takes colour and light out of ONE layer, so the main figure stands out
  px(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * (W + PAD * 2) - PAD, (1 - v.y) / 2 * (H + PAD * 2) - PAD]; },   // world -> pixel of the last drawn frame
  capBox: null,                                  // [x0, y0, x1, y1] of the caption on the picture, or null
  // layers are painted in the order they are created: back to front
  // a film can hold several sets: pass a set name and switch with Stage.show(name)
  layer(name, comp = 'source-over', set = null) { const s = new THREE.Scene(); this.layers[name] = { scene: s, comp, set, on: true }; this.order.push(name); return s; },
  // cam(t) -> { pos:[x,y,z], at:[x,y,z], roll, fov }, blur(t) -> { layerName: px }
  frame(t, cam, blur, samples = 1, shutter = .55) {
    for (let k = 0; k < samples; k++) {
      const tt = t + (samples > 1 ? (k / samples - .5) * shutter / FPS : 0), c = cam(tt), b = blur(tt), C = this.cam;
      C.fov = c.fov || 34; C.position.set(...c.pos); C.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); C.lookAt(...c.at); C.updateProjectionMatrix(); if (this.pre) this.pre(tt, c);
      this.o.fillStyle = '#1b2a55'; this.o.fillRect(0, 0, W, H);
      for (const n of this.order) { const L = this.layers[n]; if (!L.on || (L.set && L.set !== this.cur)) continue; this.gl.render(L.scene, C); const px = b[n] || 0; this.o.filter = ((px > .4 ? `blur(${px.toFixed(2)}px) ` : '') + (L.filter || '')) || 'none'; this.o.globalCompositeOperation = L.comp; this.o.drawImage(this.gl.domElement, -PAD, -PAD); this.o.globalCompositeOperation = 'source-over'; this.o.filter = 'none'; }
      this.a.globalAlpha = 1 / (k + 1); this.a.drawImage(this.one, 0, 0); this.a.globalAlpha = 1;
    }
    this.finish(t);
  },
  // colour script, bloom and paper grain over the finished picture in this.acc
  finish(t) {
    const g = this.g; g.globalAlpha = 1; g.drawImage(this.acc, 0, 0);
    const G = this.grade && this.grade(t); if (G) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = G[1]; g.fillStyle = G[0]; g.fillRect(0, 0, W, H); if (G[3]) { g.globalCompositeOperation = 'screen'; g.globalAlpha = G[3]; g.fillStyle = G[2]; g.fillRect(0, 0, W, H); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    if (this.vignette) { const q = g.createRadialGradient(W / 2, H * .47, H * .26, W / 2, H * .47, H * .66); q.addColorStop(0, 'rgba(12,14,40,0)'); q.addColorStop(.55, `rgba(12,14,40,${this.vignette * .42})`); q.addColorStop(1, `rgba(12,14,40,${this.vignette})`); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    const s = this.sm.getContext('2d'); for (const b of ['', 'blur(7px) ']) { s.filter = b + 'brightness(.95) contrast(1.35)'; s.drawImage(this.acc, 0, 0, W / 6, H / 6); }   // first pass without blur: the soft edge must not show the glow of an earlier frame
    s.filter = 'none';
    g.globalCompositeOperation = 'screen'; g.globalAlpha = .17; g.imageSmoothingQuality = 'high'; g.drawImage(this.sm, 0, 0, W, H);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = .13; const f = Math.floor(t * 12), r = rng(f + 3), ox = -r() * 500, oy = -r() * 500; for (let y = oy; y < H; y += 540) for (let x = ox; x < W; x += 540) g.drawImage(this.noise, x, y);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
};
function texOf(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
function matOf(tex, o = {}) { return new THREE.MeshBasicMaterial({ map: tex, transparent: true, premultipliedAlpha: true, side: THREE.DoubleSide, depthWrite: o.solid ?? false, opacity: o.op ?? 1, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false }); }
// card: canvas -> flat plane. w,h in metres. Origin at the bottom centre unless o.mid.
function card(c, w, h, o = {}) { const t = texOf(c), geo = new THREE.PlaneGeometry(w, h); if (!o.mid) geo.translate(0, h / 2, 0); const m = new THREE.Mesh(geo, matOf(t, o)); m.tex = t; m.renderOrder = o.z ?? 0; return m; }
const put = (m, x, y, z, ry = 0, rx = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); return m; };
// wall/floor: draw at `ppm` pixels per metre with fn(g, w, h) in metres-scaled centimetres (1 unit = 1 cm)
function surface(wm, hm, ppm, fn, o = {}) { const c = makeCanvas(wm * ppm, hm * ppm), g = c.getContext('2d'); g.scale(ppm / 100, ppm / 100); fn(g, wm * 100, hm * 100); return card(c, wm, hm, { solid: true, ...o }); }
// box with drawn faces: fns = { front, top, side }
function drawnBox(w, h, d, ppm, F) { const G = new THREE.Group(), f = (a, b, fn) => surface(a, b, ppm, fn, { mid: true }); const A = f(w, h, F.front); A.position.set(0, h / 2, d / 2); const T = f(w, d, F.top); T.rotation.x = -Math.PI / 2; T.position.set(0, h, 0); const L = f(d, h, F.side); L.rotation.y = -Math.PI / 2; L.position.set(-w / 2, h / 2, 0); const R = f(d, h, F.side); R.rotation.y = Math.PI / 2; R.position.set(w / 2, h / 2, 0); G.add(A, T, L, R); return G; }
// pin a card to the lens: x,y in metres from the screen centre, d metres in front of camera c (= cam(t)); use for objects thrust at the viewer
function holdToLens(m, c, x, y, d, roll = 0) { const o = new THREE.Object3D(); o.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); o.position.set(...c.pos); const cam = new THREE.PerspectiveCamera(); cam.up.copy(o.up); cam.position.copy(o.position); cam.lookAt(...c.at); cam.updateMatrixWorld(); m.position.set(x, y, -d).applyMatrix4(cam.matrixWorld); m.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll)); }
// eased camera keys: [[t, {pos, at, fov, roll}, easeName?], ...]
function camKeys(K) { return t => { let i = 0; while (i < K.length - 1 && t > K[i + 1][0]) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; if (a === b || t <= a[0]) return a[1]; const u = (b[2] || easeIO)((t - a[0]) / (b[0] - a[0])), v = (p, q) => p.map((x, j) => lerp(x, q[j], u)); const o = { pos: v(a[1].pos, b[1].pos), at: v(a[1].at, b[1].at), fov: lerp(a[1].fov || 34, b[1].fov || 34, u), roll: lerp(a[1].roll || 0, b[1].roll || 0, u) }; for (const q of ['focus', 'bg', 'fg', 'lw']) if (a[1][q] !== undefined && b[1][q] !== undefined) o[q] = lerp(a[1][q], b[1][q], u); return o; }; }
function valKeys(K) { return t => { let i = 0; while (i < K.length - 1 && t > K[i + 1][0]) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; return a === b || t <= a[0] ? a[1] : lerp(a[1], b[1], smooth((t - a[0]) / (b[0] - a[0]))); }; }
// Captions, measured from the reference: Futura Bold, sentence case, yellow with thick black outline, centre y = 1544, 1-3 words,
// ~0.10 s fade-in that settles from 106% to 100%, no gap between chunks.
// o = { bottom: .135, size: 84 }: safe zone for drawn 2D films, lower edge of the text 12 - 15 % above the lower edge of the picture; two lines grow upwards. Without o: the old place
function caption(g, chunks, t, o = {}) {
  Stage.capBox = null; const size = o.size || 74, line = size * 1.19;
  const c = chunks.find((c, i) => t >= c.s && t < (chunks[i + 1] && chunks[i + 1].s - c.e < .5 ? chunks[i + 1].s : c.e + .25)); if (!c) return;
  const u = (t - c.s) / .1, k = lerp(1.06, 1, smooth((t - c.s) / .28)); g.save(); g.globalAlpha = clamp(.25 + u); g.translate(W / 2, 1544);
  g.font = `700 ${size}px Futura, "Jost", "Fredoka", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  // long chunks wrap to two lines, block stays centred on the same height (seen in 3 of 7 references)
  const max = 760, words = c.text.split(' '); let L = [c.text]; if (g.measureText(c.text).width > max && words.length > 1) { let best = null; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(g.measureText(a).width, g.measureText(b).width); if (!best || m < best[0]) best = [m, [a, b]]; } L = best[1]; }
  const wide = Math.max(...L.map(x => g.measureText(x).width)), fit = wide > 900 ? 900 / wide : 1; let cy = 1544; if (o.bottom) { cy = H * (1 - o.bottom) - ((L.length - 1) * line / 2 + size * .56) * fit; g.translate(0, cy - 1544); } g.scale(k * fit, k * fit); Stage.capBox = [W / 2 - (wide / 2 + size * .13) * fit, cy - ((L.length - 1) * line / 2 + size * .5) * fit, W / 2 + (wide / 2 + size * .13) * fit, cy + ((L.length - 1) * line / 2 + size * .56) * fit];
  L.forEach((x, i) => { const y = (i - (L.length - 1) / 2) * line; g.fillStyle = '#000'; g.strokeStyle = '#0b0a06'; g.lineWidth = o.size ? size * .3 : 19; g.strokeText(x, 0, y + 3); }); L.forEach((x, i) => { const y = (i - (L.length - 1) / 2) * line; g.fillStyle = '#e6c044'; g.fillText(x, 0, y); g.strokeStyle = '#e6c044'; g.lineWidth = 2; g.strokeText(x, 0, y); }); g.restore();
}

// place / date card: white, two lines, upper third. Only when the story jumps in place or time.
function placeLabel(g, lines, t, a, b) { const k = Math.min(clamp((t - a) / .25), clamp((b - t) / .25)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.font = '700 62px Futura, "Jost", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(10,14,40,.7)'; g.shadowBlur = 22; g.fillStyle = '#fff'; lines.forEach((x, i) => g.fillText(x, W / 2, 380 + i * 76)); g.restore(); }
// low sun behind the subject: glowing disc + haze, for a back layer. r in canvas px
function sunDisc(g, x, y, r, col = '#ffe08a') { const q = g.createRadialGradient(x, y, r * .8, x, y, r * 7); q.addColorStop(0, 'rgba(255,214,130,.85)'); q.addColorStop(.25, 'rgba(255,190,120,.38)'); q.addColorStop(1, 'rgba(255,170,110,0)'); g.fillStyle = q; g.fillRect(x - r * 7, y - r * 7, r * 14, r * 14); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
// soft light shafts as one card (put it on a 'screen' layer with blur 12-18). slant = sideways drift per unit height
function shafts(w, h, n, col = '255,196,128', a = .5, slant = .5, seed = 3) { const c = makeCanvas(700, 700), g = c.getContext('2d'), r = rng(seed); for (let i = 0; i < n; i++) { const x = 700 * (i + .2 + r() * .5) / n * (1 - slant * .5), q = g.createLinearGradient(0, 0, 0, 700), ww = 40 + r() * 60; q.addColorStop(0, `rgba(${col},${a * (.6 + r() * .4)})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + ww, 0); g.lineTo(x + ww * 1.7 + slant * 700, 700); g.lineTo(x + slant * 700, 700); g.fill(); } return card(c, w, h, { add: true }); }
