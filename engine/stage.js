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
  // layers are painted in the order they are created: back to front
  layer(name, comp = 'source-over') { const s = new THREE.Scene(); this.layers[name] = { scene: s, comp, on: true }; this.order.push(name); return s; },
  // cam(t) -> { pos:[x,y,z], at:[x,y,z], roll, fov }, blur(t) -> { layerName: px }
  frame(t, cam, blur, samples = 1, shutter = .55) {
    for (let k = 0; k < samples; k++) {
      const tt = t + (samples > 1 ? (k / samples - .5) * shutter / FPS : 0), c = cam(tt), b = blur(tt), C = this.cam;
      C.fov = c.fov || 34; C.position.set(...c.pos); C.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); C.lookAt(...c.at); C.updateProjectionMatrix();
      this.o.fillStyle = '#1b2a55'; this.o.fillRect(0, 0, W, H);
      for (const n of this.order) { const L = this.layers[n]; if (!L.on) continue; this.gl.render(L.scene, C); const px = b[n] || 0; this.o.filter = px > .4 ? `blur(${px.toFixed(2)}px)` : 'none'; this.o.globalCompositeOperation = L.comp; this.o.drawImage(this.gl.domElement, -PAD, -PAD); this.o.globalCompositeOperation = 'source-over'; this.o.filter = 'none'; }
      this.a.globalAlpha = 1 / (k + 1); this.a.drawImage(this.one, 0, 0); this.a.globalAlpha = 1;
    }
    const g = this.g; g.globalAlpha = 1; g.drawImage(this.acc, 0, 0);
    const s = this.sm.getContext('2d'); s.filter = 'blur(7px) brightness(.95) contrast(1.35)'; s.drawImage(this.acc, 0, 0, W / 6, H / 6); s.filter = 'none';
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
function camKeys(K) { return t => { let i = 0; while (i < K.length - 1 && t > K[i + 1][0]) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; if (a === b || t <= a[0]) return a[1]; const u = (b[2] || easeIO)((t - a[0]) / (b[0] - a[0])), v = (p, q) => p.map((x, j) => lerp(x, q[j], u)); return { pos: v(a[1].pos, b[1].pos), at: v(a[1].at, b[1].at), fov: lerp(a[1].fov || 34, b[1].fov || 34, u), roll: lerp(a[1].roll || 0, b[1].roll || 0, u) }; }; }
function valKeys(K) { return t => { let i = 0; while (i < K.length - 1 && t > K[i + 1][0]) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; return a === b || t <= a[0] ? a[1] : lerp(a[1], b[1], smooth((t - a[0]) / (b[0] - a[0]))); }; }
// Captions, measured from the reference: Futura Bold, sentence case, yellow with thick black outline, centre y = 1544, 1-3 words,
// ~0.10 s fade-in that settles from 106% to 100%, no gap between chunks.
function caption(g, chunks, t) {
  const c = chunks.find((c, i) => t >= c.s && t < (chunks[i + 1] && chunks[i + 1].s - c.e < .5 ? chunks[i + 1].s : c.e + .25)); if (!c) return;
  const u = (t - c.s) / .1, k = lerp(1.06, 1, smooth((t - c.s) / .28)); g.save(); g.globalAlpha = clamp(.25 + u); g.translate(W / 2, 1544); g.scale(k, k);
  g.font = '700 74px Futura, "Jost", "Fredoka", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(c.text).width; if (w > 900) g.scale(900 / w, 900 / w);
  g.fillStyle = '#000'; g.strokeStyle = '#0b0a06'; g.lineWidth = 19; g.strokeText(c.text, 0, 3); g.fillStyle = '#e6c044'; g.fillText(c.text, 0, 0); g.strokeStyle = '#e6c044'; g.lineWidth = 2; g.strokeText(c.text, 0, 0); g.restore();
}
