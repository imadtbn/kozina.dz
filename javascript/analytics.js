(function () {
  'use strict';
  window.dataLayer = window.dataLayer || [];
  function track(name, parameters) {
    if (!name) return;
    window.dataLayer.push(Object.assign({ event: 'kozina_' + name }, parameters || {}));
  }
  window.KozinaAnalytics = { track: track };
  document.addEventListener('change', function (event) {
    const target = event.target;
    if (target && target.id === 'search-input') {
      track('search', { query_length: String(target.value || '').trim().length });
    }
  });
  document.addEventListener('click', function (event) {
    const share = event.target.closest('[data-share]');
    if (share) track('share', { share_method: share.dataset.share || 'unknown' });
    const seasonal = event.target.closest('[data-seasonal-link]');
    if (seasonal) track('seasonal_discovery', { season_group: seasonal.dataset.seasonalLink || 'all' });
  });
})();
