/*
 * محمّل الوسوم المركزي لموقع كوزينة DZ.
 * GA4 يعمل عبر Google Tag داخل GTM ولا يتم تحميل gtag.js مباشرة هنا.
 */
(function () {
    'use strict';

    var CONFIG = {
        gtmId: 'GTM-T3CDQHBM',
        // معرّف GA4 للتوثيق فقط؛ تشغيل Google Analytics يتم عبر Google tag داخل GTM.
        ga4Id: 'G-PJ31N78DQC',
        adsenseClient: 'ca-pub-5656416032906373',
        // لم يتم العثور على معرّف Microsoft Clarity. ضع هنا المعرف الصحيح مكان xxxxxxxx.
        clarityId: 'xxxxxxxx',
    };

    var SOURCE_MARKER = 'data-kozina-tag';
    var ADSENSE_SRC = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
    var GTM_SRC = 'https://www.googletagmanager.com/gtm.js';
    var CLARITY_SRC_PREFIX = 'https://www.clarity.ms/tag/';

    function isConfigured(value) {
        return Boolean(value && value !== 'xxxxxxxx');
    }

    function hasScript(predicate) {
        return Array.prototype.some.call(document.scripts, function (script) {
            return predicate(script.src || '', script);
        });
    }

    function loadScript(src, name, attributes) {
        if (hasScript(function (currentSrc, script) {
            return currentSrc.indexOf(src) === 0 || script.getAttribute(SOURCE_MARKER) === name;
        })) {
            return Promise.resolve();
        }

        return new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            script.async = true;
            script.src = src;
            script.setAttribute(SOURCE_MARKER, name);
            Object.keys(attributes || {}).forEach(function (key) {
                script.setAttribute(key, attributes[key]);
            });
            script.addEventListener('load', resolve, { once: true });
            script.addEventListener('error', reject, { once: true });
            document.head.appendChild(script);
        });
    }

    function loadGtm() {
        if (!isConfigured(CONFIG.gtmId) || hasScript(function (src) {
            return src.indexOf(GTM_SRC) === 0;
        })) {
            return;
        }

        window.dataLayer = window.dataLayer || [];
        var alreadyBootstrapped = window.dataLayer.some(function (item) {
            return item && item.event === 'gtm.js';
        });
        if (!alreadyBootstrapped) {
            window.dataLayer.push({
                'gtm.start': new Date().getTime(),
                event: 'gtm.js',
            });
        }

        loadScript(GTM_SRC + '?id=' + encodeURIComponent(CONFIG.gtmId), 'gtm')
            .catch(function () {
                // فشل مصدر خارجي لا يجب أن يوقف بقية واجهة الموقع.
            });
    }

    function loadClarity() {
        if (!isConfigured(CONFIG.clarityId) || window.clarity || hasScript(function (src) {
            return src.indexOf(CLARITY_SRC_PREFIX) === 0;
        })) {
            return;
        }

        window.clarity = window.clarity || function () {
            (window.clarity.q = window.clarity.q || []).push(arguments);
        };
        loadScript(CLARITY_SRC_PREFIX + encodeURIComponent(CONFIG.clarityId), 'clarity')
            .catch(function () {
                // معرّف Clarity الافتراضي xxxxxxxx يتجاوز التحميل حتى تتم تهيئته.
            });
    }

    function requestIdle(callback) {
        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(callback, { timeout: 2000 });
        } else {
            window.setTimeout(callback, 1);
        }
    }

    function ensureAdsenseAccountMeta() {
        if (!isConfigured(CONFIG.adsenseClient) || document.querySelector('meta[name="google-adsense-account"]')) {
            return;
        }
        var meta = document.createElement('meta');
        meta.name = 'google-adsense-account';
        meta.content = CONFIG.adsenseClient;
        document.head.appendChild(meta);
    }

    function loadAdsenseLibrary() {
        ensureAdsenseAccountMeta();
        if (!isConfigured(CONFIG.adsenseClient)) {
            return Promise.reject(new Error('AdSense client is not configured'));
        }
        return loadScript(
            ADSENSE_SRC + '?client=' + encodeURIComponent(CONFIG.adsenseClient),
            'adsense',
            { crossorigin: 'anonymous' }
        );
    }

    function queueAd(ad) {
        if (!ad || ad.dataset.kozinaAdQueued === 'true' || ad.hasAttribute('data-adsbygoogle-status')) {
            return;
        }

        ad.dataset.kozinaAdQueued = 'true';
        loadAdsenseLibrary()
            .then(function () {
                (window.adsbygoogle = window.adsbygoogle || []).push({});
            })
            .catch(function () {
                delete ad.dataset.kozinaAdQueued;
            });
    }

    function setupAds() {
        var ads = Array.prototype.slice.call(document.querySelectorAll('ins.adsbygoogle'));
        if (!ads.length) return;

        if (!('IntersectionObserver' in window)) {
            ads.forEach(queueAd);
            return;
        }

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                queueAd(entry.target);
                observer.unobserve(entry.target);
            });
        }, {
            rootMargin: '700px 0px',
            threshold: 0.01,
        });

        ads.forEach(function (ad) {
            observer.observe(ad);
        });
    }

    function boot() {
        if (document.documentElement.dataset.kozinaTagsBooted === 'true') return;
        document.documentElement.dataset.kozinaTagsBooted = 'true';

        loadGtm();
        requestIdle(loadClarity);

        var scheduleAds = function () {
            requestIdle(setupAds);
        };
        if (document.readyState === 'complete') {
            scheduleAds();
        } else {
            window.addEventListener('load', scheduleAds, { once: true });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
        boot();
    }
}());
