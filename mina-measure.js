/* MINA Official • 2026-12-28. One explicitly opted-in stream, no automatic page views. */
(() => {
  'use strict';
  const host = 'https://djnaoyaman.github.io';
  const measurement = 'G-H8FLV1B8H1';
  const container = 'GTM-5C8NB8QH';
  const site = 'sakanamushi', category = 'nature', group = 'encyclopedia';
  // Fixed public paths only. Keep this list in sync with the published edition.
  const pages = new Set(["/sakanamushi/"]);
  const normalize = () => location.pathname.replace(/\/index\.html$/, '/');
  const path = normalize();
  if (location.origin !== host || !pages.has(path) || window.top !== window.self || window.__minaOfficial) return;
  const panel = document.querySelector('[data-mina-consent]');
  if (!panel || window.gtag || window.google_tag_manager ||
      document.querySelector('script[src*="googletagmanager.com/"]')) return;
  window.__minaOfficial = true;
  const consent = 'mina:consent:' + site + ':v1';
  // Never adopt an earlier or another tab's affirmative permission on a shared device.
  let approvedHere = false;
  const disable = 'ga-disable-' + measurement;
  const internal = ['mina:production','mina:opt-out','mina_internal','mina_analytics_disabled',
                    'mina.kpp.internal','kpp_internal','mina.kikizake.internal','buncho.analytics.qa'];
  const item = path.slice(path.lastIndexOf('/') + 1).replace(/\.html$/, '') || 'index';
  const page = Object.freeze({
    site_id: site, site_category: category, content_group: group, content_id: item,
    page_location: host + path, page_title: '花鳥風月、そして魚と虫' + ' | ' + item, page_referrer: ''
  });
  let started = false, stopped = false, failed = false;
  const on = value => value === '1' || value === 'true';
  function choice() {
    try {
      const query = new URLSearchParams(location.search);
      if (query.get('mina_no_track') === '1' || query.get('mina_internal') === '1') {
        localStorage.setItem('mina:production','1');
        return 'blocked';
      }
      if (location.origin !== host || normalize() !== path || navigator.webdriver ||
          navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1' ||
          window.minaOptOut || window.__MINA_INTERNAL__ || window['ga-disable-G-K6SPCN20DE'] ||
          (window[disable] && !stopped) ||
          Object.keys(window).some(k => k.startsWith('ga-disable-') && k !== disable && window[k]) ||
          internal.some(k => on(localStorage.getItem(k)) || on(sessionStorage.getItem(k))) ||
          localStorage.getItem('analytics_consent') === 'denied' ||
          /(?:^|;\s*)(?:(?:mina_internal|mina_analytics_disabled|kpp_internal|mina:production|mina:opt-out)=(?:1|true)|analytics_consent=denied)(?:;|$)/.test(document.cookie) ||
          [...query.keys()].some(k => /^(?:(?:qa|debug|preview|test|analytics|release|mina_preview|mina_internal|mina_no_track)(?:$|[_-])|gtm_)/i.test(k)) ||
          query.get('via') === 'test' || /^#(?:preview|debug|qa|test|gtm_)/i.test(location.hash)) return 'blocked';
      return approvedHere && localStorage.getItem(consent) === 'granted' ? 'granted' : 'denied';
    } catch { return 'blocked'; }
  }
  function stop() {
    if (started) {
      window[disable] = true;
      stopped = true;
    }
  }
  // Explicit lists prevent raw search terms, names and arbitrary URLs entering events.
  function params(name, p) {
    if (name === 'share' && ['native','copy_link'].includes(p.method)) {
      return {method:p.method,content_group:'encyclopedia'};
    }
    
    if (name === 'encyclopedia_open') return {content_group:'encyclopedia'};
    if (name === 'quiz_start' || name === 'quiz_complete') return {content_group:'quiz'};
    return null;
  }
  function tag() { window.dataLayer.push(arguments); }
  function publish(name, fields) {
    if (stopped || failed || document.prerendering || choice() !== 'granted') {
      if (started && choice() !== 'granted') stop();
      return false;
    }
    tag('event', name, {...page, ...fields, send_to:measurement});
    return true;
  }
  window.minaTrack = (name, p = {}) => {
    try {
      if (!started || name === 'page_view') return false;
      const safe = params(name, p);
      return safe !== null && publish(name, safe);
    } catch { return false; }
  };
  function start() {
    if (started || stopped || failed || document.prerendering || choice() !== 'granted') return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    tag('consent','default',{analytics_storage:'granted', ad_storage:'denied',
      ad_user_data:'denied', ad_personalization:'denied', personalization_storage:'denied'});
    tag('set',{...page, send_page_view:false, allow_google_signals:false,
      allow_ad_personalization_signals:false, ads_data_redaction:true, url_passthrough:false});
    window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    const tagScript = document.createElement('script');
    tagScript.async = true;
    tagScript.referrerPolicy = 'no-referrer';
    tagScript.src = 'https://www.googletagmanager.com/gtm.js?id=' + container;
    tagScript.onerror = () => { failed = true; stop(); refresh(); };
    document.head.appendChild(tagScript);
    if (publish('page_view', {})) window.dispatchEvent(new Event('mina:ready'));
  }
  function button(label) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mina-choice';
    b.textContent = label;
    return b;
  }
  const title = '保護者・成人の方へ　アクセス解析';
  const toggle = button(title);
  const details = document.createElement('span');
  details.className = 'mina-details';
  details.hidden = true;
  details.id = 'mina-analytics-details';
  toggle.setAttribute('aria-controls',details.id);
  toggle.setAttribute('aria-expanded','false');
  const adult = document.createElement('input');
  adult.type = 'checkbox';
  adult.autocomplete = 'off';
  const confirmation = document.createElement('label');
  confirmation.append(adult, ' 私は保護者または成人の利用者です。');
  const yes = button('今回だけ許可する'), no = button('許可しない');
  const message = document.createElement('span');
  message.setAttribute('role', 'status');
  details.append(' お子さんは保護者の方と一緒にご確認ください。許可した場合だけ、Cookieを使うGoogle アナリティクスで、図鑑の閲覧、クイズの開始と終了、共有操作を集計します。解答・成績・入力内容は送りません。広告には利用しません。許可しなくてもすべて遊べます。許可はこのページを開いている間だけ有効で、ここからいつでも取り消せます。 ',confirmation,yes,' ',no,' ',message);
  panel.append(toggle,details);
  function refresh() {
    const state = choice();
    if (state !== 'granted') {
      approvedHere = false;
      stop();
    } else try { start(); } catch { failed = true; stop(); }
    adult.disabled = state !== 'denied' || stopped;
    if (adult.disabled) adult.checked = false;
    yes.disabled = adult.disabled || !adult.checked;
    const enabled = state === 'granted' && !failed && !stopped;
    toggle.setAttribute('aria-pressed',String(enabled));
    toggle.textContent = title + '　' + (failed ? '読込失敗' : enabled ? 'オン' : 'オフ');
    message.textContent = state === 'blocked' ? ' この環境では計測しません。' :
      stopped ? ' 再度許可するにはページを読み直してください。' : '';
    no.textContent = enabled ? '許可を取り消す' : '許可しない';
  }
  toggle.addEventListener('click', () => {
    details.hidden = !details.hidden;
    adult.checked = false;
    toggle.setAttribute('aria-expanded',String(!details.hidden));
    refresh();
  });
  adult.addEventListener('change', refresh);
  function choose(value) {
    const grant = value === 'granted';
    if (grant && (details.hidden || !adult.checked || adult.disabled || stopped ||
                  choice() !== 'denied' || document.body.dataset.view !== 'title')) return;
    try {
      localStorage.setItem(consent,value);
      approvedHere = grant;
    } catch { approvedHere = false; stop(); }
    adult.checked = false;
    details.hidden = true;
    toggle.setAttribute('aria-expanded','false');
    refresh();
    toggle.focus();
  }
  yes.addEventListener('click', event => { if (event.isTrusted) choose('granted'); });
  no.addEventListener('click', () => choose('denied'));
  window.addEventListener('pagehide', () => { approvedHere = false; adult.checked = false; stop(); });
  ['pageshow','storage','popstate','hashchange'].forEach(e => window.addEventListener(e,refresh));
  ['visibilitychange','prerenderingchange'].forEach(e => document.addEventListener(e,refresh));
  refresh();
})();
