document.addEventListener('DOMContentLoaded', async function () {
  'use strict';
  const ui = window.KozinaRecipeUI;
  const root = document.querySelector('[data-collection-kind]');
  if (!ui || !root) return;
  const kind = root.dataset.collectionKind;
  const grid = root.querySelector('.cards-grid');
  const empty = root.querySelector('[data-empty-state]');
  const filterHost = root.querySelector('[data-seasonal-filters]');
  let selectedSeason = 'all';
  const modal = document.getElementById('recipeModal');
  const close = modal?.querySelector('.close-modal');
  function getSeasonTags(recipe) {
    const source = (recipe.season || '') + ' ' + (recipe.occasion || '');
    return [['رمضان', /رمضان/], ['الأعياد والمناسبات', /عيد|المناسبات|الولائم/], ['الشتاء', /الشتاء/], ['الخريف', /الخريف/], ['طوال العام', /طوال العام/]].filter(([, pattern]) => pattern.test(source)).map(([label]) => label);
  }
  const sources = ['algerien','salads','diet','traditional-desserts','modern-desserts'];
  try {
    const rows = await Promise.all(sources.map(async name => {
      const response = await fetch('../data/' + name + '.json');
      if (!response.ok) throw new Error('تعذر تحميل ' + name);
      return response.json();
    }));
    const all = rows.flat();
    function open(recipe) {
      ui.renderModal(recipe, modal);
      if (modal) { modal.hidden = false; modal.style.display = 'block'; document.body.classList.add('modal-open'); close?.focus(); }
    }
    function render() {
      const saved = window.KozinaFavorites?.getAll() || [];
      const recipes = kind === 'favorites'
        ? all.filter(recipe => saved.includes(recipe.slug))
        : all.filter(recipe => (recipe.season || recipe.occasion) && (selectedSeason === 'all' || getSeasonTags(recipe).includes(selectedSeason)));
      grid.replaceChildren();
      recipes.forEach(recipe => grid.appendChild(ui.createCard(recipe, { onOpen: () => open(recipe) })));
      if (empty) empty.hidden = recipes.length > 0;
      if (kind === 'favorites') {
        const count = root.querySelector('[data-favorite-count]');
        if (count) count.textContent = String(recipes.length);
      }
    }
    if (kind === 'seasonal' && filterHost) {
      const labels = ['رمضان','الأعياد والمناسبات','الشتاء','الخريف','طوال العام'];
      const available = labels.filter(label => all.some(recipe => getSeasonTags(recipe).includes(label)));
      [['all','كل المواسم'], ...available.map(label => [label,label])].forEach(([value,label]) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'season-filter' + (value === 'all' ? ' is-active' : '');
        button.dataset.seasonFilter = value; button.textContent = label;
        button.setAttribute('aria-pressed', String(value === 'all'));
        button.addEventListener('click', () => { selectedSeason = value; filterHost.querySelectorAll('button').forEach(item => { const active = item === button; item.classList.toggle('is-active', active); item.setAttribute('aria-pressed', String(active)); }); render(); window.KozinaAnalytics?.track('season_filter', { season_group: value }); });
        filterHost.appendChild(button);
      });
    }
    render();
    window.addEventListener('kozina:favorites-change', render);
    close?.addEventListener('click', () => { modal.hidden = true; modal.style.display = 'none'; document.body.classList.remove('modal-open'); });
    modal?.addEventListener('click', event => {
      if (event.target === modal) { modal.hidden = true; modal.style.display = 'none'; document.body.classList.remove('modal-open'); }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && modal && !modal.hidden) { modal.hidden = true; modal.style.display = 'none'; document.body.classList.remove('modal-open'); }
    });
  } catch (error) {
    console.error('تعذر تحميل مجموعة الوصفات:', error);
    if (empty) { empty.hidden = false; empty.textContent = 'تعذر تحميل الوصفات حالياً. حاول تحديث الصفحة.'; }
  }
});
