// Six different people from the same parts (face3d, hair3d, beard3d, hand3d): front, three-quarter and profile.
const INK = '#141414', DURATION = 6; let F; const P = [];
const CAST = [
  { hairStyle: 'short', hair: { color: 'black', tips: null }, beardStyle: 'none', colors: { skin: ['#C98A5E', '#8E5648'] }, face: { iris: ['#5A3A28', '#38231A'], age: .1, burn: .15, dirt: 0, stubble: 0, cut: false, mouth: 'closed', browW: .85, nose: .8, noseW: 1.05 } },
  { hairStyle: 'swept', hair: { color: 'brown', tips: null }, beardStyle: 'moustache', beard: { color: 'brown' }, colors: { skin: ['#F0A58E', '#B96A6C'], hair: ['#5A3A28', '#35211A'] }, face: { iris: ['#5E8A5A', '#3E6242'], age: .4, burn: .3, dirt: 0, stubble: .2, cut: false, mouth: 'closed', jaw: .94 } },
  { hairStyle: 'bun', hair: { color: 'black', tips: null }, beardStyle: 'none', colors: { skin: ['#E0A074', '#A5644F'] }, face: { iris: ['#4A3226', '#2E1F18'], age: 0, burn: .3, dirt: 0, stubble: 0, cut: false, mouth: 'closed', jaw: .86, chin: .86, nose: .72, noseW: .82, browW: .55, eye: 1.12, lips: ['#C4505A', '#8E3445'] } },
  { hairStyle: 'ring', hair: { color: 'white', tips: null }, beardStyle: 'full', beard: { color: 'white', len: .6 }, colors: { skin: ['#EBA08C', '#B1646A'], hair: ['#E6E4E2', '#A9A8B8'] }, face: { iris: ['#6E93B8', '#4A6A8E'], age: 1, burn: .5, dirt: 0, stubble: 0, cut: false, noseW: 1.15, cheek: 1.08 } },
  { hairStyle: 'short', hair: { color: 'black', tips: null }, beardStyle: 'short', colors: { skin: ['#7A4A36', '#4C2C2C'] }, face: { iris: ['#3E2A20', '#281A14'], age: .3, burn: 0, dirt: 0, stubble: .4, cut: false, mouth: 'closed', noseW: 1.2, jaw: 1.05, lips: ['#8A4A44', '#5E3034'] } },
  { hairStyle: 'long', hair: { color: 'red', tips: null }, beardStyle: 'full', beard: { color: 'red', len: 1.1 }, colors: { skin: ['#F3AC98', '#BE7074'], hair: ['#A8492A', '#6E2A20'] }, face: { iris: ['#5E8A5A', '#3E6242'], age: .5, burn: .6, dirt: .2, stubble: .2, cut: false, jaw: 1.06 } },
];
async function build() { Ink3.init(); F = sunsetField(); F.setSoil(0); for (const o of CAST) P.push(man3d({ clean: true, ...o })); }
function pose(t) { const n = Math.floor(t); P.forEach((m, i) => { m.on = i === n; if (m.on) { m.rest(); m.stage(0); m.look(.05, 0); m.blink(t % 1 > .93 ? 1 : 0); } }); }
function cam(t) { const a = lerp(-.1, 1.5, smooth((t % 1 - .1) / .8)); return { pos: [Math.sin(a) * 1.15, 1.72, Math.cos(a) * 1.15], at: [0, 1.715, 0], fov: 25, focus: 1.07, bg: 16, lw: 2.2, amb: .1 }; }
function drawFrame(t) { Ink3.frame(t, cam, pose); }
