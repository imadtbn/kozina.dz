(function () {
  'use strict';
  const KEY = 'kozina-favorites-v1';
  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(value) ? [...new Set(value.filter(x => typeof x === 'string' && x))] : [];
    } catch (_) { return []; }
  }
  function write(slugs) {
    try {
      localStorage.setItem(KEY, JSON.stringify([...new Set(slugs)]));
      window.dispatchEvent(new CustomEvent('kozina:favorites-change', { detail: { slugs: read() } }));
      return true;
    } catch (_) { return false; }
  }
  function has(slug) { return !!slug && read().includes(slug); }
  function toggle(slug) {
    if (!slug) return false;
    const list = read();
    const next = list.includes(slug) ? list.filter(item => item !== slug) : list.concat(slug);
    return write(next);
  }
  function sync(root) {
    (root || document).querySelectorAll('[data-favorite]').forEach(button => {
      const slug = button.dataset.recipeSlug;
      const saved = has(slug);
      button.textContent = saved ? '♥' : '♡';
      button.setAttribute('aria-pressed', String(saved));
      button.setAttribute('aria-label', (saved ? 'إزالة ' : 'أضف ') + (button.dataset.recipeTitle || 'الوصفة') + ' ' + (saved ? 'من' : 'إلى') + ' المفضلة');
      button.classList.toggle('is-favorite', saved);
    });
  }
  document.addEventListener('click', function (event) {
    const button = event.target.closest('[data-favorite]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    if (!toggle(button.dataset.recipeSlug)) {
      button.setAttribute('aria-label', 'تعذر حفظ المفضلة في هذا المتصفح');
      return;
    }
    sync();
    window.KozinaAnalytics?.track('favorite_change', { action: has(button.dataset.recipeSlug) ? 'add' : 'remove', recipe_slug: button.dataset.recipeSlug || '' });
  });
  document.addEventListener('DOMContentLoaded', () => sync());
  window.addEventListener('storage', event => { if (event.key === KEY) sync(); });
  window.addEventListener('kozina:favorites-change', () => sync());
  window.KozinaFavorites = { getAll: read, has, toggle, sync, key: KEY };
})();
