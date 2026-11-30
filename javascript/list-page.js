document.addEventListener('DOMContentLoaded', async function () {
  'use strict';
  const ui = window.KozinaRecipeUI;
  const grid = document.querySelector('.cards-grid');
  if (!grid || !ui) return;

  const fileName = window.location.pathname.split('/').pop().replace('.html', '');
  const dataFiles = {
    algerien: '../data/algerien.json',
    salads: '../data/salads.json',
    diet: '../data/diet.json',
    'traditional-desserts': '../data/traditional-desserts.json',
    'modern-desserts': '../data/modern-desserts.json',
  };
  const dataFile = dataFiles[fileName];
  if (!dataFile) return;

  const loadMoreButton = document.getElementById('loadMoreBtn');
  const searchInput = document.getElementById('search-input');
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const modal = document.getElementById('recipeModal');

  const filterBar = document.querySelector('.filter-buttons');
  if (filterBar) {
    const makeSelect = (labelText, options, onChange) => {
      const label = document.createElement('label');
      label.className = 'recipe-filter-select';
      label.appendChild(document.createTextNode(labelText + ' '));
      const select = document.createElement('select');
      options.forEach(([value, text]) => {
        const option = document.createElement('option'); option.value = value; option.textContent = text; select.appendChild(option);
      });
      select.addEventListener('change', onChange);
      label.appendChild(select); filterBar.appendChild(label);
    };
    makeSelect('الصعوبة:', [['all','كل المستويات'],['easy','سهلة'],['medium','متوسطة'],['hard','صعبة']], (e) => { activeDifficulty = e.target.value; visibleCount = 4; render(); });
    makeSelect('المدة:', [['all','كل المدد'],['30','حتى 30 دقيقة'],['60','30 إلى 60 دقيقة'],['long','أكثر من ساعة']], (e) => { activeTime = e.target.value; visibleCount = 4; render(); });
    makeSelect('الترتيب:', [['newest','الأحدث'],['shortest','الأقصر وقتاً']], (e) => { sortMode = e.target.value; render(); });
  }

  const closeButton = modal?.querySelector('.close-modal');
  let recipes = [];
  let visibleCount = 4;
  let activeFilter = 'all';
  let activeDifficulty = 'all';
  let activeTime = 'all';
  let sortMode = 'newest';

  function filteredRecipes() {
    const query = ui.normalizeText(searchInput?.value || '');
    return recipes.filter(function (recipe) {
      const matchesFilter = activeFilter === 'all' || recipe.category === activeFilter;
      const matchesSearch = !query || ui.normalizeText(ui.recipeText(recipe)).includes(query);
      const matchesDifficulty = activeDifficulty === 'all' || recipe.difficulty === activeDifficulty;
      const totalTime = Number(recipe.prepTimeMinutes || 0) + Number(recipe.cookTimeMinutes || 0);
      const matchesTime = activeTime === 'all' || (activeTime === '30' && totalTime > 0 && totalTime <= 30) || (activeTime === '60' && totalTime > 30 && totalTime <= 60) || (activeTime === 'long' && totalTime > 60);
      return matchesFilter && matchesSearch && matchesDifficulty && matchesTime;
    });
  }

  function render() {
    const filtered = filteredRecipes().sort((a, b) => sortMode === 'shortest'
      ? ((Number(a.prepTimeMinutes || 0) + Number(a.cookTimeMinutes || 0)) || Infinity) - ((Number(b.prepTimeMinutes || 0) + Number(b.cookTimeMinutes || 0)) || Infinity)
      : new Date(b.date || 0) - new Date(a.date || 0));
    const visible = filtered.slice(0, visibleCount);
    grid.replaceChildren();
    visible.forEach((recipe) => grid.appendChild(ui.createCard(recipe, { onOpen: openModal })));
    if (loadMoreButton) {
      loadMoreButton.hidden = visible.length >= filtered.length;
    }
    const empty = document.getElementById('empty-state');
    if (empty) empty.hidden = filtered.length !== 0;
  }

  function openModal(recipe) {
    if (!modal) return;
    ui.renderModal(recipe, modal);
    modal.hidden = false;
    modal.style.display = 'block';
    document.body.classList.add('modal-open');
    closeButton?.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    modal.style.display = 'none';
    document.body.classList.remove('modal-open');
  }

  try {
    const response = await fetch(dataFile);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    recipes = await response.json();
    recipes.sort((a, b) => new Date(b.date) - new Date(a.date));
    render();
  } catch (error) {
    console.error('تعذر تحميل الوصفات:', error);
    grid.replaceChildren();
    const errorState = document.getElementById('error-state');
    if (errorState) errorState.hidden = false;
  }

  searchInput?.addEventListener('input', function () {
    visibleCount = 4;
    render();
  });

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      filterButtons.forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      activeFilter = button.dataset.filter || 'all';
      visibleCount = 4;
      render();
    });
  });

  loadMoreButton?.addEventListener('click', function () {
    visibleCount += 4;
    render();
  });

  closeButton?.addEventListener('click', closeModal);
  modal?.addEventListener('click', function (event) {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && modal && !modal.hidden) closeModal();
  });
});
