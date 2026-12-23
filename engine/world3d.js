// world3d.js - places built from the 3D asset pack (src/, loaded as window.Pack3), drawn by the ink engine (ink3d.js): brush-like ink from depth
// and corners, two tones with an uneven border, painted surfaces, sun shadows, one real lens. The 3D characters (man3d, bear3d, ...) and drawn
// cards (bodyCard) stand in the same light and on the same ground. render.mjs loads this file and the pack when film.js mentions World3.
const PAINTS = ['plain', 'wood', 'bark', 'stone', 'plaster', 'roof', 'grass', 'earth', 'snow', 'leaf', 'cloth', 'water'];
const WVS = `out vec3 vN,vW,vR,vT; out vec2 vU; out float vD; flat out float vC;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vT=vec3(1.); vU=uv; vC=0.; if(uv.x>1000.){ vC=floor((uv.x-1016.)/16.)+1.; vU.x-=1024.+16.*(vC-1.); }
#ifdef USE_INSTANCING
p=instanceMatrix*p; n=mat3(instanceMatrix)*n; vU+=instanceMatrix[3].xz; vC=float(gl_InstanceID%120)+1.;
#ifdef USE_INSTANCING_COLOR
vT=instanceColor;
#endif
#endif
vR=p.xyz; vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }`;
const WFS = `precision highp float; precision highp sampler2D; in vec3 vN,vW,vR,vT; in vec2 vU; in float vD; flat in float vC; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform vec3 key,sun,rim,rimD,tint,fogC,shadeT,lit,alt; uniform vec2 fogR; uniform float shK,mode,id,edge,rough,rimW,thr,glow,hard,kind,ps,noFog,flatInk,one; uniform sampler2D shT; uniform mat4 shM;
#ifdef CARD
uniform sampler2D map;
#endif
${NOISE}
${HERO_LIGHT}
uniform vec4 lampP[4]; uniform vec3 lampC[4]; vec3 lamps(vec3 c,vec3 w,vec3 n){ for(int i=0;i<4;i++) if(lampP[i].w>0.){ vec3 d=lampP[i].xyz-w; float r=length(d)/lampP[i].w, f=dot(n,d/max(length(d),1e-3)); r+=(fbm(w.xy*2.3+w.zx*1.7)-.5)*.09; float k=(r<.5?.78:r<1.?.4:0.)*smoothstep(-.05,.02,f); c=mix(c,min(mix(c,vec3(dot(c,vec3(.3,.5,.2))),.5)*lampC[i]*2.5+lampC[i]*.07,1.),k); } return c; }
float shadow(vec3 w,float b){ vec4 s=shM*vec4(w,1.); vec3 c=s.xyz/s.w*.5+.5; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.) return 0.; float a=0.; vec2 px=1./vec2(textureSize(shT,0)); for(int i=0;i<9;i++){ vec2 o=(vec2(float(i%3),float(i/3))-1.)*px; a+=step(texture(shT,c.xy+o).x+b*shK,c.z); } return a/9.; }
// flat brush marks; f = fine marks, m = broad ones, both fade out before they get smaller than a pixel
vec3 paint(vec3 c,vec2 q){ float px=max(length(dFdx(q)),length(dFdy(q))), f=1.-smoothstep(.006,.024,px), m=1.-smoothstep(.05,.24,px); int k=int(kind+.5);
 if(k==1||k==2){ if(k==2) q=q.yx; float a=vn(vec2(q.x*1.7,q.y*33.)), b=vn(vec2(q.x*1.2+9.,q.y*19.)), g=vn(vec2(q.x*.8+3.,q.y*5.)); c=mix(c,c*vec3(.9,.87,.88),smoothstep(.55,.6,g)*m); c=mix(c,c*vec3(.66,.6,.64),smoothstep(.7,.75,a)*.8*f); return mix(c,min(c*1.13,1.),smoothstep(.7,.75,b)*.8*f); }
 if(k==3){ c=mix(c,c*vec3(.87,.86,.91),smoothstep(.53,.56,fbm(q*1.5+3.))*m); c=mix(c,min(c*1.07,1.),smoothstep(.62,.65,fbm(q*2.3+11.))*m); return mix(c,c*.7,smoothstep(.86,.9,vn(q*29.))*.8*f); }
 if(k==4){ c=mix(c,c*vec3(.93,.9,.88),smoothstep(.52,.56,fbm(q*vec2(.8,.6)+5.))*m); c=mix(c,min(c*1.05,1.),smoothstep(.64,.67,vn(q*vec2(1.1,4.5)))*m); return mix(c,c*.8,smoothstep(.9,.93,vn(q*vec2(17.,23.)))*.7*f); }
 if(k==5){ c=mix(c,c*vec3(.84,.82,.86),smoothstep(.58,.63,vn(q*vec2(9.,1.6)))*m); return mix(c,min(c*1.1,1.),smoothstep(.72,.77,vn(q*vec2(16.,2.4)+7.))*f); }
 if(k==6){ float n=fbm(q*.42+3.),mm=vn(vec2(q.x*1.4+q.y*.8,q.y*5.-q.x*2.)),v=n+.22*(mm-.5),an=floor(vn(q*1.7)*5.)*.42+.15; vec2 e=vec2(cos(an),sin(an)),z=vec2(dot(q,e),dot(q,vec2(-e.y,e.x))); vec3 g=mix(c*vec3(.8,.9,.84),c,smoothstep(.34,.5,v)); g=mix(g,alt,smoothstep(.55,.72,v)*.6*max(m,.4)); g=mix(g,g*.84,smoothstep(.6,.72,vn(z*vec2(12.,54.)))*.6*f); return mix(g,min(alt*1.08,1.),smoothstep(.64,.74,vn(z*vec2(10.,48.)+31.))*(.3+.4*smoothstep(.4,.6,n))*f); }
 if(k==7){ float n=fbm(q*2.6+9.); c=mix(c*vec3(.87,.85,.87),c,smoothstep(.42,.47,n)*m+1.-m); c=mix(c,min(c*1.09,1.),smoothstep(.6,.64,n)*m); return c*mix(1.,.93+.12*step(.62,vn(q*34.)),f); }
 if(k==8) return mix(c,alt,smoothstep(.55,.59,fbm(q*vec2(.4,1.2)+2.))*.55*m);
 if(k==9){ c=mix(c,c*vec3(.86,.92,.9),smoothstep(.5,.55,fbm(q*1.1+4.))*m); return mix(c,min(c*1.1,1.),smoothstep(.7,.74,vn(q*vec2(9.,15.)))*f); }
 if(k==10){ c=mix(c,c*vec3(.85,.82,.87),smoothstep(.6,.66,vn(vec2(q.x*6.,q.y*.9)))*m); return c; }
 if(k==11) return mix(c,alt,smoothstep(.62,.66,vn(q*vec2(.8,6.)))*.5*m);
 return c; }
void main(){
#ifdef CARD
vec4 k=texture(map,vU); if(k.a<.5) discard;
#endif
if(mode>.5){ o0=vec4(mode>1.5?length(vW-heP.xyz)*.01:gl_FragCoord.z,0.,0.,1.); o1=vec4(0.); return; }
vec3 n=normalize(vN), v=normalize(cameraPosition-vW), c, own=lit; if(!gl_FrontFacing) n=-n; float w=1.;
#ifdef CARD
c=k.rgb/k.a; if(flatInk<.5){ c*=tint; own=c; c*=dim; } else own=c;
#else
if(flatInk>.5) c=lit; else { float nz=(fbm(vR.xy*rough+vR.zx*rough*.7)-.5)*.34*(1.-hard); vec3 B=lit*vT; float tn=fract(sin(vC*12.9898)*437.585); if(vC>.5) B=min(B*(tn<.26?vec3(.86,.85,.89):tn>.74?vec3(1.09,1.07,1.04):vec3(1.)),1.); B=paint(B,vU*ps+vC*vec2(3.7,1.3)); own=B; bool on=dot(n,key)+nz>thr&&keyK>.5;
 if(on&&dot(n,sun)>.02&&shadow(vW+n*.03,.0045)+(fbm(vW.xz*7.+vW.y*5.)-.5)*.3>.5) on=false; c=on?B*litC:B*shadeT; c=mix(c*dim,B,glow);
 float fr=1.-max(dot(n,v),0.); if(dot(n,rimD)+rimAdd*(1.-hard)*2.2>.3&&n.y<.8&&fr>rimW-rimAdd*(1.-hard)+nz*.3&&(rimAdd<=0.||shadow(vW+n*.13,.02)<.5)) c=mix(c,rim,mix(.8,.45,hard));
 if(hard>.5){ vec3 a=n/(abs(n.x)+abs(n.y)+abs(n.z)); vec2 o=a.z<0.?(1.-abs(a.yx))*vec2(a.x<0.?-1.:1.,a.y<0.?-1.:1.):a.xy; vec2 z=floor((o*.5+.5)*31.+.5); w=2.+z.x*32.+z.y; } }
#endif
if(flatInk<.5){ c=lamps(c,vW,normalize(vN)); if(glow<.5) c=hero(c,own,vW,n,v,n.y>.86?2.:hard>.5?rimW+.12:rimW);
#ifdef CARD
 // drawn figures get the edge light too: where the drawing ends on the side of the light
 if(heP.w>0.){ vec3 dx=dFdx(vW),dy=dFdy(vW); vec2 ux=dFdx(vU),uy=dFdy(vU); float D=ux.x*uy.y-ux.y*uy.x; vec3 Tu=(dx*uy.y-dy*ux.y)/D,Tv=(dy*ux.x-dx*uy.x)/D,d=heP.xyz-vW; float L=length(d); d/=L; vec3 q=d-n*dot(d,n); float a=length(q); q=normalize(q+vec3(0.,.25,0.)); vec2 o=vec2(dot(q,Tu)/dot(Tu,Tu),dot(q,Tv)/dot(Tv,Tv)); float e=0.; for(int i=1;i<=4;i++) e+=1.-step(.5,texture(map,vU+o*(.012+.011*float(i))).a); if(e>.5&&dot(d,-v)>-.1&&dot(own,vec3(.34))>.14&&L<heP.w*2.) c=mix(c,heE,.94); }
#endif
 } c=mix(c,fogC,(1.-noFog)*clamp((vD-fogR.x)/(fogR.y-fogR.x),0.,1.)); o0=vec4(c,1.); o1=vec4(id>99.5?id*128.+vC*(1.-one):id,vD,edge+7.*fwidth(vD),w); }`;
// light that adds itself to the picture: strength = vertex colour; it ends softly where it meets a surface (soft = metres), nothing is drawn over what stands in front
const LVS = `out float vD,k; out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; k=color.r; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }`;
const LFS = `precision highp float; precision highp sampler2D; in float vD,k; in vec3 vW; out vec4 o; uniform sampler2D b; uniform vec3 lit; uniform float soft; ${NOISE}
void main(){ vec2 px=1./vec2(textureSize(b,0)), u=gl_FragCoord.xy/vec2(${W}.,${H}.); float f=0.; for(int i=0;i<4;i++){ vec4 m=texture(b,u+(vec2(float(i%2),float(i/2))-.5)*px); float d=m.x<.5?999.:m.y; f+=soft>0.?smoothstep(0.,soft,d-vD):step(vD,d+.04); } o=vec4(lit*k*f*.25*smoothstep(.15,.8,vD)*(.8+.4*vn(vW.xy*1.3+vW.z)),0.); }`;
const World3 = {
  live: [], sets: {}, skins: [], nextId: 100,
  // o.theme: 'day' | 'sunset' | 'night' | 'dramaticDark'; o.focus, o.shadowReach: middle and half size in metres of the area with cast shadows; o.light: 'side' (default) or 'back'
  init(o = {}) {
    Ink3.init({ ss: o.ss || 2, near: o.near || .12, far: 900, shadowMap: 4096, pieces: true }); Pack3.ToonKit.hulls = false; this.scene = Ink3.scene; this.cam = Ink3.cam; this.area = { look: o.focus || [0, 0, 0], reach: o.shadowReach || 16 }; this.light = o.light || 'side';
    Ink3.G.rimD = { value: new V3(1, .1, -1) }; Ink3.G.shadeT = { value: new THREE.Color('#8E86BE') }; this.root = new THREE.Group(); this.scene.add(this.root); return this.theme(o.theme || 'day');
  },
  // change the time of day; cheap, may be called inside drawFrame at a hidden cut. name = one of the four, or an own SceneTheme object
  theme(name, o = {}) {
    if (!this.byMood && this.moodOff) this.moodOff();
    const look = this.look = Pack3.getTheme(name), G = Ink3.G, u = Ink3.p1.u, g = Ink3.p2.u, set = (c, h) => c.value.set(h), d = look.sky.disc, raise = (v, y) => { const q = new V3(...v).normalize(); if (q.y < y) { q.y = 0; q.setLength(Math.sqrt(1 - y * y)); q.y = y; } return q; }; if (o.light) this.light = o.light; if (o.focus) this.area.look = o.focus; if (o.shadowReach) this.area.reach = o.shadowReach;
    this.key = new V3(...look.key.direction); this.sun = this.light === 'back' ? raise(d ? d.direction : look.rim.direction, .42) : raise([look.key.direction[0], look.key.direction[1] * .8, look.key.direction[2]], .42); this.disc = d ? d.direction : [0, -1, 0];
    G.rimD.value.set(...look.rim.direction).normalize(); set(G.rim, look.rim.color); set(G.tint, look.cardTint); set(G.shadeT, look.tones.shade); set(G.fogC, look.fog.color); G.fogR.value.set(look.fog.near, look.fog.far); G.dusk.value.set(look.tones.shade).lerp(new THREE.Color('#FFFFFF'), .35);
    set(u.s0, look.sky.horizon); set(u.s1, look.sky.middle); set(u.s2, look.sky.top); u.disc.value.set(d ? Math.cos(d.size) : 2, d ? .45 : 0); const c = new THREE.Color(d ? d.color : '#000'); u.sunC.value.set(c.r, c.g, c.b); c.set(d ? d.halo : '#000'); u.haloC.value.set(c.r, c.g, c.b); g.glowC.value.set(c.r, c.g, c.b); this.glow = d ? .8 : 0;
    if (this.stars) this.scene.remove(this.stars); const st = look.sky.stars && Pack3.createSky(look).getObjectByName('skyStars'); this.stars = st || null; if (st) { this.dress(st); this.scene.add(st); }
    for (const s of this.skins) this.recolour(s); return this;
  },
  recolour(s) { const L = this.look, pick = (slot, own) => { const c = new THREE.Color(own || L.palette[slot]); return own ? c.multiply(new THREE.Color(L.ownColorTint)) : c; }; if (s.fixed) s.u.lit.value.set(s.fixed); else { s.u.lit.value.copy(pick(s.slot, s.own)); if (s.u.alt) s.u.alt.value.copy(s.alt ? pick(s.alt) : s.u.lit.value.clone().multiplyScalar(1.12)); } if (s.slot === 'boltCore' && !s.light) s.u.lit.value.multiplyScalar(1.6); if (s.light) return; s.u.glow.value = s.slot === 'windowGlow' ? L.glow : /^fire/.test(s.slot) ? 1 : 0; },
  // up to four warm lights (fire, lantern, open door): lamp(0, [x, y, z], radius in metres, colour); radius 0 = off. Call it in drawFrame; a small sine on the radius makes a fire flicker
  lamp(i, pos, radius, color = '#FFB255') { const c = new THREE.Color(color); Ink3.G.lampP.value[i].set(...(pos || [0, 0, 0]), radius || 0); Ink3.G.lampC.value[i].set(c.r, c.g, c.b); return this; },
  // lamp that sits on a socket of an asset and flickers: World3.lampAt(0, candle.sockets.light, 2.4, t). Call it in `pre` of frame after everything is posed
  lampAt(i, socket, radius, t = 0, color) { socket.updateWorldMatrix(true, false); const p = new V3().setFromMatrixPosition(socket.matrixWorld); return this.lamp(i, [p.x, p.y, p.z], radius * (1 + .035 * Math.sin(t * 11 + i * 2) + .025 * Math.sin(t * 17.3 + i)), color); },
  // swap the plain three.js materials of an asset for ink-engine materials; ids decide where a line runs
  dress(root, zone = 'stage') {
    const U = v => ({ value: v }), groups = new Map(), far = { sky: .05, 'far-bg': .07, 'mid-bg': .2 }[zone] || 1, id = k => { if (!groups.has(k)) { groups.set(k, this.nextId); if (++this.nextId > 2000) this.nextId = 100; } return groups.get(k); }, done = new Map(), drop = [];
    root.traverse(m => {
      if (!m.isMesh || m.material.isShaderMaterial) return; const M = m.material, D = m.userData; if (D.isLight) return this.dressLight(m, M, D); if (D.isInk && M.side === THREE.BackSide) return drop.push(m); if (M.isMeshBasicMaterial && M.transparent && !M.map) return drop.push(m);
      const card = M.isMeshBasicMaterial && M.map, flat = M.isMeshBasicMaterial && !M.map, self = /^(bolt|boltCore|bubble|drops)$/.test(D.colorSlot), k = m.geometry.uuid + M.uuid; if (!card && D.castShadow !== false && m.castShadow || card) m.layers.enable(1); if (done.has(k)) { m.material = done.get(k); return; }
      const u = { lit: U(new THREE.Color()), alt: U(new THREE.Color()), id: U(card ? 23 : flat ? 22 : D.inkGroup === 'none' ? 21 : id(D.inkGroup || m.uuid)), edge: U(D.edge ?? (zone === 'stage' || zone === 'foreground' ? .06 : 1.2)), rough: U((D.rough ?? 3) * (D.edge ? 1 : far)), rimW: U(D.rimW ?? .8), thr: U(D.thr ?? .1), glow: U(0), hard: U(D.hardEdges ? 1 : 0), kind: U(Math.max(0, PAINTS.indexOf(D.paint))), ps: U((D.paintScale ?? 1) * (D.edge ? 1 : far)), noFog: U(M.fog === false ? 1 : 0), one: U(D.oneBody ? 1 : 0), flatInk: U(flat || self || card && D.unlit ? 1 : 0) };
      if (card) { u.map = U(M.map); u.kind.value = 0; } for (const g in Ink3.G) u[g] = Ink3.G[g];
      const n = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: WVS, fragmentShader: WFS, side: card ? THREE.DoubleSide : M.side, defines: card ? { CARD: 1 } : {}, uniforms: u }); n.depthTest = M.depthTest; n.polygonOffset = M.polygonOffset; n.polygonOffsetFactor = M.polygonOffsetFactor; n.polygonOffsetUnits = M.polygonOffsetUnits; m.material = n; done.set(k, n);
      const skin = { u, slot: D.colorSlot, own: M.userData.ownColor, alt: D.paintAlt, fixed: flat ? '#' + M.color.getHexString(THREE.LinearSRGBColorSpace) : card ? '#ffffff' : null }; this.skins.push(skin); this.recolour(skin);
    });
    for (const m of drop) m.parent.remove(m); return root;
  },
  dressLight(m, M, D) {
    const U = v => ({ value: v }), u = { b: U(Ink3.rt.textures[1]), lit: U(new THREE.Color()), soft: U(D.soft ?? .3) }; Ink3.lights = true; m.layers.set(2);
    m.material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: LVS, fragmentShader: LFS, uniforms: u, vertexColors: true, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true });
    const skin = { u, slot: D.colorSlot, own: M.userData.ownColor, light: true }; this.skins.push(skin); this.recolour(skin);
  },
  // asset = result of a factory or of Pack3.tileAlongX, a 3D character (man3d, bear3d, any Rig), or a THREE.Object3D (a bodyCard).
  // Without z it goes to the usual place of its zone. o: x y z ry s zone set
  add(asset, o = {}) {
    let h; const rig = asset instanceof Rig; if (rig) { h = asset.root; asset.place = o.set || null; }
    else { const g = asset.group || asset, zone = o.zone || g.userData.zDepthZone; h = new THREE.Group(); h.add(g); this.dress(g, zone); this.root.add(h); if (zone && o.z === undefined) o = { ...o, z: Pack3.DEPTH_ZONES[zone].at }; if (asset.update) { let flat = false; g.traverse(m => { if (m.userData.faces) flat = true; }); this.live.push({ asset, h, flat }); } }
    h.position.set(o.x || 0, o.y || 0, o.z || 0); h.rotation.set(0, o.ry || 0, 0); h.scale.setScalar(o.s || 1); if (o.set) (this.sets[o.set] ||= []).push(rig ? { set visible(v) { asset.on = v; } } : h); return h;
  },
  // endless ground from the lens to the horizon, a little lower than the strips, so that no empty band shows behind them. slot = 'grass', 'soil', 'snow', 'mortar', 'waterBase' ...
  floor(slot = 'grass', o = {}) { const g = new THREE.Group(), kit = new Pack3.ToonKit(o), geo = new THREE.CircleGeometry(420, 96).rotateX(-Math.PI / 2); geo.deleteAttribute('uv'); g.add(kit.mesh(geo, slot, 'floor', { castShadow: false, inkGroup: 'none', ...(o.alt ? { paintAlt: o.alt } : {}) })); return this.add(g, { y: -.3, z: 0, ...o, zone: 'stage' }); },
  // several places in one film: give objects a set name, show one set at a time (objects without a set are always there)
  show(set) { for (const [name, list] of Object.entries(this.sets)) for (const h of list) h.visible = name === set; return this; },
  // cam(t) -> { pos, at, fov, roll, focus, bg, fg, lw }: focus = sharp distance (default: distance to `at`), bg / fg = blur in px far away / close to the lens, lw = line width in px
  // o.cuts = [seconds of the cuts]: motion blur never mixes the pictures before and after a cut; o.samples 8-14 in fast moves; o.pre(t, c) poses and moves things for this sub-frame; o.bg, o.fg, o.lw = defaults for the shot
  frame(t, cam, o = {}) {
    const n = o.samples || 1; for (let k = 0; k < n; k++) {
      let tt = t + (n > 1 ? ((k + .5) / n - .5) * (o.shutter ?? .5) / FPS : 0); for (const x of o.cuts || []) if (t >= x && tt < x) tt = x + 1e-4; else if (t < x && tt >= x) tt = x - 1e-4; const c = cam(tt); if (o.pre) o.pre(tt, c); const shot = { up: [Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0], focus: Math.hypot(...c.pos.map((v, i) => v - c.at[i])), bg: o.bg ?? 6, fg: o.fg ?? 16, lw: o.lw ?? 2, fov: Pack3.COMIC_FOV.default, look: this.area.look, lookR: this.area.reach, lookD: 60, key: this.key, sun: this.sun, sunV: this.disc, glow: this.glow, ...c }, C = Ink3.aim(shot); let flash = 0;
      for (const { asset, h, flat } of this.live) if (h.visible) { if (asset.center) this.surround(asset, h, C); asset.update(1 / FPS, tt); if (flat) Pack3.faceCamera(h, C, shot.focus); if (asset.flash > flash) flash = asset.flash; } Ink3.G.time.value = tt; if (Ink3.fx) Ink3.fx.tick(tt);
      this.lightning(flash, () => Ink3.one(shot));
      Stage.a.globalAlpha = 1 / (k + 1); Stage.a.drawImage(Stage.gl.domElement, 0, 0, W, H);
    }
    Stage.a.globalAlpha = 1; Stage.finish(t);
  },
  // rain, snow, embers: the filled box stays in front of the lens, and no drop comes closer than the asset allows
  surround(asset, h, C) { h.updateWorldMatrix(true, false); const p = h.worldToLocal(C.position.clone()), d = C.getWorldDirection(new V3()).transformDirection(h.matrixWorld.clone().invert()), l = Math.hypot(d.x, d.z) || 1, r = Math.max(0, asset.meta.boundingSize.depth / 2 - 1.5); asset.eye = [p.x, p.y, p.z]; asset.center = [p.x + d.x / l * r, p.z + d.z / l * r]; },
  // asset.flash 0-1 = a lightning strikes: for this one picture the dark side of everything gets bright and cold
  lightning(k, draw) { const u = Ink3.p2.u, dim = Ink3.G.dim.value, was = dim.clone(); u.flashK.value = k; if (k > 0) { const c = new THREE.Color(this.look.palette.bolt); u.flashC.value.set(c.r, c.g, c.b).lerp(new V3(1, 1, 1), .45); if (Ink3.fx) dim.lerp(new V3(1, 1.05, 1.2), k * .6); } draw(); u.flashK.value = 0; dim.copy(was); },
};
// flat dark ellipse under a drawn figure, for shots without sun shadows (World3 draws real ones and leaves this out)
function contactShadow(rx, rz = rx * .32, color = '#2A2147', op = .42) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(rx, 1, rz), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.position.y = .012; return m; }
