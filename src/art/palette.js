// Paletas de color de los diez mundos (8 bits, atmósfera nocturna y mágica)
export const PALETTES = [
  { // 1 · B-612
    skyTop: '#0b0d29', skyMid: '#171944', skyBot: '#2a2858',
    nebula: ['#3b3270', '#5b4488'],
    groundTop: '#7b9c56', ground: '#5c4a3a', groundDark: '#3b312c',
    plat: '#8b6c4b', platHi: '#c2a06e', accent: '#f6c445', glow: '#ffe58a',
    hazard: '#ff704d', fog: null,
  },
  { // 2 · Cinturón de asteroides
    skyTop: '#080b22', skyMid: '#131a3f', skyBot: '#232b52',
    nebula: ['#35436e', '#4b3f7a'],
    groundTop: '#9b95a8', ground: '#575468', groundDark: '#353448',
    plat: '#747189', platHi: '#b8b2c9', accent: '#ffb86b', glow: '#ffd89b',
    hazard: '#ff8a5b', fog: null,
  },
  { // 3 · Farolero
    skyTop: '#07091c', skyMid: '#121437', skyBot: '#1d1f4a',
    nebula: ['#2c2a5c', '#45376b'],
    groundTop: '#6d6a8f', ground: '#3c3a5a', groundDark: '#25233f',
    plat: '#5a5578', platHi: '#9c94c4', accent: '#ffd36e', glow: '#fff0a8',
    hazard: '#9c74d6', fog: 'rgba(6,8,22,0.42)',
  },
  { // 4 · Desierto de los ecos
    skyTop: '#0d0a28', skyMid: '#241742', skyBot: '#4b2c52',
    nebula: ['#6b3d63', '#a55d5b'],
    groundTop: '#e3b46a', ground: '#b57e48', groundDark: '#7d5235',
    plat: '#c89456', platHi: '#f2ce8c', accent: '#ffd884', glow: '#ffe9b0',
    hazard: '#e08b48', fog: null,
  },
  { // 5 · Jardín de las rosas
    skyTop: '#0b0b2b', skyMid: '#1d1c4a', skyBot: '#36285d',
    nebula: ['#5d3b7a', '#8b497d'],
    groundTop: '#5da268', ground: '#3d6d4e', groundDark: '#274738',
    plat: '#4e8a5c', platHi: '#8cc98a', accent: '#f06c88', glow: '#ffc0d0',
    hazard: '#e65373', fog: null,
  },
  { // 6 · Reino de los engranajes
    skyTop: '#090c1e', skyMid: '#1a1d35', skyBot: '#332c3d',
    nebula: ['#3d3a57', '#5c4a50'],
    groundTop: '#b5915c', ground: '#6d583f', groundDark: '#3f332b',
    plat: '#8e7552', platHi: '#d6b77b', accent: '#ffc65e', glow: '#ffe29a',
    hazard: '#ff7a4d', fog: null,
  },
  { // 7 · Planeta de los espejos
    skyTop: '#081229', skyMid: '#11284d', skyBot: '#1e4270',
    nebula: ['#2a6394', '#6c69b8'],
    groundTop: '#9bdcf0', ground: '#4a7ea8', groundDark: '#2c5078',
    plat: '#76b7d9', platHi: '#d4f5ff', accent: '#a8f0ff', glow: '#e0fbff',
    hazard: '#ff9ecb', fog: null,
  },
  { // 8 · Planeta de los mapas
    skyTop: '#0d0b24', skyMid: '#201a3e', skyBot: '#3c2b4d',
    nebula: ['#5b3f6e', '#8c5a63'],
    groundTop: '#d9c294', ground: '#9b7e59', groundDark: '#624d3b',
    plat: '#c4a87a', platHi: '#f3e0b8', accent: '#7bc4d9', glow: '#b8ecf5',
    hazard: '#d95c6a', fog: null,
  },
  { // 9 · Nebulosa del zorro
    skyTop: '#100726', skyMid: '#2a1152', skyBot: '#4e2070',
    nebula: ['#7d348c', '#c15a8e'],
    groundTop: '#c98be0', ground: '#6d4a9c', groundDark: '#3b2766',
    plat: '#9c6bd1', platHi: '#e8baff', accent: '#ffb86b', glow: '#ffe0a8',
    hazard: '#ff6f9c', fog: null,
  },
  { // 10 · Corazón del universo
    skyTop: '#050614', skyMid: '#120b32', skyBot: '#2b1450',
    nebula: ['#5a2a8a', '#b04f9c', '#e08a6b'],
    groundTop: '#e6c17a', ground: '#6b4e8c', groundDark: '#352652',
    plat: '#9a72c4', platHi: '#ffe0a3', accent: '#fff0a8', glow: '#ffffff',
    hazard: '#ff5478', fog: null,
  },
];

export function getPalette(levelId) {
  return PALETTES[Math.max(0, Math.min(9, (levelId | 0) - 1))];
}
