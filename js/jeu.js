/**
 * ============================================================================
 * INSULA CHARTARUM : BESTIARIUM TCG - ÉDITION ENRICHIE HD-2D
 * ============================================================================
 */

/* --------------------------------------------------------------------------
   1. MOTEUR MUSICAL & SONORE PROCÉDURAL MULTI-VOIX (32-64 MESURES PAR THÈME)
-------------------------------------------------------------------------- */
const AudioEngine = (() => {
  let ctx = null;
  let musicMuted = false;
  let sfxMuted = false;
  let bgmTimer = null;
  let currentTrack = null;
  let step = 0;

  // Table de fréquences MIDI vers Hz
  const N = {};
  const names = ['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B'];
  for (let oct = 2; oct <= 6; oct++) {
    names.forEach((n, i) => {
      const midi = (oct + 1) * 12 + i;
      N[n + oct] = 440 * Math.pow(2, (midi - 69) / 12);
    });
  }

  function init() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function playVoice(freq, duration, type = 'triangle', volume = 0.05, delay = 0) {
    if (!freq || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function playSfx(freq, duration = 0.14, type = 'triangle', volume = 0.08, delay = 0) {
    if (sfxMuted) return;
    init();
    playVoice(freq, duration, type, volume, delay);
  }

  const SFX = {
    step: () => playSfx(135 + Math.random() * 25, 0.045, 'sine', 0.022),
    click: () => playSfx(540, 0.07, 'triangle', 0.07),
    coin: () => { playSfx(987.7, 0.08, 'sine', 0.08); playSfx(1318.5, 0.16, 'triangle', 0.08, 0.06); },
    draw: () => { playSfx(392, 0.08, 'sine', 0.08); playSfx(587.3, 0.11, 'triangle', 0.07, 0.05); },
    energy: () => { playSfx(440, 0.12, 'sine', 0.09); playSfx(659.2, 0.18, 'triangle', 0.09, 0.08); },
    attack: () => { playSfx(185, 0.18, 'sawtooth', 0.11); playSfx(110, 0.24, 'square', 0.09, 0.06); },
    superEffective: () => {
      playSfx(330, 0.11, 'sawtooth', 0.11);
      playSfx(494, 0.13, 'sawtooth', 0.11, 0.06);
      playSfx(740, 0.26, 'square', 0.1, 0.13);
    },
    trap: () => {
      playSfx(261.6, 0.14, 'square', 0.1);
      playSfx(196, 0.2, 'sawtooth', 0.1, 0.09);
      playSfx(392, 0.24, 'triangle', 0.1, 0.18);
    },
    evolve: () => [330, 440, 554.3, 659.2, 880].forEach((f, i) => playSfx(f, 0.15, 'triangle', 0.09, i * 0.075)),
    booster: () => [523.2, 659.2, 784, 1046.5].forEach((f, i) => playSfx(f, 0.2, 'triangle', 0.1, i * 0.085)),
    levelUp: () => [392, 493.9, 587.3, 784, 987.7].forEach((f, i) => playSfx(f, 0.22, 'triangle', 0.1, i * 0.09)),
    medal: () => [523.2, 659.2, 784, 659.2, 784, 1046.5].forEach((f, i) => playSfx(f, 0.22, 'square', 0.08, i * 0.11)),
    victory: () => [523.2, 523.2, 523.2, 659.2, 587.3, 659.2, 784].forEach((f, i) => playSfx(f, 0.22, 'triangle', 0.11, i * 0.13))
  };

  // Compositions riches 3 voix (Lead + Arpège/Harmonie + Basse) sur 64 temps chacune
  const THEMES = {
    // Thème 1 : Insula Prima (Aventure pastorale lumineuse à 3 sections A-B-C)
    island: {
      tempo: 230,
      lead: [
        'G4','E4','G4','C5', 'B4','G4','A4','G4', 'F4','D4','F4','A4', 'G4',null,'E4',null,
        'G4','E4','G4','C5', 'D5','C5','B4','A4', 'G4','A4','B4','D5', 'C5',null,null,null,
        // Pont B (modulation lumineuse en Fa / La mineur)
        'A4','C5','E5','D5', 'C5','A4','B4','C5', 'F4','A4','C5','B4', 'A4','G4','F4','E4',
        'D4','F4','A4','G4', 'F4','E4','D4','C4', 'G4','B4','D5','B4', 'C5',null,null,null
      ],
      arp: [
        'C4','E4','G4','E4', 'G3','B3','D4','B3', 'F3','A3','C4','A3', 'C4','E4','G4','E4',
        'C4','E4','G4','E4', 'A3','C4','E4','C4', 'G3','B3','D4','B3', 'C4','E4','G4','E4',
        'A3','C4','E4','C4', 'A3','C4','E4','C4', 'F3','A3','C4','A3', 'F3','A3','C4','A3',
        'D3','F3','A3','F3', 'D3','F3','A3','F3', 'G3','B3','D4','B3', 'C4','G3','E3','C3'
      ],
      bass: [
        'C3',null,'G2',null, 'G2',null,'D2',null, 'F2',null,'C3',null, 'C3',null,'G2',null,
        'C3',null,'E2',null, 'A2',null,'E2',null, 'G2',null,'D2',null, 'C3',null,'G2',null,
        'A2',null,'E2',null, 'A2',null,'E2',null, 'F2',null,'C3',null, 'F2',null,'C3',null,
        'D2',null,'A2',null, 'D2',null,'A2',null, 'G2',null,'B2',null, 'C3',null,null,null
      ]
    },

    // Thème 2 : Intérieurs (Laboratoire, Valetudinarium, Maison, Négoce)
    interior: {
      tempo: 265,
      lead: [
        'E4','G4','B4','A4', 'G4','E4','D4','E4', 'F4','A4','C5','B4', 'A4','F4','E4','D4',
        'E4','G4','B4','D5', 'C5','B4','A4','G4', 'F4','E4','D4','B3', 'C4',null,null,null,
        'G4','F4','E4','D4', 'C4','E4','G4','B4', 'A4','G4','F4','E4', 'D4','F4','A4','C5',
        'B4','A4','G4','F4', 'E4','D4','C4','B3', 'D4','G4','B4','D5', 'C5',null,null,null
      ],
      arp: [
        'C4','G4','E4','G4', 'C4','G4','E4','G4', 'F3','C4','A3','C4', 'G3','D4','B3','D4',
        'C4','G4','E4','G4', 'A3','E4','C4','E4', 'D3','A3','F3','A3', 'C4','G4','E4','G4',
        'E3','B3','G3','B3', 'A3','E4','C4','E4', 'F3','C4','A3','C4', 'D3','A3','F3','A3',
        'G3','D4','B3','D4', 'C4','G4','E4','G4', 'G3','D4','B3','D4', 'C4','E4','G4','C5'
      ],
      bass: [
        'C3',null,null,'G2', 'C3',null,null,'G2', 'F2',null,null,'C3', 'G2',null,null,'D2',
        'C3',null,null,'G2', 'A2',null,null,'E2', 'D2',null,null,'G2', 'C3',null,'G2',null,
        'E2',null,null,'B2', 'A2',null,null,'E2', 'F2',null,null,'C3', 'D2',null,null,'A2',
        'G2',null,null,'D2', 'C3',null,null,'E2', 'G2',null,'D2',null, 'C3',null,null,null
      ]
    },

    // Thème 3 : Archipel des Anciens (Insula Ultima - mystérieux & épique)
    ultima: {
      tempo: 235,
      lead: [
        'D4','A4','F4','G4', 'A4','Bb4','A4','G4', 'F4','E4','D4','E4', 'F4',null,'A4',null,
        'D4','A4','C5','Bb4', 'A4','G4','F4','E4', 'F4','G4','A4','Cs5', 'D5',null,null,null,
        'F4','A4','D5','C5', 'Bb4','A4','G4','F4', 'E4','G4','C5','Bb4', 'A4','G4','F4','E4',
        'D4','F4','A4','D5', 'E5','D5','Cs5','A4', 'Bb4','A4','G4','E4', 'D4',null,null,null
      ],
      arp: [
        'D3','F3','A3','F3', 'D3','G3','Bb3','G3', 'D3','F3','A3','F3', 'A2','Cs3','E3','Cs3',
        'D3','F3','A3','F3', 'G2','Bb2','D3','Bb2', 'A2','Cs3','E3','Cs3', 'D3','F3','A3','D4',
        'D3','F3','A3','F3', 'G2','Bb2','D3','Bb2', 'C3','E3','G3','E3', 'F2','A2','C3','A2',
        'D3','F3','A3','F3', 'A2','Cs3','E3','Cs3', 'G2','Bb2','D3','Bb2', 'D3','A3','F3','D3'
      ],
      bass: [
        'D2',null,'A2',null, 'D2',null,'Bb2',null, 'D2',null,'A2',null, 'A2',null,'E2',null,
        'D2',null,'A2',null, 'G2',null,'D2',null, 'A2',null,'E2',null, 'D2',null,'A2',null,
        'D2',null,'F2',null, 'G2',null,'D2',null, 'C2',null,'G2',null, 'F2',null,'C2',null,
        'D2',null,'F2',null, 'A2',null,'E2',null, 'G2',null,'A2',null, 'D2',null,null,null
      ]
    },

    // Thème 4 : Duel Standard (Rythmé style GBC)
    duel: {
      tempo: 165,
      lead: [
        'E4','E4','G4','E4', 'A4','G4','Fs4','E4', 'D4','D4','Fs4','D4', 'G4','Fs4','E4','D4',
        'E4','E4','G4','B4', 'C5','B4','A4','G4', 'Fs4','G4','A4','Fs4', 'E4',null,'B4',null,
        'G4','B4','D5','B4', 'C5','A4','Fs4','D4', 'E4','G4','B4','G4', 'A4','Fs4','D4','B3',
        'C4','E4','G4','C5', 'B4','G4','E4','B3', 'Ds4','Fs4','A4','B4', 'E5',null,null,null
      ],
      arp: [
        'E3','B3','G3','B3', 'E3','C4','A3','C4', 'D3','A3','Fs3','A3', 'D3','B3','G3','B3',
        'E3','B3','G3','B3', 'A2','E3','C3','E3', 'B2','Fs3','Ds3','Fs3', 'E3','B3','G3','B3',
        'G3','D4','B3','D4', 'D3','A3','Fs3','A3', 'E3','B3','G3','B3', 'B2','Fs3','Ds3','Fs3',
        'C3','G3','E3','G3', 'G2','D3','B2','D3', 'B2','Fs3','Ds3','Fs3', 'E3','B3','E4','B3'
      ],
      bass: [
        'E2','E2','B2','E2', 'E2','E2','C3','B2', 'D2','D2','A2','D2', 'D2','D2','B2','A2',
        'E2','E2','B2','E2', 'A2','A2','E2','A2', 'B2','B2','Fs2','B2', 'E2','B2','G2','Fs2',
        'G2','G2','D3','G2', 'D2','D2','A2','D2', 'E2','E2','B2','E2', 'B2','B2','Fs2','B2',
        'C2','C2','G2','C2', 'G2','G2','D2','G2', 'B2','B2','Fs2','Ds2', 'E2','B2','E3',null
      ]
    },

    // Thème 5 : Duel de Maître de Club / Grand Maître (Intense & Héroïque)
    boss: {
      tempo: 150,
      lead: [
        'A4','E4','A4','C5', 'B4','G4','E4','G4', 'A4','E4','A4','D5', 'C5','B4','A4','Gs4',
        'A4','C5','E5','D5', 'C5','B4','A4','G4', 'F4','A4','D5','C5', 'B4',null,'E5',null,
        'F5','E5','D5','C5', 'B4','D5','G5','F5', 'E5','D5','C5','B4', 'A4','C5','F5','E5',
        'Ds5','B4','Fs4','Ds4', 'E4','Gs4','B4','E5', 'F5','E5','Ds5','B4', 'A4',null,null,null
      ],
      arp: [
        'A3','E4','C4','E4', 'G3','D4','B3','D4', 'A3','F4','D4','F4', 'E3','B3','Gs3','B3',
        'A3','E4','C4','E4', 'G3','D4','B3','D4', 'F3','C4','A3','C4', 'E3','B3','Gs3','B3',
        'F3','C4','A3','C4', 'G3','D4','B3','D4', 'C3','G3','E3','G3', 'F3','C4','A3','C4',
        'B2','Fs3','Ds3','Fs3', 'E3','B3','Gs3','B3', 'E3','B3','Gs3','B3', 'A3','E4','A4','E4'
      ],
      bass: [
        'A2','A2','E2','A2', 'G2','G2','D2','G2', 'F2','F2','C2','F2', 'E2','E2','B2','E2',
        'A2','A2','E2','A2', 'G2','G2','D2','G2', 'F2','F2','C2','F2', 'E2','B2','Gs2','E2',
        'F2','F2','C3','F2', 'G2','G2','D3','G2', 'C2','C2','G2','C2', 'F2','F2','C3','F2',
        'B2','B2','Fs2','B2', 'E2','E2','B2','Gs2', 'E2','E2','B2','Gs2', 'A2','E2','A2',null
      ]
    }
  };

  // Alias note anglo-saxonne Bb -> As
  N['Bb2'] = N['As2']; N['Bb3'] = N['As3']; N['Bb4'] = N['As4'];

  function setBGM(trackName) {
    if (currentTrack === trackName) return;
    currentTrack = trackName;
    step = 0;
    if (bgmTimer) clearInterval(bgmTimer);
    if (!trackName || !THEMES[trackName]) return;

    const theme = THEMES[trackName];
    bgmTimer = setInterval(() => {
      if (musicMuted || !ctx || ctx.state !== 'running') return;
      const idx = step % theme.lead.length;
      const dur = (theme.tempo / 1000) * 0.92;
      const leadNote = theme.lead[idx];
      const arpNote = theme.arp[idx];
      const bassNote = theme.bass[idx];

      if (leadNote) playVoice(N[leadNote], dur * 1.15, trackName === 'boss' || trackName === 'duel' ? 'square' : 'triangle', 0.032);
      if (arpNote) playVoice(N[arpNote], dur * 0.75, 'triangle', 0.018);
      if (bassNote) playVoice(N[bassNote], dur * 1.3, 'sine', 0.042);

      step++;
    }, theme.tempo);
  }

  function toggleMusic() {
    musicMuted = !musicMuted;
    const btn = document.getElementById('btn-music');
    if (btn) btn.textContent = musicMuted ? '🚫🎵' : '🎵';
    if (!musicMuted) init();
  }

  function toggleSfx() {
    sfxMuted = !sfxMuted;
    const btn = document.getElementById('btn-sfx');
    if (btn) btn.textContent = sfxMuted ? '🔇' : '🔊';
    if (!sfxMuted) { init(); SFX.click(); }
  }

  return { init, SFX, setBGM, toggleMusic, toggleSfx };
})();

/* --------------------------------------------------------------------------
   2. CATALOGUE DES 54 CARTES (CLIN D'ŒIL POKÉMON EN LATIN + PIÈGES)
-------------------------------------------------------------------------- */
const ELEMENTS = {
  Ignis:  { label: 'Ignis',  icon: '🔥', color: '#ef4444', bg: '#450a0a', weak: 'Aqua',   res: 'Natura' },
  Aqua:   { label: 'Aqua',   icon: '💧', color: '#3b82f6', bg: '#172554', weak: 'Fulmen', res: 'Ignis' },
  Natura: { label: 'Natura', icon: '🌿', color: '#22c55e', bg: '#052e16', weak: 'Ignis',  res: 'Aqua' },
  Fulmen: { label: 'Fulmen', icon: '⚡', color: '#eab308', bg: '#422006', weak: 'Natura', res: 'Umbra' },
  Umbra:  { label: 'Umbra',  icon: '🌑', color: '#a855f7', bg: '#2e1065', weak: 'Fulmen', res: 'Natura' }
};

const CARD_CATALOG = [
  // --- ÉNERGIES (5) ---
  { num: 1, id: 'en_ignis',  kind: 'Energie', element: 'Ignis',  name: 'Énergie Ignis',  stars: 1, shape: 'gem_fire',    desc: 'Fournit 1 Énergie Ignis (Feu) à la créature attachée.' },
  { num: 2, id: 'en_natura', kind: 'Energie', element: 'Natura', name: 'Énergie Natura', stars: 1, shape: 'gem_leaf',    desc: 'Fournit 1 Énergie Natura (Plante) à la créature attachée.' },
  { num: 3, id: 'en_aqua',   kind: 'Energie', element: 'Aqua',   name: 'Énergie Aqua',   stars: 1, shape: 'gem_drop',    desc: 'Fournit 1 Énergie Aqua (Eau) à la créature attachée.' },
  { num: 4, id: 'en_fulmen', kind: 'Energie', element: 'Fulmen', name: 'Énergie Fulmen', stars: 1, shape: 'gem_bolt',    desc: 'Fournit 1 Énergie Fulmen (Foudre) à la créature attachée.' },
  { num: 5, id: 'en_umbra',  kind: 'Energie', element: 'Umbra',  name: 'Énergie Umbra',  stars: 1, shape: 'gem_orb',     desc: 'Fournit 1 Énergie Umbra / Astrale universelle.' },

  // --- LIGNÉE IGNIS (8) ---
  { num: 6,  id: 'ig_salamandrax', kind: 'Creature', element: 'Ignis', name: 'Salamandrax', stage: 0, evolvesFrom: null, hp: 60, stars: 1, retreat: 1, shape: 'salamander',
    lore: 'Petit lézard agile dont la queue porte une flamme perpétuelle.',
    attacks: [
      { name: 'Flammèche', cost: 1, dmg: 20, effect: null, desc: 'Projette une étincelle vive.' },
      { name: 'Griffe Braise', cost: 2, dmg: 30, effect: 'burn', desc: 'Inflige +10 dégâts de brûlure.' }
    ]
  },
  { num: 7,  id: 'ig_ignisaur', kind: 'Creature', element: 'Ignis', name: 'Ignisaur', stage: 1, evolvesFrom: 'Salamandrax', hp: 90, stars: 2, retreat: 2, shape: 'ignisaur',
    lore: 'Reptile cuirassé à corne ardente qui charge ses adversaires.',
    attacks: [
      { name: 'Crocs de Lave', cost: 2, dmg: 40, effect: null, desc: 'Morsure incandescente.' },
      { name: 'Souffle Magma', cost: 3, dmg: 60, effect: 'burn', desc: 'Brûle violemment (+10).' }
    ]
  },
  { num: 8,  id: 'ig_pyrodraco', kind: 'Creature', element: 'Ignis', name: 'Pyrodraco', stage: 2, evolvesFrom: 'Ignisaur', hp: 135, stars: 4, retreat: 3, shape: 'pyrodraco',
    lore: 'Dragon ailé majestueux capable de faire fondre la roche d’un souffle.',
    attacks: [
      { name: 'Ailes Solaires', cost: 2, dmg: 50, effect: 'draw1', desc: 'Pioche 1 carte après l’attaque.' },
      { name: 'Cataclysme Ignis', cost: 4, dmg: 95, effect: 'bench10', desc: 'Inflige aussi 10 dégâts au banc adverse.' }
    ]
  },
  { num: 9,  id: 'ig_vulcanochs', kind: 'Creature', element: 'Ignis', name: 'Vulcanochs', stage: 0, evolvesFrom: null, hp: 85, stars: 2, retreat: 2, shape: 'bull',
    lore: 'Taureau d’obsidienne en fusion dont les sabots fendent la terre.',
    attacks: [
      { name: 'Charge Basalte', cost: 2, dmg: 40, effect: null, desc: 'Assaut massif.' },
      { name: 'Armure Volcanique', cost: 3, dmg: 55, effect: 'shield', desc: 'Réduit de 20 les dégâts subis au prochain tour.' }
    ]
  },
  { num: 10, id: 'ig_cineraptor', kind: 'Creature', element: 'Ignis', name: 'Cineraptor', stage: 0, evolvesFrom: null, hp: 65, stars: 2, retreat: 1, shape: 'raptor',
    lore: 'Rapace de braise fondant sur sa proie à la vitesse d’une flèche.',
    attacks: [
      { name: 'Serres Ardentes', cost: 1, dmg: 25, effect: null, desc: 'Frappe rapide.' },
      { name: 'Plongeon Cendre', cost: 2, dmg: 40, effect: 'draw1', desc: 'Pioche 1 carte.' }
    ]
  },
  { num: 11, id: 'ig_flammifer', kind: 'Creature', element: 'Ignis', name: 'Flammifer', stage: 0, evolvesFrom: null, hp: 55, stars: 1, retreat: 1, shape: 'fox_fire',
    lore: 'Renard vif aux oreilles flamboyantes qui illumine les sentiers nocturnes.',
    attacks: [
      { name: 'Feu Follet', cost: 1, dmg: 20, effect: 'draw1', desc: 'Pioche 1 carte.' },
      { name: 'Queue Incandescente', cost: 2, dmg: 30, effect: null, desc: 'Balayage de feu.' }
    ]
  },
  { num: 12, id: 'ig_pyrotigris', kind: 'Creature', element: 'Ignis', name: 'Pyrotigris', stage: 1, evolvesFrom: 'Flammifer', hp: 90, stars: 3, retreat: 1, shape: 'tiger_fire',
    lore: 'Félin royal entouré d’une crinière de flammes dorées.',
    attacks: [
      { name: 'Bond Solaire', cost: 2, dmg: 45, effect: null, desc: 'Assaut fulgurant.' },
      { name: 'Rugissement Braise', cost: 3, dmg: 65, effect: 'burn', desc: 'Brûle la cible (+10).' }
    ]
  },
  { num: 13, id: 'ig_phoenixsolis', kind: 'Creature', element: 'Ignis', name: 'Phénix Solis', stage: 0, evolvesFrom: null, hp: 110, stars: 4, retreat: 2, shape: 'phoenix',
    lore: 'Oiseau mythique des cimes volcaniques qui renaît de ses cendres.',
    attacks: [
      { name: 'Plumes d’Aurore', cost: 2, dmg: 45, effect: 'heal20', desc: 'Soigne 20 PV.' },
      { name: 'Nova Céleste', cost: 4, dmg: 85, effect: 'bench10', desc: 'Frappe l’actif et le banc (10).' }
    ]
  },

  // --- LIGNÉE NATURA (8) ---
  { num: 14, id: 'na_bulbosauris', kind: 'Creature', element: 'Natura', name: 'Bulbosauris', stage: 0, evolvesFrom: null, hp: 65, stars: 1, retreat: 1, shape: 'bulbasaur',
    lore: 'Quadrupède paisible portant sur son dos un bulbe gorgé de lumière.',
    attacks: [
      { name: 'Fouet Liane', cost: 1, dmg: 20, effect: null, desc: 'Coup de liane souple.' },
      { name: 'Photosynthèse', cost: 1, dmg: 10, effect: 'heal20', desc: 'Restaure 20 PV.' }
    ]
  },
  { num: 15, id: 'na_floramantis', kind: 'Creature', element: 'Natura', name: 'Floramantis', stage: 1, evolvesFrom: 'Bulbosauris', hp: 95, stars: 2, retreat: 2, shape: 'mantis',
    lore: 'Mante orchidée aux faux végétales tranchantes comme l’acier.',
    attacks: [
      { name: 'Lame Feuille', cost: 2, dmg: 45, effect: null, desc: 'Entaille précise.' },
      { name: 'Nectar Vital', cost: 2, dmg: 30, effect: 'heal30', desc: 'Soigne 30 PV.' }
    ]
  },
  { num: 16, id: 'na_arborius', kind: 'Creature', element: 'Natura', name: 'Arborius', stage: 2, evolvesFrom: 'Floramantis', hp: 140, stars: 4, retreat: 3, shape: 'treant',
    lore: 'Tréant millénaire gardien des forêts sacrées d’Insula Prima.',
    attacks: [
      { name: 'Écorce Titanesque', cost: 3, dmg: 60, effect: 'shield', desc: 'Bouclier naturel (-20 dégâts subis).' },
      { name: 'Colère de Gaïa', cost: 4, dmg: 90, effect: 'heal20', desc: 'Frappe colossale et soin de 20 PV.' }
    ]
  },
  { num: 17, id: 'na_sylvaceros', kind: 'Creature', element: 'Natura', name: 'Sylvaceros', stage: 0, evolvesFrom: null, hp: 75, stars: 2, retreat: 1, shape: 'stag',
    lore: 'Cerf majestueux dont les bois fleurissent au printemps.',
    attacks: [
      { name: 'Ramure Sylvestre', cost: 2, dmg: 35, effect: 'draw1', desc: 'Pioche 1 carte.' },
      { name: 'Sève Régénérante', cost: 2, dmg: 25, effect: 'heal20', desc: 'Soigne 20 PV.' }
    ]
  },
  { num: 18, id: 'na_bramblex', kind: 'Creature', element: 'Natura', name: 'Bramblex', stage: 0, evolvesFrom: null, hp: 85, stars: 2, retreat: 2, shape: 'bramble_golem',
    lore: 'Golem de ronces et de mousse protégeant les clairières cachées.',
    attacks: [
      { name: 'Poing Ronce', cost: 2, dmg: 40, effect: null, desc: 'Coup lourd.' },
      { name: 'Mur d’Épines', cost: 3, dmg: 50, effect: 'bench10', desc: 'Projette des épines sur le banc (10).' }
    ]
  },
  { num: 19, id: 'na_muscora', kind: 'Creature', element: 'Natura', name: 'Muscora', stage: 0, evolvesFrom: null, hp: 55, stars: 1, retreat: 1, shape: 'mushroom',
    lore: 'Esprit champignon libérant des spores apaisantes ou paralysantes.',
    attacks: [
      { name: 'Spore Douce', cost: 1, dmg: 15, effect: 'paralyze', desc: '50% d’étourdir l’ennemi.' },
      { name: 'Coup Chapeau', cost: 2, dmg: 30, effect: null, desc: 'Charge rebondissante.' }
    ]
  },
  { num: 20, id: 'na_veneflora', kind: 'Creature', element: 'Natura', name: 'Veneflora', stage: 1, evolvesFrom: 'Muscora', hp: 90, stars: 3, retreat: 2, shape: 'carnivore_plant',
    lore: 'Plante carnivore géante aux mâchoires bordées de crocs floraux.',
    attacks: [
      { name: 'Mâchoire Végétale', cost: 2, dmg: 45, effect: 'heal20', desc: 'Absorbe 20 PV.' },
      { name: 'Nuage Toxique', cost: 3, dmg: 60, effect: 'paralyze', desc: '50% d’étourdissement.' }
    ]
  },
  { num: 21, id: 'na_dryadex', kind: 'Creature', element: 'Natura', name: 'Dryadex', stage: 0, evolvesFrom: null, hp: 95, stars: 3, retreat: 1, shape: 'dryad',
    lore: 'Nymphe sylvestre commandant aux lianes et aux vents de la forêt.',
    attacks: [
      { name: 'Danse des Feuilles', cost: 2, dmg: 45, effect: 'draw1', desc: 'Pioche 1 carte.' },
      { name: 'Bénédiction Verte', cost: 3, dmg: 65, effect: 'heal30', desc: 'Restaure 30 PV.' }
    ]
  },

  // --- LIGNÉE AQUA (8) ---
  { num: 22, id: 'aq_testudina', kind: 'Creature', element: 'Aqua', name: 'Testudina', stage: 0, evolvesFrom: null, hp: 65, stars: 1, retreat: 1, shape: 'turtle',
    lore: 'Tortue marine à carapace d’écume, fidèle compagne des marins.',
    attacks: [
      { name: 'Pistolet Écume', cost: 1, dmg: 20, effect: null, desc: 'Jet d’eau sous pression.' },
      { name: 'Repli Carapace', cost: 2, dmg: 25, effect: 'shield', desc: 'Réduit de 20 les dégâts subis.' }
    ]
  },
  { num: 23, id: 'aq_crustalex', kind: 'Creature', element: 'Aqua', name: 'Crustalex', stage: 1, evolvesFrom: 'Testudina', hp: 95, stars: 2, retreat: 2, shape: 'crab',
    lore: 'Crabe cuirassé aux pinces hydrauliques capables de briser le corail.',
    attacks: [
      { name: 'Pince Étau', cost: 2, dmg: 45, effect: null, desc: 'Écrase la défense.' },
      { name: 'Canon Torrent', cost: 3, dmg: 60, effect: 'bench10', desc: 'Éclabousse le banc adverse (10).' }
    ]
  },
  { num: 24, id: 'aq_leviathanus', kind: 'Creature', element: 'Aqua', name: 'Leviathanus', stage: 2, evolvesFrom: 'Crustalex', hp: 140, stars: 4, retreat: 3, shape: 'leviathan',
    lore: 'Dragon des mers souverain des abysses et des courants marins.',
    attacks: [
      { name: 'Marée Souveraine', cost: 2, dmg: 55, effect: 'heal20', desc: 'Soigne 20 PV.' },
      { name: 'Tsunami Impérial', cost: 4, dmg: 95, effect: null, desc: 'Vague titanesque.' }
    ]
  },
  { num: 25, id: 'aq_nautilux', kind: 'Creature', element: 'Aqua', name: 'Nautilux', stage: 0, evolvesFrom: null, hp: 75, stars: 2, retreat: 2, shape: 'nautilus',
    lore: 'Nautile abyssal dont la coquille spiralée brille dans les profondeurs.',
    attacks: [
      { name: 'Spirale d’Eau', cost: 2, dmg: 35, effect: 'shield', desc: 'Armure d’eau (-20 dégâts).' },
      { name: 'Geyser Profond', cost: 3, dmg: 55, effect: null, desc: 'Colonne marine.' }
    ]
  },
  { num: 26, id: 'aq_delphinor', kind: 'Creature', element: 'Aqua', name: 'Delphinor', stage: 0, evolvesFrom: null, hp: 70, stars: 2, retreat: 1, shape: 'dolphin',
    lore: 'Dauphin astral bondissant au-dessus des vagues dorées.',
    attacks: [
      { name: 'Onde Sonar', cost: 1, dmg: 25, effect: 'draw1', desc: 'Pioche 1 carte.' },
      { name: 'Saut Aquatique', cost: 2, dmg: 45, effect: null, desc: 'Frappe agile.' }
    ]
  },
  { num: 27, id: 'aq_corallia', kind: 'Creature', element: 'Aqua', name: 'Corallia', stage: 0, evolvesFrom: null, hp: 55, stars: 1, retreat: 1, shape: 'seahorse',
    lore: 'Hippocampe gracieux camouflé parmi les récifs multicolores.',
    attacks: [
      { name: 'Bulle Soin', cost: 1, dmg: 15, effect: 'heal20', desc: 'Soigne 20 PV.' },
      { name: 'Dard Marin', cost: 2, dmg: 30, effect: null, desc: 'Tir précis.' }
    ]
  },
  { num: 28, id: 'aq_hydroserpens', kind: 'Creature', element: 'Aqua', name: 'Hydroserpens', stage: 1, evolvesFrom: 'Corallia', hp: 90, stars: 3, retreat: 1, shape: 'seaserpent',
    lore: 'Serpent marin couronné qui gouverne les tourbillons côtiers.',
    attacks: [
      { name: 'Tourbillon', cost: 2, dmg: 45, effect: 'paralyze', desc: '50% d’étourdir.' },
      { name: 'Fureur des Flots', cost: 3, dmg: 65, effect: null, desc: 'Assaut torrentiel.' }
    ]
  },
  { num: 29, id: 'aq_undina', kind: 'Creature', element: 'Aqua', name: 'Undina', stage: 0, evolvesFrom: null, hp: 95, stars: 3, retreat: 1, shape: 'mermaid',
    lore: 'Esprit des sources pures dont le chant apaise les tempêtes.',
    attacks: [
      { name: 'Rosée Sacrée', cost: 2, dmg: 40, effect: 'heal30', desc: 'Restaure 30 PV.' },
      { name: 'Vortex Cristallin', cost: 3, dmg: 65, effect: 'draw1', desc: 'Pioche 1 carte.' }
    ]
  },

  // --- LIGNÉE FULMEN (8) ---
  { num: 30, id: 'fu_fulmimys', kind: 'Creature', element: 'Fulmen', name: 'Fulmimys', stage: 0, evolvesFrom: null, hp: 60, stars: 1, retreat: 0, shape: 'mouse_bolt',
    lore: 'Petite souris électrique aux joues étincelantes et à la queue en éclair.',
    attacks: [
      { name: 'Éclair Vif', cost: 1, dmg: 25, effect: null, desc: 'Décharge rapide.' },
      { name: 'Cage Électrique', cost: 2, dmg: 30, effect: 'paralyze', desc: '50% de paralysie.' }
    ]
  },
  { num: 31, id: 'fu_voltcanis', kind: 'Creature', element: 'Fulmen', name: 'Voltcanis', stage: 1, evolvesFrom: 'Fulmimys', hp: 90, stars: 2, retreat: 1, shape: 'wolf_bolt',
    lore: 'Loup d’orage fendant la plaine dans un grondement de tonnerre.',
    attacks: [
      { name: 'Crocs Plasma', cost: 2, dmg: 45, effect: null, desc: 'Morsure survoltée.' },
      { name: 'Arc en Chaîne', cost: 3, dmg: 60, effect: 'bench10', desc: 'Frappe le banc adverse (10).' }
    ]
  },
  { num: 32, id: 'fu_fulgurdraco', kind: 'Creature', element: 'Fulmen', name: 'Fulgurdraco', stage: 2, evolvesFrom: 'Voltcanis', hp: 135, stars: 4, retreat: 2, shape: 'storm_dragon',
    lore: 'Dragon des nuées d’orage maîtrisant la foudre céleste.',
    attacks: [
      { name: 'Souffle Ionique', cost: 2, dmg: 55, effect: 'draw1', desc: 'Pioche 1 carte.' },
      { name: 'Foudre de Jupiter', cost: 4, dmg: 90, effect: 'paralyze', desc: '50% d’étourdir la cible.' }
    ]
  },
  { num: 33, id: 'fu_magnetor', kind: 'Creature', element: 'Fulmen', name: 'Magnetor', stage: 0, evolvesFrom: null, hp: 75, stars: 2, retreat: 2, shape: 'magnet',
    lore: 'Sphère magnétique flanquée de deux aimants en lévitation.',
    attacks: [
      { name: 'Champ Magnétique', cost: 2, dmg: 35, effect: 'shield', desc: 'Réduit de 20 les dégâts subis.' },
      { name: 'Impulsion', cost: 3, dmg: 55, effect: null, desc: 'Décharge métallique.' }
    ]
  },
  { num: 34, id: 'fu_tonitrux', kind: 'Creature', element: 'Fulmen', name: 'Tonitrux', stage: 0, evolvesFrom: null, hp: 85, stars: 3, retreat: 1, shape: 'eagle_bolt',
    lore: 'Aigle foudroyant dont les ailes hérissées crépitent d’électricité.',
    attacks: [
      { name: 'Piqué Statique', cost: 2, dmg: 45, effect: null, desc: 'Assaut aérien.' },
      { name: 'Orage Divin', cost: 3, dmg: 65, effect: 'bench10', desc: 'Éclairs sur le banc (10).' }
    ]
  },
  { num: 35, id: 'fu_sparkimp', kind: 'Creature', element: 'Fulmen', name: 'Sparkimp', stage: 0, evolvesFrom: null, hp: 55, stars: 1, retreat: 1, shape: 'imp_bolt',
    lore: 'Diablotin espiègle bondissant d’étincelle en étincelle.',
    attacks: [
      { name: 'Étincelle', cost: 1, dmg: 20, effect: 'draw1', desc: 'Pioche 1 carte.' },
      { name: 'Choc Statique', cost: 2, dmg: 30, effect: null, desc: 'Décharge vive.' }
    ]
  },
  { num: 36, id: 'fu_electraurus', kind: 'Creature', element: 'Fulmen', name: 'Electraurus', stage: 1, evolvesFrom: 'Sparkimp', hp: 95, stars: 3, retreat: 2, shape: 'minotaur_bolt',
    lore: 'Colosse cornu accumulant l’énergie des tempêtes dans ses cornes.',
    attacks: [
      { name: 'Corne Foudre', cost: 2, dmg: 45, effect: null, desc: 'Charge électrifiée.' },
      { name: 'Surcharge', cost: 3, dmg: 70, effect: null, desc: 'Impact colossal.' }
    ]
  },
  { num: 37, id: 'fu_raijinox', kind: 'Creature', element: 'Fulmen', name: 'Raijinox', stage: 0, evolvesFrom: null, hp: 100, stars: 4, retreat: 1, shape: 'raijin',
    lore: 'Gardien céleste entouré d’anneaux de tambours de tonnerre.',
    attacks: [
      { name: 'Tambour d’Orage', cost: 2, dmg: 50, effect: 'paralyze', desc: '50% de paralysie.' },
      { name: 'Cataclysme Électrique', cost: 3, dmg: 75, effect: null, desc: 'Tonnerre absolu.' }
    ]
  },

  // --- LIGNÉE UMBRA / MYSTICA (8) ---
  { num: 38, id: 'um_umbragast', kind: 'Creature', element: 'Umbra', name: 'Umbragast', stage: 0, evolvesFrom: null, hp: 55, stars: 1, retreat: 1, shape: 'ghost',
    lore: 'Spectre souriant flottant dans une aura de brume violette.',
    attacks: [
      { name: 'Ombre Griffe', cost: 1, dmg: 20, effect: null, desc: 'Attaque furtive.' },
      { name: 'Onde Spectrale', cost: 2, dmg: 25, effect: 'paralyze', desc: '50% d’étourdir.' }
    ]
  },
  { num: 39, id: 'um_noctowlis', kind: 'Creature', element: 'Umbra', name: 'Noctowlis', stage: 1, evolvesFrom: 'Umbragast', hp: 85, stars: 2, retreat: 1, shape: 'owl',
    lore: 'Hibou astral aux yeux d’or perçant toutes les illusions.',
    attacks: [
      { name: 'Regard Astral', cost: 2, dmg: 40, effect: 'draw1', desc: 'Pioche 1 carte.' },
      { name: 'Plumes d’Ombre', cost: 3, dmg: 60, effect: null, desc: 'Salve nocturne.' }
    ]
  },
  { num: 40, id: 'um_dracorex', kind: 'Creature', element: 'Umbra', name: 'Dracorex', stage: 2, evolvesFrom: 'Noctowlis', hp: 135, stars: 4, retreat: 2, shape: 'shadow_dragon',
    lore: 'Dragon antique des ruines d’Insula Ultima au souffle stellaire.',
    attacks: [
      { name: 'Siphon Astral', cost: 2, dmg: 50, effect: 'heal20', desc: 'Absorbe 20 PV.' },
      { name: 'Éclipse Finale', cost: 4, dmg: 95, effect: 'bench10', desc: 'Frappe l’actif et le banc (10).' }
    ]
  },
  { num: 41, id: 'um_aetherfox', kind: 'Creature', element: 'Umbra', name: 'Aetherfox', stage: 0, evolvesFrom: null, hp: 65, stars: 2, retreat: 1, shape: 'kitsune_spirit',
    lore: 'Renard mystique à trois queues d’énergie éthérée.',
    attacks: [
      { name: 'Feu Astral', cost: 1, dmg: 25, effect: 'draw1', desc: 'Pioche 1 carte.' },
      { name: 'Illusion', cost: 2, dmg: 40, effect: 'shield', desc: 'Esquive (-20 dégâts).' }
    ]
  },
  { num: 42, id: 'um_crystallon', kind: 'Creature', element: 'Umbra', name: 'Crystallon', stage: 0, evolvesFrom: null, hp: 85, stars: 2, retreat: 2, shape: 'crystal_golem',
    lore: 'Golem de cristal améthyste réfractant la magie runique.',
    attacks: [
      { name: 'Prisme Runique', cost: 2, dmg: 40, effect: 'shield', desc: 'Barrière cristalline (-20).' },
      { name: 'Éclat Améthyste', cost: 3, dmg: 60, effect: null, desc: 'Rayon concentré.' }
    ]
  },
  { num: 43, id: 'um_ursamajor', kind: 'Creature', element: 'Umbra', name: 'Ursamajor', stage: 0, evolvesFrom: null, hp: 90, stars: 3, retreat: 2, shape: 'bear',
    lore: 'Ours massif constellé d’étoiles brillant sur son pelage sombre.',
    attacks: [
      { name: 'Patte Stellaire', cost: 2, dmg: 45, effect: null, desc: 'Frappe pesante.' },
      { name: 'Constellation', cost: 3, dmg: 65, effect: 'heal20', desc: 'Soigne 20 PV.' }
    ]
  },
  { num: 44, id: 'um_ferrumgolem', kind: 'Creature', element: 'Umbra', name: 'Ferrumgolem', stage: 0, evolvesFrom: null, hp: 95, stars: 3, retreat: 3, shape: 'iron_golem',
    lore: 'Automate antique forgé par les anciens bâtisseurs de l’archipel.',
    attacks: [
      { name: 'Marteau Antique', cost: 2, dmg: 45, effect: null, desc: 'Coup de métal lourd.' },
      { name: 'Forteresse', cost: 3, dmg: 60, effect: 'shield', desc: 'Réduit de 20 les dégâts subis.' }
    ]
  },
  { num: 45, id: 'um_reximperator', kind: 'Creature', element: 'Umbra', name: 'Rex Imperator', stage: 0, evolvesFrom: null, hp: 120, stars: 4, retreat: 2, shape: 'imperator',
    lore: 'Chimère couronnée légendaire du Sanctuaire des Anciens.',
    attacks: [
      { name: 'Décret Royal', cost: 2, dmg: 55, effect: 'draw1', desc: 'Pioche 1 carte.' },
      { name: 'Souveraineté Absolue', cost: 4, dmg: 95, effect: 'heal20', desc: 'Frappe suprême et soin de 20 PV.' }
    ]
  },

  // --- CARTES DRESSEUR / OBJET / PIÈGE (9) ---
  { num: 46, id: 'tr_potion', kind: 'Stratageme', subType: 'Objet', element: 'Aqua', name: 'Potio Vitae', stars: 1, shape: 'icon_potion',
    effect: 'heal40', desc: 'Objet : Soigne immédiatement 40 PV à votre créature Active.' },
  { num: 47, id: 'tr_mason', kind: 'Stratageme', subType: 'Dresseur', element: 'Umbra', name: 'Prof. Mason', stars: 2, shape: 'icon_mason',
    effect: 'draw2', desc: 'Dresseur : Piochez immédiatement 2 cartes depuis votre deck.' },
  { num: 48, id: 'tr_via', kind: 'Stratageme', subType: 'Dresseur', element: 'Natura', name: 'Via Antiqua', stars: 2, shape: 'icon_compass',
    effect: 'summonBasic', desc: 'Dresseur : Cherche une créature de Base dans votre deck et l’ajoute à votre main.' },
  { num: 49, id: 'tr_switch', kind: 'Stratageme', subType: 'Objet', element: 'Fulmen', name: 'Permutatio', stars: 1, shape: 'icon_switch',
    effect: 'freeSwitch', desc: 'Objet : Échange votre créature Active avec une créature de votre Banc sans coût.' },
  { num: 50, id: 'tr_amulet', kind: 'Stratageme', subType: 'Objet', element: 'Ignis', name: 'Amuletum Auri', stars: 3, shape: 'icon_amulet',
    effect: 'heal70', desc: 'Objet : Restaure 70 PV à votre créature Active.' },

  { num: 51, id: 'trap_fossa', kind: 'Stratageme', subType: 'Piege', element: 'Ignis', name: 'Fossa Ignis', stars: 2, shape: 'trap_fire',
    trapEffect: 'reflect35', desc: 'Piège (Face Verso) : Quand l’adversaire attaque, renvoie 35 dégâts à l’attaquant !' },
  { num: 52, id: 'trap_speculum', kind: 'Stratageme', subType: 'Piege', element: 'Umbra', name: 'Speculum Magicum', stars: 2, shape: 'trap_mirror',
    trapEffect: 'reduce40', desc: 'Piège (Face Verso) : Réduit de 40 les dégâts de la prochaine attaque adverse.' },
  { num: 53, id: 'trap_rete', kind: 'Stratageme', subType: 'Piege', element: 'Fulmen', name: 'Rete Ferreum', stars: 3, shape: 'trap_net',
    trapEffect: 'negate', desc: 'Piège (Face Verso) : Annule complètement la prochaine attaque adverse !' },
  { num: 54, id: 'trap_vortex', kind: 'Stratageme', subType: 'Piege', element: 'Aqua', name: 'Vortex Temporis', stars: 3, shape: 'trap_vortex',
    trapEffect: 'negateAndDraw', desc: 'Piège (Face Verso) : Annule l’attaque adverse et vous fait piocher 1 carte !' }
];

const CARD_MAP = Object.fromEntries(CARD_CATALOG.map(c => [c.id, c]));

/* --------------------------------------------------------------------------
   3. RENDU D'ILLUSTRATIONS ANATOMIQUES UNIQUES SUR CANVAS (54 CARTES)
-------------------------------------------------------------------------- */
const CardRenderer = (() => {
  const cache = new Map();

  function drawArt(ctx, card, x, y, w, h) {
    const el = ELEMENTS[card.element] || ELEMENTS.Umbra;
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, el.bg);
    grad.addColorStop(0.55, '#1c1917');
    grad.addColorStop(1, el.color + '66');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Aura radiale
    const rad = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 4, x + w * 0.5, y + h * 0.5, w * 0.52);
    rad.addColorStop(0, el.color + '99');
    rad.addColorStop(1, 'transparent');
    ctx.fillStyle = rad;
    ctx.fillRect(x, y, w, h);

    const cx = x + w * 0.5;
    const cy = y + h * 0.53;
    ctx.save();
    ctx.translate(cx, cy);

    const s = card.shape;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // --- ÉNERGIES ---
    if (card.kind === 'Energie') {
      ctx.fillStyle = el.color;
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (s === 'gem_drop') {
        ctx.moveTo(0, -h * 0.32);
        ctx.bezierCurveTo(w * 0.25, 0, w * 0.22, h * 0.28, 0, h * 0.28);
        ctx.bezierCurveTo(-w * 0.22, h * 0.28, -w * 0.25, 0, 0, -h * 0.32);
      } else if (s === 'gem_bolt') {
        ctx.moveTo(w * 0.06, -h * 0.32);
        ctx.lineTo(-w * 0.16, h * 0.02);
        ctx.lineTo(w * 0.02, h * 0.02);
        ctx.lineTo(-w * 0.08, h * 0.32);
        ctx.lineTo(w * 0.18, -h * 0.04);
        ctx.lineTo(0, -h * 0.04);
        ctx.closePath();
      } else if (s === 'gem_leaf') {
        ctx.moveTo(0, -h * 0.3);
        ctx.quadraticCurveTo(w * 0.28, -h * 0.05, 0, h * 0.28);
        ctx.quadraticCurveTo(-w * 0.28, -h * 0.05, 0, -h * 0.3);
      } else {
        ctx.moveTo(0, -h * 0.31);
        ctx.lineTo(w * 0.23, -h * 0.05);
        ctx.lineTo(w * 0.14, h * 0.27);
        ctx.lineTo(-w * 0.14, h * 0.27);
        ctx.lineTo(-w * 0.23, -h * 0.05);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // --- DRESSEURS, OBJETS & PIÈGES ---
    if (card.kind === 'Stratageme') {
      const isTrap = card.subType === 'Piege';
      ctx.strokeStyle = isTrap ? '#e879f9' : '#fbbf24';
      ctx.fillStyle = isTrap ? '#4a044e' : '#78350f';
      ctx.lineWidth = 2;

      if (s === 'icon_potion' || s === 'icon_amulet') {
        // Fiole ou médaillon
        ctx.beginPath();
        ctx.arc(0, 6, h * 0.22, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(-5, -h * 0.24, 10, 10);
      } else if (s === 'icon_mason') {
        // Portrait Prof. Mason
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.roundRect(-16, 2, 32, 24, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath(); ctx.arc(0, -10, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.8;
        ctx.strokeRect(-8, -13, 6, 4); ctx.strokeRect(2, -13, 6, 4);
      } else if (s === 'icon_compass' || s === 'icon_switch') {
        ctx.beginPath(); ctx.arc(0, 0, h * 0.27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.2); ctx.lineTo(6, 0); ctx.lineTo(0, h * 0.2); ctx.lineTo(-6, 0); ctx.closePath();
        ctx.fill();
      } else {
        // Sceau Piège runique
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * h * 0.28;
          const py = Math.sin(a) * h * 0.28;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = `bold ${Math.round(h * 0.24)}px serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⛨', 0, 2);
      }
      ctx.restore();
      return;
    }

    // --- CRÉATURES : ANATOMIES DISTINCTES SELON SHAPE ---
    ctx.fillStyle = el.color;
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.7;

    if (s === 'salamander' || s === 'ignisaur') {
      // Lézard bipède + queue enflammée
      ctx.beginPath();
      ctx.moveTo(10, 14); ctx.quadraticCurveTo(32, 16, 36, -2);
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(36, -6, 6, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.7; ctx.fillStyle = el.color;
      ctx.beginPath(); ctx.ellipse(-2, 6, 13, 17, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-5, -15, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (s === 'ignisaur') {
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.moveTo(-8, -24); ctx.lineTo(-4, -34); ctx.lineTo(0, -24); ctx.fill();
      }
      drawEyes(ctx, -9, -16, -2, -16);
    } else if (['pyrodraco', 'storm_dragon', 'shadow_dragon', 'phoenix'].includes(s)) {
      // Grands dragons ailés & Phénix
      ctx.fillStyle = el.color + 'cc';
      ctx.beginPath();
      ctx.moveTo(-6, -2); ctx.lineTo(-44, -28); ctx.lineTo(-34, 8); ctx.lineTo(-10, 8);
      ctx.moveTo(6, -2); ctx.lineTo(44, -28); ctx.lineTo(34, 8); ctx.lineTo(10, 8);
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = el.color;
      ctx.beginPath(); ctx.ellipse(0, 8, 12, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(-2, -26); ctx.lineTo(6, -26); ctx.lineTo(5, -8); ctx.fill(); ctx.stroke();
      // Cornes / Crête
      ctx.beginPath(); ctx.moveTo(-4, -26); ctx.lineTo(-10, -35); ctx.moveTo(4, -26); ctx.lineTo(10, -35); ctx.stroke();
      drawEyes(ctx, -3, -21, 4, -21);
    } else if (['bulbasaur', 'stag', 'bull', 'bear'].includes(s)) {
      // Quadrupèdes massifs (Bulbe fleuri, Bois de cerf, Cornes de taureau, Ours)
      ctx.beginPath(); ctx.roundRect(-22, -2, 44, 22, 9); ctx.fill(); ctx.stroke();
      // Pattes
      ctx.fillRect(-18, 16, 7, 10); ctx.fillRect(11, 16, 7, 10);
      // Tête à gauche
      ctx.beginPath(); ctx.arc(-20, -6, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (s === 'bulbasaur') {
        ctx.fillStyle = '#15803d';
        ctx.beginPath(); ctx.arc(6, -10, 14, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.arc(6, -22, 6, 0, Math.PI * 2); ctx.fill();
      } else if (s === 'stag') {
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-20, -16); ctx.lineTo(-26, -32); ctx.moveTo(-23, -24); ctx.lineTo(-14, -30); ctx.stroke();
      } else if (s === 'bull') {
        ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-26, -12); ctx.quadraticCurveTo(-36, -22, -28, -28); ctx.stroke();
      }
      drawEyes(ctx, -25, -7, -18, -7);
    } else if (['mouse_bolt', 'fox_fire', 'kitsune_spirit', 'wolf_bolt', 'tiger_fire'].includes(s)) {
      // Mammifères agiles (Souris électrique à joues rouges, Renard à queues, Loup/Tigre)
      if (s === 'mouse_bolt') {
        // Queue en éclair
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(10, 12); ctx.lineTo(24, 4); ctx.lineTo(20, -4); ctx.lineTo(34, -14); ctx.stroke();
      } else if (s === 'kitsune_spirit' || s === 'fox_fire') {
        ctx.fillStyle = el.color + 'bb';
        ctx.beginPath(); ctx.ellipse(20, 4, 14, 7, -0.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.7; ctx.fillStyle = el.color;
      ctx.beginPath(); ctx.ellipse(-2, 8, 12, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-2, -11, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Grandes oreilles pointues
      ctx.beginPath();
      ctx.moveTo(-10, -18); ctx.lineTo(-16, -34); ctx.lineTo(-4, -21);
      ctx.moveTo(6, -18); ctx.lineTo(12, -34); ctx.lineTo(0, -21);
      ctx.fill(); ctx.stroke();
      drawEyes(ctx, -6, -12, 3, -12);
      if (s === 'mouse_bolt') {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(-9, -8, 2.6, 0, Math.PI * 2); ctx.arc(6, -8, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (['turtle', 'crab', 'nautilus'].includes(s)) {
      // Créatures à carapace ou coquille spiralée
      if (s === 'nautilus') {
        ctx.beginPath(); ctx.arc(2, -2, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(2, -2, 11, 0, Math.PI * 1.5); ctx.stroke();
        ctx.beginPath(); ctx.arc(-16, 6, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawEyes(ctx, -19, 4, -14, 4);
      } else {
        ctx.beginPath(); ctx.ellipse(2, 4, 22, 16, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-20, 4, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (s === 'crab') {
          ctx.beginPath(); ctx.arc(-24, -12, 7, 0.3, Math.PI * 1.8); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(24, -12, 7, 0.3, Math.PI * 1.8); ctx.fill(); ctx.stroke();
        }
        drawEyes(ctx, -23, 2, -17, 2);
      }
    } else if (['leviathan', 'seaserpent', 'dolphin', 'seahorse'].includes(s)) {
      // Créatures marines sinueuses
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.bezierCurveTo(22, -10, -22, 10, 12, 25);
      ctx.bezierCurveTo(-8, 12, 10, -4, 0, -24);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-2, -20, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      drawEyes(ctx, -5, -21, 2, -21);
    } else if (['raptor', 'eagle_bolt', 'owl'].includes(s)) {
      // Oiseaux & Rapaces
      ctx.beginPath(); ctx.ellipse(0, 4, 12, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-32, -14); ctx.lineTo(-14, 12); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(32, -14); ctx.lineTo(14, 12); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -16, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Bec
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.moveTo(-3, -15); ctx.lineTo(3, -15); ctx.lineTo(0, -9); ctx.closePath(); ctx.fill();
      drawEyes(ctx, -4, -18, 4, -18);
    } else if (s === 'ghost') {
      // Spectre souriant dans la brume
      ctx.beginPath();
      ctx.arc(0, -4, 18, Math.PI, 0);
      ctx.lineTo(18, 18); ctx.lineTo(9, 12); ctx.lineTo(0, 18); ctx.lineTo(-9, 12); ctx.lineTo(-18, 18);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      drawEyes(ctx, -6, -6, 6, -6);
      ctx.strokeStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(0, 2, 7, 0.1, Math.PI - 0.1); ctx.stroke();
    } else if (s === 'magnet') {
      // Sphère magnétique avec deux aimants U
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-22, 0, 7, -Math.PI/2, Math.PI/2, true); ctx.stroke();
      ctx.strokeStyle = '#3b82f6';
      ctx.beginPath(); ctx.arc(22, 0, 7, -Math.PI/2, Math.PI/2, false); ctx.stroke();
      drawEyes(ctx, -4, -2, 4, -2);
    } else if (['mushroom', 'carnivore_plant'].includes(s)) {
      // Champignon / Plante carnivore
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-6, 4, 12, 18);
      ctx.fillStyle = el.color;
      ctx.beginPath(); ctx.arc(0, 4, 22, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      drawEyes(ctx, -4, 10, 4, 10);
    } else {
      // Golems, Tréants, Gardiens humanoïdes (Treant, Bramble, Crystal, Iron, Raijin, Imperator, Dryad, Undina, Mantis)
      ctx.beginPath(); ctx.roundRect(-16, -6, 32, 28, 6); ctx.fill(); ctx.stroke();
      // Épaulières / Bras
      ctx.fillRect(-25, -4, 8, 22); ctx.fillRect(17, -4, 8, 22);
      // Tête & Couronne/Ramure
      ctx.beginPath(); ctx.arc(0, -17, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.moveTo(-8, -26); ctx.lineTo(-4, -34); ctx.lineTo(0, -27); ctx.lineTo(4, -34); ctx.lineTo(8, -26); ctx.fill();
      drawEyes(ctx, -4, -18, 4, -18);
    }

    ctx.restore();
  }

  function drawEyes(ctx, x1, y1, x2, y2) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x1, y1, 2.1, 0, Math.PI * 2);
    ctx.arc(x2, y2, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  function renderToCanvas(canvas, card, options = {}) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (options.faceDown) {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#1e1b4b');
      bg.addColorStop(0.5, '#311042');
      bg.addColorStop(1, '#1c1917');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.28, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = `bold ${Math.round(w * 0.15)}px Cinzel, serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(options.trapLabel ? 'PIÈGE' : 'IC', w / 2, h / 2);
      return;
    }

    const el = ELEMENTS[card.element] || ELEMENTS.Umbra;
    ctx.fillStyle = '#181412';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = card.stars >= 4 ? '#fde047' : card.stars === 3 ? '#f59e0b' : '#92400e';
    ctx.lineWidth = Math.max(2, w * 0.025);
    ctx.strokeRect(2, 2, w - 4, h - 4);

    // En-tête
    ctx.fillStyle = el.bg;
    ctx.fillRect(6, 6, w - 12, h * 0.12);
    ctx.fillStyle = '#fef3c7';
    ctx.font = `bold ${Math.max(9, Math.round(w * 0.066))}px Inter, sans-serif`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const shortName = card.name.length > 16 ? card.name.slice(0, 15) + '…' : card.name;
    ctx.fillText(shortName, 10, 6 + h * 0.06);

    if (card.kind === 'Creature') {
      ctx.fillStyle = '#fca5a5';
      ctx.textAlign = 'right';
      ctx.fillText(`${card.hp} PV`, w - 10, 6 + h * 0.06);
    }

    // Illustration
    const artX = 8, artY = 8 + h * 0.12, artW = w - 16, artH = h * 0.38;
    drawArt(ctx, card, artX, artY, artW, artH);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(artX, artY, artW, artH);

    // Bandeau Stade / Étoiles
    const barY = artY + artH + 4;
    ctx.fillStyle = '#292524';
    ctx.fillRect(8, barY, w - 16, h * 0.075);
    ctx.fillStyle = '#fcd34d';
    ctx.font = `bold ${Math.max(8, Math.round(w * 0.054))}px Inter, sans-serif`;
    ctx.textAlign = 'left';
    const stageTxt = card.kind === 'Creature'
      ? (card.stage === 0 ? 'Base' : card.stage === 1 ? 'Stade I' : 'Stade II')
      : (card.subType || card.kind);
    ctx.fillText(`${el.icon} ${stageTxt}`, 11, barY + h * 0.038);

    ctx.textAlign = 'right';
    ctx.fillText('★'.repeat(card.stars || 1), w - 11, barY + h * 0.038);

    // Attaques ou Description
    const bodyY = barY + h * 0.09;
    ctx.textAlign = 'left';
    if (card.kind === 'Creature' && card.attacks) {
      card.attacks.forEach((atk, idx) => {
        const ay = bodyY + idx * (h * 0.14);
        ctx.fillStyle = '#fef3c7';
        ctx.font = `bold ${Math.max(8, Math.round(w * 0.058))}px Inter, sans-serif`;
        ctx.fillText(`${'●'.repeat(atk.cost)} ${atk.name}`, 10, ay + 6);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`${atk.dmg}`, w - 10, ay + 6);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#a8a29e';
        ctx.font = `${Math.max(7, Math.round(w * 0.047))}px Inter, sans-serif`;
        const dTxt = atk.desc.length > 28 ? atk.desc.slice(0, 27) + '…' : atk.desc;
        ctx.fillText(dTxt, 10, ay + 19);
      });

      const footY = h - 13;
      ctx.fillStyle = '#a8a29e';
      ctx.font = `${Math.max(7, Math.round(w * 0.047))}px Inter, sans-serif`;
      ctx.fillText(`Faib: ${ELEMENTS[el.weak].icon}×2  Rés: ${ELEMENTS[el.res].icon}-20`, 10, footY);
    } else {
      ctx.fillStyle = '#e7e5e4';
      ctx.font = `${Math.max(8, Math.round(w * 0.055))}px Inter, sans-serif`;
      wrapText(ctx, card.desc, 10, bodyY + 8, w - 20, Math.max(11, Math.round(w * 0.072)));
    }
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        ctx.fillText(line, x, y);
        line = words[n] + ' ';
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, y);
  }

  function getCardDataURL(cardId, faceDown = false, trapLabel = false) {
    const key = `${cardId}_${faceDown}_${trapLabel}`;
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas');
    c.width = 180; c.height = 252;
    renderToCanvas(c, CARD_MAP[cardId], { faceDown, trapLabel });
    const url = c.toDataURL('image/png');
    cache.set(key, url);
    return url;
  }

  return { renderToCanvas, getCardDataURL };
})();

/* --------------------------------------------------------------------------
   4. CARTES DU MONDE (INSULA PRIMA AGRANDIE, INTÉRIEURS, PORT & INSULA ULTIMA)
-------------------------------------------------------------------------- */
// Codes tuiles :
// 0: Eau, 1: Sable, 2: Herbe, 3: Sentier pierre, 4: Pont bois praticable,
// 5: Mur pierre, 6: Toit standard, 7: Porte, 8: Arbre chêne,
// 9: Sol Labo, 10: Table/Comptoir, 11: Parquet Maison/Négoce, 12: Sol Ignis, 13: Brasero,
// 14: Sol Natura/Aqua, 15: Sol Marbre & Or (Citadelle/Valetudinarium),
// 16: Ponton Port bois, 17: Sol Volcanique (Insula Ultima), 18: Ruines Antiques
const MAPS = {
  island: {
    name: 'Insula Prima - Île Principale',
    worldTag: 'Monde I',
    bgm: 'island',
    outdoor: true,
    w: 36, h: 26,
    build() {
      const g = Array.from({ length: this.h }, () => Array(this.w).fill(0));
      for (let y = 2; y < 23; y++) {
        for (let x = 2; x < 34; x++) {
          if (y === 2 || y === 22 || x === 2 || x === 33) g[y][x] = 1;
          else g[y][x] = 2;
        }
      }

      // Rivière est-ouest séparant le quartier résidentiel (Est) et le Nord, avec LARGES PONTS PRATICABLES
      for (let x = 2; x < 34; x++) g[12][x] = 0;
      // Pont Ouest (vers Club Ignis & Citadelle) : largeur 3 cases (x = 9, 10, 11)
      g[12][9] = 4; g[12][10] = 4; g[12][11] = 4;
      // Pont Est (vers Quartier Résidentiel : Maison & Valetudinarium) : largeur 3 cases (x = 24, 25, 26)
      g[12][24] = 4; g[12][25] = 4; g[12][26] = 4;

      // Sentiers principaux reliés aux ponts
      for (let y = 6; y <= 20; y++) { g[y][10] = 3; g[y][25] = 3; }
      for (let x = 6; x <= 29; x++) { g[16][x] = 3; g[8][x] = 3; }
      for (let y = 5; y <= 8; y++) g[y][17] = 3;
      // Route vers le Port Sud-Est
      for (let y = 16; y <= 22; y++) g[y][29] = 3;

      // Ponton du Port Maritime (Sud-Est, x=28..31, y=22..24)
      for (let py = 22; py <= 24; py++) {
        for (let px = 28; px <= 31; px++) g[py][px] = 16;
      }

      // Construction des 7 bâtiments distinctifs (walls=5, roof=6, door=7)
      const buildHouse = (bx, by, bw, bh, doorX) => {
        for (let yy = by; yy < by + bh; yy++) {
          for (let xx = bx; xx < bx + bw; xx++) {
            g[yy][xx] = yy === by ? 6 : 5;
          }
        }
        g[by + bh - 1][doorX] = 7;
      };

      // 1. Officina Masonis (Laboratoire - Sud-Ouest)
      buildHouse(5, 13, 4, 3, 7);
      // 2. Mercatus & Taberna (Négoce - Sud-Centre)
      buildHouse(14, 13, 5, 3, 16);
      // 3. Club Natura (Sud-Ouest inférieur)
      buildHouse(5, 18, 4, 3, 7);
      // 4. Valetudinarium (Centre Médical - Nord-Est)
      buildHouse(22, 9, 4, 3, 24);
      // 5. Domus Tua (Maison Personnelle - Est)
      buildHouse(28, 9, 4, 3, 29);
      // 6. Club Ignis (Nord-Ouest)
      buildHouse(5, 5, 4, 3, 7);
      // 7. Club Aqua (Nord-Est supérieur)
      buildHouse(26, 4, 4, 3, 28);
      // 8. Arx Magistrorum (Citadelle - Nord Centre)
      buildHouse(15, 2, 5, 3, 17);

      // Arbres décoratifs (hors sentiers et devantures)
      [[3,14],[12,18],[12,20],[21,18],[21,14],[3,8],[13,6],[21,6],[32,7],[32,15]].forEach(([tx,ty]) => g[ty][tx] = 8);
      return g;
    },
    buildings: [
      { id: 'lab', x: 5, y: 13, w: 4, h: 3, roofColor: '#1e3a8a', wallColor: '#cbd5e1', badge: '⚗️', label: 'Labo Mason' },
      { id: 'shop', x: 14, y: 13, w: 5, h: 3, roofColor: '#991b1b', wallColor: '#fef3c7', badge: '⚖️', label: 'Négoce' },
      { id: 'club_natura', x: 5, y: 18, w: 4, h: 3, roofColor: '#166534', wallColor: '#dcfce7', badge: '🌿', label: 'Club Natura' },
      { id: 'clinic', x: 22, y: 9, w: 4, h: 3, roofColor: '#dc2626', wallColor: '#ffffff', badge: '✚', label: 'Valetudinarium' },
      { id: 'home', x: 28, y: 9, w: 4, h: 3, roofColor: '#ea580c', wallColor: '#ffedd5', badge: '🏠', label: 'Domus Tua' },
      { id: 'club_ignis', x: 5, y: 5, w: 4, h: 3, roofColor: '#b91c1c', wallColor: '#fee2e2', badge: '🔥', label: 'Club Ignis' },
      { id: 'club_aqua', x: 26, y: 4, w: 4, h: 3, roofColor: '#0369a1', wallColor: '#e0f2fe', badge: '💧', label: 'Club Aqua' },
      { id: 'citadel', x: 15, y: 2, w: 5, h: 3, roofColor: '#d97706', wallColor: '#fef9c3', badge: '👑', label: 'Citadelle' }
    ],
    signs: [
      { x: 6, y: 16, icon: '⚗️', title: 'Officina Masonis (Laboratoire)',
        desc: 'Centre de recherche du Professeur Mason. Recevez votre premier Deck de 30 cartes et testez vos stratégies.',
        duelists: '• Professeur Mason (Remise des Decks de départ)\n• Simulateur Arcanique (Entraînement : +35 Deniers)' },
      { x: 15, y: 16, icon: '⚖️', title: 'Mercatus & Taberna (Négoce)',
        desc: 'Comptoir commercial d’Insula Prima. Achetez des boosters scellés, des cartes à l’unité et revendez vos doublons.',
        duelists: '• Marchande Valéria (Boosters & Cartes à l’unité)\n• Duelliste Cassian (Deck Fulmen/Umbra : +55 Deniers)' },
      { x: 6, y: 21, icon: '🌿', title: 'Club Natura (Sanctuaire Sylvestre)',
        desc: 'Arène dédiée aux créatures de la forêt et de la terre. Remportez la Médaille Natura !',
        duelists: '• Disciple Sylvestre (+45 Deniers)\n• Maîtresse Silvana - Médaille Natura (+95 Deniers)' },
      { x: 23, y: 12, icon: '✚', title: 'Valetudinarium (Centre Médical)',
        desc: 'Infirmerie tenue par Sœur Clara. Bénit et revitalise votre deck avant les grands tournois.',
        duelists: '• Sœur Clara (Soin & Bénédiction du Deck)\n• Apothicaire Galen (Deck Soin/Plante : +50 Deniers)' },
      { x: 28, y: 12, icon: '🏠', title: 'Domus Tua (Votre Demeure)',
        desc: 'Votre maison personnelle sur l’île. Reposez-vous, sauvegardez votre journal et admirez vos médailles.',
        duelists: '• Lit de repos (Sauvegarde complète)\n• Coffre à garde-robe & Étagère à trophées' },
      { x: 6, y: 8, icon: '🔥', title: 'Club Ignis (Arène des Flammes)',
        desc: 'Temple ardent des maîtres du Feu. Triomphez pour décrocher la Médaille Ignis !',
        duelists: '• Disciple Pyra (+45 Deniers)\n• Maître Ignatius - Médaille Ignis (+95 Deniers)' },
      { x: 27, y: 7, icon: '💧', title: 'Club Aqua (Pavillon des Flots)',
        desc: 'Sanctuaire marin bordé de fontaines. Vainquez la Maîtresse pour obtenir la Médaille Aqua !',
        duelists: '• Disciple Ondine (+45 Deniers)\n• Maîtresse Marina - Médaille Aqua (+95 Deniers)' },
      { x: 16, y: 5, icon: '👑', title: 'Arx Magistrorum (Citadelle)',
        desc: 'Forteresse suprême d’Insula Prima. L’accès s’ouvre uniquement aux porteurs des 3 Médailles des Clubs.',
        duelists: '• Grand Maître Aurelius (Champion d’Insula Prima : +250 Deniers & Laissez-Passer Maritime)' },
      { x: 27, y: 21, icon: '⛵', title: 'Portus Australis (Port Maritime)',
        desc: 'Embarcadère vers le Deuxième Monde : Insula Ultima (l’Archipel des Anciens).',
        duelists: '• Capitaine Nauta (Embarquement après victoire à la Citadelle)' }
    ],
    portals: [
      { x: 7, y: 15, target: 'lab', tx: 6.5, ty: 8.2, label: 'Entrer : Officina Masonis' },
      { x: 16, y: 15, target: 'shop', tx: 6.5, ty: 8.2, label: 'Entrer : Mercatus & Négoce' },
      { x: 7, y: 20, target: 'club_natura', tx: 6.5, ty: 8.2, label: 'Entrer : Club Natura' },
      { x: 24, y: 11, target: 'clinic', tx: 6.5, ty: 8.2, label: 'Entrer : Valetudinarium' },
      { x: 29, y: 11, target: 'home', tx: 6.5, ty: 8.2, label: 'Entrer : Domus Tua (Maison)' },
      { x: 7, y: 7, target: 'club_ignis', tx: 6.5, ty: 8.2, label: 'Entrer : Club Ignis' },
      { x: 28, y: 6, target: 'club_aqua', tx: 6.5, ty: 8.2, label: 'Entrer : Club Aqua' },
      { x: 17, y: 4, target: 'citadel', tx: 6.5, ty: 8.2, label: 'Entrer : Citadelle des Grands Maîtres', requiresAllMedals: true }
    ],
    npcs: [
      { id: 'scout_leo', name: 'Éclaireur Léo', role: 'Guide d’Insula Prima', x: 11.5, y: 16.5, color: '#38bdf8', hair: '#fde047',
        dialogue: 'Salut ! Lis les pancartes devant chaque bâtiment pour connaître les adversaires. Commence au Laboratoire du Prof. Mason au sud-ouest !' },
      { id: 'captain_nauta', name: 'Capitaine Nauta', role: 'Maître du Port Maritime', x: 29.5, y: 22.3, color: '#0284c7', hair: '#f8fafc', action: 'port' }
    ]
  },

  // --- INTÉRIEURS D'INSULA PRIMA ---
  lab: {
    name: 'Officina Masonis - Laboratoire', worldTag: 'Monde I', bgm: 'interior', outdoor: false, w: 14, h: 10,
    build() {
      const g = Array.from({ length: this.h }, (_, y) => Array.from({ length: this.w }, (_, x) => (y === 0 || y === 9 || x === 0 || x === 13) ? 5 : 9));
      g[9][6] = 7; g[9][7] = 7;
      g[3][3] = 10; g[3][4] = 10; g[3][9] = 10; g[3][10] = 10;
      return g;
    },
    portals: [{ x: 6, y: 9, target: 'island', tx: 7.5, ty: 16.3, label: 'Sortir vers l’Île' }, { x: 7, y: 9, target: 'island', tx: 7.5, ty: 16.3, label: 'Sortir vers l’Île' }],
    npcs: [
      { id: 'prof_mason', name: 'Professeur Mason', role: 'Grand Chercheur', x: 6.5, y: 2.3, color: '#f8fafc', hair: '#94a3b8', action: 'mason' },
      { id: 'sim_machine', name: 'Simulateur Arcanique', role: 'Entraînement (+35 Deniers)', x: 10.5, y: 4.5, color: '#38bdf8', hair: '#0284c7', isMachine: true,
        deckId: 'novice_mix', reward: 35, xp: 35,
        dialogue: 'Module d’entraînement activé ! Affrontez mon deck polyvalent pour gagner de l’XP, des Deniers et une carte.' }
    ]
  },

  clinic: {
    name: 'Valetudinarium - Centre Médical', worldTag: 'Monde I', bgm: 'interior', outdoor: false, w: 14, h: 10,
    build() {
      const g = Array.from({ length: this.h }, (_, y) => Array.from({ length: this.w }, (_, x) => (y === 0 || y === 9 || x === 0 || x === 13) ? 5 : 15));
      g[9][6] = 7; g[9][7] = 7;
      g[3][5] = 10; g[3][6] = 10; g[3][7] = 10; g[3][8] = 10;
      return g;
    },
    portals: [{ x: 6, y: 9, target: 'island', tx: 24.5, ty: 12.3, label: 'Sortir vers l’Île' }, { x: 7, y: 9, target: 'island', tx: 24.5, ty: 12.3, label: 'Sortir vers l’Île' }],
    npcs: [
      { id: 'nurse_clara', name: 'Sœur Clara', role: 'Soigneuse du Valetudinarium', x: 6.5, y: 2.2, color: '#ffffff', hair: '#f43f5e', action: 'clinic' },
      { id: 'apothecary_galen', name: 'Apothicaire Galen', role: 'Duelliste Botaniste (+50 Deniers)', x: 3.2, y: 5.5, color: '#10b981', hair: '#fef08a',
        deckId: 'adept_natura', reward: 50, xp: 45,
        dialogue: 'Mes créatures régénèrent leurs blessures à chaque tour. Voyons si ton deck peut percer ma défense !' }
    ]
  },

  home: {
    name: 'Domus Tua - Maison Personnelle', worldTag: 'Monde I', bgm: 'interior', outdoor: false, w: 14, h: 10,
    build() {
      const g = Array.from({ length: this.h }, (_, y) => Array.from({ length: this.w }, (_, x) => (y === 0 || y === 9 || x === 0 || x === 13) ? 5 : 11));
      g[9][6] = 7; g[9][7] = 7;
      g[2][2] = 10; g[2][3] = 10; // Lit/Bureau
      g[2][10] = 10; g[2][11] = 10; // Table de deck
      return g;
    },
    portals: [{ x: 6, y: 9, target: 'island', tx: 29.5, ty: 12.3, label: 'Sortir vers l’Île' }, { x: 7, y: 9, target: 'island', tx: 29.5, ty: 12.3, label: 'Sortir vers l’Île' }],
    npcs: [
      { id: 'home_journal', name: 'Journal & Lit de Repos', role: 'Sauvegarde & Trophées', x: 3.5, y: 2.5, color: '#f59e0b', hair: '#78350f', action: 'home_rest' },
      { id: 'home_desk', name: 'Atelier de Cartes', role: 'Organisation du Deck', x: 10.5, y: 2.5, color: '#3b82f6', hair: '#1d4ed8', action: 'home_deck' }
    ]
  },

  shop: {
    name: 'Mercatus & Taberna - Négoce', worldTag: 'Monde I', bgm: 'interior', outdoor: false, w: 14, h: 10,
    build() {
      const g = Array.from({ length: this.h }, (_, y) => Array.from({ length: this.w }, (_, x) => (y === 0 || y === 9 || x === 0 || x === 13) ? 5 : 11));
      g[9][6] = 7; g[9][7] = 7;
      g[3][4] = 10; g[3][5] = 10; g[3][6] = 10; g[3][7] = 10; g[3][8] = 10;
      return g;
    },
    portals: [{ x: 6, y: 9, target: 'island', tx: 16.5, ty: 16.3, label: 'Sortir vers l’Île' }, { x: 7, y: 9, target: 'island', tx: 16.5, ty: 16.3, label: 'Sortir vers l’Île' }],
    npcs: [
      { id: 'merchant_valeria', name: 'Marchande Valéria', role: 'Négociante en Cartes', x: 6.5, y: 2.1, color: '#f59e0b', hair: '#7c2d12', action: 'shop' },
      { id: 'duelist_cassian', name: 'Duelliste Cassian', role: 'Collectionneur Fulmen/Umbra (+55 Deniers)', x: 3.0, y: 5.5, color: '#a855f7', hair: '#1e1b4b',
        deckId: 'shadow_spark', reward: 55, xp: 50,
        dialogue: 'J’ai déniché des cartes Fulmen et Umbra rares ! Prêt pour un duel à 55 Deniers ?' }
    ]
  },

  club_ignis: {
    name: 'Club Ignis - Temple des Flammes', worldTag: 'Monde I', bgm: 'interior', outdoor: false, w: 14, h: 10,
    build() {
      const g = Array.from({ length: this.h }, (_, y) => Array.from({ length: this.w }, (_, x) => (y === 0 || y === 9 || x === 0 || x === 13) ? 5 : 12));
      g[9][6] = 7; g[9][7] = 7;
      g[2][2] = 13; g[2][11] = 13; g[6][2] = 13; g[6][11] = 13;
      return g;
    },
    portals: [{ x: 6, y: 9, target: 'island', tx: 7.5, ty: 8.3, label: 'Sortir vers l’Île' }, { x: 7, y: 9, target: 'island', tx: 7.5, ty: 8.3, label: 'Sortir vers l’Île' }],
    npcs: [
      { id: 'master_ignatius', name: 'Maître Ignatius', role: 'Champion Club Ignis (+95 Deniers)', x: 6.5, y: 2.1, color: '#ef4444', hair: '#fef08a',
        deckId: 'master_ignis', reward: 95, xp: 80, grantsMedal: 'ignis', isBoss: true,
        dialogue: 'Le feu consume tout sur son passage ! Prouve ta valeur pour décrocher la Médaille Ignis !' },
      { id: 'disciple_pyra', name: 'Disciple Pyra', role: 'Adepte Ignis (+45 Deniers)', x: 4.0, y: 5.2, color: '#f97316', hair: '#7f1d1d',
        deckId: 'adept_ignis', reward: 45, xp: 40,
        dialogue: 'Mes Salamandrax vont embraser le terrain !' }
    ]
  },

  club_natura: {
    name: 'Club Natura - Sanctuaire Sylvestre', worldTag: 'Monde I', bgm: 'interior', outdoor: false, w: 14, h: 10,
    build() {
      const g = Array.from({ length: this.h }, (_, y) => Array.from({ length: this.w }, (_, x) => (y === 0 || y === 9 || x === 0 || x === 13) ? 5 : 14));
      g[9][6] = 7; g[9][7] = 7;
      g[3][2] = 8; g[3][11] = 8;
      return g;
    },
    portals: [{ x: 6, y: 9, target: 'island', tx: 7.5, ty: 21.3, label: 'Sortir vers l’Île' }, { x: 7, y: 9, target: 'island', tx: 7.5, ty: 21.3, label: 'Sortir vers l’Île' }],
    npcs: [
      { id: 'master_silvana', name: 'Maîtresse Silvana', role: 'Championne Club Natura (+95 Deniers)', x: 6.5, y: 2.1, color: '#16a34a', hair: '#dcfce7',
        deckId: 'master_natura', reward: 95, xp: 80, grantsMedal: 'natura', isBoss: true,
        dialogue: 'La force des racines millénaires est inébranlable. Affronte-moi pour la Médaille Natura !' },
      { id: 'disciple_sylvestre', name: 'Disciple Sylvestre', role: 'Adepte Natura (+45 Deniers)', x: 9.2, y: 5.2, color: '#22c55e', hair: '#14532d',
        deckId: 'adept_natura', reward: 45, xp: 40,
        dialogue: 'Mes Bulbosauris ne plient jamais !' }
    ]
  },

  club_aqua: {
    name: 'Club Aqua - Pavillon des Flots', worldTag: 'Monde I', bgm: 'interior', outdoor: false, w: 14, h: 10,
    build() {
      const g = Array.from({ length: this.h }, (_, y) => Array.from({ length: this.w }, (_, x) => (y === 0 || y === 9 || x === 0 || x === 13) ? 5 : 14));
      g[9][6] = 7; g[9][7] = 7;
      g[4][6] = 0; g[4][7] = 0;
      return g;
    },
    portals: [{ x: 6, y: 9, target: 'island', tx: 28.5, ty: 7.3, label: 'Sortir vers l’Île' }, { x: 7, y: 9, target: 'island', tx: 28.5, ty: 7.3, label: 'Sortir vers l’Île' }],
    npcs: [
      { id: 'master_marina', name: 'Maîtresse Marina', role: 'Championne Club Aqua (+95 Deniers)', x: 6.5, y: 2.0, color: '#0284c7', hair: '#bae6fd',
        deckId: 'master_aqua', reward: 95, xp: 80, grantsMedal: 'aqua', isBoss: true,
        dialogue: 'Les marées balaient les imprudents. Surmonte mes vagues pour obtenir la Médaille Aqua !' },
      { id: 'disciple_ondine', name: 'Disciple Ondine', role: 'Adepte Aqua (+45 Deniers)', x: 3.5, y: 5.2, color: '#38bdf8', hair: '#e0f2fe',
        deckId: 'adept_aqua', reward: 45, xp: 40,
        dialogue: 'Mes Testudina encaissent tous les assauts !' }
    ]
  },

  citadel: {
    name: 'Arx Magistrorum - Citadelle', worldTag: 'Monde I', bgm: 'interior', outdoor: false, w: 14, h: 10,
    build() {
      const g = Array.from({ length: this.h }, (_, y) => Array.from({ length: this.w }, (_, x) => (y === 0 || y === 9 || x === 0 || x === 13) ? 5 : 15));
      g[9][6] = 7; g[9][7] = 7;
      g[2][3] = 13; g[2][10] = 13;
      return g;
    },
    portals: [{ x: 6, y: 9, target: 'island', tx: 17.5, ty: 5.3, label: 'Sortir vers l’Île' }, { x: 7, y: 9, target: 'island', tx: 17.5, ty: 5.3, label: 'Sortir vers l’Île' }],
    npcs: [
      { id: 'grand_master', name: 'Grand Maître Aurelius', role: 'Souverain d’Insula Prima (+250 Deniers)', x: 6.5, y: 2.2, color: '#fbbf24', hair: '#fffbeb',
        deckId: 'grand_champion', reward: 250, xp: 150, prizes: 4, isChampion: true, isBoss: true,
        dialogue: 'Tu portes les trois Médailles des Clubs ! Triomphe de mon deck légendaire pour recevoir le Laissez-Passer Maritime vers l’Archipel des Anciens !' }
    ]
  },

  // --- DEUXIÈME MONDE : INSULA ULTIMA (ARCHIPEL DES ANCIENS) ---
  ultima: {
    name: 'Insula Ultima - Archipel des Anciens',
    worldTag: 'Monde II',
    bgm: 'ultima',
    outdoor: true,
    w: 30, h: 22,
    build() {
      const g = Array.from({ length: this.h }, () => Array(this.w).fill(0));
      for (let y = 2; y < 20; y++) {
        for (let x = 2; x < 28; x++) {
          g[y][x] = (x > 16 && y < 11) ? 17 : 18;
        }
      }
      // Ponton de retour au Sud-Ouest
      for (let py = 18; py <= 20; py++) {
        for (let px = 4; px <= 7; px++) g[py][px] = 16;
      }
      // Chemins de pierre antique
      for (let x = 6; x <= 23; x++) g[14][x] = 3;
      for (let y = 5; y <= 17; y++) { g[y][6] = 3; g[y][22] = 3; }
      for (let x = 6; x <= 22; x++) g[5][x] = 3;

      // Braseros anciens
      [[10,4],[18,4],[10,13],[18,13]].forEach(([bx,by]) => g[by][bx] = 13);
      return g;
    },
    buildings: [],
    signs: [
      { x: 8, y: 17, icon: '🏛️', title: 'Insula Ultima - Terre des Anciens',
        desc: 'Archipel légendaire réservé aux Champions. Cinq Gardiens d’Élite protègent les secrets des Dragons Antiques.',
        duelists: '• Archimage Vesper (Umbra/Fulmen : +140 Deniers)\n• Pyromancienne Ignis (+150 Deniers)\n• Oracle Thalassa (+150 Deniers)\n• Gardien Sylvanus (+150 Deniers)\n• Empereur Draconis - Boss Ultime (+400 Deniers)' }
    ],
    portals: [],
    npcs: [
      { id: 'captain_return', name: 'Capitaine Nauta', role: 'Navire de Retour vers Insula Prima', x: 5.5, y: 18.5, color: '#0284c7', hair: '#f8fafc', action: 'return_island' },
      { id: 'elite_vesper', name: 'Archimage Vesper', role: 'Gardien des Ruines (+140 Deniers)', x: 6.5, y: 10.5, color: '#7c3aed', hair: '#e9d5ff',
        deckId: 'elite_umbra', reward: 140, xp: 110, isBoss: true,
        dialogue: 'Les ombres de l’Archipel mettent à l’épreuve les plus grands stratèges !' },
      { id: 'elite_pyra2', name: 'Pyromancienne Solis', role: 'Gardienne Volcanique (+150 Deniers)', x: 22.5, y: 10.5, color: '#dc2626', hair: '#fde047',
        deckId: 'elite_ignis', reward: 150, xp: 120, isBoss: true,
        dialogue: 'Mes Phénix et Pyrodracos règnent sur ces terres de lave !' },
      { id: 'elite_thalassa', name: 'Oracle Thalassa', role: 'Gardienne Abyssale (+150 Deniers)', x: 14.5, y: 14.5, color: '#0ea5e9', hair: '#ffffff',
        deckId: 'elite_aqua', reward: 150, xp: 120, isBoss: true,
        dialogue: 'Léviathanus lui-même répond à mon appel !' },
      { id: 'elite_sylvanus', name: 'Gardien Arbor', role: 'Sentinelle Millénaire (+150 Deniers)', x: 10.5, y: 5.5, color: '#15803d', hair: '#bbf7d0',
        deckId: 'elite_natura', reward: 150, xp: 120, isBoss: true,
        dialogue: 'La nature ancestrale d’Insula Ultima est indomptable !' },
      { id: 'emperor_draconis', name: 'Empereur Draconis', role: 'Légende Suprême (+400 Deniers)', x: 18.5, y: 5.5, color: '#f59e0b', hair: '#fef08a',
        deckId: 'emperor_legend', reward: 400, xp: 250, prizes: 4, isBoss: true, isEmperor: true,
        dialogue: 'Tu as traversé deux mondes pour te dresser devant moi. Affronte Rex Imperator et mes Dragons Souverains !' }
    ]
  }
};

// Decks prédéfinis (30 cartes exactement)
const DECK_PRESETS = {
  starter_ignis: [
    ...Array(3).fill('ig_salamandrax'), ...Array(2).fill('ig_ignisaur'), 'ig_pyrodraco',
    ...Array(3).fill('ig_flammifer'), ...Array(2).fill('ig_pyrotigris'), ...Array(2).fill('ig_vulcanochs'),
    ...Array(11).fill('en_ignis'),
    'tr_potion', 'tr_potion', 'tr_mason', 'tr_via', 'trap_fossa', 'trap_speculum'
  ],
  starter_aqua: [
    ...Array(3).fill('aq_testudina'), ...Array(2).fill('aq_crustalex'), 'aq_leviathanus',
    ...Array(3).fill('aq_corallia'), ...Array(2).fill('aq_hydroserpens'), ...Array(2).fill('aq_nautilux'),
    ...Array(11).fill('en_aqua'),
    'tr_potion', 'tr_potion', 'tr_mason', 'tr_switch', 'trap_speculum', 'trap_vortex'
  ],
  starter_natura: [
    ...Array(3).fill('na_bulbosauris'), ...Array(2).fill('na_floramantis'), 'na_arborius',
    ...Array(3).fill('na_muscora'), ...Array(2).fill('na_veneflora'), ...Array(2).fill('na_sylvaceros'),
    ...Array(11).fill('en_natura'),
    'tr_potion', 'tr_potion', 'tr_mason', 'tr_via', 'trap_speculum', 'trap_fossa'
  ],
  novice_mix: [
    ...Array(3).fill('ig_flammifer'), ...Array(3).fill('aq_testudina'), ...Array(3).fill('na_bulbosauris'), ...Array(2).fill('fu_fulmimys'),
    ...Array(5).fill('en_ignis'), ...Array(5).fill('en_aqua'), ...Array(5).fill('en_natura'),
    'tr_potion', 'tr_potion', 'tr_mason', 'trap_speculum'
  ],
  shadow_spark: [
    ...Array(3).fill('fu_fulmimys'), ...Array(2).fill('fu_voltcanis'), ...Array(3).fill('um_umbragast'), ...Array(2).fill('um_noctowlis'), ...Array(2).fill('um_aetherfox'),
    ...Array(6).fill('en_fulmen'), ...Array(6).fill('en_umbra'),
    'tr_potion', 'tr_mason', 'trap_rete', 'trap_fossa', 'tr_switch', 'tr_via'
  ],
  adept_ignis: [
    ...Array(3).fill('ig_salamandrax'), ...Array(2).fill('ig_ignisaur'), ...Array(3).fill('ig_flammifer'), ...Array(2).fill('ig_cineraptor'), ...Array(2).fill('ig_vulcanochs'),
    ...Array(12).fill('en_ignis'), 'tr_potion', 'tr_mason', 'trap_fossa', 'trap_fossa', 'tr_via', 'tr_switch'
  ],
  master_ignis: [
    ...Array(3).fill('ig_salamandrax'), ...Array(2).fill('ig_ignisaur'), ...Array(2).fill('ig_pyrodraco'), ...Array(2).fill('ig_vulcanochs'), ...Array(2).fill('ig_phoenixsolis'),
    ...Array(13).fill('en_ignis'), 'tr_amulet', 'tr_mason', 'trap_fossa', 'trap_rete', 'tr_via', 'tr_switch'
  ],
  adept_natura: [
    ...Array(3).fill('na_bulbosauris'), ...Array(2).fill('na_floramantis'), ...Array(3).fill('na_muscora'), ...Array(2).fill('na_sylvaceros'), ...Array(2).fill('na_bramblex'),
    ...Array(12).fill('en_natura'), 'tr_potion', 'tr_potion', 'tr_mason', 'trap_speculum', 'tr_via', 'tr_switch'
  ],
  master_natura: [
    ...Array(3).fill('na_bulbosauris'), ...Array(2).fill('na_floramantis'), ...Array(2).fill('na_arborius'), ...Array(2).fill('na_dryadex'), ...Array(2).fill('na_bramblex'),
    ...Array(13).fill('en_natura'), 'tr_amulet', 'tr_mason', 'trap_speculum', 'trap_rete', 'tr_via', 'tr_switch'
  ],
  adept_aqua: [
    ...Array(3).fill('aq_testudina'), ...Array(2).fill('aq_crustalex'), ...Array(3).fill('aq_corallia'), ...Array(2).fill('aq_delphinor'), ...Array(2).fill('aq_nautilux'),
    ...Array(12).fill('en_aqua'), 'tr_potion', 'tr_potion', 'tr_mason', 'trap_vortex', 'tr_switch', 'tr_via'
  ],
  master_aqua: [
    ...Array(3).fill('aq_testudina'), ...Array(2).fill('aq_crustalex'), ...Array(2).fill('aq_leviathanus'), ...Array(2).fill('aq_undina'), ...Array(2).fill('aq_nautilux'),
    ...Array(13).fill('en_aqua'), 'tr_amulet', 'tr_mason', 'trap_vortex', 'trap_rete', 'tr_via', 'tr_switch'
  ],
  grand_champion: [
    ...Array(3).fill('um_umbragast'), ...Array(2).fill('um_noctowlis'), ...Array(2).fill('um_dracorex'), ...Array(2).fill('fu_tonitrux'), ...Array(2).fill('um_crystallon'),
    ...Array(8).fill('en_umbra'), ...Array(5).fill('en_fulmen'),
    'tr_amulet', 'tr_mason', 'trap_rete', 'trap_vortex', 'trap_fossa', 'tr_via'
  ],
  elite_umbra: [
    ...Array(3).fill('um_umbragast'), ...Array(2).fill('um_noctowlis'), ...Array(2).fill('um_dracorex'), ...Array(2).fill('um_ursamajor'), ...Array(2).fill('um_ferrumgolem'),
    ...Array(13).fill('en_umbra'), 'tr_amulet', 'tr_mason', 'trap_rete', 'trap_speculum', 'tr_via', 'tr_switch'
  ],
  elite_ignis: [
    ...Array(3).fill('ig_salamandrax'), ...Array(2).fill('ig_ignisaur'), ...Array(2).fill('ig_pyrodraco'), ...Array(2).fill('ig_phoenixsolis'), ...Array(2).fill('ig_pyrotigris'),
    ...Array(13).fill('en_ignis'), 'tr_amulet', 'tr_mason', 'trap_fossa', 'trap_rete', 'tr_via', 'tr_switch'
  ],
  elite_aqua: [
    ...Array(3).fill('aq_testudina'), ...Array(2).fill('aq_crustalex'), ...Array(2).fill('aq_leviathanus'), ...Array(2).fill('aq_undina'), ...Array(2).fill('aq_hydroserpens'),
    ...Array(13).fill('en_aqua'), 'tr_amulet', 'tr_mason', 'trap_vortex', 'trap_rete', 'tr_via', 'tr_switch'
  ],
  elite_natura: [
    ...Array(3).fill('na_bulbosauris'), ...Array(2).fill('na_floramantis'), ...Array(2).fill('na_arborius'), ...Array(2).fill('na_dryadex'), ...Array(2).fill('na_veneflora'),
    ...Array(13).fill('en_natura'), 'tr_amulet', 'tr_mason', 'trap_speculum', 'trap_rete', 'tr_via', 'tr_switch'
  ],
  emperor_legend: [
    ...Array(2).fill('um_reximperator'), ...Array(2).fill('ig_phoenixsolis'), ...Array(2).fill('fu_raijinox'), ...Array(2).fill('um_umbragast'), ...Array(2).fill('um_noctowlis'), ...Array(2).fill('um_dracorex'),
    ...Array(7).fill('en_umbra'), ...Array(5).fill('en_ignis'),
    'tr_amulet', 'tr_mason', 'trap_rete', 'trap_vortex', 'trap_fossa', 'tr_via'
  ]
};

/* --------------------------------------------------------------------------
   5. MOTEUR D'EXPLORATION HD-2D, PAS RÉMUNÉRÉS & BÂTIMENTS DISTINCTIFS
-------------------------------------------------------------------------- */
const Input = {
  keys: {},
  targetTile: null,
  setKey(k, val) { this.keys[k] = val; }
};

const Game = (() => {
  const SAVE_KEY = 'insula_chartarum_v2_save';
  let state = {
    mapId: 'island',
    px: 10.5, py: 17.5,
    dir: 'down',
    walkFrame: 0,
    steps: 0,
    stepAccumulator: 0,
    gold: 250,
    xp: 0,
    level: 1,
    wins: 0,
    outfitColor: '#dc2626',
    hasStarter: false,
    medals: { ignis: false, natura: false, aqua: false },
    champion: false,
    emperorDefeated: false,
    defeatedNpcs: {},
    collection: {},
    deck: [],
    shopSingles: ['ig_vulcanochs', 'na_sylvaceros', 'aq_delphinor', 'fu_magnetor']
  };

  const grids = {};
  Object.keys(MAPS).forEach(k => grids[k] = MAPS[k].build());

  let canvas, ctx, animId, lastTime = 0, worldTime = 0;
  let nearbyInteractable = null;

  function initCanvas() {
    canvas = document.getElementById('worldCanvas');
    ctx = canvas.getContext('2d');
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    window.addEventListener('keydown', e => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','KeyZ','KeyQ'].includes(e.code)) {
        Input.keys[e.code] = true;
        Input.targetTile = null;
      }
      if ((e.code === 'Space' || e.code === 'Enter') && !UI.isModalOpen() && document.getElementById('duel-screen').classList.contains('hidden')) {
        interact();
      }
      if ((e.code === 'Escape' || e.code === 'KeyM') && document.getElementById('duel-screen').classList.contains('hidden') && document.getElementById('title-screen').classList.contains('hidden')) {
        if (UI.isModalOpen()) UI.closeAllModals();
        else UI.openMainMenu('deck');
      }
    });
    window.addEventListener('keyup', e => { Input.keys[e.code] = false; });

    canvas.addEventListener('pointerdown', e => {
      if (UI.isModalOpen() || !document.getElementById('duel-screen').classList.contains('hidden')) return;
      AudioEngine.init();
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const tileSize = getTileSize();
      const cam = getCamera(rect.width, rect.height, tileSize);
      Input.targetTile = { x: (cx + cam.x) / tileSize, y: (cy + cam.y) / tileSize };
    });

    if (localStorage.getItem(SAVE_KEY)) {
      document.getElementById('btn-continue').classList.remove('hidden');
    }
  }

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(300, Math.floor(rect.width * dpr));
    canvas.height = Math.max(300, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function grantCards(cardList) {
    cardList.forEach(id => {
      state.collection[id] = (state.collection[id] || 0) + 1;
    });
  }

  function addXp(amount) {
    state.xp += amount;
    let needed = state.level * 100;
    while (state.xp >= needed) {
      state.xp -= needed;
      state.level++;
      needed = state.level * 100;
      AudioEngine.SFX.levelUp();
      UI.toast(`⭐ Montée de Niveau ! Vous passez Niveau ${state.level} !`);
    }
    updateHUD();
  }

  function setOutfit(colorHex) {
    state.outfitColor = colorHex;
    AudioEngine.SFX.click();
    saveProgress(false);
    UI.toast('👕 Couleur de tenue mise à jour !');
  }

  function startNewGame() {
    AudioEngine.init();
    AudioEngine.SFX.click();
    state = {
      mapId: 'island',
      px: 10.5, py: 17.5,
      dir: 'down',
      walkFrame: 0,
      steps: 0,
      stepAccumulator: 0,
      gold: 250,
      xp: 0,
      level: 1,
      wins: 0,
      outfitColor: '#dc2626',
      hasStarter: false,
      medals: { ignis: false, natura: false, aqua: false },
      champion: false,
      emperorDefeated: false,
      defeatedNpcs: {},
      collection: {},
      deck: [],
      shopSingles: ['ig_vulcanochs', 'na_sylvaceros', 'aq_delphinor', 'fu_magnetor']
    };
    enterWorld();
    UI.toast('Bienvenue sur Insula Prima ! Visitez le Laboratoire du Prof. Mason au sud-ouest.');
  }

  function loadSavedGame() {
    AudioEngine.init();
    AudioEngine.SFX.click();
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return startNewGame();
    try {
      const parsed = JSON.parse(raw);
      state = { ...state, ...parsed };
      enterWorld();
      UI.toast('Partie chargée avec succès.');
    } catch {
      startNewGame();
    }
  }

  function saveProgress(notify = false) {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    if (notify) {
      AudioEngine.SFX.click();
      UI.toast('💾 Partie sauvegardée dans le journal !');
    }
  }

  function enterWorld() {
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('explore-hud').classList.remove('hidden');
    document.getElementById('touch-dpad').classList.remove('hidden');
    updateHUD();
    AudioEngine.setBGM(MAPS[state.mapId].bgm || 'island');
    if (!animId) {
      lastTime = performance.now();
      animId = requestAnimationFrame(loop);
    }
  }

  function updateHUD() {
    const map = MAPS[state.mapId];
    document.getElementById('hud-world-tag').textContent = map.worldTag || 'Monde I';
    document.getElementById('hud-location').textContent = map.name;
    document.getElementById('hud-level').textContent = state.level;
    document.getElementById('hud-gold').textContent = state.gold;
    document.getElementById('hud-steps').textContent = state.steps;

    const updateMedalUI = (id, unlocked, activeCls) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.className = unlocked
        ? `px-1.5 py-0.5 rounded text-[10px] font-bold ${activeCls} shadow`
        : 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-stone-900 text-stone-500 border border-stone-700';
    };
    updateMedalUI('seal-ignis', state.medals.ignis, 'bg-red-950 text-amber-300 border border-amber-500');
    updateMedalUI('seal-natura', state.medals.natura, 'bg-emerald-950 text-emerald-300 border border-emerald-500');
    updateMedalUI('seal-aqua', state.medals.aqua, 'bg-sky-950 text-sky-300 border border-sky-400');
  }

  function getTileSize() {
    const rect = canvas.getBoundingClientRect();
    return Math.max(38, Math.min(56, Math.floor(Math.min(rect.width, rect.height) / 11)));
  }

  function getCamera(vw, vh, ts) {
    const map = MAPS[state.mapId];
    const worldW = map.w * ts;
    const worldH = map.h * ts;
    let cx = state.px * ts - vw / 2;
    let cy = state.py * ts - vh / 2;
    if (worldW <= vw) cx = (worldW - vw) / 2;
    else cx = Math.max(0, Math.min(worldW - vw, cx));
    if (worldH <= vh) cy = (worldH - vh) / 2;
    else cy = Math.max(0, Math.min(worldH - vh, cy));
    return { x: cx, y: cy };
  }

  function isWalkable(tx, ty) {
    const map = MAPS[state.mapId];
    const gx = Math.floor(tx);
    const gy = Math.floor(ty);
    if (gx < 0 || gy < 0 || gx >= map.w || gy >= map.h) return false;
    const tile = grids[state.mapId][gy][gx];
    // Tuiles bloquantes : 0 (Eau), 5 (Mur), 6 (Toit), 8 (Arbre), 10 (Table/Meuble), 13 (Brasero)
    // Note : 4 (Pont bois) et 16 (Ponton port) sont parfaitement praticables !
    if ([0, 5, 6, 8, 10, 13].includes(tile)) return false;

    for (const npc of map.npcs) {
      if (Math.hypot(tx - npc.x, ty - npc.y) < 0.65) return false;
    }
    if (map.signs) {
      for (const s of map.signs) {
        if (Math.hypot(tx - (s.x + 0.5), ty - (s.y + 0.5)) < 0.48) return false;
      }
    }
    return true;
  }

  function triggerStepCoinBubble() {
    const b = document.getElementById('step-coin-bubble');
    b.classList.remove('hidden', 'step-coin-pop');
    void b.offsetWidth;
    b.classList.add('step-coin-pop');
    AudioEngine.SFX.coin();
  }

  function update(dt) {
    worldTime += dt;
    if (UI.isModalOpen() || !document.getElementById('duel-screen').classList.contains('hidden')) return;

    let vx = 0, vy = 0;
    if (Input.keys['ArrowUp'] || Input.keys['KeyW'] || Input.keys['KeyZ']) vy -= 1;
    if (Input.keys['ArrowDown'] || Input.keys['KeyS']) vy += 1;
    if (Input.keys['ArrowLeft'] || Input.keys['KeyA'] || Input.keys['KeyQ']) vx -= 1;
    if (Input.keys['ArrowRight'] || Input.keys['KeyD']) vx += 1;

    if (vx === 0 && vy === 0 && Input.targetTile) {
      const dx = Input.targetTile.x - state.px;
      const dy = Input.targetTile.y - state.py;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.16) {
        vx = dx / dist;
        vy = dy / dist;
      } else {
        Input.targetTile = null;
        if (nearbyInteractable) interact();
      }
    }

    if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy);
      vx /= len; vy /= len;
      if (Math.abs(vx) > Math.abs(vy)) state.dir = vx > 0 ? 'right' : 'left';
      else state.dir = vy > 0 ? 'down' : 'up';

      const speed = 4.5 * dt;
      const oldX = state.px, oldY = state.py;
      const nx = state.px + vx * speed;
      const ny = state.py + vy * speed;
      if (isWalkable(nx, state.py)) state.px = nx;
      if (isWalkable(state.px, ny)) state.py = ny;

      const movedDist = Math.hypot(state.px - oldX, state.py - oldY);
      if (movedDist > 0) {
        state.stepAccumulator += movedDist;
        if (state.stepAccumulator >= 1.0) {
          state.stepAccumulator -= 1.0;
          state.steps++;
          if (state.steps % 20 === 0) {
            state.gold += 5;
            triggerStepCoinBubble();
          }
          updateHUD();
        }
      }

      const prevStep = Math.floor(state.walkFrame);
      state.walkFrame += dt * 7.5;
      if (Math.floor(state.walkFrame) !== prevStep) AudioEngine.SFX.step();
    } else {
      state.walkFrame = 0;
    }

    // Détection proximité : Portail / Panneau / PNJ
    const map = MAPS[state.mapId];
    nearbyInteractable = null;

    for (const p of map.portals) {
      if (Math.hypot(state.px - (p.x + 0.5), state.py - (p.y + 0.5)) < 1.15) {
        nearbyInteractable = { type: 'portal', data: p };
        break;
      }
    }
    if (!nearbyInteractable && map.signs) {
      for (const s of map.signs) {
        if (Math.hypot(state.px - (s.x + 0.5), state.py - (s.y + 0.5)) < 1.2) {
          nearbyInteractable = { type: 'sign', data: s };
          break;
        }
      }
    }
    if (!nearbyInteractable) {
      for (const npc of map.npcs) {
        if (Math.hypot(state.px - npc.x, state.py - npc.y) < 1.45) {
          nearbyInteractable = { type: 'npc', data: npc };
          break;
        }
      }
    }

    const promptEl = document.getElementById('interact-prompt');
    if (nearbyInteractable) {
      promptEl.classList.remove('hidden');
      const lbl = nearbyInteractable.type === 'portal'
        ? nearbyInteractable.data.label
        : nearbyInteractable.type === 'sign'
          ? `Lire : ${nearbyInteractable.data.title}`
          : `Parler à ${nearbyInteractable.data.name}`;
      document.getElementById('interact-label').textContent = lbl;
    } else {
      promptEl.classList.add('hidden');
    }
  }

  function interact() {
    if (!nearbyInteractable) return;
    AudioEngine.SFX.click();
    Input.targetTile = null;

    if (nearbyInteractable.type === 'sign') {
      UI.openSign(nearbyInteractable.data);
      return;
    }

    if (nearbyInteractable.type === 'portal') {
      const p = nearbyInteractable.data;
      if (p.requiresAllMedals && (!state.medals.ignis || !state.medals.natura || !state.medals.aqua)) {
        UI.toast('🔒 La Citadelle exige les 3 Médailles des Clubs (Ignis, Natura et Aqua) !');
        return;
      }
      state.mapId = p.target;
      state.px = p.tx;
      state.py = p.ty;
      updateHUD();
      AudioEngine.setBGM(MAPS[state.mapId].bgm || 'island');
      saveProgress(false);
      return;
    }

    if (nearbyInteractable.type === 'npc') {
      const npc = nearbyInteractable.data;
      if (npc.action === 'mason') return openMasonDialogue();
      if (npc.action === 'shop') return UI.openShop();
      if (npc.action === 'clinic') return openClinicDialogue();
      if (npc.action === 'home_rest') return openHomeDialogue();
      if (npc.action === 'home_deck') return UI.openMainMenu('deck');
      if (npc.action === 'port') return openPortDialogue();
      if (npc.action === 'return_island') {
        UI.openDialogue('Capitaine Nauta', 'Traversée Maritime', '⛵',
          'Souhaitez-vous lever l’ancre et retourner au Port d’Insula Prima ?',
          [
            { label: '⛵ Embarquer vers Insula Prima', primary: true, action: () => {
              UI.closeDialogue();
              state.mapId = 'island'; state.px = 29.5; state.py = 21.2;
              updateHUD(); AudioEngine.setBGM('island'); saveProgress(false);
            }},
            { label: 'Rester ici', action: () => UI.closeDialogue() }
          ]
        );
        return;
      }

      if (npc.deckId) {
        if (!state.hasStarter || state.deck.length < 30 || !state.deck.some((id) => CARD_MAP[id].kind === 'Creature' && CARD_MAP[id].stage === 0)) {
          UI.openDialogue(npc.name, npc.role, '🃏',
            'Il te faut un Deck de 30 cartes avec au moins une créature de Base ! Va voir le Professeur Mason dans son laboratoire au sud-ouest de l’île.',
            [{ label: 'Compris', action: () => UI.closeDialogue() }]
          );
          return;
        }
        const alreadyWon = !!state.defeatedNpcs[npc.id];
        const statusTxt = alreadyWon ? '\n(Déjà vaincu - Rejouable pour XP, Deniers et une nouvelle carte !)' : '';
        UI.openDialogue(npc.name, npc.role, '⚔️', npc.dialogue + statusTxt, [
          {
            label: `⚔️ Lancer le Duel (+${npc.reward} Deniers & 1 Carte)`,
            primary: true,
            action: () => { UI.closeDialogue(); Duel.startDuel(npc); }
          },
          { label: 'Plus tard', action: () => UI.closeDialogue() }
        ]);
      } else {
        UI.openDialogue(npc.name, npc.role, '🧭', npc.dialogue, [
          { label: 'Merci !', primary: true, action: () => UI.closeDialogue() }
        ]);
      }
    }
  }

  function openMasonDialogue() {
    if (!state.hasStarter) {
      UI.openDialogue(
        'Professeur Mason',
        'Directeur d’Officina Masonis',
        '🧙‍♂️',
        'Bienvenue dans mon laboratoire ! Choisis l’un de mes trois Decks de Départ de 30 cartes pour commencer ton voyage sur Insula Prima :',
        [
          { label: '🔥 Deck Ignis (Salamandrax & Feu)', primary: true, action: () => selectStarter('starter_ignis', 'Ignis (Feu)') },
          { label: '🌿 Deck Natura (Bulbosauris & Plante)', primary: true, action: () => selectStarter('starter_natura', 'Natura (Plante)') },
          { label: '💧 Deck Aqua (Testudina & Eau)', primary: true, action: () => selectStarter('starter_aqua', 'Aqua (Eau)') }
        ]
      );
    } else {
      UI.openDialogue(
        'Professeur Mason',
        'Directeur d’Officina Masonis',
        '🧙‍♂️',
        `Ton deck est prêt (${state.deck.length}/30 cartes). Tu peux recombattre n’importe quel dresseur autant de fois que tu le souhaites : tu ne perds jamais de cartes en cas de défaite !`,
        [
          { label: '🃏 Ouvrir Mon Deck (Menu)', primary: true, action: () => { UI.closeDialogue(); UI.openMainMenu('deck'); } },
          { label: 'Continuer', action: () => UI.closeDialogue() }
        ]
      );
    }
  }

  function selectStarter(presetKey, label) {
    const cards = [...DECK_PRESETS[presetKey]];
    grantCards(cards);
    state.deck = cards;
    state.hasStarter = true;
    AudioEngine.SFX.booster();
    UI.closeDialogue();
    saveProgress(false);
    UI.toast(`🎉 Deck de départ ${label} (30 cartes) ajouté à votre collection !`);
  }

  function openClinicDialogue() {
    UI.openDialogue(
      'Sœur Clara',
      'Soigneuse du Valetudinarium',
      '✚',
      'Bienvenue au Valetudinarium ! Nos herbes médicinales revitalisent vos cartes et bénissent votre voyage.',
      [
        { label: '✨ Bénir le Deck & Sauvegarder', primary: true, action: () => {
          AudioEngine.SFX.energy();
          saveProgress(false);
          UI.closeDialogue();
          UI.toast('✚ Vos créatures sont en pleine forme et votre partie est sauvegardée !');
        }},
        { label: 'Merci', action: () => UI.closeDialogue() }
      ]
    );
  }

  function openHomeDialogue() {
    UI.openDialogue(
      'Domus Tua',
      'Votre Demeure Personnelle',
      '🏠',
      'Vous êtes chez vous ! Reposez-vous pour enregistrer votre progression ou consultez votre profil et vos médailles.',
      [
        { label: '💾 Se Reposer & Sauvegarder', primary: true, action: () => {
          UI.closeDialogue();
          saveProgress(true);
        }},
        { label: '🏅 Voir Profil & Tenue', action: () => {
          UI.closeDialogue();
          UI.openMainMenu('profile');
        }},
        { label: 'Fermer', action: () => UI.closeDialogue() }
      ]
    );
  }

  function openPortDialogue() {
    if (!state.champion) {
      UI.openDialogue(
        'Capitaine Nauta',
        'Maître du Port Maritime',
        '⚓',
        'Les eaux vers l’Archipel des Anciens (Insula Ultima) sont périlleuses. Triomphe d’abord des trois Clubs puis du Grand Maître Aurelius à la Citadelle pour obtenir le Laissez-Passer Maritime !',
        [{ label: 'Je reviendrai avec le titre de Champion', action: () => UI.closeDialogue() }]
      );
    } else {
      UI.openDialogue(
        'Capitaine Nauta',
        'Maître du Port Maritime',
        '⛵',
        'Salutations, Champion d’Insula Prima ! Mon navire est prêt à appareiller vers le Deuxième Monde : Insula Ultima (Archipel des Anciens).',
        [
          { label: '⛵ Embarquer vers Insula Ultima (Monde II)', primary: true, action: () => {
            UI.closeDialogue();
            state.mapId = 'ultima'; state.px = 5.5; state.py = 16.5;
            updateHUD(); AudioEngine.setBGM('ultima'); saveProgress(false);
            UI.toast('⛵ Bienvenue sur Insula Ultima - Archipel des Anciens !');
          }},
          { label: 'Rester sur Insula Prima', action: () => UI.closeDialogue() }
        ]
      );
    }
  }

  /* Rendu visuel HD-2D complet */
  function render() {
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const vw = rect.width;
    const vh = rect.height;
    const ts = getTileSize();
    const map = MAPS[state.mapId];
    const grid = grids[state.mapId];
    const cam = getCamera(vw, vh, ts);

    ctx.fillStyle = map.outdoor ? '#0c4a6e' : '#14100d';
    ctx.fillRect(0, 0, vw, vh);

    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    // 1. Tuiles de terrain
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        drawTile(ctx, grid[y][x], x * ts, y * ts, ts, x, y);
      }
    }

    // 2. Distinction extérieure des bâtiments + Enseignes + Navires au port
    if (map.buildings) {
      for (const b of map.buildings) {
        drawBuildingFacade(ctx, b, ts);
      }
    }
    if (state.mapId === 'island') {
      drawShipsAtPort(ctx, ts);
    }
    if (state.mapId === 'ultima') {
      drawReturnShip(ctx, ts);
    }

    // 3. Panneaux sculptés devant chaque bâtiment
    if (map.signs) {
      for (const s of map.signs) {
        drawSignPost(ctx, s, ts);
      }
    }

    // 4. Entités triées par Y
    const entities = [
      ...map.npcs.map(n => ({ ...n, isPlayer: false })),
      { name: 'Vous', x: state.px, y: state.py, dir: state.dir, walkFrame: state.walkFrame, color: state.outfitColor, hair: '#292524', isPlayer: true }
    ].sort((a, b) => a.y - b.y);

    for (const ent of entities) {
      drawCharacter(ctx, ent, ts);
    }

    // 5. Braseros chauds
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        if (grid[y][x] === 13) {
          const lx = (x + 0.5) * ts;
          const ly = (y + 0.4) * ts;
          const pulse = 1 + Math.sin(worldTime * 6 + x) * 0.08;
          const rg = ctx.createRadialGradient(lx, ly, 2, lx, ly, ts * 2.2 * pulse);
          rg.addColorStop(0, 'rgba(251, 191, 36, 0.48)');
          rg.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(lx, ly, ts * 2.2 * pulse, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    ctx.restore();

    // 6. Lumière atmosphérique HD-2D & vignettage
    if (map.outdoor) {
      const sunGrad = ctx.createLinearGradient(0, 0, vw * 0.85, vh * 0.85);
      sunGrad.addColorStop(0, state.mapId === 'ultima' ? 'rgba(249, 115, 22, 0.14)' : 'rgba(253, 224, 71, 0.14)');
      sunGrad.addColorStop(1, 'rgba(12, 10, 9, 0.2)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, vw, vh);
    }
    const vig = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.35, vw / 2, vh / 2, Math.max(vw, vh) * 0.74);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.46)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, vw, vh);
  }

  function drawBuildingFacade(ctx, b, ts) {
    const bx = b.x * ts;
    const by = b.y * ts;
    const bw = b.w * ts;
    const bh = b.h * ts;

    // Toit personnalisé en pente
    ctx.fillStyle = b.roofColor;
    ctx.fillRect(bx - 2, by - 4, bw + 4, ts * 1.15);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 2, by - 4, bw + 4, ts * 1.15);

    // Façade distincte
    ctx.fillStyle = b.wallColor;
    ctx.fillRect(bx + 2, by + ts * 1.1, bw - 4, bh - ts * 1.1);

    // Fenêtres vitrées
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(bx + ts * 0.35, by + ts * 1.35, ts * 0.45, ts * 0.45);
    ctx.fillRect(bx + bw - ts * 0.8, by + ts * 1.35, ts * 0.45, ts * 0.45);

    // Porte centrale (remettre visuel de porte sur la case porte)
    const grid = grids[state.mapId];
    for (let xx = b.x; xx < b.x + b.w; xx++) {
      if (grid[b.y + b.h - 1][xx] === 7) {
        const dx = xx * ts;
        const dy = (b.y + b.h - 1) * ts;
        ctx.fillStyle = '#451a03';
        ctx.fillRect(dx + ts * 0.2, dy + ts * 0.12, ts * 0.6, ts * 0.88);
        ctx.strokeStyle = '#fbbf24';
        ctx.strokeRect(dx + ts * 0.2, dy + ts * 0.12, ts * 0.6, ts * 0.88);
      }
    }

    // Médaillon / Enseigne sur le fronton du toit
    const cx = bx + bw / 2;
    const cy = by + ts * 0.52;
    ctx.fillStyle = '#1c1917';
    ctx.beginPath(); ctx.arc(cx, cy, ts * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.font = `${Math.round(ts * 0.36)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.badge, cx, cy + 1);
  }

  function drawSignPost(ctx, s, ts) {
    const sx = (s.x + 0.5) * ts;
    const sy = (s.y + 0.5) * ts;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(sx, sy + ts * 0.32, ts * 0.22, ts * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    // Poteau & pancarte bois
    ctx.fillStyle = '#78350f';
    ctx.fillRect(sx - 2.5, sy, 5, ts * 0.32);
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(sx - ts * 0.26, sy - ts * 0.26, ts * 0.52, ts * 0.3, 3); ctx.fill(); ctx.stroke();
  }

  function drawShipsAtPort(ctx, ts) {
    // Deux galères amarrées au sud-est qui tanguent doucement
    [[32.3, 22.8], [32.3, 24.4]].forEach(([gx, gy], idx) => {
      const bobY = Math.sin(worldTime * 2.2 + idx * 1.5) * 3;
      const sx = gx * ts;
      const sy = gy * ts + bobY;
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx - ts * 0.8, sy);
      ctx.lineTo(sx + ts * 0.9, sy);
      ctx.lineTo(sx + ts * 0.65, sy + ts * 0.42);
      ctx.lineTo(sx - ts * 0.6, sy + ts * 0.42);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Mât & voile
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(sx - 1.5, sy - ts * 0.75, 3, ts * 0.75);
      ctx.beginPath();
      ctx.moveTo(sx, sy - ts * 0.72);
      ctx.quadraticCurveTo(sx + ts * 0.55, sy - ts * 0.4, sx, sy - ts * 0.12);
      ctx.fill();
    });
  }

  function drawReturnShip(ctx, ts) {
    const bobY = Math.sin(worldTime * 2.2) * 3;
    const sx = 3.2 * ts;
    const sy = 19.2 * ts + bobY;
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(sx - ts * 0.7, sy, ts * 1.4, ts * 0.45, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(sx, sy - ts * 0.7);
    ctx.quadraticCurveTo(sx - ts * 0.5, sy - ts * 0.35, sx, sy - ts * 0.08);
    ctx.fill();
  }

  function drawTile(ctx, t, px, py, ts, gx, gy) {
    if (t === 0) {
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(px, py, ts + 1, ts + 1);
      if (Math.sin(worldTime * 2.5 + gx * 0.8 + gy * 0.5) > 0.35) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.fillRect(px + ts * 0.2, py + ts * 0.45, ts * 0.5, 2.5);
      }
    } else if (t === 1) {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(px, py, ts + 1, ts + 1);
    } else if (t === 2) {
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#15803d' : '#166534';
      ctx.fillRect(px, py, ts + 1, ts + 1);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(px + ts * 0.25, py + ts * 0.3, 2, 4);
      ctx.fillRect(px + ts * 0.7, py + ts * 0.65, 2, 4);
    } else if (t === 3) {
      ctx.fillStyle = '#78716c';
      ctx.fillRect(px, py, ts + 1, ts + 1);
      ctx.strokeStyle = '#57534e';
      ctx.strokeRect(px + 2, py + 2, ts - 4, ts - 4);
    } else if (t === 4 || t === 16) {
      // Pont & Ponton bois praticables
      ctx.fillStyle = '#92400e';
      ctx.fillRect(px, py, ts + 1, ts + 1);
      ctx.fillStyle = '#78350f';
      for (let i = 0; i < 4; i++) ctx.fillRect(px, py + i * (ts / 4), ts, 2);
    } else if (t === 5 || t === 6 || t === 7) {
      ctx.fillStyle = '#44403c';
      ctx.fillRect(px, py, ts + 1, ts + 1);
    } else if (t === 8) {
      ctx.fillStyle = '#166534';
      ctx.fillRect(px, py, ts + 1, ts + 1);
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(px + ts * 0.5, py + ts * 0.84, ts * 0.36, ts * 0.14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(px + ts * 0.42, py + ts * 0.52, ts * 0.16, ts * 0.32);
      const sway = Math.sin(worldTime * 2 + gx) * 1.5;
      ctx.fillStyle = '#14532d';
      ctx.beginPath(); ctx.arc(px + ts * 0.5 + sway, py + ts * 0.38, ts * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(px + ts * 0.46 + sway, py + ts * 0.32, ts * 0.24, 0, Math.PI * 2); ctx.fill();
    } else if ([9, 11, 12, 14, 15].includes(t)) {
      const floors = { 9: ['#334155','#1e293b'], 11: ['#78350f','#632b0b'], 12: ['#3f1d1d','#2c1313'], 14: ['#064e3b','#04392b'], 15: ['#422006','#2e1604'] };
      const pair = floors[t];
      ctx.fillStyle = (gx + gy) % 2 === 0 ? pair[0] : pair[1];
      ctx.fillRect(px, py, ts + 1, ts + 1);
    } else if (t === 10) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(px, py, ts + 1, ts + 1);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(px + 3, py + 6, ts - 6, ts - 12);
      ctx.strokeStyle = '#fbbf24';
      ctx.strokeRect(px + 3, py + 6, ts - 6, ts - 12);
    } else if (t === 13) {
      ctx.fillStyle = '#2c1313';
      ctx.fillRect(px, py, ts + 1, ts + 1);
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.arc(px + ts / 2, py + ts * 0.6, ts * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(px + ts / 2, py + ts * 0.48, ts * 0.18, 0, Math.PI * 2); ctx.fill();
    } else if (t === 17) {
      // Sol volcanique Insula Ultima
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#292524' : '#1c1917';
      ctx.fillRect(px, py, ts + 1, ts + 1);
      if ((gx * 7 + gy) % 9 === 0) {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(px + ts * 0.3, py + ts * 0.4, ts * 0.35, 3);
      }
    } else if (t === 18) {
      // Ruines antiques Insula Ultima
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#3f3f46' : '#27272a';
      ctx.fillRect(px, py, ts + 1, ts + 1);
      ctx.strokeStyle = '#52525b';
      ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);
    }
  }

  function drawCharacter(ctx, ent, ts) {
    const cx = ent.x * ts;
    const cy = ent.y * ts;
    const bob = ent.walkFrame ? Math.abs(Math.sin(ent.walkFrame)) * 3.5 : Math.sin(worldTime * 3 + ent.x) * 1.2;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath(); ctx.ellipse(cx, cy + ts * 0.14, ts * 0.26, ts * 0.11, 0, 0, Math.PI * 2); ctx.fill();

    if (ent.isMachine) {
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
      ctx.fillRect(cx - ts * 0.24, cy - ts * 0.65, ts * 0.48, ts * 0.72);
      ctx.strokeRect(cx - ts * 0.24, cy - ts * 0.65, ts * 0.48, ts * 0.72);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(cx - ts * 0.16, cy - ts * 0.55, ts * 0.32, ts * 0.24);
      return;
    }

    const legSwing = ent.walkFrame ? Math.sin(ent.walkFrame) * 4 : 0;
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(cx - ts * 0.11, cy - ts * 0.14 + legSwing, ts * 0.08, ts * 0.22);
    ctx.fillRect(cx + ts * 0.03, cy - ts * 0.14 - legSwing, ts * 0.08, ts * 0.22);

    ctx.fillStyle = ent.color;
    ctx.beginPath(); ctx.roundRect(cx - ts * 0.17, cy - ts * 0.46 - bob, ts * 0.34, ts * 0.36, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1; ctx.stroke();

    ctx.fillStyle = '#fed7aa';
    ctx.beginPath(); ctx.arc(cx, cy - ts * 0.58 - bob, ts * 0.14, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = ent.hair;
    ctx.beginPath(); ctx.arc(cx, cy - ts * 0.61 - bob, ts * 0.145, Math.PI, 0); ctx.fill();

    ctx.fillStyle = '#1c1917';
    if (ent.dir !== 'up') {
      const ox = ent.dir === 'left' ? -3 : ent.dir === 'right' ? 3 : 0;
      ctx.fillRect(cx - 4 + ox, cy - ts * 0.58 - bob, 2, 3);
      ctx.fillRect(cx + 2 + ox, cy - ts * 0.58 - bob, 2, 3);
    }

    if (!ent.isPlayer) {
      ctx.font = 'bold 10px Inter, sans-serif';
      const tw = ctx.measureText(ent.name).width;
      ctx.fillStyle = 'rgba(12, 10, 9, 0.8)';
      ctx.beginPath(); ctx.roundRect(cx - tw / 2 - 5, cy - ts * 0.96, tw + 10, 15, 4); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.fillText(ent.name, cx, cy - ts * 0.96 + 11);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    animId = requestAnimationFrame(loop);
  }

  return {
    initCanvas, startNewGame, loadSavedGame, saveProgress, interact, updateHUD,
    addXp, setOutfit, grantCards,
    getState: () => state
  };
})();

/* --------------------------------------------------------------------------
   6. SYSTÈME DE DUEL (POKÉMON TCG + PIÈGES FACE VERSO + GAIN DE CARTE SANS PERTE)
-------------------------------------------------------------------------- */
const Duel = (() => {
  let d = null;

  function buildDeckObjects(cardIds) {
    return cardIds.map((id, idx) => ({
      uid: `${id}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      ...CARD_MAP[id]
    }));
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function createCreatureSlot(card) {
    return {
      card,
      currentHp: card.hp,
      maxHp: card.hp,
      energies: [],
      shield: 0,
      paralyzed: false,
      summonedTurn: 0
    };
  }

  function initSide(deckIds, prizeCount) {
    let deck = shuffle(buildDeckObjects(deckIds));
    let hand = [];
    for (let i = 0; i < 5; i++) hand.push(deck.pop());
    if (!hand.some(c => c.kind === 'Creature' && c.stage === 0)) {
      const basicIdx = deck.findIndex(c => c.kind === 'Creature' && c.stage === 0);
      if (basicIdx !== -1) {
        const [basicCard] = deck.splice(basicIdx, 1);
        deck.unshift(hand.pop());
        hand.push(basicCard);
      }
    }

    const prizes = [];
    for (let i = 0; i < prizeCount; i++) prizes.push(deck.pop());

    const firstBasicIdx = hand.findIndex(c => c.kind === 'Creature' && c.stage === 0);
    const active = firstBasicIdx !== -1 ? createCreatureSlot(hand.splice(firstBasicIdx, 1)[0]) : null;
    const bench = [];
    while (bench.length < 3) {
      const bIdx = hand.findIndex(c => c.kind === 'Creature' && c.stage === 0);
      if (bIdx === -1) break;
      bench.push(createCreatureSlot(hand.splice(bIdx, 1)[0]));
    }

    return { deck, hand, prizes, active, bench, trap: null };
  }

  function startDuel(npc) {
    const playerState = Game.getState();
    const prizeCount = npc.prizes || 3;
    d = {
      npc,
      turn: 1,
      isPlayerTurn: true,
      energyAttachedThisTurn: false,
      player: initSide(playerState.deck, prizeCount),
      opp: initSide(DECK_PRESETS[npc.deckId], prizeCount),
      logs: []
    };

    document.getElementById('duel-screen').classList.remove('hidden');
    document.getElementById('duel-opp-name').textContent = npc.name;
    AudioEngine.setBGM(npc.isBoss ? 'boss' : 'duel');
    AudioEngine.SFX.draw();
    log(`Le duel contre ${npc.name} commence ! (${prizeCount} Récompenses)`);
    renderDuel();
  }

  function log(msg) {
    if (!d) return;
    d.logs.unshift(msg);
    if (d.logs.length > 35) d.logs.pop();
    const banner = document.getElementById('duel-status-banner');
    if (banner) banner.textContent = msg;
  }

  function renderCreatureCardHTML(slot, isActive) {
    if (!slot) {
      return `<div class="w-24 h-32 rounded-xl border border-dashed border-stone-700 flex items-center justify-center text-[10px] text-stone-500">Vide</div>`;
    }
    const c = slot.card;
    const hpPct = Math.max(0, Math.round((slot.currentHp / slot.maxHp) * 100));
    const url = CardRenderer.getCardDataURL(c.id);
    const sizeCls = isActive ? 'w-28 sm:w-32' : 'w-20 sm:w-24';

    return `
      <div class="relative ${sizeCls} rounded-xl bg-stone-950 border ${isActive ? 'border-amber-400 shadow-lg shadow-amber-950/60' : 'border-stone-600'} p-1 flex flex-col items-center">
        <img src="${url}" alt="${c.name}" class="w-full h-auto rounded-lg">
        <div class="w-full mt-1 bg-stone-800 h-2 rounded-full overflow-hidden">
          <div class="h-full ${hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-400' : 'bg-red-500'}" style="width:${hpPct}%"></div>
        </div>
        <div class="w-full flex items-center justify-between text-[10px] mt-0.5 px-0.5">
          <span class="font-bold text-stone-200">${slot.currentHp}/${slot.maxHp}</span>
          <span>${slot.energies.map(e => ELEMENTS[e].icon).join('')}</span>
        </div>
        ${slot.shield > 0 ? `<span class="absolute top-1 left-1 px-1 rounded bg-sky-900/90 text-[9px] text-sky-200 border border-sky-400">🛡️-${slot.shield}</span>` : ''}
        ${slot.paralyzed ? `<span class="absolute top-1 right-1 px-1 rounded bg-yellow-900/90 text-[9px] text-yellow-200 border border-yellow-400">⚡Étourdi</span>` : ''}
      </div>
    `;
  }

  function renderDuel() {
    if (!d) return;

    document.getElementById('duel-turn-badge').textContent = `Tour ${d.turn} - ${d.isPlayerTurn ? 'À vous' : 'Adversaire'}`;
    const enInd = document.getElementById('duel-energy-indicator');
    enInd.textContent = d.energyAttachedThisTurn ? '💎 Énergie : Posée ce tour' : '💎 Énergie : Disponible';
    enInd.className = d.energyAttachedThisTurn
      ? 'px-2 py-0.5 rounded bg-stone-900 border border-stone-700 text-stone-400'
      : 'px-2 py-0.5 rounded bg-sky-950 border border-sky-500 text-sky-200 font-semibold';

    document.getElementById('opp-prizes').innerHTML = d.opp.prizes.map(() =>
      `<span class="w-3.5 h-5 rounded-sm bg-gradient-to-b from-amber-400 to-amber-700 border border-yellow-200 inline-block"></span>`
    ).join('');
    document.getElementById('player-prizes').innerHTML = d.player.prizes.map(() =>
      `<span class="w-3.5 h-5 rounded-sm bg-gradient-to-b from-amber-400 to-amber-700 border border-yellow-200 inline-block"></span>`
    ).join('');
    document.getElementById('opp-counts').textContent = `${d.opp.hand.length} / ${d.opp.deck.length}`;
    document.getElementById('player-deck-count').textContent = d.player.deck.length;

    document.getElementById('opp-trap-slot').innerHTML = d.opp.trap
      ? `<img src="${CardRenderer.getCardDataURL('trap_speculum', true, true)}" class="w-11 h-14 rounded shadow">`
      : `<span>Piège</span>`;
    document.getElementById('player-trap-slot').innerHTML = d.player.trap
      ? `<div title="${d.player.trap.name}: ${d.player.trap.desc}" class="text-center">
           <div class="text-purple-300 font-bold text-[10px]">⛨ Verso</div>
           <div class="text-[9px] text-amber-200 truncate w-14">${d.player.trap.name}</div>
         </div>`
      : `<span>Zone Piège</span>`;

    document.getElementById('opp-active-slot').innerHTML = renderCreatureCardHTML(d.opp.active, true);
    document.getElementById('player-active-slot').innerHTML = renderCreatureCardHTML(d.player.active, true);

    document.getElementById('opp-bench-slots').innerHTML = [0, 1, 2].map(i => renderCreatureCardHTML(d.opp.bench[i], false)).join('');
    document.getElementById('player-bench-slots').innerHTML = [0, 1, 2].map(i => renderCreatureCardHTML(d.player.bench[i], false)).join('');

    const handRow = document.getElementById('player-hand-row');
    handRow.innerHTML = d.player.hand.map((card, idx) => {
      const url = CardRenderer.getCardDataURL(card.id);
      return `
        <button onclick="Duel.playHandCard(${idx})" ${!d.isPlayerTurn ? 'disabled' : ''}
          class="shrink-0 w-20 sm:w-24 rounded-lg border border-amber-500/50 hover:border-yellow-300 hover:-translate-y-1 transition-all bg-stone-950 p-0.5 shadow-md"
          title="${card.name} - ${card.desc || ''}">
          <img src="${url}" alt="${card.name}" class="w-full h-auto rounded">
        </button>
      `;
    }).join('');

    const atkPanel = document.getElementById('duel-attacks-panel');
    const active = d.player.active;
    if (active && active.card.attacks) {
      atkPanel.innerHTML = active.card.attacks.map((atk, idx) => {
        const hasEnoughEnergy = active.energies.length >= atk.cost;
        const canAttack = d.isPlayerTurn && hasEnoughEnergy && !active.paralyzed;
        return `
          <button onclick="Duel.playerAttack(${idx})" ${!canAttack ? 'disabled' : ''}
            class="w-full text-left p-2.5 rounded-xl border ${canAttack ? 'hd-btn-primary' : 'bg-stone-900/70 border-stone-700 text-stone-400'}">
            <div class="flex items-center justify-between font-bold text-xs sm:text-sm">
              <span>${'💎'.repeat(atk.cost)} ${atk.name}</span>
              <span class="text-yellow-200">${atk.dmg} DMG</span>
            </div>
            <p class="text-[11px] opacity-90 mt-0.5">${atk.desc}</p>
          </button>
        `;
      }).join('');
    } else {
      atkPanel.innerHTML = `<div class="text-xs text-stone-400">Aucune créature Active.</div>`;
    }

    const btnRetreat = document.getElementById('btn-retreat');
    if (btnRetreat && active) {
      const cost = active.card.retreat || 0;
      btnRetreat.textContent = `🔄 Retraite (${cost}💎)`;
      btnRetreat.disabled = !d.isPlayerTurn || d.player.bench.length === 0 || active.energies.length < cost || active.paralyzed;
    }

    document.getElementById('duel-log').innerHTML = d.logs.map(l => `<div class="border-b border-stone-800/70 pb-1">• ${l}</div>`).join('');
  }

  function playHandCard(handIdx) {
    if (!d || !d.isPlayerTurn || d.acting) return;
    const card = d.player.hand[handIdx];
    if (!card) return;

    if (card.kind === 'Energie') {
      if (d.energyAttachedThisTurn) { UI.toast('Vous avez déjà attaché une Énergie ce tour.'); return; }
      if (!d.player.active) return;
      d.player.active.energies.push(card.element);
      d.player.hand.splice(handIdx, 1);
      d.energyAttachedThisTurn = true;
      AudioEngine.SFX.energy();
      log(`Vous attachez ${card.name} à ${d.player.active.card.name}.`);
      renderDuel();
      return;
    }

    if (card.kind === 'Creature' && card.stage === 0) {
      if (d.player.bench.length >= 3) { UI.toast('Votre Banc est plein (3 créatures maximum).'); return; }
      const slot = createCreatureSlot(card);
      slot.summonedTurn = d.turn;
      d.player.bench.push(slot);
      d.player.hand.splice(handIdx, 1);
      AudioEngine.SFX.draw();
      log(`Vous placez ${card.name} sur votre Banc.`);
      renderDuel();
      return;
    }

    if (card.kind === 'Creature' && card.stage > 0) {
      const allSlots = [d.player.active, ...d.player.bench].filter(Boolean);
      const targetSlot = allSlots.find(s => s.card.name === card.evolvesFrom && s.summonedTurn < d.turn);
      if (!targetSlot) {
        UI.toast(`Requiert « ${card.evolvesFrom} » en jeu depuis au moins 1 tour !`);
        return;
      }
      const oldName = targetSlot.card.name;
      const dmgTaken = targetSlot.maxHp - targetSlot.currentHp;
      targetSlot.card = card;
      targetSlot.maxHp = card.hp;
      targetSlot.currentHp = Math.min(card.hp, Math.max(20, card.hp - dmgTaken + 20));
      targetSlot.summonedTurn = d.turn;
      d.player.hand.splice(handIdx, 1);
      AudioEngine.SFX.evolve();
      log(`✨ Évolution ! ${oldName} évolue en ${card.name} !`);
      renderDuel();
      return;
    }

    if (card.kind === 'Stratageme') {
      if (card.subType === 'Piege') {
        if (d.player.trap) { UI.toast('Vous avez déjà un Piège posé face verso !'); return; }
        d.player.trap = card;
        d.player.hand.splice(handIdx, 1);
        AudioEngine.SFX.trap();
        log(`⛨ Vous posez une carte Piège face verso dans votre zone tactique.`);
        renderDuel();
        return;
      }

      d.player.hand.splice(handIdx, 1);
      AudioEngine.SFX.energy();
      if (card.effect === 'heal40' || card.effect === 'heal70') {
        const amt = card.effect === 'heal40' ? 40 : 70;
        if (d.player.active) {
          d.player.active.currentHp = Math.min(d.player.active.maxHp, d.player.active.currentHp + amt);
          log(`🧪 ${card.name} restaure ${amt} PV à ${d.player.active.card.name} !`);
        }
      } else if (card.effect === 'draw2') {
        drawCards(d.player, 2);
        log(`📜 ${card.name} : vous piochez 2 cartes.`);
      } else if (card.effect === 'summonBasic') {
        const idx = d.player.deck.findIndex(c => c.kind === 'Creature' && c.stage === 0);
        if (idx !== -1) {
          const [found] = d.player.deck.splice(idx, 1);
          d.player.hand.push(found);
          log(`📯 ${card.name} ajoute ${found.name} à votre main !`);
        } else {
          log(`📯 Aucune créature de Base restante dans le deck.`);
        }
      } else if (card.effect === 'freeSwitch') {
        if (d.player.bench.length > 0) {
          const next = d.player.bench.shift();
          d.player.bench.push(d.player.active);
          d.player.active = next;
          log(`🔄 ${card.name} : ${next.card.name} passe en Actif !`);
        }
      }
      renderDuel();
    }
  }

  function retreatActive() {
    if (!d || !d.isPlayerTurn || d.acting || !d.player.active || d.player.bench.length === 0) return;
    const cost = d.player.active.card.retreat || 0;
    if (d.player.active.energies.length < cost) return;
    d.player.active.energies.splice(0, cost);
    const incoming = d.player.bench.shift();
    d.player.bench.push(d.player.active);
    d.player.active = incoming;
    AudioEngine.SFX.draw();
    log(`🔄 Retraite effectuée : ${incoming.card.name} entre au combat !`);
    renderDuel();
  }

  function drawCards(side, count) {
    for (let i = 0; i < count; i++) {
      if (side.deck.length > 0) side.hand.push(side.deck.pop());
    }
  }

  function executeAttack(attackerSide, defenderSide, atk) {
    const atkSlot = attackerSide.active;
    const defSlot = defenderSide.active;
    if (!atkSlot || !defSlot) return;

    let dmg = atk.dmg;
    const defEl = ELEMENTS[defSlot.card.element];
    let effectivenessNote = '';

    const matchingEnergies = atkSlot.energies.filter(e => e === atkSlot.card.element).length;
    if (matchingEnergies >= 2) dmg += 10;

    if (defEl.weak === atkSlot.card.element) {
      dmg *= 2;
      effectivenessNote = ' (Super efficace ×2 !)';
      AudioEngine.SFX.superEffective();
    } else {
      AudioEngine.SFX.attack();
    }
    if (defEl.res === atkSlot.card.element) {
      dmg = Math.max(10, dmg - 20);
      effectivenessNote += ' (Résistance -20)';
    }

    if (defSlot.shield > 0) {
      dmg = Math.max(0, dmg - defSlot.shield);
      defSlot.shield = 0;
    }

    // Déclenchement Piège face verso
    if (defenderSide.trap) {
      const trap = defenderSide.trap;
      defenderSide.trap = null;
      AudioEngine.SFX.trap();
      if (trap.trapEffect === 'reflect35') {
        atkSlot.currentHp = Math.max(0, atkSlot.currentHp - 35);
        log(`⛨ PIÈGE ACTIVÉ : ${trap.name} renvoie 35 dégâts à ${atkSlot.card.name} !`);
      } else if (trap.trapEffect === 'reduce40') {
        dmg = Math.max(0, dmg - 40);
        log(`⛨ PIÈGE ACTIVÉ : ${trap.name} absorbe 40 dégâts !`);
      } else if (trap.trapEffect === 'negate') {
        dmg = 0;
        log(`⛨ PIÈGE ACTIVÉ : ${trap.name} annule totalement l’attaque !`);
      } else if (trap.trapEffect === 'negateAndDraw') {
        dmg = 0;
        drawCards(defenderSide, 1);
        log(`⛨ PIÈGE ACTIVÉ : ${trap.name} annule l’attaque et fait piocher 1 carte !`);
      }
    }

    defSlot.currentHp = Math.max(0, defSlot.currentHp - dmg);
    log(`${atkSlot.card.name} utilise ${atk.name} → ${dmg} dégâts${effectivenessNote} !`);

    if (atk.effect === 'burn') {
      defSlot.currentHp = Math.max(0, defSlot.currentHp - 10);
      log(`🔥 La brûlure inflige 10 dégâts supplémentaires !`);
    } else if (atk.effect === 'heal20' || atk.effect === 'heal30') {
      const h = atk.effect === 'heal20' ? 20 : 30;
      atkSlot.currentHp = Math.min(atkSlot.maxHp, atkSlot.currentHp + h);
    } else if (atk.effect === 'shield') {
      atkSlot.shield = 20;
    } else if (atk.effect === 'draw1') {
      drawCards(attackerSide, 1);
    } else if (atk.effect === 'bench10') {
      defenderSide.bench.forEach(b => b.currentHp = Math.max(0, b.currentHp - 10));
    } else if (atk.effect === 'paralyze' && Math.random() < 0.5) {
      defSlot.paralyzed = true;
      log(`⚡ ${defSlot.card.name} est étourdi pour son prochain tour !`);
    }

    checkKnockouts();
  }

  function checkKnockouts() {
    if (!d) return;

    for (const [victim, winner, playerWins] of [[d.opp, d.player, true], [d.player, d.opp, false]]) {
      const fallen = victim.bench.filter((slot) => slot.currentHp <= 0);
      victim.bench = victim.bench.filter((slot) => slot.currentHp > 0);
      for (const slot of fallen) {
        log(`💥 ${slot.card.name} est K.O. sur le Banc.`);
        if (winner.prizes.length > 0) winner.hand.push(winner.prizes.pop());
        if (winner.prizes.length === 0) return finishDuel(playerWins);
      }
    }

    if (d.opp.active && d.opp.active.currentHp <= 0) {
      log(`💥 ${d.opp.active.card.name} adverse est K.O. ! Vous prenez 1 Carte Récompense !`);
      if (d.player.prizes.length > 0) d.player.hand.push(d.player.prizes.pop());
      if (d.player.prizes.length === 0) return finishDuel(true);
      if (d.opp.bench.length > 0) {
        d.opp.active = d.opp.bench.shift();
        log(`${d.npc.name} envoie ${d.opp.active.card.name} en Actif.`);
      } else {
        return finishDuel(true);
      }
    }

    if (d.player.active && d.player.active.currentHp <= 0) {
      log(`💥 Votre ${d.player.active.card.name} est K.O. ! ${d.npc.name} prend 1 Récompense.`);
      if (d.opp.prizes.length > 0) d.opp.hand.push(d.opp.prizes.pop());
      if (d.opp.prizes.length === 0) return finishDuel(false);
      if (d.player.bench.length > 0) {
        d.player.active = d.player.bench.shift();
        log(`Vous envoyez ${d.player.active.card.name} en première ligne.`);
      } else {
        return finishDuel(false);
      }
    }
  }

  function playerAttack(atkIdx) {
    if (!d || !d.isPlayerTurn || d.acting || !d.player.active) return;
    const atk = d.player.active.card.attacks[atkIdx];
    if (!atk || d.player.active.energies.length < atk.cost) return;

    d.acting = true;
    executeAttack(d.player, d.opp, atk);
    if (d) {
      renderDuel();
      setTimeout(() => { if (d) endPlayerTurn(); }, 650);
    }
  }

  function endPlayerTurn() {
    if (!d || !d.isPlayerTurn) return;
    if (d.player.active) d.player.active.paralyzed = false;
    d.isPlayerTurn = false;
    renderDuel();
    setTimeout(runOpponentTurn, 650);
  }

  function runOpponentTurn() {
    if (!d) return;
    drawCards(d.opp, 1);

    while (d.opp.bench.length < 3) {
      const bIdx = d.opp.hand.findIndex(c => c.kind === 'Creature' && c.stage === 0);
      if (bIdx === -1) break;
      const slot = createCreatureSlot(d.opp.hand.splice(bIdx, 1)[0]);
      slot.summonedTurn = d.turn;
      d.opp.bench.push(slot);
      log(`${d.npc.name} place ${slot.card.name} sur son Banc.`);
    }

    const oppSlots = [d.opp.active, ...d.opp.bench].filter(Boolean);
    for (let i = d.opp.hand.length - 1; i >= 0; i--) {
      const c = d.opp.hand[i];
      if (c.kind === 'Creature' && c.stage > 0) {
        const target = oppSlots.find(s => s.card.name === c.evolvesFrom && s.summonedTurn < d.turn);
        if (target) {
          d.opp.hand.splice(i, 1);
          const old = target.card.name;
          target.card = c;
          target.maxHp = c.hp;
          target.currentHp = Math.min(c.hp, target.currentHp + 30);
          target.summonedTurn = d.turn;
          log(`✨ ${d.npc.name} fait évoluer ${old} en ${c.name} !`);
        }
      }
    }

    const enIdx = d.opp.hand.findIndex(c => c.kind === 'Energie');
    if (enIdx !== -1 && d.opp.active) {
      const [en] = d.opp.hand.splice(enIdx, 1);
      d.opp.active.energies.push(en.element);
      log(`${d.npc.name} attache ${en.name} à ${d.opp.active.card.name}.`);
    }

    const stIdx = d.opp.hand.findIndex(c => c.kind === 'Stratageme');
    if (stIdx !== -1) {
      const st = d.opp.hand[stIdx];
      if (st.subType === 'Piege' && !d.opp.trap) {
        d.opp.hand.splice(stIdx, 1);
        d.opp.trap = st;
        log(`⛨ ${d.npc.name} pose une carte Piège face verso !`);
      } else if (st.subType === 'Objet' && (st.effect === 'heal40' || st.effect === 'heal70') && d.opp.active && d.opp.active.currentHp <= d.opp.active.maxHp - 35) {
        d.opp.hand.splice(stIdx, 1);
        const h = st.effect === 'heal40' ? 40 : 70;
        d.opp.active.currentHp = Math.min(d.opp.active.maxHp, d.opp.active.currentHp + h);
        log(`🧪 ${d.npc.name} utilise ${st.name} (+${h} PV) !`);
      }
    }

    if (d.opp.active && !d.opp.active.paralyzed) {
      const usable = (d.opp.active.card.attacks || []).filter(a => d.opp.active.energies.length >= a.cost);
      if (usable.length > 0) {
        usable.sort((a, b) => b.dmg - a.dmg);
        executeAttack(d.opp, d.player, usable[0]);
      } else {
        log(`${d.npc.name} prépare ses énergies et termine son tour.`);
      }
    } else if (d.opp.active && d.opp.active.paralyzed) {
      log(`${d.opp.active.card.name} adverse est étourdi et ne peut pas attaquer !`);
      d.opp.active.paralyzed = false;
    }

    if (!d) return;
    d.turn++;
    d.isPlayerTurn = true;
    d.acting = false;
    d.energyAttachedThisTurn = false;
    drawCards(d.player, 1);
    renderDuel();
  }

  function finishDuel(playerWon) {
    const npc = d.npc;
    d = null;
    document.getElementById('duel-screen').classList.add('hidden');
    const st = Game.getState();
    AudioEngine.setBGM(MAPS[st.mapId].bgm || 'island');

    if (playerWon) {
      AudioEngine.SFX.victory();
      st.gold += npc.reward;
      st.wins++;
      st.defeatedNpcs[npc.id] = (st.defeatedNpcs[npc.id] || 0) + 1;

      // Sélection d'une carte récompensée issue du deck de l'adversaire (non-énergie de préférence)
      const oppDeckCards = DECK_PRESETS[npc.deckId].filter(id => CARD_MAP[id].kind !== 'Energie');
      const wonCardId = oppDeckCards[Math.floor(Math.random() * oppDeckCards.length)];
      Game.grantCards([wonCardId]);

      // Renouveler la vitrine du Négoce après chaque combat
      Shop.refreshSingles();

      let extraMsg = `🏆 Victoire contre ${npc.name} ! Vous gagnez +${npc.reward} Deniers et +${npc.xp || 40} XP.`;

      if (npc.grantsMedal && !st.medals[npc.grantsMedal]) {
        st.medals[npc.grantsMedal] = true;
        AudioEngine.SFX.medal();
        const mNames = { ignis: 'Ignis 🔥', natura: 'Natura 🌿', aqua: 'Aqua 💧' };
        extraMsg += ` Vous décrochez la Médaille ${mNames[npc.grantsMedal]} !`;
      }
      if (npc.isChampion && !st.champion) {
        st.champion = true;
        AudioEngine.SFX.medal();
        extraMsg = `👑 FÉLICITATIONS ! Vous êtes sacré Champion d’Insula Prima (+${npc.reward} Deniers) et obtenez le Laissez-Passer Maritime au Port Sud-Est !`;
      }
      if (npc.isEmperor && !st.emperorDefeated) {
        st.emperorDefeated = true;
        AudioEngine.SFX.medal();
        extraMsg = `🌟 LÉGENDE ABSOLUE ! Vous avez vaincu l’Empereur Draconis sur Insula Ultima (+${npc.reward} Deniers) !`;
      }

      Game.addXp(npc.xp || 40);
      Game.updateHUD();
      Game.saveProgress(false);

      UI.openDialogue(npc.name, 'Victoire en Duel', '🏆', extraMsg, [
        { label: 'Continuer l’aventure', primary: true, action: () => UI.closeDialogue() }
      ], wonCardId);
    } else {
      // Aucune perte de carte ni de deniers en cas de défaite !
      UI.openDialogue(npc.name, 'Fin du Duel', '🛡️',
        'Vous avez été vaincu cette fois-ci, mais vous conservez toutes vos cartes et vos Deniers ! Renforcez votre deck ou réessayez quand vous voulez.',
        [{ label: 'Continuer', primary: true, action: () => UI.closeDialogue() }]
      );
    }
  }

  function forfeit() {
    if (!d) return;
    finishDuel(false);
  }

  return { startDuel, playHandCard, playerAttack, retreatActive, endPlayerTurn, forfeit };
})();

/* --------------------------------------------------------------------------
   7. NÉGOCE / MAGASIN & MENU PRINCIPAL (DECK, BESTIAIRE, PROFIL, OPTIONS)
-------------------------------------------------------------------------- */
const Shop = (() => {
  let boosterCards = [];
  let revealed = [];

  function refreshSingles() {
    const st = Game.getState();
    const pool = CARD_CATALOG.filter(c => c.kind !== 'Energie');
    const picks = [];
    while (picks.length < 4) {
      const c = pool[Math.floor(Math.random() * pool.length)];
      if (!picks.includes(c.id)) picks.push(c.id);
    }
    st.shopSingles = picks;
  }

  function renderSingles() {
    const st = Game.getState();
    const row = document.getElementById('shop-singles-row');
    if (!row) return;
    row.innerHTML = st.shopSingles.map(id => {
      const c = CARD_MAP[id];
      const price = c.stars * 35;
      const owned = st.collection[id] || 0;
      const url = CardRenderer.getCardDataURL(id);
      return `
        <div class="rounded-xl p-2 bg-stone-950 border border-stone-700 flex flex-col items-center text-center">
          <img src="${url}" alt="${c.name}" class="w-24 h-auto rounded-lg">
          <div class="text-xs font-bold text-amber-200 mt-1 truncate w-full">${c.name}</div>
          <div class="text-[10px] text-stone-400">Possédées : ${owned} • ${'★'.repeat(c.stars)}</div>
          <button onclick="Shop.buySingle('${id}', ${price})" class="hd-btn-primary rounded-lg px-2.5 py-1 text-[11px] w-full mt-1.5">
            Acheter (${price} Deniers)
          </button>
        </div>
      `;
    }).join('');
  }

  function buySingle(cardId, price) {
    const st = Game.getState();
    if (st.gold < price) {
      UI.toast('Deniers insuffisants ! Remportez des duels ou marchez pour en gagner.');
      return;
    }
    st.gold -= price;
    st.collection[cardId] = (st.collection[cardId] || 0) + 1;
    AudioEngine.SFX.coin();
    Game.updateHUD();
    document.getElementById('shop-gold').textContent = st.gold;
    renderSingles();
    Game.saveProgress(false);
    UI.toast(`🃏 Carte « ${CARD_MAP[cardId].name} » ajoutée à votre collection !`);
  }

  function buyBooster(series, cost) {
    const st = Game.getState();
    if (st.gold < cost) {
      UI.toast('Deniers insuffisants ! Remportez des duels pour gagner des Deniers.');
      return;
    }
    st.gold -= cost;
    Game.updateHUD();
    document.getElementById('shop-gold').textContent = st.gold;
    AudioEngine.SFX.booster();

    let pool = CARD_CATALOG;
    if (series === 'genese') pool = CARD_CATALOG.filter(c => ['Ignis','Natura','Aqua'].includes(c.element));
    else if (series === 'tempete') pool = CARD_CATALOG.filter(c => ['Fulmen','Umbra'].includes(c.element) || c.kind === 'Stratageme');
    else if (series === 'reliques') pool = CARD_CATALOG.filter(c => c.stars >= 2);

    const commons = pool.filter(c => c.stars === 1);
    const rares = pool.filter(c => c.stars >= 2);
    const ultraRares = pool.filter(c => c.stars >= 3);

    boosterCards = [];
    for (let i = 0; i < 3; i++) {
      const src = commons.length ? commons : pool;
      boosterCards.push(src[Math.floor(Math.random() * src.length)]);
    }
    boosterCards.push(rares[Math.floor(Math.random() * rares.length)]);
    const lastPool = (series === 'reliques' || Math.random() < 0.45) && ultraRares.length ? ultraRares : rares;
    boosterCards.push(lastPool[Math.floor(Math.random() * lastPool.length)]);

    Game.grantCards(boosterCards.map((c) => c.id));
    revealed = boosterCards.map(() => false);
    renderBoosterCards();
    document.getElementById('booster-reveal-zone').classList.remove('hidden');
    Game.saveProgress(false);
  }

  function renderBoosterCards() {
    const row = document.getElementById('booster-cards-row');
    row.textContent = '';
    boosterCards.forEach((card, idx) => {
      const button = document.createElement('button');
      button.className = 'w-24 rounded-lg border border-amber-500/50 bg-stone-950 p-0.5';
      const url = CardRenderer.getCardDataURL(card.id, !revealed[idx]);
      button.innerHTML = `<img src="${url}" alt="" class="w-full h-auto rounded">`;
      button.setAttribute('aria-label', revealed[idx] ? card.name : 'Carte à révéler');
      button.addEventListener('click', () => revealCard(idx));
      row.appendChild(button);
    });
  }

  function revealCard(idx) {
    if (revealed[idx]) return;
    revealed[idx] = true;
    AudioEngine.SFX.draw();
    renderBoosterCards();
  }

  function revealAll() {
    revealed = revealed.map(() => true);
    AudioEngine.SFX.booster();
    renderBoosterCards();
  }

  // Keeps three copies of each card, or more when the active deck uses them.
  function recycleDuplicates() {
    const st = Game.getState();
    let sold = 0;
    Object.keys(st.collection).forEach((id) => {
      const keep = Math.max(3, st.deck.filter((x) => x === id).length);
      if (st.collection[id] > keep) {
        sold += st.collection[id] - keep;
        st.collection[id] = keep;
      }
    });
    if (!sold) { UI.toast('Aucun exemplaire excédentaire à revendre.'); return; }
    st.gold += sold * 15;
    AudioEngine.SFX.coin();
    Game.updateHUD();
    document.getElementById('shop-gold').textContent = st.gold;
    renderSingles();
    Game.saveProgress(false);
    UI.toast(`♻️ ${sold} carte(s) revendue(s) : +${sold * 15} Deniers.`);
  }

  return { refreshSingles, renderSingles, buySingle, buyBooster, revealCard, revealAll, recycleDuplicates };
})();
