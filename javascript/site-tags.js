/* Central tag loader: GA4 is configured through GTM only. */
(function () {
  'use strict';
  var CONFIG={gtmId:'GTM-THCFQL4M',ga4Id:'G-PJ31N78DQC',adsenseClient:'ca-pub-5656416032906373',clarityId:'xxxxxxxx'};
  var GTM='https://www.googletagmanager.com/gtm.js';
  var ADS='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
  var promises=Object.create(null);
  function configured(v){return !!v&&v!=='xxxxxxxx';}
  function load(name,src,attrs){
    if(promises[name])return promises[name];
    var found=Array.prototype.find.call(document.scripts,function(s){return s.dataset.kozinaTag===name||s.src.indexOf(src)===0;});
    if(found&&found.dataset.kozinaLoaded==='true')return promises[name]=Promise.resolve();
    promises[name]=new Promise(function(resolve,reject){
      var s=found||document.createElement('script'),done=false;
      var timer=setTimeout(function(){finish(new Error(name+' timeout'));},15000);
      function finish(err){if(done)return;done=true;clearTimeout(timer);if(!err)s.dataset.kozinaLoaded='true';err?reject(err):resolve();}
      s.addEventListener('load',function(){finish();},{once:true});
      s.addEventListener('error',function(){finish(new Error(name+' failed'));},{once:true});
      if(!found){s.async=true;s.src=src;s.dataset.kozinaTag=name;Object.keys(attrs||{}).forEach(function(k){s.setAttribute(k,attrs[k]);});document.head.appendChild(s);}
      else if(name==='adsense'&&window.adsbygoogle)finish();
    }).catch(function(e){delete promises[name];throw e;});
    return promises[name];
  }
  function loadGtm(){
    if(!configured(CONFIG.gtmId))return;
    window.dataLayer=window.dataLayer||[];
    if(!window.dataLayer.some(function(x){return x&&x.event==='gtm.js';}))window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    load('gtm',GTM+'?id='+encodeURIComponent(CONFIG.gtmId),{}).catch(function(){});
  }
  function idle(fn){if('requestIdleCallback'in window)requestIdleCallback(fn,{timeout:2000});else setTimeout(fn,50);}
  function width(el){if(!el.isConnected||!el.getClientRects().length)return 0;var s=getComputedStyle(el);return s.display==='none'||s.visibility==='hidden'?0:Math.floor(el.getBoundingClientRect().width);}
  function stableWidth(el){
    return new Promise(function(resolve,reject){var tries=0,last=-1,stable=0;
      function frame(){tries++;var w=width(el);stable=w>0&&w===last?stable+1:0;last=w;
        if(w>0&&stable>=2)return resolve(w);
        if(tries>=120)return reject(new Error('Ad width unavailable or unstable'));
        requestAnimationFrame(frame);}
      requestAnimationFrame(frame);
    });
  }
  function state(ins,value){var box=ins.closest('.ad-slot');if(!box)return;box.classList.remove('is-loading','is-ready','is-empty');if(value)box.classList.add(value);}
  function observeResult(ins){
    var done=false,observer=new MutationObserver(check);
    function check(){if(done)return;var status=ins.getAttribute('data-ad-status');
      if(status==='filled'||ins.querySelector('iframe')){done=true;state(ins,'is-ready');observer.disconnect();}
      else if(status==='unfilled'){done=true;state(ins,'is-empty');observer.disconnect();}}
    observer.observe(ins,{attributes:true,childList:true,subtree:true});check();
    setTimeout(function(){if(!done){state(ins,'is-ready');observer.disconnect();}},15000);
  }
  function requestAd(ins){
    if(ins.dataset.kozinaAdQueued==='true'||ins.hasAttribute('data-adsbygoogle-status'))return;
    ins.dataset.kozinaAdQueued='true';
    stableWidth(ins).then(function(){state(ins,'is-loading');return load('adsense',ADS+'?client='+encodeURIComponent(CONFIG.adsenseClient),{crossorigin:'anonymous'});})
      .then(function(){observeResult(ins);(window.adsbygoogle=window.adsbygoogle||[]).push({});})
      .catch(function(){delete ins.dataset.kozinaAdQueued;state(ins,'is-empty');});
  }
  function setupAds(){
    var list=Array.prototype.slice.call(document.querySelectorAll('ins.adsbygoogle'));if(!list.length)return;
    if(!('IntersectionObserver'in window)){list.forEach(requestAd);return;}
    var io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){requestAd(e.target);io.unobserve(e.target);}});},{rootMargin:'700px 0px',threshold:0.01});
    list.forEach(function(el){io.observe(el);});
  }
  function boot(){
    if(document.documentElement.dataset.kozinaTagsBooted==='true')return;
    document.documentElement.dataset.kozinaTagsBooted='true';loadGtm();
    idle(function(){if(configured(CONFIG.clarityId)&&!window.clarity){window.clarity=function(){(window.clarity.q=window.clarity.q||[]).push(arguments);};load('clarity','https://www.clarity.ms/tag/'+encodeURIComponent(CONFIG.clarityId),{}).catch(function(){});}});
    if(document.readyState==='complete')idle(setupAds);else window.addEventListener('load',function(){idle(setupAds);},{once:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
}());
