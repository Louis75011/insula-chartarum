// Menus, dialogs, deck editor and boot. The source file stopped before this part.
const UI = (() => {
  const MODALS = ['dialogue-modal', 'sign-modal', 'shop-modal', 'main-menu-modal'];
  const ASPECTS = [
    { cls: '', label: '🖥️ Auto' },
    { cls: 'aspect-16-9', label: '🖥️ 16:9' },
    { cls: 'aspect-9-16', label: '📱 9:16' }
  ];
  let aspect_index = 0;
  let toast_timer = null;

  const by_id = (id) => document.getElementById(id);
  const show = (id) => by_id(id).classList.remove('hidden');
  const hide = (id) => by_id(id).classList.add('hidden');

  function isModalOpen() {
    return MODALS.some((id) => !by_id(id).classList.contains('hidden'));
  }

  // Held keys must not keep the character walking behind a window.
  function stop_walking() {
    Object.keys(Input.keys).forEach((key) => { Input.keys[key] = false; });
    Input.targetTile = null;
    hide('interact-prompt');
  }

  function toast(message) {
    const banner = by_id('toast-banner');
    banner.textContent = message;
    banner.classList.remove('hidden');
    clearTimeout(toast_timer);
    toast_timer = setTimeout(() => banner.classList.add('hidden'), 2800);
  }

  function openSign(sign) {
    stop_walking();
    by_id('sign-icon').textContent = sign.icon;
    by_id('sign-title').textContent = sign.title;
    by_id('sign-desc').textContent = sign.desc;
    by_id('sign-duelists').textContent = sign.duelists;
    show('sign-modal');
  }

  function openDialogue(name, role, avatar, text, options, won_card_id) {
    stop_walking();
    by_id('dlg-name').textContent = name;
    by_id('dlg-role').textContent = role;
    by_id('dlg-avatar').textContent = avatar;
    by_id('dlg-text').textContent = text;

    const card = won_card_id ? CARD_MAP[won_card_id] : null;
    by_id('dlg-won-card-box').classList.toggle('hidden', !card);
    if (card) {
      by_id('dlg-won-card-img').src = CardRenderer.getCardDataURL(card.id);
      by_id('dlg-won-card-name').textContent = card.name;
      by_id('dlg-won-card-info').textContent = card.lore || card.desc || '';
    }

    const box = by_id('dlg-options');
    box.textContent = '';
    options.forEach((option) => {
      const button = document.createElement('button');
      button.className = (option.primary ? 'hd-btn-primary' : 'hd-btn') + ' rounded-xl px-4 py-2 text-xs sm:text-sm';
      button.textContent = option.label;
      button.addEventListener('click', () => {
        AudioEngine.SFX.click();
        option.action();
      });
      box.appendChild(button);
    });
    show('dialogue-modal');
  }

  function openShop() {
    stop_walking();
    by_id('shop-gold').textContent = Game.getState().gold;
    hide('booster-reveal-zone');
    Shop.renderSingles();
    show('shop-modal');
  }

  function render_profile() {
    const state = Game.getState();
    const needed = state.level * 100;
    by_id('prof-level').textContent = state.level;
    by_id('prof-xp').textContent = state.xp;
    by_id('prof-xp-next').textContent = needed;
    by_id('prof-xp-bar').style.width = Math.round((state.xp / needed) * 100) + '%';
    by_id('prof-gold').textContent = state.gold;
    by_id('prof-steps').textContent = state.steps;
    by_id('prof-wins').textContent = state.wins;

    const quests = [
      ['🔥 Médaille Ignis', state.medals.ignis],
      ['🌿 Médaille Natura', state.medals.natura],
      ['💧 Médaille Aqua', state.medals.aqua],
      ['👑 Champion d’Insula Prima', state.champion],
      ['🌟 Empereur Draconis vaincu', state.emperorDefeated]
    ];
    by_id('prof-quests-list').innerHTML = quests.map(([label, done]) =>
      `<div class="rounded-lg p-3 border ${done ? 'border-emerald-500 bg-emerald-950 text-emerald-200' : 'border-stone-700 bg-stone-950 text-stone-400'}">
        ${done ? '✅' : '⬜'} ${label}
      </div>`
    ).join('');
  }

  function switchMenuTab(tab) {
    ['deck', 'album', 'profile', 'options'].forEach((name) => {
      const button = by_id('tab-btn-' + name);
      button.classList.toggle('hd-btn-primary', name === tab);
      button.classList.toggle('hd-btn', name !== tab);
    });
    by_id('menu-view-cards').classList.toggle('hidden', tab !== 'deck' && tab !== 'album');
    by_id('menu-view-profile').classList.toggle('hidden', tab !== 'profile');
    by_id('menu-view-options').classList.toggle('hidden', tab !== 'options');
    if (tab === 'deck' || tab === 'album') DeckEditor.open(tab);
    if (tab === 'profile') render_profile();
  }

  function openMainMenu(tab = 'deck') {
    stop_walking();
    by_id('menu-deck-count').textContent = Game.getState().deck.length;
    show('main-menu-modal');
    switchMenuTab(tab);
  }

  function closeDialogue() { hide('dialogue-modal'); }
  function closeSign() { hide('sign-modal'); }
  function closeShop() { hide('shop-modal'); Game.saveProgress(false); }
  function closeMainMenu() { hide('main-menu-modal'); }

  function closeAllModals() {
    MODALS.forEach(hide);
  }

  function cycleAspect() {
    const stage = by_id('game-stage');
    aspect_index = (aspect_index + 1) % ASPECTS.length;
    stage.classList.remove('aspect-16-9', 'aspect-9-16');
    if (ASPECTS[aspect_index].cls) stage.classList.add(ASPECTS[aspect_index].cls);
    by_id('btn-aspect').textContent = ASPECTS[aspect_index].label;
    // The stage size is animated: resize the canvas once it has settled.
    setTimeout(() => window.dispatchEvent(new Event('resize')), 300);
  }

  return {
    isModalOpen, toast, openSign, closeSign, openDialogue, closeDialogue, openShop, closeShop,
    openMainMenu, closeMainMenu, switchMenuTab, closeAllModals, cycleAspect
  };
})();

const DeckEditor = (() => {
  const DECK_SIZE = 30;
  const MAX_COPIES = 3;
  let filter = 'ALL';
  let tab = 'deck';

  const by_id = (id) => document.getElementById(id);
  const count_in = (list, id) => list.filter((x) => x === id).length;
  const is_basic = (id) => CARD_MAP[id].kind === 'Creature' && CARD_MAP[id].stage === 0;

  // Energies are only limited by the collection; other cards by three copies.
  function max_copies(id) {
    const owned = Game.getState().collection[id] || 0;
    return CARD_MAP[id].kind === 'Energie' ? owned : Math.min(owned, MAX_COPIES);
  }

  function matches(card) {
    if (filter === 'ALL') return true;
    if (filter === 'Energie' || filter === 'Stratageme') return card.kind === filter;
    return card.kind === 'Creature' && card.element === filter;
  }

  function preview(card) {
    CardRenderer.renderToCanvas(by_id('previewCardCanvas'), card);
    by_id('preview-card-desc').textContent = card.lore || card.desc || '';
  }

  function commit() {
    Game.saveProgress(false);
    render();
  }

  function add(id) {
    const deck = Game.getState().deck;
    if (deck.length >= DECK_SIZE) { UI.toast('Le deck est complet (30 cartes). Retirez-en une d’abord.'); return; }
    if (count_in(deck, id) >= max_copies(id)) { UI.toast('Plus d’exemplaire disponible pour ce deck.'); return; }
    deck.push(id);
    AudioEngine.SFX.draw();
    commit();
  }

  function remove(id) {
    const deck = Game.getState().deck;
    const index = deck.indexOf(id);
    if (index === -1) return;
    deck.splice(index, 1);
    AudioEngine.SFX.click();
    commit();
  }

  function render_collection() {
    const state = Game.getState();
    const grid = by_id('collection-grid');
    grid.textContent = '';
    CARD_CATALOG
      .filter((card) => matches(card) && (tab === 'album' || state.collection[card.id] > 0))
      .forEach((card) => {
        const owned = state.collection[card.id] || 0;
        const button = document.createElement('button');
        button.className = 'rounded-lg bg-stone-950 border border-stone-700 p-1 flex flex-col items-center';
        const info = tab === 'album'
          ? (owned ? `Possédées : ${owned}` : 'À découvrir')
          : `Deck ${count_in(state.deck, card.id)} / ${max_copies(card.id)}`;
        const url = CardRenderer.getCardDataURL(card.id, !owned);
        button.innerHTML = `<img src="${url}" alt="" class="w-full h-auto rounded"><span class="text-[11px] text-amber-200 mt-1">${info}</span>`;
        button.setAttribute('aria-label', owned ? `${card.name}, ${info}` : 'Carte à découvrir');
        const reveal = () => { if (owned) preview(card); };
        button.addEventListener('mouseenter', reveal);
        button.addEventListener('focus', reveal);
        button.addEventListener('click', () => { reveal(); if (tab === 'deck') add(card.id); });
        grid.appendChild(button);
      });

    if (!grid.children.length) {
      grid.innerHTML = '<p class="col-span-2 text-xs text-stone-400">Aucune carte ici. Le Professeur Mason remet le premier deck au laboratoire.</p>';
    }
  }

  function render_deck_list() {
    const deck = Game.getState().deck;
    const list = by_id('deck-items-list');
    list.textContent = '';
    CARD_CATALOG.filter((card) => deck.includes(card.id)).forEach((card) => {
      const row = document.createElement('button');
      row.className = 'w-full flex items-center justify-between rounded px-2 py-1 bg-stone-900 border border-stone-700';
      row.innerHTML = `<span>${ELEMENTS[card.element].icon} ${card.name}</span><span class="text-amber-300 font-bold">×${count_in(deck, card.id)} ✕</span>`;
      row.addEventListener('click', () => { if (tab === 'deck') remove(card.id); else preview(card); });
      list.appendChild(row);
    });
  }

  function render() {
    const deck = Game.getState().deck;
    const energies = deck.filter((id) => CARD_MAP[id].kind === 'Energie').length;
    const creatures = deck.filter((id) => CARD_MAP[id].kind === 'Creature').length;
    by_id('menu-deck-count').textContent = deck.length;
    by_id('deck-ratio-badge').textContent =
      `${creatures} créatures · ${energies} énergies · ${deck.length - creatures - energies} stratagèmes` +
      (deck.some(is_basic) ? '' : ' · il manque une créature de Base');
    by_id('btn-auto-deck').classList.toggle('hidden', tab !== 'deck');
    document.querySelectorAll('.filter-btn').forEach((button) => {
      button.classList.toggle('hd-btn-primary', button.dataset.filter === filter);
      button.classList.toggle('hd-btn', button.dataset.filter !== filter);
    });
    render_collection();
    render_deck_list();
  }

  function open(next_tab) {
    tab = next_tab;
    render();
  }

  function setFilter(next_filter) {
    filter = next_filter;
    render();
  }

  // Builds a 30-card deck around the best represented element of the collection.
  function autoBalance() {
    const state = Game.getState();
    const owned = CARD_CATALOG.filter((card) => state.collection[card.id] > 0);
    if (!owned.length) { UI.toast('Aucune carte dans la collection pour l’instant.'); return; }

    const weight = {};
    owned.filter((card) => card.kind === 'Creature').forEach((card) => {
      weight[card.element] = (weight[card.element] || 0) + max_copies(card.id) * card.stars;
    });
    const main = Object.keys(weight).sort((a, b) => weight[b] - weight[a])[0];
    const main_first = (a, b) => (b.element === main) - (a.element === main) || b.stars - a.stars;

    const deck = [];
    const take = (card, wanted) => {
      let copies = Math.min(wanted, max_copies(card.id) - count_in(deck, card.id));
      while (copies-- > 0 && deck.length < DECK_SIZE) deck.push(card.id);
    };
    const creatures = () => deck.filter((id) => CARD_MAP[id].kind === 'Creature').length;

    // Evolution lines first, so that evolved cards always have their basic form.
    owned.filter((card) => card.kind === 'Creature' && card.stage === 0).sort(main_first).forEach((basic) => {
      if (creatures() >= 13) return;
      take(basic, 3);
      const first = owned.find((card) => card.evolvesFrom === basic.name);
      if (!first) return;
      take(first, 2);
      const second = owned.find((card) => card.evolvesFrom === first.name);
      if (second) take(second, 1);
    });
    owned.filter((card) => card.kind === 'Stratageme').sort(main_first).forEach((card) => {
      if (deck.filter((id) => CARD_MAP[id].kind === 'Stratageme').length < 6) take(card, 2);
    });
    owned.filter((card) => card.kind === 'Energie').sort(main_first).forEach((card) => {
      const energies = deck.filter((id) => CARD_MAP[id].kind === 'Energie').length;
      take(card, Math.max(0, 12 - energies));
    });
    ['Energie', 'Creature', 'Stratageme'].forEach((kind) => {
      owned.filter((card) => card.kind === kind).sort(main_first).forEach((card) => take(card, DECK_SIZE));
    });

    state.deck = deck;
    AudioEngine.SFX.booster();
    UI.toast(deck.length === DECK_SIZE ? '⚖️ Deck équilibré (30 cartes).' : `⚖️ ${deck.length} cartes réunies : il en faut 30 pour défier un duelliste.`);
    commit();
  }

  return { open, setFilter, autoBalance };
})();

Game.initCanvas();
