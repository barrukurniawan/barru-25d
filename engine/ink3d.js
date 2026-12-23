// ink3d.js - characters with real volume in the ink look: signed-distance shapes -> mesh with bones, ink fur, 2-tone toon light, drawn decals,
// sun shadows, ink lines from depth, lens blur, motion blur. The camera can go anywhere, also all the way round.
// Units are metres, y is up. Everything is drawn by code; no model files.
const V3 = THREE.Vector3, Quat = THREE.Quaternion, v3 = a => a.isVector3 ? a.clone() : new V3(...a), rgb3 = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// ---------- shapes (signed distance) ----------
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const sd = {
  ell: (c, r) => (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = len3(a, b, d), k1 = len3(a / r[0], b / r[1], d / r[2]); return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1; },
  cap: (a, b, ra, rb = ra) => { const B0 = b[0] - a[0], B1 = b[1] - a[1], B2 = b[2] - a[2], L = B0 * B0 + B1 * B1 + B2 * B2 || 1; return (x, y, z) => { const p = x - a[0], q = y - a[1], s = z - a[2], h = Math.max(0, Math.min(1, (p * B0 + q * B1 + s * B2) / L)); return len3(p - B0 * h, q - B1 * h, s - B2 * h) - (ra + (rb - ra) * h); }; },
  add: (L, k) => (x, y, z) => { let d = 9; for (let i = 0; i < L.length; i++) { const e = L[i](x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; },
  cut: (f, g, k) => (x, y, z) => { const a = f(x, y, z), b = -g(x, y, z), h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; }
};
const mirror = f => [f(1), f(-1)];
// shape -> smooth triangle mesh (surface nets); s = cell size
function nets(f, lo, hi, s) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), nx = n[0], nxy = n[0] * n[1], D = new Float32Array(nxy * n[2]), id = new Int32Array(D.length).fill(-1), P = [], T = [];
  for (let k = 0, m = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < nx; i++, m++) D[m] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const off = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1], E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < nx - 1; i++) { const m = i + nx * j + nxy * k; let neg = 0; for (let q = 0; q < 8; q++) if (D[m + off[q]] < 0) neg++; if (!neg || neg === 8) continue;
    let c = 0, x = 0, y = 0, z = 0; for (const [a, b] of E) { const da = D[m + off[a]], db = D[m + off[b]]; if (da < 0 !== db < 0) { const t = da / (da - db); c++; x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; } }
    id[m] = P.length / 3; P.push(lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s); }
  const st = [1, nx, nxy]; for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < nx - 1; i++) { const m = i + nx * j + nxy * k, d = D[m] < 0; for (let a = 0; a < 3; a++) { if (d === D[m + st[a]] < 0) continue; const u = st[(a + 1) % 3], v = st[(a + 2) % 3], q = [id[m], id[m - u], id[m - u - v], id[m - v]]; d ? T.push(q[0], q[1], q[2], q[0], q[2], q[3]) : T.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
  const N = new Float32Array(P.length), e = s * .5; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = len3(a, b, c) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = c / l; }
  return { P, N, T };
}
const ofGeo = g => { const i = g.index; return { P: Array.from(g.attributes.position.array), N: Array.from(g.attributes.normal.array), T: i ? Array.from(i.array) : Array.from({ length: g.attributes.position.count }, (_, k) => k) }; };
const ballM = (c, r, sg = 28) => { const g = new THREE.SphereGeometry(1, sg, Math.round(sg * .7)), m = ofGeo(g); for (let i = 0; i < m.P.length; i += 3) for (let k = 0; k < 3; k++) { m.N[i + k] = m.P[i + k] / r[k]; m.P[i + k] = c[k] + m.P[i + k] * r[k]; } return m; };
// tube through points with a radius function r(u): horns, claws, teeth, lips, straps
function tubeM(pts, r, seg = 12, sides = 9, flat = 1) { const C = pts.length > 2 ? new THREE.CatmullRomCurve3(pts.map(v3)) : new THREE.LineCurve3(...pts.map(v3)), F = C.computeFrenetFrames(seg), P = [], N = [], T = []; for (let i = 0; i <= seg; i++) { const c = C.getPointAt(i / seg), R = r(i / seg); for (let j = 0; j < sides; j++) { const a = j / sides * TAU, n = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a) * flat); P.push(c.x + n.x * R, c.y + n.y * R, c.z + n.z * R); n.normalize(); N.push(n.x, n.y, n.z); if (i < seg) { const p = i * sides + j, q = i * sides + (j + 1) % sides; T.push(p, q, p + sides, q, q + sides, p + sides); } } } return { P, N, T }; }
const hornM = (a, b, bend, r0, seg = 10) => tubeM([a, a.map((v, i) => (v + b[i]) / 2 + bend[i]), b], u => r0 * Math.pow(1 - u, .62) + .0015, seg, 10);
// pull a point onto the skin of a shape, h above it: for cuts, scars, straps
const gradOf = (f, q, e = .003) => { const g = [0, 1, 2].map(k => { const a = [...q], b = [...q]; a[k] += e; b[k] -= e; return f(...a) - f(...b); }), l = len3(...g) || 1; return g.map(v => v / l); };
const onto = (f, p, h = 0, n = 8) => { const q = [...p], e = .003; for (let i = 0; i < n; i++) { const d = f(...q) - h, g = [0, 1, 2].map(k => { const a = [...q], b = [...q]; a[k] += e; b[k] -= e; return f(...a) - f(...b); }), l = len3(...g) || 1; for (let k = 0; k < 3; k++) q[k] -= g[k] / l * d; } return q; };
// flat or thick ribbon that lies on a skin: P = points, N = skin normals, w(u) half width, th(u) half thickness (0 = flat stroke)
function lockM(P, N, w, th, sides = 6) { const n = P.length, o = { P: [], N: [], T: [] }, k = th ? sides : 2, S = new V3(), U = new V3(), D = new V3(); for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], u = i / (n - 1), W = w(u), Q = th ? th(u) : 0; D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); S.crossVectors(D, U.set(...N[i])).normalize(); U.crossVectors(S, D).normalize(); for (let j = 0; j < k; j++) { const t = th ? j / k * TAU : j * Math.PI, c = Math.cos(t), s = th ? Math.sin(t) : 0; o.P.push(P[i][0] + S.x * c * W + U.x * s * Q, P[i][1] + S.y * c * W + U.y * s * Q, P[i][2] + S.z * c * W + U.z * s * Q); const m = th ? [S.x * c * .6 + U.x * s, S.y * c * .6 + U.y * s, S.z * c * .6 + U.z * s] : [U.x, U.y, U.z], l = len3(...m) || 1; o.N.push(m[0] / l, m[1] / l, m[2] / l); if (i < n - 1 && (th || !j)) { const p = i * k + j, q = i * k + (j + 1) % k; o.T.push(p, q, p + k, q, q + k, p + k); } } } return o; }
// ink stroke pressed onto a skin: rough points are pulled to the surface
const skinLine = (f, pts, w, h = .0008) => { const C = new THREE.CatmullRomCurve3(pts.map(v3)).getPoints(pts.length * 4).map(q => onto(f, [q.x, q.y, q.z], h)); return lockM(C, C.map(q => gradOf(f, q)), u => w * Math.pow(Math.sin(Math.PI * (.05 + u * .9)), .8)); };
const joinM = L => { const o = { P: [], N: [], T: [] }; for (const m of L) { const b = o.P.length / 3; for (const v of m.P) o.P.push(v); for (const v of m.N) o.N.push(v); for (const v of m.T) o.T.push(v + b); } return o; };
// ---------- shaders ----------
const NB = 48, NBX = 64, NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){return .55*vn(p)+.28*vn(p*2.1+7.)+.17*vn(p*4.3+3.);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}`;
const GROUND = `uniform vec4 soil; uniform vec3 gA,gB,gC,gS;
// soil.xy = head end, soil.z = +1/-1 length direction along x, soil.w = amount 0..1
float soilD(vec2 p){ vec2 q=(p-soil.xy)*vec2(soil.z,1.); float d=seg(q,vec2(-.12,0.),vec2(.95,0.))-.25; vec2 m=vec2(q.x,abs(q.y)); d=min(d,seg(m,vec2(.42,.2),vec2(.42,.5))-.13); d=min(d,seg(m,vec2(.42,.5),vec2(.02,.52))-.13); d=min(d,seg(m,vec2(.0,.0),vec2(.05,.5))-.07); d=min(d,seg(q,vec2(.95,0.),vec2(1.6,-.1))-.14); d=min(d,seg(q,vec2(1.15,.15),vec2(1.32,.58))-.13); d=min(d,seg(m,vec2(.16,.1),vec2(.2,.4))-.2); if(soil.w>1.5) d=min(d,seg(q,vec2(-.3,-1.6),vec2(.5,-.5))-.85); d+=((fbm(p*7.)-.5)*.2+(vn(p*vec2(30.,44.))-.5)*.1+(vn(p*95.)-.5)*.05)*smoothstep(-.17,-.05,d); return d+max(0.,1.-soil.w)*3.; }
vec3 grassC(vec2 p,float sh){ float n=fbm(p*.42+3.), m=vn(vec2(p.x*1.4+p.y*.8,p.y*5.-p.x*2.)), v=n+.22*(m-.5), an=floor(vn(p*1.7)*5.)*.42+.15; vec2 e=vec2(cos(an),sin(an)), q=vec2(dot(p,e),dot(p,vec2(-e.y,e.x))); float s1=vn(q*vec2(24.,105.)), s2=vn(q*vec2(20.,92.)+31.); vec3 c=mix(gC,gA,smoothstep(.34,.5,v)); c=mix(c,gB,smoothstep(.55,.72,v)*.55); c=mix(c,gC*.9,smoothstep(.6,.72,s1)*.45); c=mix(c,vec3(.86,.68,.38),smoothstep(.66,.76,s2)*(.3+.5*smoothstep(.4,.6,n))); vec3 s=mix(gS,gS*1.16,step(.5,m)); return mix(c,s,sh); }
vec3 soilC(vec2 p,float sh){ float n=fbm(p*5.+9.); vec3 c=mix(vec3(.31,.2,.165),vec3(.42,.28,.215),smoothstep(.42,.5,n)); c*=.94+.12*step(.62,vn(p*46.)); return mix(c,vec3(.17,.15,.17)*(.9+.25*step(.5,n)),sh); }`;
const VS3 = `uniform mat4 bones[${NB}]; in vec4 bi; in vec4 bw; in vec3 col; in vec3 colS; out vec3 vN,vC,vS,vW,vR,vRn; out float vD;
#ifdef TUFT
in vec4 q; in vec3 at; in vec3 sz; in vec3 sn; out float vH; vec3 rot(vec4 q, vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
#endif
${NOISE}
#if defined(GRASS)||defined(ONSOIL)
${GROUND} uniform float time;
#endif
#ifdef DRAPE
// loose cloth over legs: a point that a thigh or a shin has reached moves outwards until it lies on the leg; what is under the floor lies on the floor
uniform vec4 drA[6]; uniform vec4 drB[6]; uniform float drF; uniform vec2 drT; uniform mat3 drM;
vec3 drape(mat4 M, vec3 p){ vec3 w=(M*vec4(p,1.)).xyz, d=normalize(drM*vec3(p.x,0.,p.z+.0001)); float t=0.; for(int j=0;j<6;j++) for(int i=0;i<=8;i++){ vec4 c=mix(drA[j],drB[j],float(i)/8.); vec3 m=c.xyz-w; float a=dot(m,d), q=length(m-a*d)/c.w; t=max(t,(a+c.w)*(1.-smoothstep(1.,2.7,q))); } w+=d*t*(1.-smoothstep(drT.x-drT.y,drT.x,p.y)); float u=drF+.012-w.y; if(u>-.03) w.y=drF+.012+.03*exp(-max(0.,u+.03)*14.)*.999; return w; }
#endif
void main(){ vec3 p=position,n=normal;
#ifdef TUFT
vec3 lp=p*sz; vH=p.y; p=at+rot(q,lp); n=sn;
#endif
#ifdef GRASS
if(soil.w>.5&&soil.w<1.5){ float k=soilD(at.xz); if(k<.07&&k>.0){ p.xz=at.xz+(p.xz-at.xz)*1.5; p.y*=1.35; } } float so=soil.w>.5?soilD(at.xz):9.; if(so<.012) p=at-vec3(0.,1.,0.); else p.xz+=vH*vH*sz.y*.22*vec2(sin(time*2.1+at.x*1.3+at.z),cos(time*1.7+at.z*1.1));
#endif

#ifdef ONSOIL
if(soilD(p.xz)>-.03) p.y-=1.;
#endif
vR=p; vRn=n; mat4 M=bw.x*bones[int(bi.x)]+bw.y*bones[int(bi.y)]+bw.z*bones[int(bi.z)]+bw.w*bones[int(bi.w)]; vec4 w=M*vec4(p,1.);
#ifdef TUFT
vW=w.xyz; vR=at;
#else
vW=w.xyz;
#endif
vN=normalize(mat3(M)*n);
#ifdef DRAPE
{ vec3 t1=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),t2=cross(n,t1),a=drape(M,p),q=cross(drape(M,p+t1*.006)-a,drape(M,p+t2*.006)-a); if(distance(a,w.xyz)>.001&&length(q)>1e-7) vN=normalize(mix(vN,normalize(q),smoothstep(.001,.01,distance(a,w.xyz)))); w.xyz=a; vW=a; }
#endif
 vC=col; vS=colS; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }`;
// Mood lighting (light3d.js), all off by default. he* = the hero light of a scene: position + reach, colour, edge colour, own shadow map (distance / 100).
// dim = colour of everything the light does not reach, litC = strength of the sun side, keyK 0 = the main light is off, rimAdd = wider edge light
const HERO_LIGHT = `uniform vec4 heP; uniform vec3 heC,heE,dim,litC; uniform float keyK,rimAdd,heRim,rimSh,heCone; uniform sampler2D heT; uniform mat4 heM;
float heroSh(vec3 w,float b){ vec4 s=heM*vec4(w,1.); if(s.w<=.01) return 0.; vec2 c=s.xy/s.w*.5+.5; if(c.x<.001||c.x>.999||c.y<.001||c.y>.999) return 0.; float a=0., d=(length(w-heP.xyz)-b)*.01; vec2 px=1.3/vec2(textureSize(heT,0)); for(int i=0;i<9;i++) a+=step(texture(heT,c+(vec2(float(i%3),float(i/3))-1.)*px).x,d); return a/9.; }
vec3 hero(vec3 c,vec3 B,vec3 w,vec3 n,vec3 v,float rw){ if(heP.w<=0.) return c; vec3 d=heP.xyz-w; float L=length(d); d/=max(L,1e-3); float r=L/heP.w+(fbm(w.xy*2.1+w.zx*1.6)-.5)*.1, f=dot(n,d), bk=smoothstep(-.15,.55,dot(d,-v));
 if(r<1.&&f>.02&&d.y>heCone){ float s=heroSh(w+n*.03,.05)+(fbm(w.xz*6.+w.y*5.)-.5)*.25; if(s<.5){ float k=heCone>-1.5||r<.4?1.:r<.7?.68:.36; k*=f<.3?.72:1.; vec3 g=mix(B,vec3(dot(B,vec3(.3,.5,.2))),.3); vec3 hc=heCone>-1.5?heC*mix(vec3(1.2,1.16,.9),vec3(1.06,.74,.82),smoothstep(.2,.8,r)):heC; c=mix(c,g*hc*1.7+hc*.06,k); } }
 if(rw<1.5&&bk>.02&&r<2.4&&f>-.38){ float fr=1.-max(dot(n,v),0.); if(fr>mix(.96,rw-heRim,bk)+.05*(fbm(w.xy*9.)-.5)&&heroSh(w+n*.12,.34)<.5) c=mix(c,heE,.97*smoothstep(2.4,1.2,r)); }
 return c; }`;
const FS3 = `precision highp float; precision highp sampler2D; in vec3 vN,vC,vS,vW,vR,vRn; in float vD; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
#ifdef TUFT
in float vH;
#endif
#ifdef CROWD
flat in float vI;
#endif
#ifdef HANDP
uniform float part;
#endif
#ifdef FLAT
// ik* = the drawn shadow of one person: a light of its own high in front of the chest, so chin, collar, tape and sleeves always throw a hard shadow. ikC = colour of the shadow (times own colour)
uniform sampler2D ikT; uniform mat4 ikM; uniform vec3 ikD,ikC; uniform vec3 ikS; uniform vec4 cool;
float inkSh(vec3 w){ vec4 s=ikM*vec4(w,1.); vec3 c=s.xyz*.5+.5; if(c.x<.004||c.x>.996||c.y<.004||c.y>.996) return 0.; vec2 T=vec2(textureSize(ikT,0)), q=c.xy*T-.5, i=floor(q), f=q-i; float a=0., W=0.; for(int y=-2;y<=3;y++) for(int x=-2;x<=3;x++){ vec2 d=vec2(x,y)-f; float k=exp(-dot(d,d)*.42); vec4 q2=texelFetch(ikT,ivec2(i)+ivec2(x,y),0); a+=ikS.z>.5&&q2.y>.5?0.:k*step(q2.x+ikS.x,c.z); W+=k; } return a/W; }
#endif
uniform vec3 key,sun,rim,dusk,rimD,tint,fogC; uniform vec2 fogR; uniform float shK; uniform float mode,id,unlit,rimW,rimT,edge,rough,sunOn,thr,amb,ambOn; uniform sampler2D shT; uniform mat4 shM;
#ifdef WET
uniform vec4 wet; uniform vec3 wetB,wetS;
#endif
#ifdef DECAL
uniform sampler2D dec; uniform vec4 dbox; uniform float dmode, wound; uniform vec3 wc; uniform vec2 dax;
#endif
${NOISE}
#ifdef GROUNDC
${GROUND}
#endif
${HERO_LIGHT}
uniform vec4 lampP[4]; uniform vec3 lampC[4]; vec3 lamps(vec3 c,vec3 w,vec3 n){ for(int i=0;i<4;i++) if(lampP[i].w>0.){ vec3 d=lampP[i].xyz-w; float r=length(d)/lampP[i].w, f=dot(n,d/max(length(d),1e-3)); r+=(fbm(w.xy*2.3+w.zx*1.7)-.5)*.09; float k=(r<.5?.78:r<1.?.4:0.)*smoothstep(-.05,.02,f); c=mix(c,min(mix(c,vec3(dot(c,vec3(.3,.5,.2))),.5)*lampC[i]*2.5+lampC[i]*.07,1.),k); } return c; }
float shadow(vec3 w,float b){ vec4 s=shM*vec4(w,1.); vec3 c=s.xyz/s.w*.5+.5; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.) return 0.; float a=0.; for(int i=0;i<9;i++){ vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)/2048.; a+=step(texture(shT,c.xy+o).x+b*shK,c.z); } return a/9.; }
void main(){
#ifdef FLAT
if(mode>.5&&mode<1.5){ o0=vec4(gl_FragCoord.z,ikS.z,0.,1.); o1=vec4(0.); return; } // ikS.z: the face throws no shadow on itself (no patch under the nose)
#endif
if(mode>.5){ o0=vec4(mode>1.5?length(vW-heP.xyz)*.01:gl_FragCoord.z,0.,0.,1.); o1=vec4(0.); return; }
vec3 n=normalize(vN), v=normalize(cameraPosition-vW); vec3 c, own=vec3(.5); float ID=id;
#ifdef CROWD
ID=vI;
#endif
#ifdef GROUNDC
#ifdef GRASS
{ float sh=smoothstep(.3,.6,shadow(vC,.004)); c=grassC(vC.xz,sh); float hh=h2(floor(vC.xz*997.)); c=mix(c*.84,mix(c*1.08,hh>.8?vec3(.93,.68,.4):gB,(hh>.8?.6:.22)*(1.-sh)),vH); }
#else
{ float sh=smoothstep(.35,.55,shadow(vW,.004)); float d=soilD(vW.xz);
#ifdef SOIL
if(d>.0) discard; if(soil.w>1.5){ vec2 q=(vW.xz-soil.xy-vec2(.02,-.17))*vec2(.72,1.55); sh=max(sh,smoothstep(.02,-.02,length(q)-.34+(fbm(vW.xz*9.)-.5)*.16)); } c=soilC(vW.xz,sh); if(dot(n,key)<.55) c*=.72; if(dot(n,sun)>.72&&sh<.5) c=mix(c,vec3(.62,.42,.31),.55);
#else
c=grassC(vW.xz,sh); if(d<.03) c=mix(c*.55,c,smoothstep(.0,.03,d)); if(d<0.) c=soilC(vW.xz,sh); float R=length(vW.xz); if(R>30.) c=mix(c,vec3(.62,.6,.84),smoothstep(30.,31.,R));
#endif
}
#endif
#else
if(unlit>.5) c=vC; else { float nz=(fbm(vR.xy*rough+vR.zx*rough*.7)-.5)*.34;
#ifdef SKIN
nz*=.22;
#endif
float l=dot(n,key)+nz; vec3 B=vC,S=vS;
#ifdef WET
{ float a=wet.x*smoothstep(wet.y-.004,wet.y+.006,vR.y)*(.72+.28*smoothstep(.0,.03,vR.y-wet.y)); if(a<.04) discard; float gl=smoothstep(.17,.07,abs(fract(vR.y*24.+wet.z*.8)-.5)); B=mix(wetB,mix(mix(wetB,vC,.62),vec3(1.),gl*.9),a); S=mix(wetS,mix(mix(wetS,vS,.62),vec3(.86,.93,1.),gl*.9),a); }
#endif
#ifdef DECAL
vec4 k; if(dmode<.5){ vec2 u=vec2((vR.x-dbox.x)/dbox.z,(vR.y-dbox.y)/dbox.w); u.x=vRn.z<0.?(1.-u.x)*.5:.5+u.x*.5; k=texture(dec,u); } else { vec2 u=vec2(atan(vR.x-dax.x,vR.z-dax.y)/6.28318+.5,(vR.y-dbox.y)/dbox.w); k=texture(dec,u); } k.rgb/=max(k.a,.001); vec3 kS=k.rgb*vec3(.66,.56,.64); B=mix(B,k.rgb,k.a); S=mix(S,kS,k.a);
#endif
#ifdef FLAT
// drawn look: one even colour per piece, no light and shade on the body; only a thin edge light, and a hard patch where the hero light really falls on it
vec3 fn=dot(n,v)<0.?-n:n; float sd=smoothstep(.40,.60,inkSh(vW+fn*.004))*smoothstep(.02,.10,dot(fn,ikD));
// side that looks away from the lamp: one hard strip along the outline
if(heP.w>0.&&ikS.y>0.){ vec3 d=normalize((heP.xyz-vW)*vec3(1.,.35,1.)), q=d-v*dot(d,v); float L=length(q); if(L>.2) sd=max(sd,smoothstep(ikS.y,ikS.y+.015,-dot(fn,q/L))); }
own=B; c=B*mix(dim,vec3(1.),.35)*mix(vec3(1.),ikC,sd); own=mix(own,c,sd); }
#elif defined(SKIN)
// skin: clean terminator, soft rim on the silhouette only. No noise and no hard threshold, so no jagged bright line on the bridge of the nose or along the hair. A cast shadow counts only where the skin looks to the sun: with the sun behind the head the whole face keeps one even tone
float litS=smoothstep(thr-.014,thr+.014,l)*step(.5,keyK), occ=sunOn*smoothstep(.2,.8,shadow(vW+n*.03,.006))*smoothstep(.04,.32,dot(n,sun)); own=B; c=mix(S,B*mix(litC,vec3(1.),occ),litS); c=mix(c,c*dusk,max(occ*.85,amb*ambOn))*dim;
if(rimW<1.5) c=mix(c,min(rim,vec3(1.2)),.7*smoothstep(rimW-.1-rimAdd*.3,.985,1.-max(dot(n,v),0.))*smoothstep(-.02,.42,dot(n,rimD)+rimAdd*.5)*(1.-smoothstep(.2,.8,shadow(vW+n*.13,.013)))); }
#else
bool lit=l>thr&&keyK>.5; float occ=sunOn*smoothstep(.3,.7,shadow(vW+n*.03,.006)); own=B; c=lit?B*mix(litC,vec3(1.),occ):S; c=mix(c,c*dusk,max(occ*.85,amb*ambOn));
float fr=1.-max(dot(n,v),0.); if(dot(n,rimD)+rimAdd*1.9>.05&&fr>rimW-rimAdd+nz*.3&&(rimAdd>0.?rimSh>0.||shadow(vW+n*.13,.013)<.5:occ<.5)) c=mix(c,rim,rimSh>0.?.92*max(1.-shadow(vW+n*.13,.013),rimSh):.92); else c*=dim; }
#endif
#endif
c=lamps(c*tint,vW,normalize(vN)); 
#ifdef FLAT
if(cool.w>.5){ vec3 fn=dot(n,v)<0.?-n:n; float e=dot(fn,v); if(e>.34&&e<.52&&fn.y>-.35) c=mix(c,cool.rgb,.92); }
if(unlit<.5&&heP.w>0.){ vec3 fn=dot(n,v)<0.?-n:n, d=heP.xyz-vW; float L=length(d); d/=max(L,1e-3); float r=L/heP.w; vec3 h=normalize(d*vec3(1.,.5,1.)), q=h-v*dot(h,v); float g=length(q), f=dot(fn,q/max(g,1e-3)); if(g>.12&&r<2.4&&f>rimT&&heroSh(vW+fn*.1,.2)<.5) c=mix(c,min(heE,vec3(1.3)),.97*smoothstep(2.4,1.6,r)); }
#elif defined(SKIN)
c=hero(c,own,vW,dot(n,v)<0.?-n:n,v,2.); if(heP.w>0.&&rimW<1.5){ vec3 d=heP.xyz-vW; float L=length(d); d/=max(L,1e-3); c=mix(c,min(heE,vec3(1.25)),.7*smoothstep(rimW-heRim*.5,.985,1.-max(dot(n,v),0.))*smoothstep(-.15,.55,dot(d,-v))*smoothstep(-.1,.4,dot(n,d)+.1)*smoothstep(2.4,1.2,L/heP.w)*(1.-smoothstep(.2,.8,heroSh(vW+n*.12,.34)))); }
#else
if(unlit<.5) c=hero(c,own,vW,dot(n,v)<0.?-n:n,v,rimW);
#endif
 c=mix(c,fogC,clamp((vD-fogR.x)/(fogR.y-fogR.x),0.,1.)); o0=vec4(c,1.);
#ifdef HANDP
o1=vec4(ID,vD,edge,part); }
#elif defined(DRAWN)
o1=vec4(ID,vD,edge,1.3); }
#else
o1=vec4(ID,vD,edge,1.); }
#endif
`;
// ---------- stage ----------
const Ink3 = {
  G: null, scene: new THREE.Scene(), cam: null, env: new THREE.Group(), rigs: [],
  init(o = {}) {
    const U = v => ({ value: v }), C = h => U(new THREE.Color(h)); this.k = o.ss || 2; const k = this.k, gl = Stage.gl; gl.setPixelRatio(1); gl.setSize(W, H, false); gl.getContext().getExtension('EXT_color_buffer_float');
    this.G = { key: U(new V3(.5, .7, .5).normalize()), sun: U(new V3(-.35, .5, -.8).normalize()), tint: C('#FFFFFF'), fogC: C('#FFFFFF'), fogR: U(new THREE.Vector2(1e6, 2e6)), shK: U(1), lampP: U([0, 0, 0, 0].map(() => new THREE.Vector4(0, 0, 0, 0))), lampC: U([0, 0, 0, 0].map(() => new V3())), rim: C('#FFB26B'), dusk: C('#BBA3A3'), mode: U(0), shT: U(null), shM: U(new THREE.Matrix4()), soil: U(new THREE.Vector4(0, 0, 1, 0)), gA: C('#94A35C'), gB: C('#CDB064'), gC: C('#779458'), gS: C('#48665A'), time: U(0), amb: U(0), heP: U(new THREE.Vector4(0, 0, 0, 0)), heC: U(new V3(1, .6, .3)), heE: U(new V3(1, .85, .6)), dim: U(new V3(1, 1, 1)), litC: U(new V3(1, 1, 1)), keyK: U(1), rimAdd: U(0), heRim: U(0), heCone: U(-2), rimSh: U(0), heT: U(null), heM: U(new THREE.Matrix4()) }; this.G.rimD = { value: this.G.sun.value };   // rimD: where the hard edge light comes from (a film may give it its own vector)
    const tex = (w, h, n, type, f) => new THREE.WebGLRenderTarget(w, h, { count: n, type, minFilter: f, magFilter: f, generateMipmaps: false });
    this.rt = tex(W * k, H * k, 2, THREE.HalfFloatType, THREE.NearestFilter); if (o.pieces) this.rt.textures[1].type = THREE.FloatType;   // pieces: ids of world3d.js need all 32 bits
     this.sh = tex(o.shadowMap || 2048, o.shadowMap || 2048, 1, THREE.FloatType, THREE.NearestFilter); this.G.shT.value = this.sh.texture; this.r2 = tex(W, H, 1, THREE.HalfFloatType, THREE.LinearFilter);
    this.cam = new THREE.PerspectiveCamera(34, W / H, o.near || .06, o.far || 260); this.light = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 40); this.light.layers.set(1); this.scene.add(this.env);
    const quad = (fs, u) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'out vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float; precision highp sampler2D; in vec2 u; out vec4 o; ' + fs }))); s.u = u; return s; }; this.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = quad; this.tex = tex;
    // pass 1: ink lines where depth or part changes, sky, average of the big picture, blur size in alpha
    this.p1 = quad(`${NOISE} uniform sampler2D a,b; uniform vec2 px; uniform float lw,focus,bg,fg; uniform mat4 ray; uniform vec3 eye,sunV,s0,s1,s2,sunC,haloC; uniform vec2 fogR,disc; bool inky(float i){ return i>.5&&i<19.5||i>99.5; } vec3 nrmOf(float w){ float k=floor(w-2.+.5); vec2 p=vec2(floor(k/32.),mod(k,32.))/31.*2.-1.; vec3 n=vec3(p,1.-abs(p.x)-abs(p.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.); return normalize(n); } uniform float mpp,ssk; uniform vec4 inkP; uniform vec3 inkC; bool dr(float w){ return w>1.2&&w<1.4; }
// drawn hands: o1.w tells the piece, 1.21 - 1.26 = palm, four fingers, thumb of the left hand, 1.32 - 1.37 = of the right one
int hd(float w){ float p=floor(w*100.+.5); return p>120.5&&p<126.5?int(p)-120:p>131.5&&p<137.5?int(p)-121:0; }
// lines inside one hand: thin, only where two fingers touch or where a finger lies over the palm; from far away the fingers become one shape. returns the strength
float thin(vec2 u,vec4 m){ int a=hd(m.w); if(a==0) return 0.; float f=.0195/(mpp*m.y); if(f<9.) return 0.; float w=max(clamp(.00125/(mpp*m.y),1.3,4.4)*ssk*.5*(.8+.4*vn(u*vec2(70.,121.))),1.), hit=0.; int A=a%10; for(int j=1;j<3;j++) for(int i=0;i<8;i++){ float t=(float(i)+.5*float(j))*.785398; vec4 q=texture(b,u+vec2(cos(t),sin(t))*px*w*(j==1?.5:1.)); int c=hd(q.w); if(c==0||c/10!=a/10||abs(q.x-m.x)>.5) continue; int C=c%10; float st=abs(q.y-m.y); if(A==C?st>.008:A>1&&C>1&&A<6&&C<6?true:st>.0042) hit=1.; } return hit*smoothstep(9.,14.,f); }
// heavy ink round everything of a drawn person: width in metres (inkP.x) kept between inkP.y and inkP.z pixels, outline inkP.w times as wide as lines inside. returns (ink, depth of the line)
vec2 heavy(vec2 u,vec4 m){ float hit=0., nd=999., wob=.78+.44*vn(u*vec2(38.,67.)), R0=inkP.z*ssk*.5*inkP.w*1.22; bool mi=inky(m.x), mf=dr(m.w)&&m.x>.5; float md=m.x<.5?999.:m.y; for(int j=0;j<5;j++){ float r=R0*float(j+1)/5.; for(int i=0;i<18;i++){ float t=(float(i)+.5*float(j%2))*.349066; vec4 q=texture(b,u+vec2(cos(t),sin(t))*px*r); bool qf=dr(q.w)&&q.x>.5; if(!mf&&!qf) continue; bool qi=inky(q.x); if(!mi&&!qi) continue; float qd=q.x<.5?999.:q.y, e=0.; if(mi&&qi){ float st=abs(qd-md); int ha=hd(m.w),hb=hd(q.w); if(ha>0&&hb>0&&ha/10==hb/10&&abs(q.x-m.x)<.5&&st<.12) e=0.; else if(st>.09) e=2.; else if(abs(q.x-m.x)>.5||st>(ha+hb>0?(ha>0&&hb>0?.001:.014):max(max(m.z,q.z),.004*md))) e=1.; } else if(mi?md<qd:qd<md) e=2.; if(e<.5) continue; float dn=min(md,qd), w=clamp(inkP.x/(mpp*dn),inkP.y,inkP.z)*ssk*.5*(e>1.5?inkP.w:1.)*wob; if(r<=w){ hit=1.; nd=min(nd,dn); } } } return vec2(hit,nd); }
float pieceK(float d){ return .8*(1.-smoothstep(.007,.02,d*mpp)); }
vec4 one(vec2 u){ vec4 c=texture(a,u); vec4 m=texture(b,u); float e=0.,cr=0.,near=m.x<.5?999.:m.y; float w=lw*(.8+.5*vn(u*vec2(60.,107.))); for(int i=0;i<10;i++){ float t=float(i)*.62832; vec4 q=texture(b,u+vec2(cos(t),sin(t))*px*(i%2==0?w:w*.55)); bool mi=inky(m.x), qi=inky(q.x); float md=m.x<.5?999.:m.y, qd=q.x<.5?999.:q.y; if(!mi&&!qi) continue; near=min(near,qd); if(mi&&qi&&m.w>1.5&&q.w>1.5&&i%2==1&&abs(q.x-m.x)<.5&&dot(nrmOf(m.w),nrmOf(q.w))<.8) cr+=pieceK(md)*1.25; if(mi&&qi){ if(abs(q.x-m.x)>.5) e+=m.x>999.&&floor(m.x/128.)==floor(q.x/128.)?pieceK(md):1.; else if(abs(qd-md)>max(m.z,.004*md)) e+=m.x>999.&&min(m.z,q.z)<.6?pieceK(md)*1.25:1.; } else if(mi?md<qd:qd<md) e+=1.; }
 vec3 k=c.rgb; float d=m.y; if(m.x<.5){ vec4 r=ray*vec4(u*2.-1.,1.,1.); vec3 R=normalize(r.xyz/r.w-eye); float y=R.y+.03*(fbm(R.xz*3.)-.5); k=mix(s0,s1,smoothstep(.0,.2,y)); k=mix(k,s2,smoothstep(.2,.55,y)); float g=dot(R,sunV); k=mix(k,haloC,disc.y*smoothstep(.98,.9997,g)); if(g>disc.x) k=sunC; d=999.; }
 k=mix(k,vec3(.075,.07,.078),max(smoothstep(.6,2.6,e),smoothstep(.6,2.2,cr)*.92)*(1.-.92*clamp((near-fogR.x)/(fogR.y-fogR.x)*1.25,0.,1.))); float z=e>1.&&m.x<.5?focus:d; if(inkP.x>0.){ vec2 h=heavy(u,m); if(h.x>.5){ k=inkC; z=h.y; } else { float g=thin(u,m); if(g>0.) k=mix(k,dot(c.rgb,vec3(.3,.5,.2))<.12?vec3(.17,.22,.44):inkC,g); } } float coc=z>focus?bg*(1.-focus/z):-min(fg*(focus/z-1.),max(26.,fg)); return vec4(k,coc); }
void main(){ vec2 h=px*.5; o=(one(u+h*vec2(-1,-1))+one(u+h*vec2(1,-1))+one(u+h*vec2(-1,1))+one(u+h))*.25; }`, { a: U(this.rt.textures[0]), b: U(this.rt.textures[1]), px: U(new THREE.Vector2(1 / W / k, 1 / H / k)), lw: U(4), focus: U(5), bg: U(8), fg: U(8), ray: U(new THREE.Matrix4()), eye: U(new V3()), sunV: U(new V3(0, 0, -1)), s0: C('#FFB79A'), s1: C('#FCA08F'), s2: C('#F78F88'), sunC: U(new V3(1, .95, .72)), haloC: U(new V3(1, .84, .64)), disc: U(new THREE.Vector2(.9997, .38)), fogR: this.G.fogR, mpp: U(0), ssk: U(k), inkP: U(new THREE.Vector4(0, 4, 10, 1.3)), inkC: U(new V3(.043, .043, .043)) });
    // pass 2: lens blur, sun glow and beams
    this.p2 = quad(`${NOISE} uniform sampler2D a,li; uniform vec2 px; uniform float maxR,glow,focus,bg,liOn,flashK; uniform vec3 glowC,flashC; uniform mat4 ray; uniform vec3 eye,sunV; uniform vec2 sunS;
void main(){ vec4 c=texture(a,u); vec3 s=c.rgb; float w=1.; if(maxR>.7) { int nT=maxR>30.?190:84; for(int i=0;i<nT;i++){ float r=sqrt((float(i)+.5)/float(nT))*maxR, t=float(i)*2.39996; vec4 q=texture(a,u+vec2(cos(t),sin(t))*r*px); float R=q.a>c.a?min(abs(q.a),abs(c.a)):abs(q.a); float k=smoothstep(r-1.,r+1.,R)/(1.+abs(q.a)*.02); s+=q.rgb*k; w+=k; } } s/=w; if(liOn>.5) s+=texture(li,u).rgb*(1.-.35*clamp(s,0.,1.)); if(flashK>0.) s=s*(1.+.8*flashK*flashC)+.04*flashK*flashC;
 vec4 rr=ray*vec4(u*2.-1.,1.,1.); vec3 R=normalize(rr.xyz/rr.w-eye); float g=max(dot(R,sunV),0.); vec2 d=(u-sunS)*vec2(.5625,1.); float an=atan(d.y,d.x), b=smoothstep(.35,1.,.7*vn(vec2(an*4.+20.,1.))+.3*vn(vec2(an*9.+9.,4.)))*smoothstep(.7,.0,length(d)); float far=smoothstep(30.,60.,focus/max(1e-4,1.-c.a/max(bg,.01))), vis=0.; for(int i=0;i<16;i++){ float t=float(i)*2.4; vis+=step(3.,texture(a,sunS+vec2(cos(t)*1.78,sin(t))*.022*sqrt(float(i)/16.)).a); } vis/=16.; vis*=step(-.1,sunS.x)*step(sunS.x,1.1); s=1.-(1.-s)*(1.-glow*glowC*(vec3(1.,.7,.42)*pow(g,90.)*.24*(.3+.7*vis)+vec3(1.,.84,.62)*b*.2*vis*step(.2,g))*(.22+.78*far)); o=vec4(s,1.); }`, { a: U(this.r2.texture), px: U(new THREE.Vector2(1 / W, 1 / H)), maxR: U(8), glow: U(1), glowC: U(new V3(1, 1, 1)), focus: this.p1.u.focus, bg: this.p1.u.bg, ray: this.p1.u.ray, eye: this.p1.u.eye, sunV: this.p1.u.sunV, sunS: U(new THREE.Vector2()), li: U(null), liOn: U(0), flashK: U(0), flashC: U(new V3(1, 1, 1)) });
  },
  mat(id, o = {}, bones, dr) { const U = v => ({ value: v }), u = { bones, id: U(id), unlit: U(o.unlit ? 1 : 0), rimW: U(o.rimW ?? .74), edge: U(o.edge ?? .03), rough: U(o.rough ?? 9), rimT: U(o.rimT ?? .95), sunOn: U(o.sunOn ?? 1), ambOn: U(o.amb ?? 1), thr: U(o.thr ?? .1) }; for (const k in this.G) u[k] = this.G[k]; if (o.ik) Object.assign(u, { ikT: o.ik.T, ikM: o.ik.M, ikD: o.ik.D, ikC: U(new V3(...(o.cast || [.6, .53, .62]))), ikS: U(new V3(o.ikBias ?? .0011, o.strip ?? .8, o.alone ? 1 : 0)), cool: U(new THREE.Vector4(...(o.cool ? new THREE.Color(o.cool).toArray() : [0, 0, 0]), o.cool ? 1 : 0)) }); if (o.part) u.part = U(o.part); if (o.wet) { const c = k => { const q = new THREE.Color(o.wet[k]); return U(new V3(q.r, q.g, q.b)); }; Object.assign(u, { wet: U(new THREE.Vector4(1, -9, 0, 0)), wetB: c(0), wetS: c(1) }); } if (o.decal) { const t = new THREE.CanvasTexture(o.decal.canvas); t.premultiplyAlpha = true; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; o.decal.tex = t; Object.assign(u, { dec: U(t), dbox: U(new THREE.Vector4(...o.decal.box)), dmode: U(o.decal.cyl ? 1 : 0), dax: U(new THREE.Vector2(...(o.decal.axis || [0, 0]))) }); }
    return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: bones?.value.length > NB ? VS3.replace(`bones[${NB}]`, `bones[${NBX}]`) : VS3, fragmentShader: FS3, side: THREE.DoubleSide, defines: { ...(o.flat && { FLAT: 1 }), ...((o.flat || o.drawn) && o.line !== false && { DRAWN: 1 }), ...(o.part && { HANDP: 1 }), ...(o.soft && { SKIN: 1 }), ...(o.wet && { WET: 1 }), ...(o.tuft && { TUFT: 1 }), ...(o.decal && { DECAL: 1 }), ...(o.ground && { GROUNDC: 1 }), ...(o.grass && { GRASS: 1 }), ...(o.soil && { SOIL: 1 }), ...(o.onSoil && { ONSOIL: 1 }), ...(o.drape && { DRAPE: 1 }) }, uniforms: o.drape ? Object.assign(u, dr, { drT: U(new THREE.Vector2(...o.drape)) }) : u }); },
  // cam: { pos, at, up, fov, focus, bg (blur in px at infinity), blur (most blur in px, for a strong bg close behind the focus), lw (line px), env (radians: turns sun, hills and sky), look (shadow centre) }
  aim(c) { const C = this.cam; C.position.copy(v3(c.pos)); C.up.copy(v3(c.up || [0, 1, 0])).normalize(); C.fov = c.fov || 34; C.lookAt(v3(c.at)); C.updateProjectionMatrix(); C.updateMatrixWorld(true); return C; },
  one(c) {
    const C = this.aim(c), gl = Stage.gl, G = this.G;
    const R = p => v3(p).applyAxisAngle(new V3(0, 1, 0), c.env || 0); this.env.rotation.y = c.env || 0; G.sun.value.copy(R(c.sun || [-.35, .5, -.8])).normalize(); G.amb.value = c.amb || 0; G.key.value.copy(v3(c.key || [.5, .7, .5])).normalize(); const sv = R(c.sunV || [-.42, .13, -.9]).normalize();
    for (const r of this.rigs) r.update(); this.scene.updateMatrixWorld(true);
    const L = this.light, lk = v3(c.look || [0, 0, 0]), e = c.lookR || 5; L.left = L.bottom = -e; L.right = L.top = e; const D = c.lookD || 18; L.far = D * 40 / 18; G.shK.value = 18 / D; L.position.copy(lk).addScaledVector(G.sun.value, D); L.up.set(0, 1, 0); L.lookAt(lk); L.updateProjectionMatrix(); L.updateMatrixWorld(true); G.shM.value.multiplyMatrices(L.projectionMatrix, L.matrixWorldInverse);
    gl.setClearColor(0xffffff, 1); G.mode.value = 1; G.shT.value = null; gl.setRenderTarget(this.sh); gl.clear(); gl.render(this.scene, L); if (this.fx) this.fx.heroMap(this, gl); const drawn = this.rigs.filter(r => r.ik && r.on); if (drawn.length) this.inkMaps(drawn, gl, c); const L1 = this.p1.u.inkP.value; L1.x = drawn.length ? c.ink ?? .0034 : 0; L1.y = 4.4; L1.z = 11.5; G.mode.value = 0; G.shT.value = this.sh.texture; gl.setClearColor(0, 0); gl.setRenderTarget(this.rt); gl.clear(); gl.render(this.scene, C); if (this.lights) this.glowPass(gl, C);
    const u = this.p1.u; u.lw.value = (c.lw || 2) * this.k; u.mpp.value = 2 * Math.tan(C.fov * Math.PI / 360) / H; u.focus.value = c.focus || 5; u.bg.value = c.bg ?? 8; u.fg.value = c.fg ?? c.bg ?? 8; u.eye.value.copy(C.position); u.sunV.value.copy(sv); u.ray.value.multiplyMatrices(C.matrixWorld, C.projectionMatrixInverse); gl.setRenderTarget(this.r2); gl.render(this.p1, this.oc);
    const s = sv.clone().multiplyScalar(100).add(C.position).project(C); this.p2.u.sunS.value.set(s.x * .5 + .5, s.y * .5 + .5); this.p2.u.glow.value = c.glow ?? 1; this.p2.u.maxR.value = c.blur || Math.max(c.bg ?? 8, c.fg ?? 0); if (this.fx) return this.fx.post(this, gl, c); gl.setRenderTarget(null); gl.render(this.p2, this.oc);
  },
  // drawn people (rig.flat): one shadow picture for each, seen from high in front of the chest. cam.inkDir turns that light (x = to the left of the person, y up, z forward)
  inkMaps(L, gl, c) { const C = this.ikCam ||= new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 6), G = this.G, at = v3(c.at), pos = v3(c.pos); G.mode.value = 1; for (const r of L) { const cb = r.b.chest || r.root, q = cb.getWorldQuaternion(new Quat()), f = new V3(0, 0, 1).applyQuaternion(q), up = new V3(0, 1, 0).applyQuaternion(q), l = Math.hypot(f.x, f.z), a = l > .35 ? Math.atan2(f.x, f.z) : Math.atan2(up.x, up.z), D = v3(c.inkDir || [.3, .56, .77]).normalize().applyAxisAngle(new V3(0, 1, 0), a), m = cb.getWorldPosition(new V3()), near = m.distanceTo(at) < .95, e = near ? clamp(pos.distanceTo(at) * Math.tan((c.fov || 34) * Math.PI / 360) * 1.35, .38, 1.3) : 1.3, o = near ? at : m.add(new V3(0, -.15, 0)); C.left = C.bottom = -e; C.right = C.top = e; C.layers.set(r.ik.layer); C.position.copy(o).addScaledVector(D, 3); C.up.set(0, 1, 0); C.lookAt(o); C.updateProjectionMatrix(); C.updateMatrixWorld(true); r.ik.D.value.copy(D); r.ik.M.value.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); const T = r.ik.rt ||= this.tex(2048, 2048, 1, THREE.FloatType, THREE.NearestFilter); r.ik.T.value = null; gl.setRenderTarget(T); gl.setClearColor(0xffffff, 1); gl.clear(); gl.render(this.scene, C); r.ik.T.value = T.texture; } gl.setClearColor(0xffffff, 1); },
  // light in the air (light rays, shine of a lightning): everything on layer 2 is added into a picture of its own; depth and ink of the scene stay as they are
  glowPass(gl, C) { this.rl ||= this.tex(W, H, 1, THREE.HalfFloatType, THREE.LinearFilter); C.layers.set(2); gl.setRenderTarget(this.rl); gl.clear(); gl.render(this.scene, C); C.layers.set(0); this.p2.u.li.value = this.rl.texture; this.p2.u.liOn.value = 1; },
  // pose(t) moves the rigs, cam(t) gives the camera; samples > 1 = true motion blur
  frame(t, cam, pose, samples = 1, shutter = .5) { for (let k = 0; k < samples; k++) { const tt = t + (samples > 1 ? ((k + .5) / samples - .5) * shutter / FPS : 0); pose(tt); this.G.time.value = tt; this.one(cam(tt)); Stage.a.globalAlpha = 1 / (k + 1); Stage.a.drawImage(Stage.gl.domElement, 0, 0, W, H); } Stage.a.globalAlpha = 1; Stage.finish(t); }
};
// ---------- rig ----------
// def = { bone: [parent, [x,y,z] joint, [x,y,z] tip, radius] }; everything is modelled in the rest pose, in world position
class Rig {
  constructor(def) { this.def = def; this.names = Object.keys(def); this.root = new THREE.Group(); this.b = {}; this.meshes = []; for (const n of this.names) { const [p, j] = def[n], o = new THREE.Object3D(), pj = p ? def[p][1] : [0, 0, 0]; o.position.set(j[0] - pj[0], j[1] - pj[1], j[2] - pj[2]); o.home = o.position.clone(); (p ? this.b[p] : this.root).add(o); this.b[n] = o; } this.un = { value: Array.from({ length: this.names.length > NB ? NBX : NB }, () => new THREE.Matrix4()) }; this.on = true; Ink3.rigs.push(this); if (this.names.length > NBX) throw Error('too many bones'); }
  // a rig that hangs on a socket of another one (sockets3d.js) first takes over the place of that one
  sync() { if (this.root.parent) this.root.parent.updateWorldMatrix(true, false); this.root.updateMatrixWorld(true); }
  update() { this.sync(); if (this.b.skirt) this.hang(); if (this.b.elL) this.elbows(); const T = new THREE.Matrix4(); this.names.forEach((n, i) => { const j = this.def[n][1]; this.un.value[i].copy(this.b[n].matrixWorld).multiply(T.makeTranslation(-j[0], -j[1], -j[2])); }); for (const m of this.meshes) m.visible = this.on && m.show !== false; if (this.legs) this.dr.drM.value.setFromMatrix4(this.b[this.b.skirt ? 'skirt' : 'hips'].matrixWorld); if (this.legs) this.legs.forEach(([b, a, c, r0, r1], i) => { const k = this.root.scale.x, p = this.carry(b, a), q = this.carry(b, c); this.dr.drA.value[i].set(p.x, p.y, p.z, r0 * k); this.dr.drB.value[i].set(q.x, q.y, q.z, r1 * k); this.dr.drF.value = this.root.position.y; }); }
  // cloth parts made after this call with { drape: [top, fade] } lie on the legs: legs = 6 x [bone, from, to, radius, radius]
  drapeOver(legs) { const z = () => ({ value: legs.map(() => new THREE.Vector4()) }); this.legs = legs; this.dr = { drA: z(), drB: z(), drF: { value: 0 }, drM: { value: new THREE.Matrix3() } }; return this; }
  // drawn people: a small bone in every elbow turns half way with the forearm and grows a little, so a bent sleeve keeps its thickness
  elbows() { for (const n of ['L', 'R']) { const o = this.b['el' + n], q = this.b['lo' + n].quaternion, a = 2 * Math.acos(Math.min(1, Math.abs(q.w))); o.quaternion.identity().slerp(q, .5); o.scale.setScalar(1 + .07 * Math.sin(Math.min(Math.PI, a) / 2)); o.updateMatrixWorld(true); } }
  // the bone 'skirt' (child of hips, optional) hangs down when the hips bend forward or sideways; lying down it follows the hips
  hang() { const o = this.b.skirt, h = this.b.hips.getWorldQuaternion(new Quat()), Y = new V3(0, 1, 0), up = Y.clone().applyQuaternion(h), a = up.angleTo(Y), q = new Quat().slerp(new Quat().setFromUnitVectors(up, Y), .8 * (1 - smooth((a - .95) / .4))).multiply(h); o.quaternion.copy(h.invert().multiply(q)); o.updateMatrixWorld(true); }
  rest() { for (const n of this.names) { this.b[n].position.copy(this.b[n].home); this.b[n].quaternion.identity(); this.b[n].scale.set(1, 1, 1); } }
  weights(P, o) { const n = P.length / 3, I = new Float32Array(n * 4), Wt = new Float32Array(n * 4), only = o.bone ? [o.bone] : o.bones ? [...o.bones] : this.names.filter(b => this.def[b][3]); if (o.bone) { I.fill(this.names.indexOf(o.bone)); for (let i = 0; i < n; i++) Wt[i * 4] = 1; return [I, Wt]; }
    if (this.def.elL) for (const n of ['L', 'R']) if (only.includes('up' + n) && only.includes('lo' + n) && !only.includes('el' + n)) only.push('el' + n); const S = only.map(b => { const [, a, c, r] = this.def[b]; return [this.names.indexOf(b), sd.cap(a, c, 0), r]; }), pw = o.sharp || 5; for (let i = 0; i < n; i++) { const q = S.map(([k, f, r]) => [k, 1 / Math.pow((f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) / r) ** 2 + .02, pw / 2)]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = q.reduce((t, x) => t + x[1], 0); const cs = o.calm ? (typeof o.calm[1] === 'function' ? o.calm[1](P[i * 3 + 1]) : o.calm[1]) : 0, c = 1 - cs; if (o.calm) q.length = Math.min(3, q.length); const s2 = o.calm ? q.reduce((t, x) => t + x[1], 0) : s; q.forEach(([k, w], j) => { I[i * 4 + j] = k; Wt[i * 4 + j] = w / s2 * c; }); if (o.calm) { I[i * 4 + 3] = this.names.indexOf(o.calm[0]); Wt[i * 4 + 3] = cs; } } return [I, Wt]; }
  // soft = person of a serious film: skin (id 2 to 2.99), eyelids and eyeballs get a clean light without jagged edges
  // flat = drawn person: even colours, see FLAT in the shader
  mesh(g, id, o) { if (this.flat) { this.ik ||= { T: { value: null }, M: { value: new THREE.Matrix4() }, D: { value: new V3(0, 1, 0) }, layer: 4 + (Rig.drawn = ((Rig.drawn ?? -1) + 1) % 27) }; o = o.unlit ? { ...o, drawn: true } : { ...o, flat: true, ik: this.ik }; } else if (this.soft && !o.unlit && (Math.floor(id) === 2 || /^(eye|lids)/.test(o.bone || ''))) o = { ...o, soft: true }; const m = new THREE.Mesh(g, Ink3.mat(id, o, this.un, this.dr)); m.frustumCulled = false; if (o.shadow !== false) m.layers.enable(1); if (this.ik && o.shadow !== false && o.inkCast !== false) m.layers.enable(this.ik.layer); Ink3.scene.add(m); this.meshes.push(m); return m; }
  // paint = [lit, shade] or (x,y,z) => [lit, shade]
  part(M, id, paint, o = {}) { const g = new THREE.BufferGeometry(), n = M.P.length / 3, c = new Float32Array(n * 3), s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const [a, b] = typeof paint === 'function' ? paint(M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2], i) : paint; c.set(rgb3(a), i * 3); s.set(rgb3(b), i * 3); } const [I, Wt] = this.weights(M.P, o); g.setAttribute('position', new THREE.Float32BufferAttribute(M.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M.N, 3)); g.setAttribute('col', new THREE.BufferAttribute(c, 3)); g.setAttribute('colS', new THREE.BufferAttribute(s, 3)); g.setAttribute('bi', new THREE.BufferAttribute(I, 4)); g.setAttribute('bw', new THREE.BufferAttribute(Wt, 4)); g.setIndex(M.T); return this.mesh(g, id, o); }
  // short pen strokes all over the cloth, as in a drawing: every one lies on a mesh that is already there and moves with it. per = strokes on a square metre, len and w in metres, up = 1 all upright .. 0 any direction
  ticks(m, { per = 150, len = [.012, .024], w = .0011, up = .75, col = '#100F18', seed = 1, h = .0011, pick } = {}) { const a = m.geometry.attributes, I = m.geometry.index.array, r = rng(seed), P = a.position.array, N = a.normal.array, acc = []; let sum = 0; const A = new V3(), B = new V3(), C = new V3(); for (let i = 0; i < I.length; i += 3) { A.fromArray(P, I[i] * 3); B.fromArray(P, I[i + 1] * 3).sub(A); C.fromArray(P, I[i + 2] * 3).sub(A); sum += B.cross(C).length() / 2; acc.push(sum); } const n = Math.round(sum * per), L = [], own = []; for (let i = 0; i < n; i++) { const t = r() * sum; let lo = 0, hi = acc.length - 1; while (lo < hi) { const q = (lo + hi) >> 1; acc[q] < t ? lo = q + 1 : hi = q; } const k = I[lo * 3], p = [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], q = [N[k * 3], N[k * 3 + 1], N[k * 3 + 2]], l = lerp(len[0], len[1], r()), b = (r() - .5) * .35; const rot = (r() - .5) * Math.PI * (1 - up), lean = (r() - .5) * .7; if (pick && !pick(...p)) continue; let d = [Math.sin(rot) + lean * .4, Math.cos(rot), Math.sin(rot) * .5], dn = d[0] * q[0] + d[1] * q[1] + d[2] * q[2]; d = nrm(d.map((v, j) => v - q[j] * dn)); const s = nrm([d[1] * q[2] - d[2] * q[1], d[2] * q[0] - d[0] * q[2], d[0] * q[1] - d[1] * q[0]]), pt = u => p.map((c, j) => c + d[j] * l * (u - .5) + s[j] * b * l * 4 * u * (1 - u) + q[j] * h); L.push(lockM([pt(0), pt(.5), pt(1)], [q, q, q], u => w * Math.sin(Math.PI * (.12 + u * .8)))); for (let j = 0; j < 6; j++) own.push(k); }
    if (!L.length) return null; const M = joinM(L), e = this.part(M, m.material.uniforms.id.value, [col, col], { bone: this.names[0], unlit: true, rimW: 2, edge: 1, shadow: false }), g = e.geometry.attributes, k = Math.round(M.P.length / 3 / L.length); for (let i = 0; i < M.P.length / 3; i++) { const o = own[Math.floor(i / k) * 6]; for (let j = 0; j < 4; j++) { g.bi.array[i * 4 + j] = a.bi.array[o * 4 + j]; g.bw.array[i * 4 + j] = a.bw.array[o * 4 + j]; } } return e; }
  // combed strands: every strand starts on mesh M and walks along flow over shape f. th = 0: thin flat strokes, th > 0: thick locks with a point.
  // n, gap (free space round a root), len [min, max], w [min, max] half width, h height over the skin, free = share of the end that leaves the skin, bend = where the free end hangs, pick(x,y,z) = where roots may be
  strands(M, f, id, paint, o = {}) { const { n = 100, gap = .01, len = [.03, .06], w = [.001, .002], th = 0, h = 0, free = 0, flow, seed = 1, pick, bend = [0, -.25, 0], steps = 9 } = o, r = rng(seed), T = M.T, area = [], used = new Map(), L = [], own = []; let sum = 0; const A = new V3(), B = new V3(), C = new V3(), ok = pick ? i => { const a = T[i] * 3; return pick(M.P[a], M.P[a + 1], M.P[a + 2]); } : () => true; for (let i = 0; i < T.length; i += 3) { if (ok(i)) { A.fromArray(M.P, T[i] * 3); B.fromArray(M.P, T[i + 1] * 3).sub(A); C.fromArray(M.P, T[i + 2] * 3).sub(A); sum += B.cross(C).length() / 2; } area.push(sum); } if (!sum) return null;
    for (let k = 0, got = 0; k < n * 12 && got < n; k++) { const goal = r() * sum; let lo = 0, hi = area.length - 1; while (lo < hi) { const m = lo + hi >> 1; area[m] < goal ? lo = m + 1 : hi = m; } const v = T[lo * 3] * 3; let q = [M.P[v], M.P[v + 1], M.P[v + 2]]; const key = q.map(e => Math.floor(e / gap)).join(); if (used.has(key)) continue; used.set(key, 1); got++; const l = lerp(len[0], len[1], r()), st = l / steps, W = lerp(w[0], w[1], r()), P = [], N = [], sw = (r() - .5) * .5; let d = null; q = onto(f, q, h, 4);
      for (let i = 0; i <= steps; i++) { const loose = i / steps > 1 - free, g = loose && N.length ? N[N.length - 1] : gradOf(f, q); P.push(q); N.push(g); if (!loose || !d) { const e = flow(...q), t = e[0] * g[0] + e[1] * g[1] + e[2] * g[2]; d = [e[0] - g[0] * t, e[1] - g[1] * t, e[2] - g[2] * t]; const m = len3(...d) || 1; d = d.map(x => x / m); const c = [g[1] * d[2] - g[2] * d[1], g[2] * d[0] - g[0] * d[2], g[0] * d[1] - g[1] * d[0]], s = sw * Math.sin(i / steps * 3); d = d.map((x, j) => x + c[j] * s); } else { d = d.map((x, j) => x + bend[j] / steps * 2); const m = len3(...d); d = d.map(x => x / m); } q = q.map((x, j) => x + d[j] * st); if (!loose) q = onto(f, q, h, 3); }
      const m = lockM(P, N, u => W * Math.pow(Math.sin(Math.PI * (th ? .22 + u * .775 : .03 + u * .94)), .85), th ? u => th * Math.pow(Math.sin(Math.PI * (.12 + u * .87)), .7) : 0), c = paint(...P[0]); for (let i = 0; i < m.P.length / 3; i++) own.push(paint.length ? paint(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]) : c); L.push(m); }
    return this.part(joinM(L), id, (x, y, z, i) => own[i], o); }
  // hair: blades that lie along flow(x,y,z); tick = share of thin ink hairs drawn on top; only = ink hairs without blades
  fur(M, id, paint, o = {}) {
    const { gap = .075, L = .2, w = .034, flow = () => [-.15, -1, 0], lift = .32, seed = 1, skip, tick = .13, tickCol = INK, tickW = .3, only = false, per = 2, up = .03, mess = .3 } = o, r = rng(seed), at = [], sn = [], q = [], sz = [], c = [], cs = [], cell = new Map(), T = M.T, area = []; let sum = 0; const A = new V3(), B = new V3(), C = new V3(); for (let i = 0; i < T.length; i += 3) { A.fromArray(M.P, T[i] * 3); B.fromArray(M.P, T[i + 1] * 3).sub(A); C.fromArray(M.P, T[i + 2] * 3).sub(A); sum += B.cross(C).length() / 2; area.push(sum); }
    const tries = Math.round(sum / gap / gap * per * 1.6), y = new V3(), x = new V3(), z = new V3(), nn = new V3(), Q = new Quat(), mm = new THREE.Matrix4(); let t = 0; for (let i = 0; i < tries; i++) { const goal = (i + r()) / tries * sum; while (area[t] < goal && t < area.length - 1) t++; let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, d = T[t * 3 + 2] * 3, g3 = K => [0, 1, 2].map(k => K[a + k] * (1 - u - v) + K[b + k] * u + K[d + k] * v), p = g3(M.P); if (skip && skip(...p)) continue; nn.set(...g3(M.N)).normalize(); const key = p.map(e => Math.floor(e / gap)).join(), have = cell.get(key) || 0; if (have >= per) continue; cell.set(key, have + 1);
      const tk = only || r() < tick; y.set(...flow(...p)); y.addScaledVector(nn, -y.dot(nn)); if (y.length() < .05) y.set(-1, 0, .1).addScaledVector(nn, nn.x); y.normalize().addScaledVector(nn, tk ? lift * .25 : lift * (.6 + r() * .8)); y.x += (r() - .5) * mess; y.y += (r() - .5) * mess * .5; y.z += (r() - .5) * mess; y.normalize(); x.crossVectors(y, nn).normalize(); z.crossVectors(x, y); Q.setFromRotationMatrix(mm.makeBasis(x, y, z)); const l = (typeof L === 'function' ? L(...p) : L) * (.65 + r() * .7), h = tk ? up : 0, pc = paint(...p), tc = typeof tickCol === 'function' ? tickCol(...p) : tickCol; at.push(p[0] + nn.x * h, p[1] + nn.y * h, p[2] + nn.z * h); sn.push(nn.x, nn.y, nn.z); q.push(Q.x, Q.y, Q.z, Q.w); sz.push(tk ? w * tickW : w * (.8 + r() * .5), tk ? l * .8 : l, w * .3); c.push(...rgb3(tk ? tc : pc[0])); cs.push(...rgb3(tk ? tc : pc[1])); }
    return this.blades({ at, sn, q, sz, c, cs }, id, o); }
  blades(d, id, o) { const n = d.at.length / 3, b = new THREE.InstancedBufferGeometry(), [I, Wt] = this.weights(d.at, o), geo = o.geo || BLADE; b.setAttribute('position', new THREE.Float32BufferAttribute(geo.P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(geo.N, 3)); if (geo.T) b.setIndex(geo.T); b.instanceCount = n; for (const [k, v, s] of [['at', d.at, 3], ['sn', d.sn, 3], ['q', d.q, 4], ['sz', d.sz, 3], ['col', d.c, 3], ['colS', d.cs, 3], ['bi', I, 4], ['bw', Wt, 4]]) b.setAttribute(k, new THREE.InstancedBufferAttribute(v instanceof Float32Array ? v : new Float32Array(v), s)); return this.mesh(b, id, { ...o, tuft: true }); }
  // flying things (blood, spit, dust): put(i, position, direction, length, width) every frame
  drops(n, id, paint, o = {}) { const z = k => new Float32Array(n * k), d = { at: z(3), sn: z(3), q: z(4), sz: z(3), c: [], cs: [] }; for (let i = 0; i < n; i++) { d.sn[i * 3 + 1] = 1; const [a, b] = typeof paint === 'function' ? paint(i) : paint; d.c.push(...rgb3(a)); d.cs.push(...rgb3(b)); } const m = this.blades(d, id, { geo: DROP, bone: this.names[0], ...o }), g = m.geometry, Y = new V3(0, 1, 0), Q = new Quat(); m.put = (i, p, dir, l, w) => { Q.setFromUnitVectors(Y, dir.clone().normalize()); g.attributes.at.setXYZ(i, p.x, p.y, p.z); g.attributes.q.setXYZW(i, Q.x, Q.y, Q.z, Q.w); g.attributes.sz.setXYZ(i, w, l, w); }; m.done = () => { for (const k of ['at', 'q', 'sz']) g.attributes[k].needsUpdate = true; }; return m; }
  // ---- posing. Directions are in world space
  world(n) { this.sync(); return new V3().setFromMatrixPosition(this.b[n].matrixWorld); }
  // a rest-pose point carried by a bone
  carry(n, p) { this.sync(); const j = this.def[n][1]; return new V3(p[0] - j[0], p[1] - j[1], p[2] - j[2]).applyMatrix4(this.b[n].matrixWorld); }
  turn(n, x = 0, y = 0, z = 0) { this.b[n].quaternion.setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); return this; }
  setWorldQ(n, q) { const o = this.b[n], p = new Quat(); this.sync(); o.parent.getWorldQuaternion(p); o.quaternion.copy(p.invert().multiply(q)); o.updateMatrixWorld(true); }
  aim(n, dir) { const o = this.b[n], [, a, c] = this.def[n], p = new Quat(); this.sync(); o.parent.getWorldQuaternion(p); const r = new V3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize().applyQuaternion(p); this.setWorldQ(n, new Quat().setFromUnitVectors(r, dir.clone().normalize()).multiply(p)); }
  // two-bone reach: up (upper arm), low (forearm), hand joint goes to target, elbow points to pole
  // this.bend = smallest bend of the elbow in radians (set by motion.js for drawn people)
  reach(up, low, hand, target, pole) { const A = this.world(up), d = (a, b) => v3(this.def[a][1]).distanceTo(v3(this.def[b][1])), s = this.root.scale.x, l1 = d(up, low) * s, l2 = d(low, hand) * s, D = target.clone().sub(A), L = clamp(D.length(), Math.abs(l1 - l2) + .01, this.bend && up[0] === 'u' ? Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(this.bend)) : (l1 + l2) * .999); D.normalize(); const ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), P = pole.clone().addScaledVector(D, -pole.dot(D)).normalize(), E = A.clone().addScaledVector(D, ca * l1).addScaledVector(P, Math.sqrt(Math.max(0, 1 - ca * ca)) * l1); this.aim(up, E.clone().sub(A)); this.aim(low, target.clone().sub(E)); }
}
const BLADE = { P: [-1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, -1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0], N: Array(9).fill([0, 0, 1]).flat() };
const DROP = (() => { const P = [], N = [], T = [], s = 8, R = [[0, .02], [.03, .3], [.09, .48], [.2, .42], [.4, .22], [.7, .13], [1, .03]]; R.forEach(([y, r], i) => { for (let j = 0; j < s; j++) { const a = j / s * TAU; P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(Math.cos(a), 0, Math.sin(a)); if (i < R.length - 1) { const p = i * s + j, q = i * s + (j + 1) % s; T.push(p, q, p + s, q, q + s, p + s); } } }); return { P, N, T }; })();
// tapered ink stroke on a decal canvas
function inkLine(g, pts, w, col = INK, o = {}) { const S = spline(pts, false, 10), n = S.length; g.fillStyle = col; g.beginPath(); const L = [], R = []; S.forEach((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = i / (n - 1), k = w / 2 * (o.even ? 1 : Math.pow(Math.sin(Math.PI * (o.taper ? .01 + u * .98 : .06 + u * .88)), o.taper || .7)); L.push([p[0] - (b[1] - a[1]) / l * k, p[1] + (b[0] - a[0]) / l * k]); R.push([p[0] + (b[1] - a[1]) / l * k, p[1] - (b[0] - a[0]) / l * k]); }); [...L, ...R.reverse()].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill(); }
// ---------- open field at sunset ----------
function sunsetField(o = {}) {
  const w = new Rig({ base: [null, [0, 0, 0], [0, 1, 0], 1] }), e = new Rig({ base: [null, [0, 0, 0], [0, 1, 0], 1] }); e.root.parent || Ink3.env.add(e.root); const g = ofGeo(new THREE.CircleGeometry(120, 96).rotateX(-Math.PI / 2)); w.part(g, 20, ['#fff', '#000'], { ground: true, shadow: false });
  for (const [R, h, c, k] of [[96, 15, '#93A08E', 1], [84, 10.5, '#728A78', 2], [76, 6, '#5C7766', 4]]) { const P = [], T = [], N = 300; for (let i = 0; i <= N; i++) { const a = i / N * TAU, y = h * (.5 + .3 * Math.sin(a * 4 + k * 2) + .16 * Math.sin(a * 9 + k * 3) + .05 * Math.sin(a * 31 + k)); P.push(Math.cos(a) * R, -.5, Math.sin(a) * R, Math.cos(a) * R, y, Math.sin(a) * R); if (i < N) T.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } e.part({ P, N: P.map(() => 0), T }, 21, [c, c], { unlit: true, shadow: false }); }
  const r = rng(o.seed || 8), make = (n, R0, R1, h, wd, cx, cz) => { const d = { at: [], sn: [], q: [], sz: [], c: [], cs: [] }, Q = new Quat(), Y = new V3(0, 1, 0); for (let i = 0; i < n; i++) { const a = r() * TAU, k = R0 + (R1 - R0) * Math.pow(r(), .75), x = cx + Math.cos(a) * k, z = cz + Math.sin(a) * k; Q.setFromUnitVectors(Y, new V3((r() - .5) * .7, 1, (r() - .5) * .7).normalize()).multiply(new Quat().setFromAxisAngle(Y, r() * TAU)); d.at.push(x, 0, z); d.sn.push(0, 1, 0); d.q.push(Q.x, Q.y, Q.z, Q.w); d.sz.push(wd * (.6 + r() * .8), h * (.5 + r() * .9), wd * .4); d.c.push(x, 0, z); d.cs.push(0, 0, 0); } return w.blades(d, 20, { ground: true, grass: true, shadow: false, bone: 'base' }); };
  const near = make(o.near ?? 52000, 0, 5, .1, .0065, o.x || 0, o.z || 0), far = make(o.far ?? 42000, 4.5, 24, .17, .017, o.x || 0, o.z || 0);
  // rough soil: a bumpy sheet that only shows where the soil mask is on
  const [sx, sz, dir] = o.soil || [0, 0, 1], n = 300, P = [], N = [], T = [], hgt = (x, z) => { let s = 0; for (const [f, a] of [[8, .012], [23, .014], [51, .009]]) { s += a * (Math.sin(x * f + 1.7 * Math.sin(z * f * .8)) * Math.cos(z * f * 1.1 + Math.sin(x * f * .7)) ); } return Math.max(.004, .02 + s); }, S = 2.9; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = sx + (i / n - .5) * S + dir * .4, z = sz + (j / n - .5) * S, h = hgt(x, z), q = .004, a = (hgt(x - q, z) - hgt(x + q, z)) / q / 2, b = (hgt(x, z - q) - hgt(x, z + q)) / q / 2, l = len3(a, 1, b); P.push(x, h, z); N.push(a / l, 1 / l, b / l); if (i < n && j < n) { const k = j * (n + 1) + i; T.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } const soil = w.part({ P, N, T }, 19, ['#fff', '#000'], { ground: true, soil: true, edge: .02, shadow: false }); soil.show = false;
  // loose clods, stones and inked grass tufts on the soil
  const extra = new Rig({ base: [null, [0, 0, 0], [0, 1, 0], 1] }), cl = [], q2 = rng(41); for (let i = 0; i < 620; i++) { const a = q2() * TAU, k = i % 3 ? q2() ** .8 * .55 : Math.sqrt(q2()) * 1.1, x = sx + dir * (i % 3 ? .02 : .25) + Math.cos(a) * k, z = sz - (i % 3 ? .2 : .3) + Math.sin(a) * k * 1.1, s = .006 + q2() * q2() * .026; cl.push(ballM([x, .014, z], [s * 1.25, s * .8, s], 12)); } extra.part(joinM(cl), 18.7, ['#6B4A3C', '#33262A'], { bone: 'base', edge: .012, ground: true, soil: true }); extra.part(joinM([[-.95, .8, .06], [1.75, -.75, .045], [-.55, -1.05, .035], [1.2, 1.05, .05], [.2, -1.35, .03]].map(([x, z, s]) => ballM([sx + x, s * .4, sz + z], [s * 1.2, s * .75, s], 14))), 18.8, ['#8A7680', '#54485C'], { bone: 'base', edge: .02, rimW: .6 });
  const tf = { at: [], sn: [], q: [], sz: [], c: [], cs: [] }, own = o.tufts || []; for (let i = 0; i < 46 + own.length; i++) { const a = q2() * TAU, k = .35 + q2() * .85, me = own[i - 46], x = me ? me[0] : sx + dir * .25 + Math.cos(a) * k * 1.1, z = me ? me[1] : sz - .25 + Math.sin(a) * k * 1.25; if (!me && o.keep && o.keep(x, z)) continue; for (let j = 0; j < (me ? 9 : 5) + q2() * 5; j++) { const d = new V3((q2() - .5) * 1.1, 1, (q2() - .5) * 1.1).normalize(), Q = new Quat().setFromUnitVectors(new V3(0, 1, 0), d).multiply(new Quat().setFromAxisAngle(new V3(0, 1, 0), q2() * TAU)); tf.at.push(x + (q2() - .5) * .04, .01, z + (q2() - .5) * .04); tf.sn.push(0, 1, 0); tf.q.push(Q.x, Q.y, Q.z, Q.w); const ks = me && me[2] || 1; tf.sz.push((.0045 + q2() * .003) * ks, (.05 + q2() * .07) * ks, .002); const c = q2() < .4 ? ['#D8CF76', '#8E9A58'] : ['#8DB455', '#4E7A4C']; tf.c.push(...rgb3(c[0])); tf.cs.push(...rgb3(c[1])); } } extra.blades(tf, 18.9, { bone: 'base', edge: .02, rimW: 2 }); extra.on = false;
  return { world: w, env: e, near, far, soil, extra, setSoil(a) { Ink3.G.soil.value.set(sx, sz, dir, a); soil.show = extra.on = a > .5; } };
}
