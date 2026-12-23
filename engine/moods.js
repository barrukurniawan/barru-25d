// moods.js - the light of a scene as numbers only. Played by World3.mood(name, { at }) in light3d.js. Copy an entry for an own mood.
// All positions are metres from the feet of the main figure (at); x = right, y = up, z = towards the camera.
//   theme  palette it starts from; sky, fog, shade replace parts of it
//   key    direction to the sun or moon (also throws the shadows); keyOn false = no main light, everything rests in shadow colour; lit = strength of the lit side
//   dim    colour of everything the hero light does not reach: dark and cold makes the warm light strong
//   rim    edge light on every figure: colour, add = width (0 thin ... .3 wide), dir
//   hero   ONE light with a reason: at, reach (metres), color, edge (edge colour, above 1 = glows), rim (edge width), flicker, vis = visible glow in the air
//   air    beams = light shafts of the sun, mist = low fog, reach = how deep the air is; gobo = shafts as if leaves cut the sun, through = share of the sun that ignores shadows in the air; bits = floating things [kind, count]
//   glow   0 to 1: how strongly lit windows (windowGlow) shine by themselves; without it the value of the theme
//   bloom  glow of bright spots; grade = colour of darks and brights, contrast, dark corners, sat = colour strength (1.1)
const MOODS = {
  'fire-behind': { title: 'api di belakang', use: 'threat, revenge, escape, villain; put World3.fireWall behind him', theme: 'dramaticDark',
    sky: { top: '#1A1233', middle: '#43204A', horizon: '#C2452E' }, fog: { color: '#7A2E33', near: 14, far: 120 }, shade: '#4A4478', key: [-.7, .5, .5], keyOn: false, dim: [.62, .56, .9],
    rim: { color: [1.6, .7, .24], add: .14, dir: [.5, .25, -.8] }, hero: { at: [.5, 1.5, -2.6], reach: 7.5, color: [1.05, .46, .17], edge: [1.7, .82, .3], rim: .22, flicker: 1, vis: .2 },
    air: { mist: .2, reach: 16, bits: [['embers', 260]] }, bloom: .8, grade: { dark: [.0, .0, .045], bright: [1.05, .98, .9], contrast: .2, corners: 0.35 } },
  'gold-below': { title: 'emas menyala dari bawah', use: 'treasure, greed, secret, magic; hero = the glowing thing (chest, coins, box)', theme: 'dramaticDark',
    sky: { top: '#0E0C1E', middle: '#1C1730', horizon: '#3A2A3A' }, fog: { color: '#2A2036', near: 8, far: 60 }, shade: '#4C4574', key: [-.8, .5, .35], keyOn: false, dim: [.5, .48, .8],
    rim: { color: [.55, .6, 1.1], add: .02, dir: [-.8, .3, -.6] }, hero: { at: [0, .55, .75], reach: 2.1, color: [.8, .47, .16], edge: [1.6, 1.15, .5], rim: .1, flicker: .3, vis: .45, up: 1 },
    air: { mist: 0, reach: 9, front: 1, bits: [['glitter', 70]] }, bloom: 1.1, grade: { dark: [.015, .0, .04], bright: [1.05, 1, .88], contrast: .2, corners: 0.49 } },
  'window-rays': { title: 'sinar jendela', use: 'room by day: memory, hope, prayer, decision; World3.solid(room) lets the walls hold the sun back', theme: 'sunset',
    sky: { top: '#F7B08A', middle: '#FFD3A0', horizon: '#FFEFC8' }, fog: { color: '#FFD9A8', near: 30, far: 200 }, shade: '#8078B8', key: [-.72, .42, -.42], lit: [1.6, 1.28, .85], dim: [.86, .8, .96],
    rim: { color: [1.45, 1.05, .6], add: .1, dir: [-.75, .35, -.6] }, air: { beams: .5, front: .8, color: [1, .74, .4], mist: 0, reach: 9, bits: [['dust', 260]] }, bloom: .8, grade: { dark: [.0, .0, .05], bright: [1.04, 1, .92], contrast: .16, corners: 0.35 } },
  'forest-rays': { title: 'sinar hutan', use: 'lost, wonder, rescue, morning; trees behind and in front of him cut the light into shafts', theme: 'day',
    sky: { top: '#7FA88E', middle: '#CFE0A8', horizon: '#FFF3BE', disc: { color: '#FFFBE0', halo: '#FFF3B8', size: .05, direction: [-.3, .42, -.86] } }, fog: { color: '#BFD8A6', near: 9, far: 70 }, shade: '#4F7486', key: [-.36, .62, -.74], lit: [1.5, 1.32, .86], dim: [.66, .76, .74],
    rim: { color: [1.45, 1.25, .62], add: .13, dir: [-.4, .4, -.8], shade: .6 }, air: { beams: .1, color: [1, .9, .5], gobo: 1, through: .75, mist: .15, reach: 18, bits: [['dust', 320]] }, bloom: .9, grade: { dark: [.0, .025, .035], bright: [1.04, 1.02, .9], contrast: .14, corners: 0.32 } },
  'lamp-above': { title: 'lampu gantung', use: 'interrogation, secret meeting, loneliness; one lamp over the head, the rest sinks into the dark', theme: 'night',
    sky: { top: '#070A1C', middle: '#0D1230', horizon: '#161D45' }, fog: { color: '#10163A', near: 8, far: 50 }, shade: '#4E568E', key: [-.7, .6, .4], keyOn: false, dim: [.42, .42, .6],
    rim: { color: [.4, .55, 1.15], add: .03, dir: [.8, .3, -.6] }, hero: { at: [0, 2.75, -.15], reach: 4.2, color: [.74, .5, .25], edge: [1.65, 1.25, .7], rim: .1, flicker: .12, vis: 1.4, cone: .62 },
    air: { mist: 0, reach: 12, front: 1, bits: [['dust', 160]] }, bloom: 1, grade: { sat: 1, dark: [.012, .008, .025], bright: [1.05, 1, .9], contrast: .2, corners: 0.52 } },
  'sunset-back': { title: 'senja dari belakang', use: 'farewell, victory, love, long road; low sun behind him, camera looks into the light', theme: 'sunset',
    sky: { top: '#6C5AA8', middle: '#F08A7C', horizon: '#FFDD96', disc: { color: '#FFF8D8', halo: '#FFE09A', size: .075, direction: [.1, .13, -.985] } }, fog: { color: '#FFB07C', near: 18, far: 210 }, shade: '#7C68B0', key: [.1, .2, -.97], lit: [1.4, 1.12, .8], dim: [.84, .74, .96],
    rim: { color: [1.6, 1.08, .52], add: .22, dir: [.1, .2, -.97] }, air: { beams: .012, color: [1, .56, .26], gobo: .6, mist: .1, reach: 34, bits: [['dust', 180]] }, bloom: 1, grade: { dark: [.03, .0, .05], bright: [1.05, 1, .9], contrast: .14, corners: 0.24 } },
  'moon-mist': { title: 'malam bulan berkabut', use: 'ghost story, hunt, lonely walk; cold light from behind, warm windows or a lantern as the only warm spot', theme: 'night',
    sky: { top: '#0A1236', middle: '#1F3F86', horizon: '#6FA0D6', disc: { color: '#FBFAEC', halo: '#BFD6FF', size: .062, direction: [.08, .2, -.975] } }, fog: { color: '#4C78B8', near: 12, far: 110 }, shade: '#4A58A0', key: [.2, .42, -.88], lit: [1.15, 1.25, 1.5], dim: [.68, .78, 1.0],
    rim: { color: [.95, 1.25, 1.7], add: .18, dir: [.2, .35, -.9] }, air: { beams: .009, color: [.5, .72, 1.1], mist: .55, reach: 34, bits: [['dust', 90]] }, bloom: .9, grade: { dark: [.0, .01, .05], bright: [.96, 1, 1.06], contrast: .16, corners: 0.35 } },
  'storm': { title: 'hujan badai', use: 'danger, bad news, chase, shipwreck; add createVfxWeatherParticles and createVfxLightningBolt, sounds rain and thunder', theme: 'night',
    sky: { top: '#10182E', middle: '#263756', horizon: '#577090', disc: null, stars: null }, fog: { color: '#3D5273', near: 10, far: 75 }, shade: '#4A5A92', key: [-.5, .62, -.35], lit: [1.0, 1.1, 1.3], dim: [.74, .82, 1.02],
    rim: { color: [.85, 1.1, 1.55], add: .13, dir: [-.5, .35, -.8] }, air: { mist: .3, reach: 26, front: .5, color: [.6, .75, 1.1], bits: [] }, bloom: .7, grade: { dark: [.0, .01, .04], bright: [.95, 1, 1.07], contrast: .18, corners: 0.4 } },
  'blast': { title: 'ledakan', use: 'war, accident, climax; put World3.fireball behind him, t0 = second of the bang', theme: 'dramaticDark',
    sky: { top: '#24305E', middle: '#7A4A5E', horizon: '#FF9A4A' }, fog: { color: '#B0573C', near: 14, far: 130 }, shade: '#4E4E86', key: [-.7, .5, .5], keyOn: false, dim: [.68, .62, .9],
    rim: { color: [1.8, 1.0, .4], add: .15, dir: [-.3, .3, -.9] }, hero: { at: [-.5, 1.9, -4.2], reach: 12, color: [.86, .42, .15], edge: [1.9, 1.15, .5], rim: .26, flicker: .5, vis: .1, burst: 1 },
    air: { mist: .3, reach: 20, bits: [['embers', 160], ['sparks', 150]] }, bloom: .75, grade: { dark: [.01, .0, .03], bright: [1.06, 1, .9], contrast: .2, corners: 0.28 } },
  // modern thriller rooms: keyOn false, dim cold, one orange lamp that leaves the people in their own colours and only draws their edge
  'garage-lamp': { title: 'garasi, satu lampu oranye', use: 'trap, kidnapping, secret; hero = the lamp on a stand behind the people (at, put it at the bulb), pool = its light falls as a sharp cone; the rest of the room stays blue', theme: 'day',
    sky: { top: '#1A2450', middle: '#2A3A72', horizon: '#3D5296', stars: null }, fog: { color: '#3A4A86', near: 12, far: 90 }, shade: '#8E94BC', key: [-.6, .7, .4], keyOn: false, dim: [.86, .86, .96],
    rim: { color: [.5, .62, 1.1], add: .0, dir: [.8, .3, -.6] }, hero: { at: [-1.2, 1.72, -1.9], reach: 4.4, color: [1.2, .76, .33], edge: [1.35, .66, .3], rim: .1, flicker: .05, vis: .9, cone: .72, pool: .34 },
    air: { mist: 0, reach: 12, front: .35, bits: [['dust', 60]] }, bloom: .5, grade: { sat: .9, dark: [.006, .006, .012], bright: [1.1, 1.07, 1.0], contrast: .05, corners: 0.18 } },
  'garage-night-street': { title: 'depan garasi, biru malam berkabut', use: 'street, driveway, suburb at night; hero = warm light that falls out of an open door or window (at, put source there); everything else stays blue, people keep their own colours', theme: 'day',
    glow: .9, sky: { top: '#1A2A5C', middle: '#28458A', horizon: '#4A6CB0', stars: { color: '#C9D8FF', count: 40 } }, fog: { color: '#3B5A9C', near: 9, far: 60 }, shade: '#9096BE', key: [-.5, .8, .5], keyOn: false, dim: [.84, .84, .98],
    rim: { color: [.55, .75, 1.35], add: .02, dir: [.7, .4, -.6] }, hero: { at: [.7, .5, -2.4], reach: 4.6, color: [1.3, .68, .28], edge: [1.5, .74, .34], rim: .13, flicker: .03, vis: .25 },
    air: { mist: .22, reach: 26, bits: [] }, bloom: .6, grade: { sat: .9, dark: [.004, .008, .016], bright: [1.08, 1.05, 1.0], contrast: .07, corners: 0.22 } },
  'car-night': { title: 'di dalam mobil malam hari, lampu jalan', use: 'call or secret in a car; hero = the street lamp outside with its cone in the fog; the screen of the phone is an own small lamp: World3.lampAt', theme: 'day',
    glow: .9, sky: { top: '#16244F', middle: '#25407F', horizon: '#4668AC', stars: { color: '#C9D8FF', count: 40 } }, fog: { color: '#365490', near: 7, far: 48 }, shade: '#9096BE', key: [.6, .7, .4], keyOn: false, dim: [.8, .82, .98],
    rim: { color: [.55, .78, 1.4], add: .03, dir: [-.6, .5, -.6] }, hero: { at: [2.4, 5.2, -3.0], reach: 9, color: [1.02, .98, .78], edge: [1.25, 1.12, .74], rim: .08, flicker: .02, vis: 1.3, cone: .86, pool: .55 },
    air: { mist: .25, reach: 24, bits: [] }, bloom: .7, grade: { sat: .9, dark: [.004, .008, .016], bright: [1.08, 1.05, 1.0], contrast: .07, corners: 0.26 } },
  'police-desk': { title: 'kantor polisi, lampu meja kuning', use: 'questioning, confession, evidence; hero = the desk lamp (source = its socket light): warm pool on the desk, warm edges on both faces; the room stays blue', theme: 'day',
    sky: { top: '#1B2A66', middle: '#35509E', horizon: '#7FA4E0', stars: null }, fog: { color: '#3C4E8E', near: 12, far: 90 }, shade: '#8E94BC', key: [.6, .7, .4], keyOn: false, dim: [.76, .78, .96],
    rim: { color: [.5, .72, 1.3], add: .02, dir: [.8, .4, -.5] }, hero: { at: [0, 1.25, 0], reach: 1.7, color: [1.3, .8, .36], edge: [1.5, .92, .42], rim: .16, flicker: .02, vis: .5 },
    air: { mist: 0, reach: 12, bits: [['dust', 40]] }, bloom: .7, grade: { sat: .92, dark: [.008, .006, .014], bright: [1.1, 1.06, .99], contrast: .06, corners: 0.24 } },
  'sunset-tv-room': { title: 'ruang tamu, senja oranye', use: 'waiting, memory, end of a story; hero = the low sun in the window behind the person; turned to the television the same room is violet and the picture gives the cold light', theme: 'sunset',
    sky: { top: '#E8894A', middle: '#F6A85C', horizon: '#FFD08A', stars: null }, fog: { color: '#C46E5A', near: 12, far: 90 }, shade: '#9A7FA8', key: [0, .5, -.8], keyOn: false, dim: [.9, .74, .84],
    rim: { color: [1.45, .8, .36], add: .04, dir: [.2, .4, -.9] }, hero: { at: [0, 1.7, -2.7], reach: 5.2, color: [1.28, .74, .34], edge: [1.6, .95, .45], rim: .16, flicker: 0, vis: .3 },
    air: { mist: 0, reach: 12, bits: [['dust', 60]] }, bloom: .7, grade: { sat: 1.02, dark: [.015, .005, .02], bright: [1.08, 1.02, .96], contrast: .05, corners: 0.2 } },
  'prison-window': { title: 'sel penjara, berkas biru dari jendela', use: 'cell, cellar, loneliness; hero = moon outside the barred window (source), at = the place on the floor where its light falls; World3.solid(room) makes the bars cut it; a red television is World3.lampAt', theme: 'day',
    sky: { top: '#6E92D8', middle: '#A4C4F6', horizon: '#CFE4FF', stars: null }, fog: { color: '#31447E', near: 12, far: 90 }, shade: '#9298BA', key: [-.5, .7, .4], keyOn: false, dim: [.66, .7, .9],
    rim: { color: [.5, .76, 1.4], add: .02, dir: [.5, .6, -.6] }, hero: { at: [.6, 3.6, -3.2], reach: 7.5, color: [.86, 1.02, 1.3], edge: [.8, 1.12, 1.7], rim: .12, flicker: 0, vis: 1.1, cone: .3, pool: .2 },
    air: { mist: 0, reach: 12, front: .4, bits: [['dust', 70]] }, bloom: .6, grade: { sat: .84, dark: [.004, .007, .015], bright: [1.08, 1.06, 1.03], contrast: .08, corners: 0.28 } },
};
