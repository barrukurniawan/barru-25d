// world3d.js - films with the 3D asset pack (src/, loaded as window.Pack3). One scene, one sun, one camera; toon light, cast shadows,
// lens blur per depth zone, motion blur from sub-frames, then the same bloom and paper grain as every other film (Stage.finish).
// render.mjs loads this file and the pack when film.js mentions World3.
const World3 = {
  zones: {}, live: [], sets: {}, current: null, applied: null,
  // o.theme: 'day' | 'sunset' | 'night' | 'dramaticDark', o.ss: drawn pixels per picture pixel (1.5 = smooth ink), o.shadowReach, o.focus: see applySceneTheme
  init(o = {}) {
    this.ss = o.ss || 1.5; this.themeOptions = { shadowReach: o.shadowReach || 16, focus: o.focus || [0, 0, 0] };
    const gl = this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
    gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.setSize((W + PAD * 2) * this.ss, (H + PAD * 2) * this.ss, false); gl.setClearColor(0, 0);
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(Pack3.COMIC_FOV.default, W / H, .3, 900); this.cam.setViewOffset(W, H, -PAD, -PAD, W + PAD * 2, H + PAD * 2);
    for (const z of Pack3.ZONE_ORDER) { const g = this.zones[z] = new THREE.Group(); g.name = 'zone-' + z; this.scene.add(g); }
    this.themeName = o.theme || 'day'; this.theme(this.themeName); return this;
  },
  // change the time of day; cheap, may be called inside drawFrame at a hidden cut
  theme(name, options) { this.themeName = name; if (options) Object.assign(this.themeOptions, options); this.applied = Pack3.applySceneTheme(this.scene, name, this.themeOptions); return this; },
  // asset = result of a factory, of Pack3.tileAlongX, or any THREE.Object3D (a bodyCard). Without z it goes to the usual place of its zone; o: x y z ry s zone set
  add(asset, o = {}) {
    const g = asset.group || asset; g.traverse(c => { if (c.isMesh && c.material.isMeshBasicMaterial && c.material.map) c.userData.isCard = true; });
    const zone = o.zone || g.userData.zDepthZone || 'stage', holder = new THREE.Group(); holder.add(g);
    holder.position.set(o.x || 0, o.y || 0, o.z ?? (o.zone || g.userData.zDepthZone ? Pack3.DEPTH_ZONES[zone].at : 0)); holder.rotation.y = o.ry || 0; holder.scale.setScalar(o.s || 1);
    this.zones[zone].add(holder); if (asset.update) this.live.push({ asset, holder }); if (o.set) (this.sets[o.set] ||= []).push(holder); Pack3.applyPalette(holder, this.themeName); return holder;
  },
  // several places in one film: give objects a set name, show one set at a time (objects without a set are always there)
  show(set) { this.current = set; for (const [name, list] of Object.entries(this.sets)) for (const h of list) h.visible = name === set; return this; },
  // cam(t) -> { pos, at, fov, roll }; o.samples 8-14 in fast moves; o.blur = { 'mid-bg': 3, foreground: 14 } in px (or a function of t); o.pre(t) moves things for this sub-frame
  frame(t, cam, o = {}) {
    const n = o.samples || 1;
    for (let k = 0; k < n; k++) {
      const tt = t + (n > 1 ? (k / n - .5) * (o.shutter ?? .5) / FPS : 0), c = cam(tt), C = this.cam; if (o.pre) o.pre(tt, c); for (const { asset, holder } of this.live) if (holder.visible) asset.update(1 / FPS, tt);
      C.fov = c.fov || Pack3.COMIC_FOV.default; C.position.set(...c.pos); C.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); C.lookAt(...c.at); C.updateProjectionMatrix(); this.draw(typeof o.blur === 'function' ? o.blur(tt) : o.blur);
      Stage.a.globalAlpha = 1 / (k + 1); Stage.a.drawImage(Stage.one, 0, 0); Stage.a.globalAlpha = 1;
    }
    Stage.finish(t);
  },
  paste(px) { const g = Stage.o; g.imageSmoothingQuality = 'high'; g.filter = px > .4 ? `blur(${px.toFixed(2)}px)` : 'none'; g.drawImage(this.gl.domElement, -PAD, -PAD, W + PAD * 2, H + PAD * 2); g.filter = 'none'; },
  // neighbouring zones with the same blur are drawn in one go; the shadow map is made once, while everything is visible
  draw(blur) {
    const S = this.scene, sky = this.applied.sky, bg = S.background, all = Pack3.ZONE_ORDER; Stage.o.fillStyle = '#' + (bg ? bg.getHexString(THREE.LinearSRGBColorSpace) : '000000'); Stage.o.fillRect(0, 0, W, H);
    if (!blur) { this.gl.render(S, this.cam); this.paste(0); return; }
    const runs = []; for (const z of all) { const px = blur[z] || 0, last = runs[runs.length - 1]; if (last && last.px === px) last.zones.push(z); else runs.push({ px, zones: [z] }); }
    S.background = null; this.gl.shadowMap.autoUpdate = false; this.gl.shadowMap.needsUpdate = true; this.gl.render(S, this.cam);
    for (const r of runs) { for (const z of all) this.zones[z].visible = r.zones.includes(z); sky.visible = r.zones.includes('sky'); this.gl.render(S, this.cam); this.paste(r.px); }
    for (const z of all) this.zones[z].visible = true; sky.visible = true; S.background = bg; this.gl.shadowMap.autoUpdate = true;
  },
};
// soft-edged? no: one flat dark ellipse under a drawn figure (a flat card casts no useful shadow of its own)
function contactShadow(rx, rz = rx * .32, color = '#2A2147', op = .42) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(rx, 1, rz), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.position.y = .012; return m; }
